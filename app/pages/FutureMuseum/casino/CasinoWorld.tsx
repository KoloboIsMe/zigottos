import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { FLOOR_CELL_SIZE, InfiniteWorld, type FloorBounds } from "../InfiniteWorld";
import type { NeonThemeMaterials } from "../neonTheme";
import type { AABB, InteractableData } from "../types";
import type { Card, Phase } from "./blackjackLogic";
import { CASINO, CASINO_ORIGIN, MUSEUM_CASINO_PORTAL, casinoPos } from "./casinoConstants";
import { CASINO_TEXT } from "./casinoText";
import { CASINO_DECOR_COLLIDERS, CasinoDecor } from "./CasinoDecor";
import { CasinoPortal } from "./CasinoPortal";
import { createLabelTexture, getCardBackTexture, getCardTexture } from "./canvasTextures";
import { Croupier } from "./Croupier";
import { RouletteWheel, type RouletteSpin } from "./RouletteWheel";

const [OX, , OZ] = CASINO_ORIGIN;

function box(cx: number, cz: number, hx: number, hz: number, height: number): AABB {
  return { minX: OX + cx - hx, maxX: OX + cx + hx, minY: 0, maxY: height, minZ: OZ + cz - hz, maxZ: OZ + cz + hz };
}

/** Invisible platform walls (no falling into the sky) + kiosk + blackjack table */
export const CASINO_COLLIDERS: AABB[] = (() => {
  const h = CASINO.platform.halfSize;
  const wall = CASINO.invisibleWallHeight;
  const t = 0.5;
  const [kx, , kz] = CASINO.roulette.kiosk.position;
  const [ksx, , ksz] = CASINO.roulette.kiosk.size;
  const [tx, , tz] = CASINO.blackjack.table.position;
  const r = CASINO.blackjack.table.radius;
  return [
    box(0, -h - t, h + t, t, wall),
    box(0, h + t, h + t, t, wall),
    box(-h - t, 0, t, h + t, wall),
    box(h + t, 0, t, h + t, wall),
    box(kx, kz, ksx / 2 + 0.1, ksz / 2 + 0.1, 2),
    // Table half-disc and the croupier standing behind it
    box(tx, tz + r / 2 - 0.4, r, r / 2 + 0.4, 2),
    ...CASINO_DECOR_COLLIDERS,
  ];
})();

