import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { BREATHING_PERIOD_S } from "./constants";
import type { NeonThemeMaterials } from "./neonTheme";
import type { AABB } from "./types";

/**
 * Exterior detailing of the museum (does not change rooms or walls):
 * - paneled facades with neon grooves and slowly breathing light strips,
 * - vertical fins on the galleries and the Apex Sanctum, ribs on both pyramids,
 * - a crown above the atrium pyramid: needle spire, beacon and slowly turning rings.
 * Everything is unlit and merged into a few draw calls.
 */
export const MUSEUM_DETAILS = {
  /** Offset of grooves / strips in front of the wall surface (m) */
  surfaceOffset: 0.03,
  panel: { rowHeight: 2.6, columnWidth: 3.2 },
  strip: { height: 0.14, belowTop: 1.4, endInset: 0.4, glow: 1.15, breathing: 0.2 },
  fin: { spacing: 1.8, depth: 0.45, thickness: 0.14, bottom: 0.4, topGap: 0.6 },
  /** Ribs across each pyramid face (fractions of the face half-width) */
  ribs: { positions: [-0.66, -0.33, 0, 0.33, 0.66], width: 0.28, depth: 0.3, offset: 0.15 },
  crown: {
    spireBase: 32,
    spireHeight: 12,
    spireRadius: [0.12, 0.7] as const,
    beaconSize: 0.55,
    rings: [
      { y: 34.2, radius: 4.6, tube: 0.18, speed: 0.06, tilt: 0.08 },
      { y: 37.2, radius: 3.4, tube: 0.15, speed: -0.09, tilt: -0.1 },
      { y: 40.0, radius: 2.3, tube: 0.12, speed: 0.12, tilt: 0.06 },
    ],
  },
} as const;

type Axis = "x" | "z";

/** A flat outer wall: plane at `plane` on `axis`, facing `normalSign`, spanning u (other horizontal axis) and y */
interface Facade {
  axis: Axis;
  plane: number;
  normalSign: 1 | -1;
  u: readonly [number, number];
  y: readonly [number, number];
  detail: "panels" | "fins";
}

const FACADES: Facade[] = [
  // Central atrium (16 m): south (around the entrance), north top, east / west above the galleries
  { axis: "z", plane: 12.8, normalSign: 1, u: [-12.8, -4.5], y: [0, 16], detail: "panels" },
  { axis: "z", plane: 12.8, normalSign: 1, u: [4.5, 12.8], y: [0, 16], detail: "panels" },
  { axis: "z", plane: 12.8, normalSign: 1, u: [-4.5, 4.5], y: [9, 16], detail: "panels" },
  { axis: "z", plane: -12.8, normalSign: -1, u: [-12.8, 12.8], y: [12.2, 16], detail: "panels" },
  { axis: "x", plane: -12.8, normalSign: -1, u: [-12.8, 12.8], y: [10.6, 16], detail: "panels" },
  { axis: "x", plane: 12.8, normalSign: 1, u: [-12.8, 12.8], y: [10.6, 16], detail: "panels" },
  // North hall (11 m)
  { axis: "x", plane: -11.6, normalSign: -1, u: [-28.8, -12.8], y: [0, 11], detail: "panels" },
  { axis: "x", plane: 11.6, normalSign: 1, u: [-28.8, -12.8], y: [0, 11], detail: "panels" },
  // West & east galleries (9.5 m)
  { axis: "z", plane: 9.8, normalSign: 1, u: [-30.4, -12.8], y: [0, 9.5], detail: "fins" },
  { axis: "z", plane: -9.8, normalSign: -1, u: [-30.4, -12.8], y: [0, 9.5], detail: "fins" },
  { axis: "x", plane: -30.4, normalSign: -1, u: [-9.8, 9.8], y: [0, 9.5], detail: "fins" },
  { axis: "z", plane: 9.8, normalSign: 1, u: [12.8, 30.4], y: [0, 9.5], detail: "fins" },
  { axis: "z", plane: -9.8, normalSign: -1, u: [12.8, 30.4], y: [0, 9.5], detail: "fins" },
  { axis: "x", plane: 30.4, normalSign: 1, u: [-9.8, 9.8], y: [0, 9.5], detail: "fins" },
  // Apex Sanctum (13 m)
  { axis: "x", plane: -10.1, normalSign: -1, u: [-46, -30.4], y: [0, 13], detail: "fins" },
  { axis: "x", plane: 10.1, normalSign: 1, u: [-46, -30.4], y: [0, 13], detail: "fins" },
  { axis: "z", plane: -46, normalSign: -1, u: [-10.1, 10.1], y: [0, 13], detail: "fins" },
];

