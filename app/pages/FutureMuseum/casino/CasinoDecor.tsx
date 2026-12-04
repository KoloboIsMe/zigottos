import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import type { NeonThemeMaterials } from "../neonTheme";
import type { AABB } from "../types";
import { CASINO, casinoPos } from "./casinoConstants";

/** Small deterministic PRNG so the rock keeps the same shape on every load */
function mulberry32(seed: number) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const OBELISK_CORNERS: [number, number][] = [
  [-1, -1],
  [1, -1],
  [-1, 1],
  [1, 1],
];

/** Obelisks and arch pillars must block the player */
export const CASINO_DECOR_COLLIDERS: AABB[] = (() => {
  const { inset, baseRadius, height } = CASINO.obelisks;
  const { radius, pillarSize, pillarHeight } = CASINO.arch;
  const [px, , pz] = CASINO.returnPortal.position;
  const boxes: AABB[] = OBELISK_CORNERS.map(([sx, sz]) => {
    const [x, , z] = casinoPos(sx * inset, 0, sz * inset);
    return { minX: x - baseRadius, maxX: x + baseRadius, minY: 0, maxY: height, minZ: z - baseRadius, maxZ: z + baseRadius };
  });
  for (const side of [-1, 1]) {
    const [x, , z] = casinoPos(px + side * radius, 0, pz);
    const h = pillarSize / 2;
    boxes.push({ minX: x - h, maxX: x + h, minY: 0, maxY: pillarHeight, minZ: z - h, maxZ: z + h });
  }
  return boxes;
})();

/** Faceted inverted cone under the platform: the casino floats on a low-poly rock */
function LowPolyUnderside({ theme }: { theme: NeonThemeMaterials }) {
  const built = useMemo(() => {
    const { radius, depth, radialSegments, heightSegments, jitter, seed, shades } = CASINO.underside;
    const random = mulberry32(seed);
    const cone = new THREE.ConeGeometry(radius, depth, radialSegments, heightSegments);
    cone.rotateX(Math.PI); // tip down
    cone.rotateY(Math.PI / radialSegments);
    // Top of the rock sits right under the platform slab
    cone.translate(0, -CASINO.platform.thickness - depth / 2, 0);

    // Jitter shared vertices (by position) so the surface stays closed; keep the top ring flat
    const pos = cone.attributes.position as THREE.BufferAttribute;
    const topY = -CASINO.platform.thickness;
    const offsets = new Map<string, THREE.Vector3>();
    for (let i = 0; i < pos.count; i++) {
      const v = new THREE.Vector3().fromBufferAttribute(pos, i);
      const key = `${v.x.toFixed(3)},${v.y.toFixed(3)},${v.z.toFixed(3)}`;
      let offset = offsets.get(key);
      if (!offset) {
        const isTop = Math.abs(v.y - topY) < 1e-3;
        offset = isTop
          ? new THREE.Vector3()
          : new THREE.Vector3((random() - 0.5) * jitter, (random() - 0.5) * jitter, (random() - 0.5) * jitter);
        offsets.set(key, offset);
      }
      pos.setXYZ(i, v.x + offset.x, v.y + offset.y, v.z + offset.z);
    }

    // One flat shade per triangle: facets read without any light
    const rock = cone.toNonIndexed();
    cone.dispose();
    const colors = new Float32Array(rock.attributes.position.count * 3);
    const palette = shades.map((c) => new THREE.Color(c));
    for (let tri = 0; tri < colors.length / 9; tri++) {
      const c = palette[Math.floor(random() * palette.length)];
      for (let k = 0; k < 3; k++) colors.set([c.r, c.g, c.b], tri * 9 + k * 3);
    }
    rock.setAttribute("color", new THREE.BufferAttribute(colors, 3));
    const edges = new THREE.EdgesGeometry(rock, 1);
    const material = new THREE.MeshBasicMaterial({ vertexColors: true });
    return { rock, edges, material };
  }, []);

  useEffect(() => () => Object.values(built).forEach((item) => item.dispose()), [built]);

  return (
    <group position={casinoPos(0, 0, 0)}>
      <mesh geometry={built.rock} material={built.material} raycast={() => null} />
      {/* Dimmer grid neon on the facets keeps the bright neon for the gameplay elements */}
      <lineSegments geometry={built.edges} material={theme.gridEdge} raycast={() => null} />
    </group>
  );
}

