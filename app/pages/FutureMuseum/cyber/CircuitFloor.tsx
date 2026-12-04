import { useEffect, useMemo } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { MUSEUM_PEDESTALS } from "../Pedestals";
import { CIRCUIT, CYBER, PEDESTAL_KEEPOUT, ROOM_FLOORS, type RoomFloor } from "./cyberLayout";
import { mulberry32 } from "./wallMath";

const DIRECTIONS: [number, number][] = [
  [1, 0],
  [Math.SQRT1_2, Math.SQRT1_2],
  [0, 1],
  [-Math.SQRT1_2, Math.SQRT1_2],
  [-1, 0],
  [-Math.SQRT1_2, -Math.SQRT1_2],
  [0, -1],
  [Math.SQRT1_2, -Math.SQRT1_2],
];

const nearPedestal = (x: number, z: number) =>
  MUSEUM_PEDESTALS.some(({ position: [px, , pz] }) => Math.hypot(x - px, z - pz) < PEDESTAL_KEEPOUT);

/** Random-walk PCB traces inside a room: straight runs with 45° / 90° turns */
function traceRoom(room: RoomFloor, random: () => number): [number, number][][] {
  const inside = (x: number, z: number) =>
    x > room.x[0] && x < room.x[1] && z > room.z[0] && z < room.z[1] && !nearPedestal(x, z);
  const traces: [number, number][][] = [];
  let attempts = 0;
  while (traces.length < room.traces && attempts < room.traces * 20) {
    attempts++;
    const start: [number, number] = [
      room.x[0] + random() * (room.x[1] - room.x[0]),
      room.z[0] + random() * (room.z[1] - room.z[0]),
    ];
    if (!inside(...start)) continue;
    // Start axis-aligned, like real board traces
    let dir = Math.floor(random() * 4) * 2;
    const points: [number, number][] = [start];
    const steps = CIRCUIT.steps[0] + Math.floor(random() * (CIRCUIT.steps[1] - CIRCUIT.steps[0] + 1));
    for (let s = 0; s < steps; s++) {
      const len = CIRCUIT.segment[0] + random() * (CIRCUIT.segment[1] - CIRCUIT.segment[0]);
      const [dx, dz] = DIRECTIONS[dir];
      const [lx, lz] = points[points.length - 1];
      const next: [number, number] = [lx + dx * len, lz + dz * len];
      if (!inside(...next)) break;
      points.push(next);
      // Turn by ±45° (never U-turn)
      const turn = random();
      if (turn < 0.35) dir = (dir + 1) % 8;
      else if (turn < 0.7) dir = (dir + 7) % 8;
    }
    if (points.length >= 3) traces.push(points);
  }
  return traces;
}

const VERTEX = /* glsl */ `
attribute float aDist;
attribute float aSeed;
varying float vDist;
varying float vSeed;
void main() {
  vDist = aDist;
  vSeed = aSeed;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;

const FRAGMENT = /* glsl */ `
uniform vec3 uColor;
uniform float uTime;
uniform float uSpacing;
uniform float uSpeed;
uniform float uWidth;
varying float vDist;
varying float vSeed;
void main() {
  // Distance behind the travelling pulse front; a soft tail, no on/off flashing
  float d = mod(uTime * uSpeed - vDist + vSeed * uSpacing, uSpacing);
  float pulse = exp(-d / uWidth) * step(0.0, d);
  gl_FragColor = vec4(uColor * (0.28 + 1.3 * pulse), 1.0);
}`;

/** Glowing circuit-board traces in every room, with slow light pulses running along them */
export function CircuitFloor() {
  const built = useMemo(() => {
    const random = mulberry32(CIRCUIT.seed);
    const positions: number[] = [];
    const dists: number[] = [];
    const seeds: number[] = [];
    const pads: number[] = [];
    const y = CIRCUIT.y;
    const hw = CIRCUIT.width / 2;
    for (const room of ROOM_FLOORS) {
      for (const trace of traceRoom(room, random)) {
        const seed = random();
        let dist = 0;
        for (let i = 0; i < trace.length - 1; i++) {
          const [ax, az] = trace[i];
          const [bx, bz] = trace[i + 1];
          const len = Math.hypot(bx - ax, bz - az);
          const nx = (-(bz - az) / len) * hw;
          const nz = ((bx - ax) / len) * hw;
          // Quad slightly longer than the segment so joints have no gaps
          const ex = ((bx - ax) / len) * hw;
          const ez = ((bz - az) / len) * hw;
          const quad = [
            [ax - ex + nx, az - ez + nz, dist],
            [ax - ex - nx, az - ez - nz, dist],
            [bx + ex - nx, bz + ez - nz, dist + len],
            [bx + ex + nx, bz + ez + nz, dist + len],
          ];
          for (const k of [0, 1, 2, 0, 2, 3]) {
            positions.push(quad[k][0], y, quad[k][1]);
            dists.push(quad[k][2]);
            seeds.push(seed);
          }
          dist += len;
        }
        // Square pads at both ends
        for (const [px, pz] of [trace[0], trace[trace.length - 1]]) {
          const s = CIRCUIT.padSize;
          pads.push(px - s, y + 0.002, pz - s, px + s, y + 0.002, pz - s, px + s, y + 0.002, pz + s);
          pads.push(px - s, y + 0.002, pz - s, px + s, y + 0.002, pz + s, px - s, y + 0.002, pz + s);
        }
      }
    }
    const traces = new THREE.BufferGeometry();
    traces.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
    traces.setAttribute("aDist", new THREE.Float32BufferAttribute(dists, 1));
    traces.setAttribute("aSeed", new THREE.Float32BufferAttribute(seeds, 1));
    traces.computeBoundingSphere();
    const padGeometry = new THREE.BufferGeometry();
    padGeometry.setAttribute("position", new THREE.Float32BufferAttribute(pads, 3));
    padGeometry.computeBoundingSphere();
    const traceMaterial = new THREE.ShaderMaterial({
      vertexShader: VERTEX,
      fragmentShader: FRAGMENT,
      side: THREE.DoubleSide,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      uniforms: {
        uColor: { value: new THREE.Color(CYBER.cyan) },
        uTime: { value: 0 },
        uSpacing: { value: CIRCUIT.pulseSpacing },
        uSpeed: { value: CIRCUIT.pulseSpeed },
        uWidth: { value: CIRCUIT.pulseWidth },
      },
    });
    const padMaterial = new THREE.MeshBasicMaterial({
      color: new THREE.Color(CYBER.magenta).multiplyScalar(0.7),
      side: THREE.DoubleSide,
      polygonOffset: true,
      polygonOffsetFactor: -3,
    });
    return { traces, padGeometry, traceMaterial, padMaterial };
  }, []);

  useEffect(() => () => Object.values(built).forEach((item) => item.dispose()), [built]);

  useFrame(({ clock }) => {
    built.traceMaterial.uniforms.uTime.value = clock.getElapsedTime();
  });

  return (
    <group>
      <mesh geometry={built.traces} material={built.traceMaterial} />
      <mesh geometry={built.padGeometry} material={built.padMaterial} />
    </group>
  );
}
