import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import type { NeonThemeMaterials } from "./neonTheme";

/**
 * Optional finite extent: the floor is then fixed (no camera snapping) and only covers
 * `halfCells` cells around the center. The center must be a multiple of 2 cells so the
 * diagonal pattern lines up with the world-space reactive tiles.
 */
export interface FloorBounds {
  centerX: number;
  centerZ: number;
  halfCells: number;
}

interface InfiniteWorldProps {
  theme: NeonThemeMaterials;
  bounds?: FloorBounds;
}

/** Cell size of the polygonal floor (m), for callers that need to align with it */
export const FLOOR_CELL_SIZE = 4;

const CELL_SIZE = FLOOR_CELL_SIZE;
const HALF_CELLS = 38; // 76 x 76 cells = 304 x 304 world units (well past fog horizon)
const SNAP_STEP = CELL_SIZE * 2; // Preserves alternating diagonal parity when snapping

const MAX_ACTIVE_TILES = 28;
const TILE_Y = 0.012;
const PLAYER_EYE_HEIGHT = 1.7;
const GROUND_TRIGGER_HEIGHT = 0.75;
const FOG_DENSITY = 0.0155;

interface ActiveTileSlot {
  active: boolean;
  ix: number;
  iz: number;
  half: 0 | 1;
  intensity: number;
}

/**
 * Builds a single merged BufferGeometry for a triangulated polygonal neon floor grid.
 * Rendered as one LineSegments draw call and snapped to the camera's XZ grid cell
 * each frame to create a seamless infinite horizon.
 */
