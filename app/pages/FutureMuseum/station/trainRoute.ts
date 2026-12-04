import * as THREE from "three";
import type { AABB } from "../types";
import { ROUTE } from "./stationConstants";

const v = (p: readonly [number, number, number]) => new THREE.Vector3(p[0], p[1], p[2]);

/** The guideway centerline (arc-length parameterized through CurvePath.getPointAt) */
export function createRouteCurve(): THREE.CurvePath<THREE.Vector3> {
  const path = new THREE.CurvePath<THREE.Vector3>();
  path.add(new THREE.LineCurve3(v(ROUTE.start), v(ROUTE.firstCornerIn)));
  path.add(
    new THREE.QuadraticBezierCurve3(
      v(ROUTE.firstCornerIn),
      new THREE.Vector3(ROUTE.northX, 0, ROUTE.trackZ),
      v(ROUTE.firstCornerOut)
    )
  );
  path.add(new THREE.LineCurve3(v(ROUTE.firstCornerOut), v(ROUTE.secondCornerIn)));
  path.add(
    new THREE.QuadraticBezierCurve3(
      v(ROUTE.secondCornerIn),
      new THREE.Vector3(ROUTE.northX, 0, ROUTE.secondCornerOut[2]),
      v(ROUTE.secondCornerOut)
    )
  );
  path.add(new THREE.LineCurve3(v(ROUTE.secondCornerOut), v(ROUTE.end)));
  return path;
}

export const ROUTE_CURVE = createRouteCurve();
export const ROUTE_LENGTH = ROUTE_CURVE.getLength();

/** Arc length at which a point of the first straight (along the platform) sits */
export function arcLengthAtTrackX(x: number): number {
  return x - ROUTE.start[0];
}

/** Overlapping boxes along the whole route so the player can never stand on the guideway */
export const ROUTE_COLLIDERS: AABB[] = (() => {
  const boxes: AABB[] = [];
  const h = ROUTE.colliderHalfWidth;
  const count = Math.ceil(ROUTE_LENGTH / ROUTE.colliderStep);
  const p = new THREE.Vector3();
  for (let i = 0; i <= count; i++) {
    ROUTE_CURVE.getPointAt(Math.min(1, i / count), p);
    boxes.push({ minX: p.x - h, maxX: p.x + h, minY: 0, maxY: 4, minZ: p.z - h, maxZ: p.z + h });
  }
  return boxes;
})();
