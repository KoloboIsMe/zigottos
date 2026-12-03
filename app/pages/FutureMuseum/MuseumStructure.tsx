import { useEffect, useMemo } from "react";
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import type { NeonThemeMaterials } from "./neonTheme";
import type { AABB, MuseumRoomBounds } from "./types";

interface MuseumStructureProps {
  theme: NeonThemeMaterials;
}

/** Default FPS spawn point facing the monumental South entrance (-Z) */
export const MUSEUM_SPAWN_POINT: [number, number, number] = [0, 1.7, 34];

/** Spatial metadata for the walkable interior spaces (ready for future exhibits) */
export const MUSEUM_ROOMS: MuseumRoomBounds[] = [
  { id: "atrium", name: "Central Atrium", center: [0, 0, 0], size: [22.4, 16, 22.4] },
  { id: "west-gallery", name: "West Gallery", center: [-20.8, 0, 0], size: [16, 9.5, 16.4] },
  { id: "east-gallery", name: "East Gallery", center: [20.8, 0, 0], size: [16, 9.5, 16.4] },
  { id: "north-hall", name: "North Hall", center: [0, 0, -20.8], size: [20, 11, 16] },
  { id: "apex-sanctum", name: "Apex Sanctum", center: [0, 0, -37.4], size: [17, 13, 14] },
];

interface BoxSpec {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  minZ: number;
  maxZ: number;
  /** Whether this architectural box blocks player movement */
  collidable: boolean;
}

/**
 * Single source of truth for all axis-aligned architectural walls, pillars, lintels,
 * roofs, and interior structural ribs. Colliders are derived directly from this list
 * so visual geometry and physics bounds can never drift out of sync.
 */
