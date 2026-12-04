import { useEffect, useMemo } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import type { NeonThemeMaterials } from "../neonTheme";
import type { AABB } from "../types";
import { MaglevTrain } from "./MaglevTrain";
import type { RideState, TrainPrompt } from "./rideState";
import { STATION } from "./stationConstants";
import { STATION_TEXT } from "./stationText";
import { ROUTE_COLLIDERS } from "./trainRoute";
import { PLAN_DE_VISITE_COLLIDER, PlanDeVisite } from "./PlanDeVisite";

const FONT_SANS = '"Inter", system-ui, -apple-system, "Segoe UI", sans-serif';

/** Shelter pillars and bench block the player; the guideway corridor too */
export const STATION_COLLIDERS: AABB[] = (() => {
  const { center, length, depth, pillarInset, pillarBase, bench } = STATION.shelter;
  const boxes: AABB[] = [];
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const x = center[0] + sx * (length / 2 - pillarInset);
      const z = center[2] + sz * (depth / 2 - pillarInset * 0.5);
      boxes.push({ minX: x - pillarBase, maxX: x + pillarBase, minY: 0, maxY: 3, minZ: z - pillarBase, maxZ: z + pillarBase });
    }
  }
  const [bx, by, bz] = bench.size;
  const benchZ = center[2] + bench.offsetZ;
  boxes.push({ minX: center[0] - bx / 2, maxX: center[0] + bx / 2, minY: 0, maxY: by, minZ: benchZ - bz / 2, maxZ: benchZ + bz / 2 });
  const { position, poleRadius } = STATION.sign;
  boxes.push({
    minX: position[0] - poleRadius * 3,
    maxX: position[0] + poleRadius * 3,
    minY: 0,
    maxY: 3,
    minZ: position[2] - poleRadius * 3,
    maxZ: position[2] + poleRadius * 3,
  });
  return [...boxes, PLAN_DE_VISITE_COLLIDER, ...ROUTE_COLLIDERS];
})();

/** White text and an "ahead" arrow on transparency; tinted by the neon theme at runtime */
function createSignTexture(text: string): THREE.CanvasTexture {
  const w = 1024;
  const h = 392;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.fillStyle = "#ffffff";
    ctx.strokeStyle = "#ffffff";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = `600 ${Math.round(h * 0.24)}px ${FONT_SANS}`;
    ctx.fillText(text, w / 2, h * 0.3, w * 0.92);
    // Arrow pointing up: "straight ahead" towards the museum
    const cx = w / 2;
    ctx.lineWidth = h * 0.05;
    ctx.lineJoin = "miter";
    ctx.beginPath();
    ctx.moveTo(cx, h * 0.92);
    ctx.lineTo(cx, h * 0.56);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx - h * 0.14, h * 0.68);
    ctx.lineTo(cx, h * 0.53);
    ctx.lineTo(cx + h * 0.14, h * 0.68);
    ctx.stroke();
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

function Platform({ theme }: { theme: NeonThemeMaterials }) {
  const built = useMemo(() => {
    const { minX, maxX, minZ, maxZ, height, color, safetyInset } = STATION.platform;
    const slab = new THREE.BoxGeometry(maxX - minX, height, maxZ - minZ);
    slab.translate((minX + maxX) / 2, height / 2, (minZ + maxZ) / 2);
    const slabEdges = new THREE.EdgesGeometry(slab);
    // Dashed safety line along the track-side edge
    const dashes: number[] = [];
    const z = maxZ - safetyInset;
    for (let x = minX + 0.5; x < maxX - 0.5; x += 1.5) dashes.push(x, height + 0.005, z, x + 0.8, height + 0.005, z);
    const safety = new THREE.BufferGeometry();
    safety.setAttribute("position", new THREE.Float32BufferAttribute(dashes, 3));
    const material = new THREE.MeshBasicMaterial({ color });
    return { slab, slabEdges, safety, material };
  }, []);
  useEffect(() => () => Object.values(built).forEach((item) => item.dispose()), [built]);
  return (
    <group>
      <mesh geometry={built.slab} material={built.material} />
      <lineSegments geometry={built.slabEdges} material={theme.primaryEdge} />
      <lineSegments geometry={built.safety} material={theme.gridEdge} />
    </group>
  );
}