/** Four tapered prisms at the corners, each topped by a slowly turning octahedron */
function Obelisks({ theme }: { theme: NeonThemeMaterials }) {
  const capsRef = useRef<(THREE.Group | null)[]>([]);
  const built = useMemo(() => {
    const { height, baseRadius, topRadius, capSize } = CASINO.obelisks;
    const shaft = new THREE.CylinderGeometry(topRadius, baseRadius, height, 4);
    shaft.rotateY(Math.PI / 4);
    shaft.translate(0, height / 2, 0);
    const shaftEdges = new THREE.EdgesGeometry(shaft);
    const cap = new THREE.OctahedronGeometry(capSize);
    const capEdges = new THREE.EdgesGeometry(cap);
    const material = new THREE.MeshBasicMaterial({ color: CASINO.platform.color });
    return { shaft, shaftEdges, cap, capEdges, material };
  }, []);

  useEffect(() => () => Object.values(built).forEach((item) => item.dispose()), [built]);

  useFrame((_, rawDelta) => {
    const step = Math.min(rawDelta, 0.05) * CASINO.obelisks.capSpinSpeed;
    capsRef.current.forEach((cap) => {
      if (cap) cap.rotation.y += step;
    });
  });

  const { inset, height, capGap } = CASINO.obelisks;
  return (
    <group>
      {OBELISK_CORNERS.map(([sx, sz], i) => (
        <group key={i} position={casinoPos(sx * inset, 0, sz * inset)}>
          <mesh geometry={built.shaft} material={built.material} />
          <lineSegments geometry={built.shaftEdges} material={theme.primaryEdge} />
          <group
            ref={(g) => {
              capsRef.current[i] = g;
            }}
            position={[0, height + capGap, 0]}
          >
            <mesh geometry={built.cap} material={built.material} />
            <lineSegments geometry={built.capEdges} material={theme.primaryEdge} />
          </group>
        </group>
      ))}
    </group>
  );
}

/** Faceted half-torus on two square pillars around the return portal */
function PortalArch({ theme }: { theme: NeonThemeMaterials }) {
  const built = useMemo(() => {
    const { radius, tube, pillarHeight, pillarSize } = CASINO.arch;
    // Few segments on purpose: the arch reads as polygons, not as a smooth curve
    const arc = new THREE.TorusGeometry(radius, tube, 4, 8, Math.PI);
    arc.translate(0, pillarHeight, 0);
    const arcEdges = new THREE.EdgesGeometry(arc, 20);
    const pillar = new THREE.BoxGeometry(pillarSize, pillarHeight, pillarSize);
    pillar.translate(0, pillarHeight / 2, 0);
    const pillarEdges = new THREE.EdgesGeometry(pillar);
    const material = new THREE.MeshBasicMaterial({ color: CASINO.platform.color });
    return { arc, arcEdges, pillar, pillarEdges, material };
  }, []);

  useEffect(() => () => Object.values(built).forEach((item) => item.dispose()), [built]);

  const { radius } = CASINO.arch;
  return (
    <group position={casinoPos(...CASINO.returnPortal.position)} rotation={[0, CASINO.returnPortal.rotationY, 0]}>
      <mesh geometry={built.arc} material={built.material} />
      <lineSegments geometry={built.arcEdges} material={theme.primaryEdge} />
      {[-1, 1].map((side) => (
        <group key={side} position={[side * radius, 0, 0]}>
          <mesh geometry={built.pillar} material={built.material} />
          <lineSegments geometry={built.pillarEdges} material={theme.primaryEdge} />
        </group>
      ))}
    </group>
  );
}

/** Neon geometric decor of the sky casino (unlit: no lighting cost) */
export function CasinoDecor({ theme }: { theme: NeonThemeMaterials }) {
  return (
    <group name="casino-decor">
      <LowPolyUnderside theme={theme} />
      <Obelisks theme={theme} />
      <PortalArch theme={theme} />
    </group>
  );
}