const ARCHITECTURAL_BOXES: BoxSpec[] = [
  // =========================================================================
  // 1. OUTER ENTRANCE PORTAL ARCH (Z = +19.5, facing player spawn at Z = +34)
  // =========================================================================
  { minX: -8.5, maxX: -5.5, minY: 0, maxY: 13.5, minZ: 18.4, maxZ: 20.6, collidable: true }, // Left pylon
  { minX: 5.5, maxX: 8.5, minY: 0, maxY: 13.5, minZ: 18.4, maxZ: 20.6, collidable: true }, // Right pylon
  { minX: -9.8, maxX: 9.8, minY: 10.8, maxY: 13.8, minZ: 18.0, maxZ: 21.0, collidable: false }, // Overhead lintel

  // =========================================================================
  // 2. CENTRAL ATRIUM (X: -12..+12, Z: -12..+12, Height: 16m)
  // =========================================================================
  // South Wall (Monumental Entrance opening X: -4.5..+4.5, Y: 0..9)
  { minX: -12.8, maxX: -4.5, minY: 0, maxY: 16, minZ: 11.2, maxZ: 12.8, collidable: true },
  { minX: 4.5, maxX: 12.8, minY: 0, maxY: 16, minZ: 11.2, maxZ: 12.8, collidable: true },
  { minX: -4.5, maxX: 4.5, minY: 9.0, maxY: 16, minZ: 11.2, maxZ: 12.8, collidable: false }, // Entrance lintel
  { minX: -7.2, maxX: 7.2, minY: 10.6, maxY: 12.2, minZ: 12.8, maxZ: 16.4, collidable: false }, // Cantilevered brow

  // North Wall (Passageway to North Hall X: -3.0..+3.0, Y: 0..7.0)
  { minX: -12.8, maxX: -3.0, minY: 0, maxY: 16, minZ: -12.8, maxZ: -11.2, collidable: true },
  { minX: 3.0, maxX: 12.8, minY: 0, maxY: 16, minZ: -12.8, maxZ: -11.2, collidable: true },
  { minX: -3.0, maxX: 3.0, minY: 7.0, maxY: 16, minZ: -12.8, maxZ: -11.2, collidable: false },

  // West Wall (Passageway to West Gallery Z: -2.8..+2.8, Y: 0..6.5)
  { minX: -12.8, maxX: -11.2, minY: 0, maxY: 16, minZ: 2.8, maxZ: 11.2, collidable: true },
  { minX: -12.8, maxX: -11.2, minY: 0, maxY: 16, minZ: -11.2, maxZ: -2.8, collidable: true },
  { minX: -12.8, maxX: -11.2, minY: 6.5, maxY: 16, minZ: -2.8, maxZ: 2.8, collidable: false },

  // East Wall (Passageway to East Gallery Z: -2.8..+2.8, Y: 0..6.5)
  { minX: 11.2, maxX: 12.8, minY: 0, maxY: 16, minZ: 2.8, maxZ: 11.2, collidable: true },
  { minX: 11.2, maxX: 12.8, minY: 0, maxY: 16, minZ: -11.2, maxZ: -2.8, collidable: true },
  { minX: 11.2, maxX: 12.8, minY: 6.5, maxY: 16, minZ: -2.8, maxZ: 2.8, collidable: false },

  // 4 Monolithic Corner Columns inside the Atrium
  { minX: -9.0, maxX: -7.4, minY: 0, maxY: 16, minZ: 7.4, maxZ: 9.0, collidable: true },
  { minX: 7.4, maxX: 9.0, minY: 0, maxY: 16, minZ: 7.4, maxZ: 9.0, collidable: true },
  { minX: -9.0, maxX: -7.4, minY: 0, maxY: 16, minZ: -9.0, maxZ: -7.4, collidable: true },
  { minX: 7.4, maxX: 9.0, minY: 0, maxY: 16, minZ: -9.0, maxZ: -7.4, collidable: true },

  // Atrium perimeter roof deck framing the open central oculus
  { minX: -13.2, maxX: 13.2, minY: 15.2, maxY: 16.4, minZ: 8.5, maxZ: 13.2, collidable: false },
  { minX: -13.2, maxX: 13.2, minY: 15.2, maxY: 16.4, minZ: -13.2, maxZ: -8.5, collidable: false },
  { minX: -13.2, maxX: -8.5, minY: 15.2, maxY: 16.4, minZ: -8.5, maxZ: 8.5, collidable: false },
  { minX: 8.5, maxX: 13.2, minY: 15.2, maxY: 16.4, minZ: -8.5, maxZ: 8.5, collidable: false },

  // =========================================================================
  // 3. ROOM 1 — WEST GALLERY (X: -28.8..-12.8, Z: -8.2..+8.2, Height: 9.5m)
  // =========================================================================
  { minX: -30.4, maxX: -28.8, minY: 0, maxY: 9.5, minZ: -9.8, maxZ: 9.8, collidable: true }, // Far West wall
  { minX: -28.8, maxX: -12.8, minY: 0, maxY: 9.5, minZ: -9.8, maxZ: -8.2, collidable: true }, // North wall
  { minX: -28.8, maxX: -12.8, minY: 0, maxY: 9.5, minZ: 8.2, maxZ: 9.8, collidable: true }, // South wall
  { minX: -30.6, maxX: -12.4, minY: 9.5, maxY: 10.6, minZ: -10.0, maxZ: 10.0, collidable: false }, // Roof
  // Overhead architectural ceiling ribs
  { minX: -17.2, maxX: -16.4, minY: 8.3, maxY: 9.5, minZ: -8.2, maxZ: 8.2, collidable: false },
  { minX: -21.2, maxX: -20.4, minY: 8.3, maxY: 9.5, minZ: -8.2, maxZ: 8.2, collidable: false },
  { minX: -25.2, maxX: -24.4, minY: 8.3, maxY: 9.5, minZ: -8.2, maxZ: 8.2, collidable: false },

  // =========================================================================
  // 4. ROOM 2 — EAST GALLERY (X: +12.8..+28.8, Z: -8.2..+8.2, Height: 9.5m)
  // =========================================================================
  { minX: 28.8, maxX: 30.4, minY: 0, maxY: 9.5, minZ: -9.8, maxZ: 9.8, collidable: true }, // Far East wall
  { minX: 12.8, maxX: 28.8, minY: 0, maxY: 9.5, minZ: -9.8, maxZ: -8.2, collidable: true }, // North wall
  { minX: 12.8, maxX: 28.8, minY: 0, maxY: 9.5, minZ: 8.2, maxZ: 9.8, collidable: true }, // South wall
  { minX: 12.4, maxX: 30.6, minY: 9.5, maxY: 10.6, minZ: -10.0, maxZ: 10.0, collidable: false }, // Roof
  // Overhead architectural ceiling ribs
  { minX: 16.4, maxX: 17.2, minY: 8.3, maxY: 9.5, minZ: -8.2, maxZ: 8.2, collidable: false },
  { minX: 20.4, maxX: 21.2, minY: 8.3, maxY: 9.5, minZ: -8.2, maxZ: 8.2, collidable: false },
  { minX: 24.4, maxX: 25.2, minY: 8.3, maxY: 9.5, minZ: -8.2, maxZ: 8.2, collidable: false },

  // =========================================================================
  // 5. ROOM 3 — NORTH HALL (X: -10..+10, Z: -28.8..-12.8, Height: 11m)
  // =========================================================================
  { minX: -11.6, maxX: -10.0, minY: 0, maxY: 11, minZ: -28.8, maxZ: -12.8, collidable: true }, // West wall
  { minX: 10.0, maxX: 11.6, minY: 0, maxY: 11, minZ: -28.8, maxZ: -12.8, collidable: true }, // East wall
  // Divider wall to Apex Sanctum (Passageway X: -2.8..+2.8, Y: 0..6.5)
  { minX: -11.6, maxX: -2.8, minY: 0, maxY: 11, minZ: -30.4, maxZ: -28.8, collidable: true },
  { minX: 2.8, maxX: 11.6, minY: 0, maxY: 11, minZ: -30.4, maxZ: -28.8, collidable: true },
  { minX: -2.8, maxX: 2.8, minY: 6.5, maxY: 11, minZ: -30.4, maxZ: -28.8, collidable: false },
  { minX: -11.8, maxX: 11.8, minY: 11, maxY: 12.2, minZ: -30.6, maxZ: -12.4, collidable: false }, // Roof
  // Overhead ribs
  { minX: -10.0, maxX: 10.0, minY: 9.8, maxY: 11, minZ: -17.4, maxZ: -16.6, collidable: false },
  { minX: -10.0, maxX: 10.0, minY: 9.8, maxY: 11, minZ: -21.4, maxZ: -20.6, collidable: false },
  { minX: -10.0, maxX: 10.0, minY: 9.8, maxY: 11, minZ: -25.4, maxZ: -24.6, collidable: false },

  // =========================================================================
  // 6. ROOM 4 — APEX SANCTUM (X: -8.5..+8.5, Z: -44.4..-30.4, Height: 13m)
  // =========================================================================
  { minX: -10.1, maxX: -8.5, minY: 0, maxY: 13, minZ: -46.0, maxZ: -30.4, collidable: true }, // West wall
  { minX: 8.5, maxX: 10.1, minY: 0, maxY: 13, minZ: -46.0, maxZ: -30.4, collidable: true }, // East wall
  { minX: -10.1, maxX: 10.1, minY: 0, maxY: 13, minZ: -46.0, maxZ: -44.4, collidable: true }, // Far North wall
  // Perimeter roof framing an open pyramidal crown overhead
  { minX: -10.4, maxX: 10.4, minY: 12.4, maxY: 13.4, minZ: -46.2, maxZ: -42.0, collidable: false },
  { minX: -10.4, maxX: 10.4, minY: 12.4, maxY: 13.4, minZ: -32.8, maxZ: -30.2, collidable: false },
  { minX: -10.4, maxX: -6.2, minY: 12.4, maxY: 13.4, minZ: -42.0, maxZ: -32.8, collidable: false },
  { minX: 6.2, maxX: 10.4, minY: 12.4, maxY: 13.4, minZ: -42.0, maxZ: -32.8, collidable: false },
];