const SKY_VERTEX = /* glsl */ `
varying vec3 vDir;
void main() {
  vDir = normalize(position);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;

const SKY_FRAGMENT = /* glsl */ `
uniform vec3 uTop;
uniform vec3 uHorizon;
uniform vec3 uBottom;
varying vec3 vDir;
void main() {
  float y = vDir.y;
  vec3 col = y > 0.0 ? mix(uHorizon, uTop, smoothstep(0.0, 0.6, y)) : mix(uHorizon, uBottom, smoothstep(0.0, 0.35, -y));
  gl_FragColor = vec4(col, 1.0);
}`;

function createCloudTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    // A few overlapping soft blobs read as a cloud from above
    for (let i = 0; i < 9; i++) {
      const x = size * (0.3 + Math.random() * 0.4);
      const y = size * (0.3 + Math.random() * 0.4);
      const r = size * (0.15 + Math.random() * 0.2);
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, "rgba(255,255,255,0.55)");
      g.addColorStop(1, "rgba(255,255,255,0)");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, size, size);
    }
  }
  return new THREE.CanvasTexture(canvas);
}

/** Sky dome, stars and a slowly drifting sea of clouds below the platform */
function CasinoSky() {
  const cloudsRef = useRef<THREE.Group>(null);

  const built = useMemo(() => {
    const { radius, topColor, horizonColor, bottomColor, starCount } = CASINO.sky;
    const dome = new THREE.SphereGeometry(radius, 48, 24);
    const domeMaterial = new THREE.ShaderMaterial({
      vertexShader: SKY_VERTEX,
      fragmentShader: SKY_FRAGMENT,
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
      uniforms: {
        uTop: { value: new THREE.Color(topColor) },
        uHorizon: { value: new THREE.Color(horizonColor) },
        uBottom: { value: new THREE.Color(bottomColor) },
      },
    });

    const starPositions = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      const theta = Math.random() * Math.PI * 2;
      const y = 0.05 + Math.random() * 0.95;
      const r = Math.sqrt(1 - y * y) * radius * 0.95;
      starPositions.set([Math.cos(theta) * r, y * radius * 0.95, Math.sin(theta) * r], i * 3);
    }
    const stars = new THREE.BufferGeometry();
    stars.setAttribute("position", new THREE.BufferAttribute(starPositions, 3));
    const starMaterial = new THREE.PointsMaterial({
      color: new THREE.Color("#ffffff").multiplyScalar(CASINO.surfaceBrightness),
      size: 2,
      sizeAttenuation: false,
      fog: false,
    });

    const { count, color, opacity, minRadius, maxRadius, minDepth, maxDepth, minSize, maxSize } = CASINO.clouds;
    const cloudTexture = createCloudTexture();
    const cloudGeometry = new THREE.PlaneGeometry(1, 1);
    cloudGeometry.rotateX(-Math.PI / 2);
    const cloudMaterial = new THREE.MeshBasicMaterial({
      map: cloudTexture,
      color,
      transparent: true,
      opacity,
      depthWrite: false,
      fog: false,
    });
    const clouds = Array.from({ length: count }, () => {
      const a = Math.random() * Math.PI * 2;
      const d = THREE.MathUtils.randFloat(minRadius, maxRadius);
      return {
        position: [Math.cos(a) * d, THREE.MathUtils.randFloat(maxDepth, minDepth), Math.sin(a) * d] as [number, number, number],
        scale: THREE.MathUtils.randFloat(minSize, maxSize),
        rotation: Math.random() * Math.PI * 2,
      };
    });
    return { dome, domeMaterial, stars, starMaterial, cloudTexture, cloudGeometry, cloudMaterial, clouds };
  }, []);

  useEffect(() => {
    return () => {
      built.dome.dispose();
      built.domeMaterial.dispose();
      built.stars.dispose();
      built.starMaterial.dispose();
      built.cloudTexture.dispose();
      built.cloudGeometry.dispose();
      built.cloudMaterial.dispose();
    };
  }, [built]);

  useFrame((_, rawDelta) => {
    if (cloudsRef.current) cloudsRef.current.rotation.y += Math.min(rawDelta, 0.05) * CASINO.clouds.driftSpeed;
  });

  return (
    <group position={casinoPos(0, 0, 0)}>
      <mesh geometry={built.dome} material={built.domeMaterial} renderOrder={-1} raycast={() => null} />
      <points geometry={built.stars} material={built.starMaterial} raycast={() => null} />
      <group ref={cloudsRef}>
        {built.clouds.map((cloud, i) => (
          <mesh
            key={i}
            geometry={built.cloudGeometry}
            material={built.cloudMaterial}
            position={cloud.position}
            rotation={[0, cloud.rotation, 0]}
            scale={cloud.scale}
            raycast={() => null}
          />
        ))}
      </group>
    </group>
  );
}

/** Cards lying on the table; the dealer's second card stays face down during the player's turn */
function TableCards({ player, dealer, phase }: { player: Card[]; dealer: Card[]; phase: Phase }) {
  const { width, height } = CASINO.blackjack.card;
  const geometry = useMemo(() => {
    const g = new THREE.PlaneGeometry(width, height);
    g.rotateX(-Math.PI / 2);
    return g;
  }, [width, height]);
  const materials = useMemo(() => new Map<THREE.Texture, THREE.MeshBasicMaterial>(), []);

  useEffect(() => {
    return () => {
      geometry.dispose();
      materials.forEach((m) => m.dispose());
    };
  }, [geometry, materials]);

  const materialFor = (texture: THREE.Texture) => {
    let material = materials.get(texture);
    if (!material) {
      material = new THREE.MeshBasicMaterial({
        map: texture,
        color: new THREE.Color(1, 1, 1).multiplyScalar(CASINO.surfaceBrightness),
      });
      materials.set(texture, material);
    }
    return material;
  };

  const row = (cards: Card[], z: number, hideSecond: boolean) =>
    cards.map((card, i) => {
      const hidden = hideSecond && i === 1;
      const x = (i - (cards.length - 1) / 2) * (width + 0.06);
      return (
        <mesh
          key={`${z}-${i}`}
          geometry={geometry}
          material={materialFor(hidden ? getCardBackTexture() : getCardTexture(card))}
          position={[x, 0.012 + i * 0.002, z]}
          raycast={() => null}
        />
      );
    });

  return (
    <group>
      {row(dealer, CASINO.blackjack.cardRowsZ[0], phase === "playerTurn")}
      {row(player, CASINO.blackjack.cardRowsZ[1], false)}
    </group>
  );
}

interface BlackjackTableProps {
  theme: NeonThemeMaterials;
  player: Card[];
  dealer: Card[];
  phase: Phase;
  onOpen: () => void;
}

function BlackjackTable({ theme, player, dealer, phase, onOpen }: BlackjackTableProps) {
  const { position, radius, height } = CASINO.blackjack.table;

  const built = useMemo(() => {
    // Half-disc whose curved side faces the player (+Z)
    const top = new THREE.CylinderGeometry(radius, radius, 0.08, 48, 1, false, -Math.PI / 2, Math.PI);
    top.translate(0, height, 0);
    const topEdges = new THREE.EdgesGeometry(top, 30);
    const skirt = new THREE.CylinderGeometry(radius * 0.92, radius * 0.92, height, 48, 1, false, -Math.PI / 2, Math.PI);
    skirt.translate(0, height / 2, 0);
    const felt = new THREE.MeshBasicMaterial({ color: CASINO.feltColor });
    const dark = new THREE.MeshBasicMaterial({ color: CASINO.platform.color });
    return { top, topEdges, skirt, felt, dark };
  }, [radius, height]);

  useEffect(() => {
    return () => Object.values(built).forEach((item) => item.dispose());
  }, [built]);

  const interactable: InteractableData = useMemo(
    () => ({ id: "casino-blackjack", label: CASINO_TEXT.blackjack.title, actionHint: CASINO_TEXT.blackjackHint, onInteract: onOpen }),
    [onOpen]
  );

  return (
    <group position={casinoPos(...position)}>
      <group userData={{ interactable }}>
        <mesh geometry={built.top} material={built.felt} />
        <mesh geometry={built.skirt} material={built.dark} />
        <Croupier position={[0, 0, -0.45]} theme={theme} />
      </group>
      <lineSegments geometry={built.topEdges} material={theme.primaryEdge} />
      <group position={[0, height + 0.04, 0]}>
        <TableCards player={player} dealer={dealer} phase={phase} />
      </group>
    </group>
  );
}

function RouletteKiosk({ theme, onOpen }: { theme: NeonThemeMaterials; onOpen: () => void }) {
  const { position, size } = CASINO.roulette.kiosk;

  const built = useMemo(() => {
    const body = new THREE.BoxGeometry(...size);
    body.translate(0, size[1] / 2, 0);
    const bodyEdges = new THREE.EdgesGeometry(body);
    const bodyMaterial = new THREE.MeshBasicMaterial({ color: CASINO.platform.color });
    const screen = new THREE.PlaneGeometry(size[0] * 0.9, size[0] * 0.45);
    const screenTexture = createLabelTexture(CASINO_TEXT.kioskScreen, undefined, 512, 256);
    const screenMaterial = new THREE.MeshBasicMaterial({ map: screenTexture, transparent: true, toneMapped: false });
    return { body, bodyEdges, bodyMaterial, screen, screenTexture, screenMaterial };
  }, [size]);

  useEffect(() => {
    return () => Object.values(built).forEach((item) => item.dispose());
  }, [built]);

  useFrame(() => {
    built.screenMaterial.color.copy(theme.currentColor).multiplyScalar(1.4);
  });

  const interactable: InteractableData = useMemo(
    () => ({ id: "casino-roulette", label: CASINO_TEXT.roulette.title, actionHint: CASINO_TEXT.rouletteHint, onInteract: onOpen }),
    [onOpen]
  );

  return (
    <group position={casinoPos(...position)} userData={{ interactable }}>
      <mesh geometry={built.body} material={built.bodyMaterial} />
      <lineSegments geometry={built.bodyEdges} material={theme.primaryEdge} />
      {/* Slanted screen facing the player */}
      <mesh
        geometry={built.screen}
        material={built.screenMaterial}
        position={[0, size[1] + 0.02, size[2] * 0.1]}
        rotation={[-Math.PI / 3, 0, 0]}
      />
    </group>
  );
}

/** Same polygonal neon floor (and reactive tiles) as the museum, clipped to the platform */
const CASINO_FLOOR: FloorBounds = {
  centerX: CASINO_ORIGIN[0],
  centerZ: CASINO_ORIGIN[2],
  halfCells: CASINO.platform.halfSize / FLOOR_CELL_SIZE,
};

function Platform({ theme }: { theme: NeonThemeMaterials }) {
  const built = useMemo(() => {
    const { halfSize, thickness, color } = CASINO.platform;
    const slab = new THREE.BoxGeometry(halfSize * 2, thickness, halfSize * 2);
    // Top sits under the museum-style floor plane; 1 cm was not enough for depth precision
    // beyond ~5 m (the slab bled through the floor), 6 cm is invisible from the platform
    slab.translate(0, -thickness / 2 - 0.06, 0);
    const edges = new THREE.EdgesGeometry(slab);
    const material = new THREE.MeshBasicMaterial({ color });
    return { slab, edges, material };
  }, []);

  useEffect(() => {
    return () => Object.values(built).forEach((item) => item.dispose());
  }, [built]);

  return (
    <group position={casinoPos(0, 0, 0)}>
      <mesh geometry={built.slab} material={built.material} />
      <lineSegments geometry={built.edges} material={theme.primaryEdge} />
    </group>
  );
}

function CasinoFloor({ theme }: { theme: NeonThemeMaterials }) {
  return <InfiniteWorld theme={theme} bounds={CASINO_FLOOR} />;
}

interface CasinoWorldProps {
  theme: NeonThemeMaterials;
  rouletteSpin: RouletteSpin | null;
  onSpinComplete: (id: number) => void;
  blackjack: { player: Card[]; dealer: Card[]; phase: Phase };
  onOpenRoulette: () => void;
  onOpenBlackjack: () => void;
  onExit: () => void;
}

/** The sky casino: floating platform, giant roulette wheel and a blackjack table with its croupier */
export function CasinoWorld({
  theme,
  rouletteSpin,
  onSpinComplete,
  blackjack,
  onOpenRoulette,
  onOpenBlackjack,
  onExit,
}: CasinoWorldProps) {
  const { returnPortal } = CASINO;
  return (
    <group name="sky-casino">
      <CasinoSky />
      <Platform theme={theme} />
      <CasinoFloor theme={theme} />
      <CasinoDecor theme={theme} />
      <RouletteKiosk theme={theme} onOpen={onOpenRoulette} />
      <RouletteWheel theme={theme} spin={rouletteSpin} onSpinComplete={onSpinComplete} />
      <BlackjackTable
        theme={theme}
        player={blackjack.player}
        dealer={blackjack.dealer}
        phase={blackjack.phase}
        onOpen={onOpenBlackjack}
      />
      <CasinoPortal
        id="casino-exit"
        position={casinoPos(...returnPortal.position)}
        rotationY={returnPortal.rotationY}
        width={MUSEUM_CASINO_PORTAL.width}
        height={MUSEUM_CASINO_PORTAL.height}
        label={CASINO_TEXT.exitLabel}
        hint={CASINO_TEXT.exitHint}
        theme={theme}
        onEnter={onExit}
      />
    </group>
  );
}
