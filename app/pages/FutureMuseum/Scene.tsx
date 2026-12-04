import { useEffect, useMemo, type ReactNode } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { PerformanceMonitor } from "@react-three/drei";
import { EffectComposer, Bloom } from "@react-three/postprocessing";
import type * as THREE from "three";
import { BACKGROUND_COLOR, BLOOM, FOG_DENSITY, RENDER } from "./constants";
import { DustParticles } from "./DustParticles";
import { createNeonThemeMaterials } from "./neonTheme";
import { InfiniteWorld } from "./InfiniteWorld";
import { MUSEUM_COLLIDERS, MuseumStructure } from "./MuseumStructure";
import { MUSEUM_DETAIL_COLLIDERS, MuseumDetails } from "./MuseumDetails";
import { CyberDecor } from "./cyber/CyberDecor";
import { STATION_SPAWN_POINT } from "./station/stationConstants";
import { STATION_COLLIDERS, Station } from "./station/Station";
import { createRideState, type TrainPrompt } from "./station/rideState";
import { PEDESTAL_COLLIDERS, Pedestals } from "./Pedestals";
import { PlayerController } from "./PlayerController";
import { Octet } from "./Octet";
import { RoomSigns } from "./RoomSigns";
import { Skybox } from "./Skybox";
import { useExhibitPlaceholders } from "./ExhibitPlaceholders";
import { MUSEUM_CASINO_PORTAL } from "./casino/casinoConstants";
import { CASINO_TEXT } from "./casino/casinoText";
import { CasinoPortal } from "./casino/CasinoPortal";
import { CASINO_COLLIDERS, CasinoWorld } from "./casino/CasinoWorld";
import type { RouletteSpin } from "./casino/RouletteWheel";
import type { Card, Phase } from "./casino/blackjackLogic";
import type { ExhibitMetadata } from "./exhibitsData";
import type {
  AABB,
  InteractableData,
  PlayerApi,
  PedestalId,
} from "./types";

// The casino platform is far from the museum, so both collider sets can stay active
const ALL_COLLIDERS: AABB[] = [
  ...MUSEUM_COLLIDERS,
  ...MUSEUM_DETAIL_COLLIDERS,
  ...PEDESTAL_COLLIDERS,
  ...CASINO_COLLIDERS,
  ...STATION_COLLIDERS,
];

export type WorldZone = "museum" | "casino";

export interface CasinoSceneProps {
  rouletteSpin: RouletteSpin | null;
  onSpinComplete: (id: number) => void;
  blackjack: { player: Card[]; dealer: Card[]; phase: Phase };
  onOpenRoulette: () => void;
  onOpenBlackjack: () => void;
  onEnter: () => void;
  onExit: () => void;
}

interface SceneProps {
  onLockChange: (locked: boolean) => void;
  onHoverChange: (target: InteractableData | null) => void;
  onInteract?: (target: InteractableData, object: THREE.Object3D) => void;
  onRegisterLockTrigger: (trigger: (() => void) | null) => void;
  exhibits?: Partial<Record<PedestalId, ReactNode>>;
  onSelectExhibit: (exhibit: ExhibitMetadata) => void;
  onRegisterPlayerApi: (api: PlayerApi | null) => void;
  zone: WorldZone;
  casino: CasinoSceneProps;
  /** The visitor started exploring (the arrival train leaves the station) */
  hasStarted: boolean;
  /** Board / alight / riding line for the HUD */
  onTrainPromptChange: (prompt: TrainPrompt | null) => void;
}

