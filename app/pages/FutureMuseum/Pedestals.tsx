import { useEffect, useMemo, type ReactNode } from "react";
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import type { NeonThemeMaterials } from "./neonTheme";
import type { AABB, PedestalAnchor, PedestalId } from "./types";

export const PEDESTAL_TOP_Y = 1.15;
export const PEDESTAL_HOVER_OFFSET_Y = 0.9;
export const PEDESTAL_TOP_RADIUS = 0.95;
const PEDESTAL_COLLIDER_HALF_EXTENT = 1.42;
const PEDESTAL_COLLIDER_HEIGHT = 3.5;

function createPedestalAnchor(
  id: PedestalId,
  roomId: PedestalAnchor["roomId"],
  label: string,
  x: number,
  z: number,
  facingAngle: number
): PedestalAnchor {
  return {
    id,
    roomId,
    label,
    position: [x, 0, z],
    mountPoint: [x, PEDESTAL_TOP_Y, z],
    hoverAnchor: [x, PEDESTAL_TOP_Y + PEDESTAL_HOVER_OFFSET_Y, z],
    topRadius: PEDESTAL_TOP_RADIUS,
    facingAngle,
  };
}

/**
 * In-memory registry of the 3 museum exhibit pedestals (Left, Back, and Right rooms).
 * Use `mountPoint` to rest a 3D object flush on the pedestal top deck, or `hoverAnchor`
 * to suspend a floating/rotating exhibit above it.
 */
export const MUSEUM_PEDESTALS: readonly PedestalAnchor[] = [
  createPedestalAnchor(
    "pedestal-left",
    "west-gallery",
    "West Gallery Pedestal",
    -20.8,
    0,
    Math.PI / 2 // Faces East (+X) toward the Central Atrium doorway
  ),
  createPedestalAnchor(
    "pedestal-back",
    "apex-sanctum",
    "Apex Sanctum Pedestal",
    0,
    -37.4,
    0 // Faces South (+Z) toward the entrance axis
  ),
  createPedestalAnchor(
    "pedestal-right",
    "east-gallery",
    "East Gallery Pedestal",
    20.8,
    0,
    -Math.PI / 2 // Faces West (-X) toward the Central Atrium doorway
  ),
] as const;

/**
 * Direct O(1) lookup table for pedestal anchor coordinates by PedestalId.
 */
export const MUSEUM_PEDESTAL_MAP: Readonly<Record<PedestalId, PedestalAnchor>> = {
  "pedestal-left": MUSEUM_PEDESTALS[0],
  "pedestal-back": MUSEUM_PEDESTALS[1],
  "pedestal-right": MUSEUM_PEDESTALS[2],
};

/**
 * Helper to look up a pedestal's stored anchor by room ID.
 */
export function getPedestalByRoom(
  roomId: PedestalAnchor["roomId"]
): PedestalAnchor | undefined {
  return MUSEUM_PEDESTALS.find((p) => p.roomId === roomId);
}

/**
 * AABB colliders derived directly from MUSEUM_PEDESTALS so the player cannot
 * walk through or jump into any pedestal or its exhibit volume.
 */
export const PEDESTAL_COLLIDERS: AABB[] = MUSEUM_PEDESTALS.map(({ position: [x, , z] }) => ({
  minX: x - PEDESTAL_COLLIDER_HALF_EXTENT,
  maxX: x + PEDESTAL_COLLIDER_HALF_EXTENT,
  minY: 0,
  maxY: PEDESTAL_COLLIDER_HEIGHT,
  minZ: z - PEDESTAL_COLLIDER_HALF_EXTENT,
  maxZ: z + PEDESTAL_COLLIDER_HALF_EXTENT,
}));

function preparePiece(
  rawGeom: THREE.BufferGeometry,
  matrix: THREE.Matrix4,
  edgeThresholdDeg = 16
): { solid: THREE.BufferGeometry; edges: THREE.BufferGeometry } {
  const transformed = rawGeom.clone();
  transformed.applyMatrix4(matrix);
  rawGeom.dispose();

  const edges = new THREE.EdgesGeometry(transformed, edgeThresholdDeg);

  const nonIndexed = transformed.index ? transformed.toNonIndexed() : transformed;
  if (nonIndexed !== transformed) {
    transformed.dispose();
  }
  if (nonIndexed.getAttribute("uv")) {
    nonIndexed.deleteAttribute("uv");
  }
  if (!nonIndexed.getAttribute("normal")) {
    nonIndexed.computeVertexNormals();
  }

  return { solid: nonIndexed, edges };
}

