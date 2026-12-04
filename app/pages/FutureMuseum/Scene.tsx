import { useEffect, useMemo, type ReactNode } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { PerformanceMonitor } from "@react-three/drei";
import { EffectComposer, Bloom } from "@react-three/postprocessing";
import type * as THREE from "three";
import { BACKGROUND_COLOR, BLOOM, FOG_DENSITY, RENDER } from "./constants";
import { DustParticles } from "./DustParticles";
import { createNeonThemeMaterials } from "./neonTheme";
import { InfiniteWorld } from "./InfiniteWorld";
import {
  MUSEUM_COLLIDERS,
  MUSEUM_SPAWN_POINT,
  MuseumStructure,
} from "./MuseumStructure";
import { PEDESTAL_COLLIDERS, Pedestals } from "./Pedestals";
import { PlayerController } from "./PlayerController";
import { RoomSigns } from "./RoomSigns";
import { Skybox } from "./Skybox";
import { useExhibitPlaceholders } from "./ExhibitPlaceholders";
import type { ExhibitMetadata } from "./exhibitsData";
import type {
  AABB,
  InteractableData,
  PedestalId,
  RoomSignId,
  RoomSignsState,
} from "./types";

const ALL_COLLIDERS: AABB[] = [...MUSEUM_COLLIDERS, ...PEDESTAL_COLLIDERS];

interface SceneProps {
  onLockChange: (locked: boolean) => void;
  onHoverChange: (target: InteractableData | null) => void;
  onInteract?: (target: InteractableData, object: THREE.Object3D) => void;
  onRegisterLockTrigger: (trigger: (() => void) | null) => void;
  exhibits?: Partial<Record<PedestalId, ReactNode>>;
  roomSigns: RoomSignsState;
  onEditSign: (signId: RoomSignId) => void;
  onSelectExhibit: (exhibit: ExhibitMetadata) => void;
}

export function Scene({
  onLockChange,
  onHoverChange,
  onInteract,
  onRegisterLockTrigger,
  exhibits,
  roomSigns,
  onEditSign,
  onSelectExhibit,
}: SceneProps) {
  const setDpr = useThree((state) => state.setDpr);
  const theme = useMemo(() => createNeonThemeMaterials(), []);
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

      {/* Optional Milky Way sky dome (auto-loaded from public/textures/future-museum/milky-way.webp) */}
      <Skybox />

      {/* Slowly drifting dust motes suspended in the museum air */}
      <DustParticles />

      {/* Ultra-minimal lighting to preserve deep matte-black brutalist surfaces */}
      <ambientLight intensity={0.14} />
      <directionalLight position={[20, 40, 28]} intensity={0.2} color="#b8d0ff" />

      {/* Infinite dark polygonal world */}
      <InfiniteWorld theme={theme} />

      {/* Giant procedural central museum */}
      <MuseumStructure theme={theme} />

      {/* 6 brutalist exhibit pedestals (2 each in Futur proche, Futur lointain, Futur moyen) */}
      <Pedestals theme={theme} exhibits={mountedExhibits} />

      {/* 3 customizable doorway signs announcing the Left, Back, and Right rooms */}
      <RoomSigns theme={theme} signs={roomSigns} onEditSign={onEditSign} />

      {/* First-person camera, WASD/ZQSD + jump physics, AABB collisions & raycaster */}
      <PlayerController
        spawnPoint={MUSEUM_SPAWN_POINT}
        colliders={ALL_COLLIDERS}
        onLockChange={onLockChange}
        onHoverChange={onHoverChange}
        onInteract={onInteract}
        onRegisterLockTrigger={onRegisterLockTrigger}
      />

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