export function Scene({
  onLockChange,
  onHoverChange,
  onInteract,
  onRegisterLockTrigger,
  exhibits,
  onSelectExhibit,
  onRegisterPlayerApi,
  zone,
  casino,
  hasStarted,
  onTrainPromptChange,
}: SceneProps) {
  const setDpr = useThree((state) => state.setDpr);
  const theme = useMemo(() => createNeonThemeMaterials(), []);
  // Shared between the trains and the player controller (mutated every frame, never re-rendered)
  const ride = useMemo(() => createRideState(), []);
  const placeholderExhibits = useExhibitPlaceholders(theme, onSelectExhibit);
  const mountedExhibits = useMemo(
    () => ({ ...placeholderExhibits, ...exhibits }),
    [placeholderExhibits, exhibits]
  );

  useEffect(() => {
    return () => {
      theme.dispose();
    };
  }, [theme]);

  // Smoothly cycle all neon edges across the entire scene in O(1) per frame
  useFrame(({ clock }) => {
    theme.update(clock.getElapsedTime());
  });

  return (
    <>
      {/* Lowers the pixel ratio when the frame rate drops, raises it back when there is headroom */}
      <PerformanceMonitor
        flipflops={3}
        onDecline={() => setDpr(RENDER.dprMin)}
        onIncline={() => setDpr(RENDER.dprMax)}
        onFallback={() => setDpr(RENDER.dprMin)}
      />

      {/* Blue-black void & light exponential fog blending the horizon into it */}
      <color attach="background" args={[BACKGROUND_COLOR]} />
      <fogExp2 attach="fog" args={[BACKGROUND_COLOR, FOG_DENSITY]} />

      {/* Ultra-minimal lighting, kept outside the zone groups: toggling lights would recompile every shader */}
      <ambientLight intensity={0.14} />
      <directionalLight position={[20, 40, 28]} intensity={0.2} color="#b8d0ff" />

      {/* Museum world (hidden while visiting the casino) */}
      <group visible={zone === "museum"}>
        {/* Optional Milky Way sky dome (auto-loaded from public/textures/future-museum/milky-way.webp) */}
        <Skybox />

        {/* Slowly drifting dust motes suspended in the museum air */}
        <DustParticles />

        {/* Infinite dark polygonal world */}
        <InfiniteWorld theme={theme} />

        {/* Giant procedural central museum */}
        <MuseumStructure theme={theme} />
        {/* Facade panels, fins, pyramid ribs and crown */}
        <MuseumDetails theme={theme} />
        {/* Cyberpunk interior and exterior decor */}
        <CyberDecor theme={theme} />

        {/* 6 brutalist exhibit pedestals (2 each in Futur proche, Futur lointain, Futur moyen) */}
        <Pedestals theme={theme} exhibits={mountedExhibits} />

        {/* 3 customizable doorway signs announcing the Left, Back, and Right rooms */}
        <RoomSigns theme={theme} />

        {/* Arrival station: platform, path and sign to the museum, maglev line */}
        <Station theme={theme} departed={hasStarted} ride={ride} onTrainPromptChange={onTrainPromptChange} />

        {/* Portal to the sky casino: Apex Sanctum far wall, right of the Mars pedestal */}
        <CasinoPortal
          id="casino-entrance"
          position={MUSEUM_CASINO_PORTAL.position}
          rotationY={MUSEUM_CASINO_PORTAL.rotationY}
          width={MUSEUM_CASINO_PORTAL.width}
          height={MUSEUM_CASINO_PORTAL.height}
          label={CASINO_TEXT.portalLabel}
          subtitle={CASINO_TEXT.portalSubtitle}
          hint={CASINO_TEXT.enterHint}
          theme={theme}
          onEnter={casino.onEnter}
          glitch
        />
      </group>

      {/* Sky casino, far beyond the fog */}
      <group visible={zone === "casino"}>
        <CasinoWorld
          theme={theme}
          rouletteSpin={casino.rouletteSpin}
          onSpinComplete={casino.onSpinComplete}
          blackjack={casino.blackjack}
          onOpenRoulette={casino.onOpenRoulette}
          onOpenBlackjack={casino.onOpenBlackjack}
          onExit={casino.onExit}
        />
      </group>

      {/* First-person camera, WASD/ZQSD + jump physics, AABB collisions & raycaster */}
      <PlayerController
        spawnPoint={STATION_SPAWN_POINT}
        colliders={ALL_COLLIDERS}
        onLockChange={onLockChange}
        onHoverChange={onHoverChange}
        onInteract={onInteract}
        onRegisterLockTrigger={onRegisterLockTrigger}
        onRegisterPlayerApi={onRegisterPlayerApi}
        ride={ride}
      />

      {/* Octet, the museum's mascot, floating at the visitor's side in the neon colour of the walls and floor */}
      <Octet theme={theme} />

      {/* Selective Bloom targeting only the HDR neon edges */}
      <EffectComposer multisampling={RENDER.multisampling}>
        <Bloom
          mipmapBlur
          luminanceThreshold={BLOOM.luminanceThreshold}
          luminanceSmoothing={BLOOM.luminanceSmoothing}
          intensity={BLOOM.intensity}
        />
      </EffectComposer>
    </>
  );
}
