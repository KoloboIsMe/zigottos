import * as THREE from "three";
import type { AABB } from "../types";
import { ROUTE, TRAIN } from "./stationConstants";

const P = (x: number, z: number) => new THREE.Vector3(x, 0, z);

/**
 * The guideway centerline, a closed loop (XZ, y = 0; the height comes from trackHeight).
 * Arc length 0 is the middle of the platform; the trains run towards +s (east first).
 * Arc-length parameterized through CurvePath.getPointAt.
 */
export function createRouteCurve(): THREE.CurvePath<THREE.Vector3> {
  const { minX, maxX, minZ, maxZ, cornerRadius: r } = ROUTE;
  const path = new THREE.CurvePath<THREE.Vector3>();
  const line = (a: THREE.Vector3, b: THREE.Vector3) => path.add(new THREE.LineCurve3(a, b));
  const corner = (a: THREE.Vector3, c: THREE.Vector3, b: THREE.Vector3) =>
    path.add(new THREE.QuadraticBezierCurve3(a, c, b));
  line(P(0, maxZ), P(maxX - r, maxZ));
  corner(P(maxX - r, maxZ), P(maxX, maxZ), P(maxX, maxZ - r));
  line(P(maxX, maxZ - r), P(maxX, minZ + r));
  corner(P(maxX, minZ + r), P(maxX, minZ), P(maxX - r, minZ));
  line(P(maxX - r, minZ), P(minX + r, minZ));
  corner(P(minX + r, minZ), P(minX, minZ), P(minX, minZ + r));
  line(P(minX, minZ + r), P(minX, maxZ - r));
  corner(P(minX, maxZ - r), P(minX, maxZ), P(minX + r, maxZ));
  line(P(minX + r, maxZ), P(0, maxZ));
  return path;
}

export const ROUTE_CURVE = createRouteCurve();
export const ROUTE_LENGTH = ROUTE_CURVE.getLength();

/** Wraps any arc length onto the loop [0, ROUTE_LENGTH) */
export const wrapArc = (s: number) => ((s % ROUTE_LENGTH) + ROUTE_LENGTH) % ROUTE_LENGTH;

/** Point and horizontal tangent at arc length s (any value: the loop wraps) */
export function routeSample(s: number, point: THREE.Vector3, tangent?: THREE.Vector3) {
  const u = wrapArc(s) / ROUTE_LENGTH;
  ROUTE_CURVE.getPointAt(u, point);
  if (tangent) ROUTE_CURVE.getTangentAt(u, tangent);
}

/** Height of the guideway bottom: on the ground along the station, on the viaduct elsewhere */
export function trackHeight(s: number): number {
  const a = wrapArc(s);
  const d = Math.min(a, ROUTE_LENGTH - a); // distance from the platform center
  return ROUTE.elevation * THREE.MathUtils.smoothstep(d, ROUTE.flatHalfLength, ROUTE.flatHalfLength + ROUTE.rampLength);
}

/** dHeight / dArcLength, to tilt the cars on the ramps */
export function trackSlope(s: number): number {
  return (trackHeight(s + 0.5) - trackHeight(s - 0.5)) / 1;
}

/** Arc lengths of the viaduct pillars (only where the track is off the ground) */
export const PILLAR_ARCS: number[] = (() => {
  const arcs: number[] = [];
  for (let s = ROUTE.pillarSpacing / 2; s < ROUTE_LENGTH; s += ROUTE.pillarSpacing) {
    if (trackHeight(s) > 1) arcs.push(s);
  }
  return arcs;
})();

/** Ground-level player clearance under the viaduct (player is 1.85 m tall) */
const WALK_UNDER = 2.2;

/**
 * Overlapping boxes along the low part of the route so the player can never stand on the
 * guideway, and one box per pillar. Where the viaduct is high enough, the player walks under.
 */
export const ROUTE_COLLIDERS: AABB[] = (() => {
  const boxes: AABB[] = [];
  const h = ROUTE.colliderHalfWidth;
  const count = Math.ceil(ROUTE_LENGTH / ROUTE.colliderStep);
  const p = new THREE.Vector3();
  for (let i = 0; i < count; i++) {
    const s = (i / count) * ROUTE_LENGTH;
    const y = trackHeight(s);
    if (y > WALK_UNDER) continue;
    routeSample(s, p);
    boxes.push({ minX: p.x - h, maxX: p.x + h, minY: y < 0.2 ? 0 : y, maxY: y + 4, minZ: p.z - h, maxZ: p.z + h });
  }
  const w = ROUTE.pillarWidth / 2 + 0.05;
  for (const s of PILLAR_ARCS) {
    routeSample(s, p);
    boxes.push({ minX: p.x - w, maxX: p.x + w, minY: 0, maxY: trackHeight(s), minZ: p.z - w, maxZ: p.z + w });
  }
  return boxes;
})();

// - Timetable -
// Every train follows the same periodic profile, shifted in time: stop at the station, accelerate,
// cruise, brake back into the station after exactly one lap. Evenly shifted, they never catch up.

export const CAR_PITCH = TRAIN.carLength + TRAIN.carGap;
/** From nose tip to tail tip */
export const TRAIN_LENGTH = TRAIN.carCount * CAR_PITCH - TRAIN.carGap + 2 * TRAIN.noseLength;
/** Head arc length when a train stands centered on the platform */
export const STATION_HEAD = TRAIN_LENGTH / 2;

const ACCEL_TIME = TRAIN.cruiseSpeed / TRAIN.acceleration;
const ACCEL_DIST = (TRAIN.cruiseSpeed * ACCEL_TIME) / 2;
const CRUISE_DIST = ROUTE_LENGTH - 2 * ACCEL_DIST;
const CRUISE_TIME = CRUISE_DIST / TRAIN.cruiseSpeed;
/** Duration of one lap, station stop included */
export const LOOP_PERIOD_S = TRAIN.dwellS + 2 * ACCEL_TIME + CRUISE_TIME;

/** Where a train is at loop time tau (seconds since it arrived at the station) */
export function trainAt(tau: number): { head: number; dockedFor: number } {
  const t = ((tau % LOOP_PERIOD_S) + LOOP_PERIOD_S) % LOOP_PERIOD_S;
  if (t < TRAIN.dwellS) return { head: STATION_HEAD, dockedFor: TRAIN.dwellS - t };
  const u = t - TRAIN.dwellS;
  const a = TRAIN.acceleration;
  const v = TRAIN.cruiseSpeed;
  let d: number;
  if (u < ACCEL_TIME) d = 0.5 * a * u * u;
  else if (u < ACCEL_TIME + CRUISE_TIME) d = ACCEL_DIST + v * (u - ACCEL_TIME);
  else {
    const w = u - ACCEL_TIME - CRUISE_TIME;
    d = ACCEL_DIST + CRUISE_DIST + v * w - 0.5 * a * w * w;
  }
  return { head: STATION_HEAD + d, dockedFor: 0 };
}

/** Loop time of train i at clock time t: train i is i/count of a period ahead of train 0 */
export const trainTau = (i: number, clock: number) => clock + (i * LOOP_PERIOD_S) / TRAIN.count;
