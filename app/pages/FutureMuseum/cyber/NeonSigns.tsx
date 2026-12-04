import { useEffect, useMemo } from "react";
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { NEON_INTENSITY } from "../constants";
import { CYBER, type NeonSignSpec, type SignShape } from "./cyberLayout";
import { mergeable, wallMatrix } from "./wallMath";

type Polyline = { points: [number, number][]; closed: boolean };

const circle = (cx: number, cy: number, rx: number, ry: number, n = 32, tilt = 0): Polyline => ({
  points: Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2;
    const x = Math.cos(a) * rx;
    const y = Math.sin(a) * ry;
    return [cx + x * Math.cos(tilt) - y * Math.sin(tilt), cy + x * Math.sin(tilt) + y * Math.cos(tilt)];
  }),
  closed: true,
});

/** Abstract sign shapes in a unit square centered on 0 (no text) */
const SHAPES: Record<SignShape, Polyline[]> = {
  triangleEye: [
    { points: [[-0.5, -0.38], [0.5, -0.38], [0, 0.48]], closed: true },
    circle(0, -0.04, 0.17, 0.11),
    circle(0, -0.04, 0.05, 0.05, 12),
  ],
  hexagon: [
    { points: Array.from({ length: 6 }, (_, i) => [Math.cos((i / 6) * Math.PI * 2 + Math.PI / 6) * 0.5, Math.sin((i / 6) * Math.PI * 2 + Math.PI / 6) * 0.5] as [number, number]), closed: true },
    { points: Array.from({ length: 6 }, (_, i) => [Math.cos((i / 6) * Math.PI * 2 + Math.PI / 6) * 0.3, Math.sin((i / 6) * Math.PI * 2 + Math.PI / 6) * 0.3] as [number, number]), closed: true },
  ],
  wave: [
    { points: [[-0.6, 0], [-0.45, 0.28], [-0.3, -0.28], [-0.15, 0.28], [0, -0.28], [0.15, 0.28], [0.3, -0.28], [0.45, 0.28], [0.6, 0]], closed: false },
  ],
  chevrons: [-0.35, 0, 0.35].map((x) => ({
    points: [[x - 0.12, 0.32], [x + 0.12, 0], [x - 0.12, -0.32]] as [number, number][],
    closed: false,
  })),
  orbit: [circle(0, 0, 0.26, 0.26), circle(0, 0, 0.52, 0.16, 40, 0.35)],
};

function tubeFor(line: Polyline, size: number): THREE.TubeGeometry {
  const pts = line.points.map(([x, y]) => new THREE.Vector3(x * size, y * size, 0));
  const path = new THREE.CurvePath<THREE.Vector3>();
  const all = line.closed ? [...pts, pts[0]] : pts;
  for (let i = 0; i < all.length - 1; i++) path.add(new THREE.LineCurve3(all[i], all[i + 1]));
  return new THREE.TubeGeometry(path, all.length * 6, 0.035 * Math.max(1, size / 1.6), 6, false);
}

/** Abstract neon tube signs (true neon: x NEON_INTENSITY, bloom on) merged per color */
export function NeonSigns({ signs }: { signs: readonly NeonSignSpec[] }) {
  const built = useMemo(() => {
    const byColor = new Map<string, THREE.BufferGeometry[]>();
    for (const sign of signs) {
      const m = wallMatrix(sign, sign.u, sign.y, 0.2);
      for (const line of SHAPES[sign.shape]) {
        const g = tubeFor(line, sign.size);
        g.applyMatrix4(m);
        const list = byColor.get(sign.color) ?? [];
        list.push(g);
        byColor.set(sign.color, list);
      }
    }
    return [...byColor.entries()].map(([color, list]) => {
      const geometry = mergeGeometries(list.map((g) => mergeable(g)), false);
      list.forEach((g) => g.dispose());
      const material = new THREE.MeshBasicMaterial({
        color: new THREE.Color(CYBER[color as keyof typeof CYBER] as string).multiplyScalar(NEON_INTENSITY),
        toneMapped: false,
      });
      return { geometry, material };
    });
  }, [signs]);

  useEffect(
    () => () =>
      built.forEach(({ geometry, material }) => {
        geometry?.dispose();
        material.dispose();
      }),
    [built]
  );

  return (
    <group>
      {built.map(({ geometry, material }, i) => geometry && <mesh key={i} geometry={geometry} material={material} />)}
    </group>
  );
}