/** Four tapered prism pillars under a faceted triangular-prism canopy, with a bench */
function Shelter({ theme }: { theme: NeonThemeMaterials }) {
  const built = useMemo(() => {
    const { center, length, depth, pillarHeight, pillarInset, pillarBase, pillarTop, roofHeight, bench } = STATION.shelter;
    const pillar = new THREE.CylinderGeometry(pillarTop, pillarBase, pillarHeight, 4);
    pillar.rotateY(Math.PI / 4);
    pillar.translate(0, pillarHeight / 2, 0);
    const pillarEdges = new THREE.EdgesGeometry(pillar);
    // Triangular prism lying along X (ridge up), slightly wider than the pillars
    const roof = new THREE.CylinderGeometry(depth * 0.62, depth * 0.62, length + 1.2, 3, 1);
    roof.rotateZ(Math.PI / 2);
    roof.rotateX(-Math.PI / 2); // one prism edge on top: the ridge
    roof.scale(1, roofHeight / (depth * 0.62 * 1.5), 1);
    roof.translate(center[0], pillarHeight + roofHeight * 0.33, center[2]);
    const roofEdges = new THREE.EdgesGeometry(roof);
    const benchGeometry = new THREE.BoxGeometry(...bench.size);
    benchGeometry.translate(center[0], bench.size[1] / 2, center[2] + bench.offsetZ);
    const benchEdges = new THREE.EdgesGeometry(benchGeometry);
    const material = new THREE.MeshBasicMaterial({ color: STATION.platform.color });
    const pillarPositions: [number, number, number][] = [];
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        pillarPositions.push([
          center[0] + sx * (length / 2 - pillarInset),
          0,
          center[2] + sz * (depth / 2 - pillarInset * 0.5),
        ]);
      }
    }
    return { pillar, pillarEdges, roof, roofEdges, benchGeometry, benchEdges, material, pillarPositions };
  }, []);
  useEffect(
    () => () => {
      [built.pillar, built.pillarEdges, built.roof, built.roofEdges, built.benchGeometry, built.benchEdges, built.material].forEach(
        (item) => item.dispose()
      );
    },
    [built]
  );
  return (
    <group>
      {built.pillarPositions.map((position, i) => (
        <group key={i} position={position}>
          <mesh geometry={built.pillar} material={built.material} />
          <lineSegments geometry={built.pillarEdges} material={theme.primaryEdge} />
        </group>
      ))}
      <mesh geometry={built.roof} material={built.material} />
      <lineSegments geometry={built.roofEdges} material={theme.primaryEdge} />
      <mesh geometry={built.benchGeometry} material={built.material} />
      <lineSegments geometry={built.benchEdges} material={theme.gridEdge} />
    </group>
  );
}