/** World point on a facade from (u, y, offset along the outward normal) */
function facadePoint(f: Facade, u: number, y: number, out: number): THREE.Vector3 {
  const n = f.plane + f.normalSign * out;
  return f.axis === "z" ? new THREE.Vector3(u, y, n) : new THREE.Vector3(n, y, u);
}

/** Fins stick out of the walls: one blocking slab per finned facade */
export const MUSEUM_DETAIL_COLLIDERS: AABB[] = FACADES.filter((f) => f.detail === "fins").map((f) => {
  const a = facadePoint(f, f.u[0], 0, 0);
  const b = facadePoint(f, f.u[1], 0, MUSEUM_DETAILS.fin.depth);
  return {
    minX: Math.min(a.x, b.x),
    maxX: Math.max(a.x, b.x),
    minY: 0,
    maxY: f.y[1],
    minZ: Math.min(a.z, b.z),
    maxZ: Math.max(a.z, b.z),
  };
});

/** Pyramid frustum (square, rotated 45° so faces align with the axes) */
interface Pyramid {
  center: readonly [number, number];
  bottomY: number;
  topY: number;
  bottomHalf: number;
  topHalf: number;
}

// Same frusta as MuseumStructure: radius r rotated 45° -> face half-width r·cos45°
const COS45 = Math.SQRT1_2;
const PYRAMIDS: Pyramid[] = [
  { center: [0, 0], bottomY: 16, topY: 30, bottomHalf: 17.8 * COS45, topHalf: 6.2 * COS45 },
  { center: [0, -37.4], bottomY: 12.95, topY: 23.45, bottomHalf: 11.4 * COS45, topHalf: 3.5 * COS45 },
];

/** Box from a to b (thickness w across, d outwards), oriented along the segment */
function beam(a: THREE.Vector3, b: THREE.Vector3, w: number, d: number, outward: THREE.Vector3): THREE.BufferGeometry {
  const length = a.distanceTo(b);
  const geometry = new THREE.BoxGeometry(w, length, d);
  const yAxis = new THREE.Vector3().subVectors(b, a).normalize();
  const zAxis = outward.clone().sub(yAxis.clone().multiplyScalar(outward.dot(yAxis))).normalize();
  const xAxis = new THREE.Vector3().crossVectors(yAxis, zAxis);
  const m = new THREE.Matrix4().makeBasis(xAxis, yAxis, zAxis);
  m.setPosition(new THREE.Vector3().addVectors(a, b).multiplyScalar(0.5));
  geometry.applyMatrix4(m);
  return geometry;
}

function toMergeable(geometry: THREE.BufferGeometry): THREE.BufferGeometry {
  const g = geometry.index ? geometry.toNonIndexed() : geometry;
  if (g.getAttribute("uv")) g.deleteAttribute("uv");
  if (!g.getAttribute("normal")) g.computeVertexNormals();
  return g;
}