/**
 * Procedurally builds and merges all 3 brutalist octagonal pedestals into
 * 1 solid matte-black geometry and 1 glowing neon edge geometry (2 draw calls total).
 */
function buildPedestalGeometries(): {
  solidGeometry: THREE.BufferGeometry;
  edgeGeometry: THREE.BufferGeometry;
} {
  const solidPieces: THREE.BufferGeometry[] = [];
  const edgePieces: THREE.BufferGeometry[] = [];
  const mat = new THREE.Matrix4();
  const quat = new THREE.Quaternion();
  const euler = new THREE.Euler();
  const pos = new THREE.Vector3();
  const scale = new THREE.Vector3(1, 1, 1);

  const addPiece = (geom: THREE.BufferGeometry, threshold = 16) => {
    const { solid, edges } = preparePiece(geom, mat, threshold);
    solidPieces.push(solid);
    edgePieces.push(edges);
  };

  for (const pedestal of MUSEUM_PEDESTALS) {
    const [px, , pz] = pedestal.position;
    // Rotate by PI/8 so flat octagonal faces align with cardinal room axes
    euler.set(0, Math.PI / 8, 0);
    quat.setFromEuler(euler);

    // Tier 1: Heavy chamfered base plinth (Y: 0.00 -> 0.18)
    pos.set(px, 0.09, pz);
    mat.compose(pos, quat, scale);
    addPiece(new THREE.CylinderGeometry(1.36, 1.56, 0.18, 8, 1, false));

    // Tier 2: Stepped brutalist collar (Y: 0.18 -> 0.32)
    pos.set(px, 0.25, pz);
    mat.compose(pos, quat, scale);
    addPiece(new THREE.CylinderGeometry(0.92, 1.18, 0.14, 8, 1, false));

    // Tier 3: Inverted tapered monolith shaft (Y: 0.32 -> 1.00)
    pos.set(px, 0.66, pz);
    mat.compose(pos, quat, scale);
    addPiece(new THREE.CylinderGeometry(1.06, 0.78, 0.68, 8, 1, false));

    // Tier 4: Precision cantilevered exhibition deck (Y: 1.00 -> 1.15)
    pos.set(px, 1.075, pz);
    mat.compose(pos, quat, scale);
    addPiece(new THREE.CylinderGeometry(1.08, 1.22, 0.15, 8, 1, false));

    // Subtle inset mount-zone perimeter frame slightly proud of the top deck (Y: 1.15 -> 1.18)
    pos.set(px, 1.165, pz);
    mat.compose(pos, quat, scale);
    addPiece(new THREE.CylinderGeometry(PEDESTAL_TOP_RADIUS, PEDESTAL_TOP_RADIUS, 0.03, 8, 1, true), 12);
  }

  const mergedSolid = mergeGeometries(solidPieces, false);
  const mergedEdges = mergeGeometries(edgePieces, false);

  for (const g of solidPieces) g.dispose();
  for (const g of edgePieces) g.dispose();

  if (!mergedSolid || !mergedEdges) {
    throw new Error("Failed to merge procedural pedestal geometries.");
  }

  mergedSolid.computeBoundingSphere();
  mergedEdges.computeBoundingSphere();

  return {
    solidGeometry: mergedSolid,
    edgeGeometry: mergedEdges,
  };
}

interface PedestalsProps {
  theme: NeonThemeMaterials;
  /**
   * Optional 3D exhibit elements mounted directly on each pedestal's `mountPoint`
   * and oriented toward its room's doorway (`facingAngle`).
   */
  exhibits?: Partial<Record<PedestalId, ReactNode>>;
}

export function Pedestals({ theme, exhibits }: PedestalsProps) {
  const { solidGeometry, edgeGeometry } = useMemo(() => buildPedestalGeometries(), []);

  useEffect(() => {
    return () => {
      solidGeometry.dispose();
      edgeGeometry.dispose();
    };
  }, [solidGeometry, edgeGeometry]);

  return (
    <group name="future-museum-pedestals">
      <mesh geometry={solidGeometry} material={theme.matteBlack} />
      <lineSegments geometry={edgeGeometry} material={theme.primaryEdge} />

      {/* Dedicated mount anchors for future 3D exhibits */}
      {MUSEUM_PEDESTALS.map((pedestal) => (
        <group
          key={pedestal.id}
          name={`exhibit-anchor-${pedestal.id}`}
          position={pedestal.mountPoint}
          rotation={[0, pedestal.facingAngle, 0]}
          userData={{ pedestal }}
        >
          {exhibits?.[pedestal.id]}
        </group>
      ))}
    </group>
  );
}
