import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { BREATHING_PERIOD_S, NEON_INTENSITY } from "../constants";
import type { NeonThemeMaterials } from "../neonTheme";

/**
 * Android croupier built from primitives (about 1.9 m tall), standing behind the
 * blackjack table and facing +Z. Unlit dark surfaces with neon contours; the visor
 * glows with the museum's neon color and the head slowly follows the player.
 */

const EDGE_THRESHOLD_DEG = 28;
const HEAD_TRACK_LIMIT = 0.6;
const HEAD_TRACK_SPEED = 2.5;

const COLORS = {
  body: "#15151d",
  vest: "#2a0f1e",
  shirt: "#8d8d96",
} as const;

type Vec3 = [number, number, number];

interface Part {
  geometry: THREE.BufferGeometry;
  material: "body" | "vest" | "shirt" | "visor";
  /** Neon contour derived from the part's edges */
  outline: boolean;
}

/** Cylinder spanning two points (arms) */
function limb(from: Vec3, to: Vec3, radius: number): THREE.BufferGeometry {
  const a = new THREE.Vector3(...from);
  const b = new THREE.Vector3(...to);
  const dir = b.clone().sub(a);
  const geometry = new THREE.CylinderGeometry(radius, radius * 0.9, dir.length(), 16);
  geometry.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize()));
  const mid = a.add(b).multiplyScalar(0.5);
  geometry.translate(mid.x, mid.y, mid.z);
  return geometry;
}

function at(geometry: THREE.BufferGeometry, x: number, y: number, z: number): THREE.BufferGeometry {
  geometry.translate(x, y, z);
  return geometry;
}

function buildBody(): Part[] {
  const parts: Part[] = [
    { geometry: at(new THREE.CylinderGeometry(0.26, 0.3, 0.95, 24), 0, 0.475, 0), material: "body", outline: true },
    { geometry: at(new THREE.CylinderGeometry(0.36, 0.28, 0.7, 24), 0, 1.3, 0), material: "vest", outline: true },
    { geometry: at(new THREE.BoxGeometry(0.2, 0.46, 0.04), 0, 1.36, 0.31), material: "shirt", outline: false },
    { geometry: at(new THREE.BoxGeometry(0.2, 0.07, 0.05), 0, 1.6, 0.34), material: "body", outline: true },
    { geometry: at(new THREE.CylinderGeometry(0.08, 0.09, 0.14, 16), 0, 1.72, 0), material: "body", outline: false },
  ];
  for (const side of [-1, 1]) {
    const shoulder: Vec3 = [side * 0.42, 1.58, 0];
    const elbow: Vec3 = [side * 0.48, 1.22, 0.25];
    const hand: Vec3 = [side * 0.32, 1.02, 0.62];
    parts.push(
      { geometry: at(new THREE.SphereGeometry(0.11, 16, 12), ...shoulder), material: "vest", outline: false },
      { geometry: limb(shoulder, elbow, 0.075), material: "body", outline: true },
      { geometry: limb(elbow, hand, 0.065), material: "body", outline: true },
      { geometry: at(new THREE.SphereGeometry(0.07, 16, 12), ...hand), material: "shirt", outline: false }
    );
  }
  return parts;
}

/** Head parts, relative to the neck pivot */
function buildHead(): Part[] {
  return [
    { geometry: at(new THREE.SphereGeometry(0.21, 24, 16), 0, 0.2, 0), material: "body", outline: false },
    { geometry: at(new THREE.BoxGeometry(0.3, 0.07, 0.08), 0, 0.23, 0.17), material: "visor", outline: true },
  ];
}

interface CroupierProps {
  position: Vec3;
  theme: NeonThemeMaterials;
}

export function Croupier({ position, theme }: CroupierProps) {
  const headRef = useRef<THREE.Group>(null);
  const rootRef = useRef<THREE.Group>(null);

  const built = useMemo(() => {
    const materials = {
      body: new THREE.MeshBasicMaterial({ color: COLORS.body }),
      vest: new THREE.MeshBasicMaterial({ color: COLORS.vest }),
      shirt: new THREE.MeshBasicMaterial({ color: COLORS.shirt }),
      visor: new THREE.MeshBasicMaterial({ toneMapped: false }),
    };
    const withEdges = (parts: Part[]) =>
      parts.map((part) => ({
        ...part,
        edges: part.outline ? new THREE.EdgesGeometry(part.geometry, EDGE_THRESHOLD_DEG) : null,
      }));
    return { materials, body: withEdges(buildBody()), head: withEdges(buildHead()) };
  }, []);

  useEffect(() => {
    return () => {
      [...built.body, ...built.head].forEach((p) => {
        p.geometry.dispose();
        p.edges?.dispose();
      });
      Object.values(built.materials).forEach((m) => m.dispose());
    };
  }, [built]);

  const worldPos = useMemo(() => new THREE.Vector3(), []);

  useFrame(({ camera, clock }, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);
    const pulse = 1 + Math.sin((clock.getElapsedTime() * Math.PI * 2) / BREATHING_PERIOD_S) * 0.06;
    built.materials.visor.color.copy(theme.currentColor).multiplyScalar(NEON_INTENSITY * pulse);

    const head = headRef.current;
    const root = rootRef.current;
    if (!head || !root) return;
    root.getWorldPosition(worldPos);
    const targetYaw = THREE.MathUtils.clamp(
      Math.atan2(camera.position.x - worldPos.x, camera.position.z - worldPos.z),
      -HEAD_TRACK_LIMIT,
      HEAD_TRACK_LIMIT
    );
    head.rotation.y = THREE.MathUtils.lerp(head.rotation.y, targetYaw, 1 - Math.exp(-HEAD_TRACK_SPEED * delta));
  });

  const renderParts = (parts: typeof built.body) =>
    parts.map((part, i) => (
      <group key={i}>
        <mesh geometry={part.geometry} material={built.materials[part.material]} />
        {part.edges && <lineSegments geometry={part.edges} material={theme.primaryEdge} />}
      </group>
    ));

  return (
    <group ref={rootRef} position={position} name="casino-croupier">
      {renderParts(built.body)}
      <group ref={headRef} position={[0, 1.77, 0]}>
        {renderParts(built.head)}
      </group>
    </group>
  );
}