function createPolygonalGridGeometry(halfCells = HALF_CELLS): THREE.BufferGeometry {
  const halfExtent = halfCells * CELL_SIZE;
  const positions: number[] = [];

  // Orthogonal grid lines along X and Z
  for (let i = -halfCells; i <= halfCells; i++) {
    const coord = i * CELL_SIZE;
    positions.push(coord, 0, -halfExtent, coord, 0, halfExtent);
    positions.push(-halfExtent, 0, coord, halfExtent, 0, coord);
  }

  // Alternating diagonal struts creating a diamond-triangulated polygonal mesh
  for (let ix = -halfCells; ix < halfCells; ix++) {
    for (let iz = -halfCells; iz < halfCells; iz++) {
      const x0 = ix * CELL_SIZE;
      const z0 = iz * CELL_SIZE;
      const x1 = x0 + CELL_SIZE;
      const z1 = z0 + CELL_SIZE;

      if (((ix + iz) & 1) === 0) {
        positions.push(x0, 0, z0, x1, 0, z1);
      } else {
        positions.push(x1, 0, z0, x0, 0, z1);
      }
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.computeBoundingSphere();
  return geometry;
}

/**
 * Pre-allocates a single dynamic BufferGeometry for the reactive glowing floor tiles.
 */
function createReactiveTilesGeometry(): {
  geometry: THREE.BufferGeometry;
  positionAttr: THREE.BufferAttribute;
  intensityAttr: THREE.BufferAttribute;
} {
  const vertexCount = MAX_ACTIVE_TILES * 3;
  const positions = new Float32Array(vertexCount * 3);
  const intensities = new Float32Array(vertexCount);
  const barycentrics = new Float32Array(vertexCount * 3);

  for (let i = 0; i < MAX_ACTIVE_TILES; i++) {
    const base = i * 9;
    // Vertex 0: (1, 0, 0)
    barycentrics[base] = 1;
    // Vertex 1: (0, 1, 0)
    barycentrics[base + 4] = 1;
    // Vertex 2: (0, 0, 1)
    barycentrics[base + 8] = 1;
  }

  const positionAttr = new THREE.BufferAttribute(positions, 3);
  positionAttr.setUsage(THREE.DynamicDrawUsage);

  const intensityAttr = new THREE.BufferAttribute(intensities, 1);
  intensityAttr.setUsage(THREE.DynamicDrawUsage);

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", positionAttr);
  geometry.setAttribute("aIntensity", intensityAttr);
  geometry.setAttribute("aBarycentric", new THREE.BufferAttribute(barycentrics, 3));
  geometry.setDrawRange(0, 0);

  return { geometry, positionAttr, intensityAttr };
}

/**
 * Custom additive shader for subtly illuminated triangular floor tiles.
 * Renders a soft neon wash across the tile face with a brighter glowing inner rim,
 * synced live with the cycling neon palette and exponential black fog.
 */
function createReactiveTilesMaterial(initialColor: THREE.Color): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uColor: { value: initialColor.clone() },
      uFogDensity: { value: FOG_DENSITY },
    },
    vertexShader: /* glsl */ `
      attribute float aIntensity;
      attribute vec3 aBarycentric;

      varying float vIntensity;
      varying vec3 vBary;
      varying float vDepth;

      void main() {
        vIntensity = aIntensity;
        vBary = aBarycentric;
        vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
        vDepth = -mvPosition.z;
        gl_Position = projectionMatrix * mvPosition;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      uniform float uFogDensity;

      varying float vIntensity;
      varying vec3 vBary;
      varying float vDepth;

      void main() {
        if (vIntensity <= 0.004) discard;

        // Distance to nearest triangle edge in barycentric space
        float edgeDist = min(vBary.x, min(vBary.y, vBary.z));
        float rim = 1.0 - smoothstep(0.0, 0.065, edgeDist);

        // Subtle dark-compatible face wash + brighter neon edge accent
        float strength = (0.16 + 0.58 * rim) * vIntensity;

        // Exponential fog matching Scene's FogExp2
        float fogFactor = exp(-pow(uFogDensity * max(vDepth, 0.0), 2.0));

        // Slight HDR boost on the rim so Bloom gently catches the lit tile border
        vec3 color = uColor * (0.85 + 1.15 * rim) * strength * fogFactor;
        gl_FragColor = vec4(color, 1.0);
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    toneMapped: false,
  });
}

function writeTriangleVertices(
  out: Float32Array,
  offset: number,
  ix: number,
  iz: number,
  half: 0 | 1
) {
  const x0 = ix * CELL_SIZE;
  const z0 = iz * CELL_SIZE;
  const x1 = x0 + CELL_SIZE;
  const z1 = z0 + CELL_SIZE;
  const isEven = ((ix + iz) & 1) === 0;

  if (isEven) {
    if (half === 0) {
      // (x0, z0) -> (x1, z1) -> (x1, z0)
      out[offset] = x0;
      out[offset + 1] = TILE_Y;
      out[offset + 2] = z0;
      out[offset + 3] = x1;
      out[offset + 4] = TILE_Y;
      out[offset + 5] = z1;
      out[offset + 6] = x1;
      out[offset + 7] = TILE_Y;
      out[offset + 8] = z0;
    } else {
      // (x0, z0) -> (x0, z1) -> (x1, z1)
      out[offset] = x0;
      out[offset + 1] = TILE_Y;
      out[offset + 2] = z0;
      out[offset + 3] = x0;
      out[offset + 4] = TILE_Y;
      out[offset + 5] = z1;
      out[offset + 6] = x1;
      out[offset + 7] = TILE_Y;
      out[offset + 8] = z1;
    }
  } else if (half === 0) {
    // (x0, z0) -> (x0, z1) -> (x1, z0)
    out[offset] = x0;
    out[offset + 1] = TILE_Y;
    out[offset + 2] = z0;
    out[offset + 3] = x0;
    out[offset + 4] = TILE_Y;
    out[offset + 5] = z1;
    out[offset + 6] = x1;
    out[offset + 7] = TILE_Y;
    out[offset + 8] = z0;
  } else {
    // (x1, z0) -> (x0, z1) -> (x1, z1)
    out[offset] = x1;
    out[offset + 1] = TILE_Y;
    out[offset + 2] = z0;
    out[offset + 3] = x0;
    out[offset + 4] = TILE_Y;
    out[offset + 5] = z1;
    out[offset + 6] = x1;
    out[offset + 7] = TILE_Y;
    out[offset + 8] = z1;
  }
}

export function InfiniteWorld({ theme, bounds }: InfiniteWorldProps) {
  const groupRef = useRef<THREE.Group>(null);
  const slotsRef = useRef<ActiveTileSlot[]>(
    Array.from({ length: MAX_ACTIVE_TILES }, () => ({
      active: false,
      ix: 0,
      iz: 0,
      half: 0,
      intensity: 0,
    }))
  );

  const {
    planeGeometry,
    gridGeometry,
    tilesGeometry,
    tilesPositionAttr,
    tilesIntensityAttr,
    tilesMaterial,
  } = useMemo(() => {
    const planeSize = bounds ? bounds.halfCells * 2 * CELL_SIZE : 380;
    const plane = new THREE.PlaneGeometry(planeSize, planeSize);
    plane.rotateX(-Math.PI / 2);

    const grid = createPolygonalGridGeometry(bounds?.halfCells);
    const reactive = createReactiveTilesGeometry();
    const material = createReactiveTilesMaterial(theme.currentColor);

    return {
      planeGeometry: plane,
      gridGeometry: grid,
      tilesGeometry: reactive.geometry,
      tilesPositionAttr: reactive.positionAttr,
      tilesIntensityAttr: reactive.intensityAttr,
      tilesMaterial: material,
    };
  }, [theme, bounds]);

  useEffect(() => {
    return () => {
      planeGeometry.dispose();
      gridGeometry.dispose();
      tilesGeometry.dispose();
      tilesMaterial.dispose();
    };
  }, [planeGeometry, gridGeometry, tilesGeometry, tilesMaterial]);

  useFrame(({ camera }, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);

    // 1. Snap floor & grid to the player's current cell so the world is truly infinite
    // (a bounded floor stays where it is)
    const group = groupRef.current;
    if (group && bounds) {
      group.position.set(bounds.centerX, 0, bounds.centerZ);
    } else if (group) {
      group.position.x = Math.round(camera.position.x / SNAP_STEP) * SNAP_STEP;
      group.position.z = Math.round(camera.position.z / SNAP_STEP) * SNAP_STEP;
    }

    // 2. Sync lit-tile shader color to the shared cycling neon theme
    (tilesMaterial.uniforms.uColor.value as THREE.Color).copy(theme.currentColor);

    // 3. Identify the exact polygonal floor triangle under the player's feet
    const slots = slotsRef.current;
    const halfExtent = bounds ? bounds.halfCells * CELL_SIZE : Infinity;
    const isInside =
      !bounds ||
      (Math.abs(camera.position.x - bounds.centerX) < halfExtent &&
        Math.abs(camera.position.z - bounds.centerZ) < halfExtent);
    const isNearGround = isInside && camera.position.y - PLAYER_EYE_HEIGHT < GROUND_TRIGGER_HEIGHT;

    let curIx = 0;
    let curIz = 0;
    let curHalf: 0 | 1 = 0;

    if (isNearGround) {
      curIx = Math.floor(camera.position.x / CELL_SIZE);
      curIz = Math.floor(camera.position.z / CELL_SIZE);
      const u = (camera.position.x - curIx * CELL_SIZE) / CELL_SIZE;
      const v = (camera.position.z - curIz * CELL_SIZE) / CELL_SIZE;
      const isEven = ((curIx + curIz) & 1) === 0;
      curHalf = isEven ? (u >= v ? 0 : 1) : u + v <= 1 ? 0 : 1;

      // Ensure the stepped-on tile exists in the active pool
      let foundIdx = -1;
      let freeIdx = -1;
      let dimmestIdx = 0;
      let dimmestVal = Infinity;

      for (let i = 0; i < MAX_ACTIVE_TILES; i++) {
        const s = slots[i];
        if (s.active && s.ix === curIx && s.iz === curIz && s.half === curHalf) {
          foundIdx = i;
          break;
        }
        if (!s.active && freeIdx === -1) {
          freeIdx = i;
        }
        if (s.intensity < dimmestVal) {
          dimmestVal = s.intensity;
          dimmestIdx = i;
        }
      }

      if (foundIdx === -1) {
        const targetIdx = freeIdx !== -1 ? freeIdx : dimmestIdx;
        const slot = slots[targetIdx];
        slot.active = true;
        slot.ix = curIx;
        slot.iz = curIz;
        slot.half = curHalf;
        slot.intensity = 0.25; // Instant tactile initial response on step
      }
    }

    // 4. Advance fade-in / exponential decay and upload active triangles in 1 draw call
    const posArray = tilesPositionAttr.array as Float32Array;
    const intArray = tilesIntensityAttr.array as Float32Array;
    const decay = Math.exp(-1.55 * delta);
    let drawTileCount = 0;

    for (let i = 0; i < MAX_ACTIVE_TILES; i++) {
      const s = slots[i];
      if (!s.active) continue;

      const isCurrent =
        isNearGround && s.ix === curIx && s.iz === curIz && s.half === curHalf;

      if (isCurrent) {
        s.intensity = Math.min(1.0, s.intensity + delta * 9.0);
      } else {
        s.intensity *= decay;
        if (s.intensity < 0.008) {
          s.active = false;
          s.intensity = 0;
          continue;
        }
      }

      writeTriangleVertices(posArray, drawTileCount * 9, s.ix, s.iz, s.half);
      const intBase = drawTileCount * 3;
      intArray[intBase] = s.intensity;
      intArray[intBase + 1] = s.intensity;
      intArray[intBase + 2] = s.intensity;
      drawTileCount++;
    }

    tilesGeometry.setDrawRange(0, drawTileCount * 3);
    if (drawTileCount > 0) {
      tilesPositionAttr.needsUpdate = true;
      tilesIntensityAttr.needsUpdate = true;
    }
  });

  return (
    <>
      <group ref={groupRef}>
        <mesh geometry={planeGeometry} material={theme.matteBlack} position={[0, 0, 0]} />
        <lineSegments geometry={gridGeometry} material={theme.gridEdge} position={[0, 0.018, 0]} />
      </group>

      {/* World-space reactive glowing floor tiles (1 draw call, zero GC per frame) */}
      <mesh
        geometry={tilesGeometry}
        material={tilesMaterial}
        frustumCulled={false}
        renderOrder={1}
      />
    </>
  );
}