function buildDetails() {
  const D = MUSEUM_DETAILS;
  const grooves: number[] = [];
  const solids: THREE.BufferGeometry[] = [];
  const strips: THREE.BufferGeometry[] = [];
  const pushLine = (a: THREE.Vector3, b: THREE.Vector3) => grooves.push(a.x, a.y, a.z, b.x, b.y, b.z);

  for (const f of FACADES) {
    const [u0, u1] = f.u;
    const [y0, y1] = f.y;
    const off = D.surfaceOffset;

    if (f.detail === "panels") {
      // Staggered panel grid: horizontal seams, vertical seams shifted every other row
      const rows = Math.max(1, Math.round((y1 - y0) / D.panel.rowHeight));
      const rh = (y1 - y0) / rows;
      for (let r = 1; r < rows; r++) pushLine(facadePoint(f, u0, y0 + r * rh, off), facadePoint(f, u1, y0 + r * rh, off));
      const cols = Math.max(1, Math.round((u1 - u0) / D.panel.columnWidth));
      const cw = (u1 - u0) / cols;
      for (let r = 0; r < rows; r++) {
        const shift = r % 2 === 0 ? 0 : cw / 2;
        for (let c = 0; c <= cols; c++) {
          const u = u0 + c * cw + shift;
          if (u <= u0 + 0.05 || u >= u1 - 0.05) continue;
          pushLine(facadePoint(f, u, y0 + r * rh, off), facadePoint(f, u, y0 + (r + 1) * rh, off));
        }
      }
    } else {
      // Vertical fins
      const count = Math.floor((u1 - u0) / D.fin.spacing);
      const start = u0 + ((u1 - u0) - count * D.fin.spacing) / 2;
      for (let i = 0; i <= count; i++) {
        const u = start + i * D.fin.spacing;
        const bottom = facadePoint(f, u, y0 + D.fin.bottom, D.fin.depth / 2);
        const top = facadePoint(f, u, y1 - D.fin.topGap, D.fin.depth / 2);
        const sizeAlongNormal = D.fin.depth;
        const g = new THREE.BoxGeometry(
          f.axis === "z" ? D.fin.thickness : sizeAlongNormal,
          top.y - bottom.y,
          f.axis === "z" ? sizeAlongNormal : D.fin.thickness
        );
        g.translate(bottom.x, (bottom.y + top.y) / 2, bottom.z);
        solids.push(g);
      }
    }

    // One breathing light strip under the roofline
    const sy = y1 - D.strip.belowTop;
    if (sy > y0 + 1) {
      const a = facadePoint(f, u0 + D.strip.endInset, sy, off + 0.01);
      const b = facadePoint(f, u1 - D.strip.endInset, sy, off + 0.01);
      const length = f.axis === "z" ? Math.abs(b.x - a.x) : Math.abs(b.z - a.z);
      const strip = new THREE.PlaneGeometry(length, D.strip.height);
      // Plane faces +Z by default: turn it to the facade normal
      if (f.axis === "x") strip.rotateY(f.normalSign > 0 ? Math.PI / 2 : -Math.PI / 2);
      else if (f.normalSign < 0) strip.rotateY(Math.PI);
      strip.translate((a.x + b.x) / 2, sy, (a.z + b.z) / 2);
      strips.push(strip);
    }
  }

  // Pyramid ribs, from base to top along each face
  for (const p of PYRAMIDS) {
    const [cx, cz] = p.center;
    const faces: { n: THREE.Vector3; at: (t: number, half: number, y: number, out: number) => THREE.Vector3 }[] = [
      { n: new THREE.Vector3(0, 0, 1), at: (t, h, y, o) => new THREE.Vector3(cx + t * h, y, cz + h + o) },
      { n: new THREE.Vector3(0, 0, -1), at: (t, h, y, o) => new THREE.Vector3(cx + t * h, y, cz - h - o) },
      { n: new THREE.Vector3(1, 0, 0), at: (t, h, y, o) => new THREE.Vector3(cx + h + o, y, cz + t * h) },
      { n: new THREE.Vector3(-1, 0, 0), at: (t, h, y, o) => new THREE.Vector3(cx - h - o, y, cz + t * h) },
    ];
    const slope = (p.bottomHalf - p.topHalf) / (p.topY - p.bottomY);
    for (const face of faces) {
      const outward = face.n.clone().add(new THREE.Vector3(0, slope, 0)).normalize();
      for (const t of D.ribs.positions) {
        const a = face.at(t, p.bottomHalf, p.bottomY, D.ribs.offset);
        const b = face.at(t, p.topHalf, p.topY, D.ribs.offset);
        solids.push(beam(a, b, D.ribs.width, D.ribs.depth, outward));
      }
    }
  }

  // Needle spire above the atrium pyramid
  const { spireBase, spireHeight, spireRadius } = D.crown;
  const spire = new THREE.CylinderGeometry(spireRadius[0], spireRadius[1], spireHeight, 4);
  spire.rotateY(Math.PI / 4);
  spire.translate(0, spireBase + spireHeight / 2, 0);
  solids.push(spire);

  const mergedSolids = mergeGeometries(solids.map(toMergeable), false);
  const solidEdges = new THREE.EdgesGeometry(mergedSolids, 20);
  solids.forEach((g) => g.dispose());
  const groovesGeometry = new THREE.BufferGeometry();
  groovesGeometry.setAttribute("position", new THREE.Float32BufferAttribute(grooves, 3));
  const mergedStrips = mergeGeometries(strips.map(toMergeable), false);
  strips.forEach((g) => g.dispose());
  if (!mergedSolids || !mergedStrips) throw new Error("Failed to merge museum details.");
  return { solids: mergedSolids, solidEdges, grooves: groovesGeometry, strips: mergedStrips };
}

