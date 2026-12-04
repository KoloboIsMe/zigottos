import { useEffect, useMemo } from "react";
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import type { NeonThemeMaterials } from "../neonTheme";
import { CircuitFloor } from "./CircuitFloor";
import {
  CYBER,
  EXTERIOR_CABLES,
  EXTERIOR_SCREENS,
  EXTERIOR_STRIPE_WALLS,
  HOLO_SCREENS,
  INTERIOR_WALLS,
  NEON_SIGNS,
} from "./cyberLayout";
import { HoloScreens } from "./HoloScreens";
import { NeonSigns } from "./NeonSigns";
import { WallDecor } from "./WallDecor";
import { mergeable } from "./wallMath";

/** Sagging power cables on the entrance facade: dark cables, every other one glowing */
function Cables() {
  const built = useMemo(() => {
    const dark: THREE.BufferGeometry[] = [];
    const lit: THREE.BufferGeometry[] = [];
    EXTERIOR_CABLES.forEach(({ from, to, sag }, i) => {
      const a = new THREE.Vector3(...from);
      const b = new THREE.Vector3(...to);
      const points = Array.from({ length: 17 }, (_, k) => {
        const t = k / 16;
        return a.clone().lerp(b, t).add(new THREE.Vector3(0, -4 * sag * t * (1 - t), 0));
      });
      const curve = new THREE.CatmullRomCurve3(points);
      (i % 2 === 0 ? lit : dark).push(new THREE.TubeGeometry(curve, 32, i % 2 === 0 ? 0.035 : 0.06, 6, false));
    });
    const mergeList = (list: THREE.BufferGeometry[]) => {
      const g = mergeGeometries(list.map((x) => mergeable(x)), false);
      list.forEach((x) => x.dispose());
      return g;
    };
    return {
      dark: mergeList(dark),
      lit: mergeList(lit),
      darkMaterial: new THREE.MeshBasicMaterial({ color: CYBER.metal }),
      litMaterial: new THREE.MeshBasicMaterial({
        color: new THREE.Color(CYBER.magenta).multiplyScalar(CYBER.conduitGlow),
        toneMapped: false,
      }),
    };
  }, []);
  useEffect(() => () => Object.values(built).forEach((item) => item?.dispose()), [built]);
  return (
    <group>
      {built.dark && <mesh geometry={built.dark} material={built.darkMaterial} />}
      {built.lit && <mesh geometry={built.lit} material={built.litMaterial} />}
    </group>
  );
}

/**
 * Cyberpunk layer of the museum: circuit floors, tech walls, holographic screens and neon
 * signs inside; stripes, screens and cables outside. Nothing is interactive (no raycast).
 */
export function CyberDecor({ theme }: { theme: NeonThemeMaterials }) {
  return (
    <group name="cyberpunk-decor" userData={{ skipRaycast: true }}>
      <CircuitFloor />
      <WallDecor theme={theme} walls={INTERIOR_WALLS} />
      <HoloScreens screens={HOLO_SCREENS} />
      <NeonSigns signs={NEON_SIGNS} />
      <WallDecor theme={theme} walls={EXTERIOR_STRIPE_WALLS} stripesOnly />
      <HoloScreens screens={EXTERIOR_SCREENS} />
      <Cables />
    </group>
  );
}