/** Conservative ground-level AABBs for the exterior tilted brutalist monoliths */
const MONOLITH_COLLIDERS: AABB[] = [
  // Front-left & front-right tilted entrance monoliths
  { minX: -18.0, maxX: -12.6, minY: 0, maxY: 22, minZ: 12.6, maxZ: 18.0 },
  { minX: 12.6, maxX: 18.0, minY: 0, maxY: 22, minZ: 12.6, maxZ: 18.0 },
  // Rear-left & rear-right flanking monoliths
  { minX: -19.2, maxX: -14.0, minY: 0, maxY: 19, minZ: -17.6, maxZ: -12.4 },
  { minX: 14.0, maxX: 19.2, minY: 0, maxY: 19, minZ: -17.6, maxZ: -12.4 },
];

/**
 * Exported collision bounding boxes consumed by PlayerController.
 */
export const MUSEUM_COLLIDERS: AABB[] = [
  ...ARCHITECTURAL_BOXES.filter((b) => b.collidable).map(({ minX, maxX, minY, maxY, minZ, maxZ }) => ({
    minX,
    maxX,
    minY,
    maxY,
    minZ,
    maxZ,
  })),
  ...MONOLITH_COLLIDERS,
];

/**
 * Normalizes a BufferGeometry (non-indexed, position + normal only) so mergeGeometries
 * always succeeds cleanly, and extracts its sharp neon edges via EdgesGeometry.
 */
