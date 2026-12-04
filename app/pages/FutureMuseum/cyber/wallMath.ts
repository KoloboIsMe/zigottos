import * as THREE from "three";

export type WallAxis = "x" | "z";

interface WallFrame {
  axis: WallAxis;
  plane: number;
  normal: 1 | -1;
}

/** World point at abscissa u along the wall, height y, `out` meters in front of it */
export function wallPoint(w: WallFrame, u: number, y: number, out: number): THREE.Vector3 {
  const n = w.plane + w.normal * out;
  return w.axis === "z" ? new THREE.Vector3(u, y, n) : new THREE.Vector3(n, y, u);
}

/** Y rotation turning a local +Z-facing item towards the wall normal */
export function wallRotationY(w: WallFrame): number {
  if (w.axis === "z") return w.normal > 0 ? 0 : Math.PI;
  return w.normal > 0 ? Math.PI / 2 : -Math.PI / 2;
}

/** Matrix placing local geometry (x along the wall, y up, z out of the wall) at (u, y, out) */
export function wallMatrix(w: WallFrame, u: number, y: number, out: number): THREE.Matrix4 {
  const m = new THREE.Matrix4().makeRotationY(wallRotationY(w));
  m.setPosition(wallPoint(w, u, y, out));
  return m;
}

/** Parts of [u0, u1] not cut by openings that reach into the band [y0, y1] */
export function freeSpans(
  u: readonly [number, number],
  openings: readonly { u: readonly [number, number]; top: number }[] | undefined,
  y0: number,
  margin: number
): [number, number][] {
  let spans: [number, number][] = [[u[0], u[1]]];
  for (const o of openings ?? []) {
    if (y0 >= o.top) continue;
    const cut0 = o.u[0] - margin;
    const cut1 = o.u[1] + margin;
    spans = spans.flatMap(([a, b]): [number, number][] => {
      if (cut1 <= a || cut0 >= b) return [[a, b]];
      const parts: [number, number][] = [];
      if (cut0 > a) parts.push([a, cut0]);
      if (cut1 < b) parts.push([cut1, b]);
      return parts;
    });
  }
  return spans.filter(([a, b]) => b - a > 0.3);
}

/** Small deterministic PRNG (layouts stay identical on every load) */
export function mulberry32(seed: number): () => number {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Non-indexed, position (+ normal, + optional uv) only, so mergeGeometries always works */
export function mergeable(geometry: THREE.BufferGeometry, keepUv = false): THREE.BufferGeometry {
  const g = geometry.index ? geometry.toNonIndexed() : geometry;
  if (!keepUv && g.getAttribute("uv")) g.deleteAttribute("uv");
  if (!g.getAttribute("normal")) g.computeVertexNormals();
  return g;
}