const CHEVRON_VERTEX = /* glsl */ `
attribute float aZ;
varying float vZ;
void main() {
  vZ = aZ;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;

const CHEVRON_FRAGMENT = /* glsl */ `
uniform vec3 uColor;
uniform float uTime;
uniform float uPeriod;
uniform float uWaveLength;
varying float vZ;
void main() {
  // Smooth wave travelling towards the museum (-Z); stays below the bloom threshold
  float wave = 0.5 + 0.5 * sin(6.2831853 * (uTime / uPeriod + vZ / uWaveLength));
  gl_FragColor = vec4(uColor * (0.3 + 0.4 * wave), 1.0);
}`;

/** Neon-edged walkway from the platform to the museum, with chevrons pointing the way */
function MuseumPath({ theme }: { theme: NeonThemeMaterials }) {
  const built = useMemo(() => {
    const { startZ, endZ, halfWidth, lineY, chevronSpacing, chevronSize, wavePeriodS, waveLength } = STATION.path;
    const edges = new THREE.BufferGeometry();
    edges.setAttribute(
      "position",
      new THREE.Float32BufferAttribute(
        [-halfWidth, lineY, startZ, -halfWidth, lineY, endZ, halfWidth, lineY, startZ, halfWidth, lineY, endZ],
        3
      )
    );
    const [cw, cl] = chevronSize;
    const positions: number[] = [];
    const zs: number[] = [];
    for (let z = startZ - chevronSpacing / 2; z > endZ; z -= chevronSpacing) {
      // Arrow-head made of two flat triangles, pointing -Z
      const tip = z - cl / 2;
      const back = z + cl / 2;
      const notch = back - cl * 0.45;
      const tri = [0, tip, -cw / 2, back, 0, notch, 0, tip, 0, notch, cw / 2, back];
      for (let k = 0; k < tri.length; k += 2) {
        positions.push(tri[k], lineY + 0.005, tri[k + 1]);
        zs.push(z);
      }
    }
    const chevrons = new THREE.BufferGeometry();
    chevrons.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
    chevrons.setAttribute("aZ", new THREE.Float32BufferAttribute(zs, 1));
    const chevronMaterial = new THREE.ShaderMaterial({
      vertexShader: CHEVRON_VERTEX,
      fragmentShader: CHEVRON_FRAGMENT,
      side: THREE.DoubleSide,
      uniforms: {
        uColor: { value: new THREE.Color() },
        uTime: { value: 0 },
        uPeriod: { value: wavePeriodS },
        uWaveLength: { value: waveLength },
      },
    });
    return { edges, chevrons, chevronMaterial };
  }, []);
  useEffect(() => () => Object.values(built).forEach((item) => item.dispose()), [built]);
  useFrame(({ clock }) => {
    built.chevronMaterial.uniforms.uTime.value = clock.getElapsedTime();
    (built.chevronMaterial.uniforms.uColor.value as THREE.Color).copy(theme.currentColor);
  });
  return (
    <group>
      <lineSegments geometry={built.edges} material={theme.primaryEdge} />
      <mesh geometry={built.chevrons} material={built.chevronMaterial} />
    </group>
  );
}

/** "Le musée du futur" totem at the start of the path, facing the platform */
function MuseumSign({ theme }: { theme: NeonThemeMaterials }) {
  const built = useMemo(() => {
    const { boardSize, boardY, poleRadius } = STATION.sign;
    const [bw, bh] = boardSize;
    const board = new THREE.BoxGeometry(bw, bh, 0.12);
    board.translate(0, boardY, 0);
    const boardEdges = new THREE.EdgesGeometry(board);
    const pole = new THREE.CylinderGeometry(poleRadius, poleRadius, boardY - bh / 2, 6);
    pole.translate(0, (boardY - bh / 2) / 2, 0);
    const face = new THREE.PlaneGeometry(bw - 0.16, bh - 0.12);
    const texture = createSignTexture(STATION_TEXT.museumSign);
    const faceMaterial = new THREE.MeshBasicMaterial({ map: texture, transparent: true, depthWrite: false, toneMapped: false });
    const material = new THREE.MeshBasicMaterial({ color: STATION.platform.color });
    return { board, boardEdges, pole, face, texture, faceMaterial, material };
  }, []);
  useEffect(() => () => Object.values(built).forEach((item) => item.dispose()), [built]);
  useFrame(() => {
    // Same treatment as the room signs: theme color slightly above the bloom threshold
    built.faceMaterial.color.copy(theme.currentColor).multiplyScalar(1.42);
  });
  const { position, boardY } = STATION.sign;
  return (
    <group position={[...position]}>
      <mesh geometry={built.pole} material={built.material} />
      <mesh geometry={built.board} material={built.material} />
      <lineSegments geometry={built.boardEdges} material={theme.primaryEdge} />
      <mesh geometry={built.face} material={built.faceMaterial} position={[0, boardY, 0.07]} />
    </group>
  );
}

interface StationProps {
  theme: NeonThemeMaterials;
  /** The visitor started exploring: the arrival train leaves */
  departed: boolean;
  ride: RideState;
  onTrainPromptChange: (prompt: TrainPrompt | null) => void;
}

/** Arrival station south of the museum (all unlit; the trains handle E by proximity, not by raycast) */
export function Station({ theme, departed, ride, onTrainPromptChange }: StationProps) {
  return (
    <group name="arrival-station" userData={{ skipRaycast: true }}>
      <Platform theme={theme} />
      <Shelter theme={theme} />
      <MuseumPath theme={theme} />
      <MuseumSign theme={theme} />
      {/* Introduction: welcome and visit plan (rooms and their exhibits) */}
      <PlanDeVisite theme={theme} />
      <MaglevTrain theme={theme} departed={departed} ride={ride} onPromptChange={onTrainPromptChange} />
    </group>
  );
}