/** Floating rings and beacon above the spire */
function Crown({ theme }: { theme: NeonThemeMaterials }) {
  const ringRefs = useRef<(THREE.Group | null)[]>([]);
  const built = useMemo(() => {
    const rings = MUSEUM_DETAILS.crown.rings.map((ring) => {
      // Few segments on purpose: polygonal rings
      const g = new THREE.TorusGeometry(ring.radius, ring.tube, 4, 8);
      g.rotateX(Math.PI / 2);
      return { geometry: g, edges: new THREE.EdgesGeometry(g, 20) };
    });
    const beacon = new THREE.OctahedronGeometry(MUSEUM_DETAILS.crown.beaconSize);
    const beaconMaterial = new THREE.MeshBasicMaterial({ toneMapped: false });
    return { rings, beacon, beaconMaterial };
  }, []);

  useEffect(
    () => () => {
      built.rings.forEach((r) => {
        r.geometry.dispose();
        r.edges.dispose();
      });
      built.beacon.dispose();
      built.beaconMaterial.dispose();
    },
    [built]
  );

  useFrame(({ clock }, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);
    MUSEUM_DETAILS.crown.rings.forEach((ring, i) => {
      const g = ringRefs.current[i];
      if (g) g.rotation.y += ring.speed * delta;
    });
    // Steady beacon with the same slow breathing as the neons
    const pulse = 1 + Math.sin((clock.getElapsedTime() * Math.PI * 2) / BREATHING_PERIOD_S) * 0.15;
    built.beaconMaterial.color.copy(theme.currentColor).multiplyScalar(2 * pulse);
  });

  const { spireBase, spireHeight, beaconSize } = MUSEUM_DETAILS.crown;
  return (
    <group>
      {MUSEUM_DETAILS.crown.rings.map((ring, i) => (
        <group key={i} position={[0, ring.y, 0]} rotation={[ring.tilt, 0, ring.tilt]}>
          <group
            ref={(g) => {
              ringRefs.current[i] = g;
            }}
          >
            <mesh geometry={built.rings[i].geometry} material={theme.matteBlack} />
            <lineSegments geometry={built.rings[i].edges} material={theme.primaryEdge} />
          </group>
        </group>
      ))}
      <mesh
        geometry={built.beacon}
        material={built.beaconMaterial}
        position={[0, spireBase + spireHeight + beaconSize * 1.4, 0]}
      />
    </group>
  );
}

/** Futuristic exterior detailing layered on the museum structure */
export function MuseumDetails({ theme }: { theme: NeonThemeMaterials }) {
  const built = useMemo(buildDetails, []);
  const stripMaterial = useMemo(() => new THREE.MeshBasicMaterial({ toneMapped: false }), []);

  useEffect(
    () => () => {
      Object.values(built).forEach((g) => g.dispose());
      stripMaterial.dispose();
    },
    [built, stripMaterial]
  );

  useFrame(({ clock }) => {
    const { glow, breathing } = MUSEUM_DETAILS.strip;
    const pulse = glow + Math.sin((clock.getElapsedTime() * Math.PI * 2) / BREATHING_PERIOD_S) * breathing;
    stripMaterial.color.copy(theme.currentColor).multiplyScalar(pulse);
  });

  return (
    <group name="future-museum-details" userData={{ skipRaycast: true }}>
      <mesh geometry={built.solids} material={theme.matteBlack} />
      <lineSegments geometry={built.solidEdges} material={theme.primaryEdge} />
      {/* Panel seams stay dim so the silhouette edges keep the strongest neon */}
      <lineSegments geometry={built.grooves} material={theme.gridEdge} />
      <mesh geometry={built.strips} material={stripMaterial} />
      <Crown theme={theme} />
    </group>
  );
}