function preparePiece(
  rawGeom: THREE.BufferGeometry,
  matrix: THREE.Matrix4,
  edgeThresholdDeg = 18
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

function buildMuseumGeometries(): {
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

  const addPiece = (geom: THREE.BufferGeometry, threshold = 18) => {
    const { solid, edges } = preparePiece(geom, mat, threshold);
    solidPieces.push(solid);
    edgePieces.push(edges);
  };

  // 1. All axis-aligned walls, columns, lintels, roofs, and interior ribs
  for (const box of ARCHITECTURAL_BOXES) {
    const w = box.maxX - box.minX;
    const h = box.maxY - box.minY;
    const d = box.maxZ - box.minZ;
    const cx = (box.minX + box.maxX) * 0.5;
    const cy = (box.minY + box.maxY) * 0.5;
    const cz = (box.minZ + box.maxZ) * 0.5;

    mat.makeTranslation(cx, cy, cz);
    addPiece(new THREE.BoxGeometry(w, h, d));
  }

  // 2. Monumental Truncated Pyramid Crown above the Central Atrium (open-ended for interior sky view)
  pos.set(0, 23, 0);
  euler.set(0, Math.PI / 4, 0);
  quat.setFromEuler(euler);
  mat.compose(pos, quat, scale);
  addPiece(new THREE.CylinderGeometry(6.2, 17.8, 14, 4, 1, true), 15);

  // Secondary hovering geometric ring frame at the apex of the central spire
  pos.set(0, 31.2, 0);
  euler.set(0, Math.PI / 4, 0);
  quat.setFromEuler(euler);
  mat.compose(pos, quat, scale);
  addPiece(new THREE.CylinderGeometry(4.4, 5.6, 1.4, 4, 1, true), 15);

  // 3. Secondary Truncated Pyramid Spire crowning the Apex Sanctum (Room 4)
  pos.set(0, 18.2, -37.4);
  euler.set(0, Math.PI / 4, 0);
  quat.setFromEuler(euler);
  mat.compose(pos, quat, scale);
  addPiece(new THREE.CylinderGeometry(3.5, 11.4, 10.5, 4, 1, true), 15);

  // 4. Exterior Sloped Brutalist Roof Caps on West & East Galleries
  for (const sign of [-1, 1]) {
    pos.set(sign * 21.5, 12.3, 0);
    euler.set(0, Math.PI / 4, 0);
    quat.setFromEuler(euler);
    mat.compose(pos, quat, scale);
    addPiece(new THREE.CylinderGeometry(6.5, 11.5, 3.6, 4, 1, false), 15);
  }

  // 5. Flanking Tilted Brutalist Monoliths (Front Entrance — iconic silhouette from spawn)
  for (const sign of [-1, 1]) {
    pos.set(sign * 15.2, 11.0, 15.2);
    euler.set(0.08, sign * 0.18, sign * 0.14);
    quat.setFromEuler(euler);
    mat.compose(pos, quat, scale);
    addPiece(new THREE.CylinderGeometry(1.6, 3.3, 24, 4, 1, false), 15);
  }

  // 6. Rear Corner Tilted Monoliths (360° monumental brutalist massing)
  for (const sign of [-1, 1]) {
    pos.set(sign * 16.5, 9.5, -15.0);
    euler.set(-0.08, sign * -0.2, sign * 0.12);
    quat.setFromEuler(euler);
    mat.compose(pos, quat, scale);
    addPiece(new THREE.CylinderGeometry(1.5, 3.1, 21, 4, 1, false), 15);
  }

  // 7. Angular Geometric Portal Chevrons framing the South Entrance
  for (const sign of [-1, 1]) {
    pos.set(sign * 5.2, 8.6, 13.6);
    euler.set(0, 0, sign * 0.42);
    quat.setFromEuler(euler);
    mat.compose(pos, quat, scale);
    addPiece(new THREE.BoxGeometry(1.1, 5.2, 1.4));
  }

  const mergedSolid = mergeGeometries(solidPieces, false);
  const mergedEdges = mergeGeometries(edgePieces, false);

  for (const g of solidPieces) g.dispose();
  for (const g of edgePieces) g.dispose();

  if (!mergedSolid || !mergedEdges) {
    throw new Error("Failed to merge procedural museum geometries.");
  }

  mergedSolid.computeBoundingSphere();
  mergedEdges.computeBoundingSphere();

  return {
    solidGeometry: mergedSolid,
    edgeGeometry: mergedEdges,
  };
}

export function MuseumStructure({ theme }: MuseumStructureProps) {
  const { solidGeometry, edgeGeometry } = useMemo(() => buildMuseumGeometries(), []);

  useEffect(() => {
    return () => {
      solidGeometry.dispose();
      edgeGeometry.dispose();
    };
  }, [solidGeometry, edgeGeometry]);

  return (
    <group name="future-museum-structure">
      {/* Entire museum solid matte-black geometry rendered in 1 draw call */}
      <mesh geometry={solidGeometry} material={theme.matteBlack} />
      {/* Entire museum glowing neon edges rendered in 1 draw call */}
      <lineSegments geometry={edgeGeometry} material={theme.primaryEdge} />
    </group>
  );
}
