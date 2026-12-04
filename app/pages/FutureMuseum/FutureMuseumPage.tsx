import { useCallback, useEffect, useRef, useState } from "react";
import { Canvas } from "@react-three/fiber";
import * as THREE from "three";
import { STATION_SPAWN_POINT } from "./station/stationConstants";
import { Scene } from "./Scene";
import { ExhibitInfoCard } from "./ExhibitInfoCard";
import type { ExhibitMetadata } from "./exhibitsData";
import { RENDER } from "./constants";
import { CASINO } from "./casino/casinoConstants";
import { useCasino } from "./casino/useCasino";
import { UI_TEXT } from "./uiText";
import { useMuseumMusic } from "./useMuseumMusic";
import "./future-museum.css";
import { MenuPause } from "../../components/menu-pause/MenuPause";
import type { InteractableData, PlayerApi } from "./types";
import type { TrainPrompt } from "./station/rideState";

export function FutureMuseumPage() {
  const [isClient, setIsClient] = useState(false);
  const [isLocked, setIsLocked] = useState(false);
  const [hoveredTarget, setHoveredTarget] = useState<InteractableData | null>(null);
  const [selectedExhibit, setSelectedExhibit] = useState<ExhibitMetadata | null>(null);
  // Set on the first "explore" click: the arrival train leaves at that moment
  const [hasStarted, setHasStarted] = useState(false);
  // Board / alight / riding line from the trains (takes the place of the exhibit prompt)
  const [trainPrompt, setTrainPrompt] = useState<TrainPrompt | null>(null);

  const lockTriggerRef = useRef<(() => void) | null>(null);
  const playerApiRef = useRef<PlayerApi | null>(null);
  const music = useMuseumMusic();

  const closeMuseumOverlays = useCallback(() => {
    setSelectedExhibit(null);
  }, []);
  const casino = useCasino({ playerApiRef, lockTriggerRef, onPanelOpen: closeMuseumOverlays });
  const { isPanelOpen: isCasinoPanelOpen, closePanel: closeCasinoPanel } = casino;

  const handleRegisterPlayerApi = useCallback((api: PlayerApi | null) => {
    playerApiRef.current = api;
  }, []);

  // Guard WebGL Canvas for React Router SSR compatibility
  useEffect(() => {
    setIsClient(true);
    return () => {
      if (typeof document !== "undefined" && document.pointerLockElement) {
        document.exitPointerLock();
      }
    };
  }, []);

  // Esc closes the open overlay (casino panel or info card)
  useEffect(() => {
    if (!selectedExhibit && !isCasinoPanelOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      if (isCasinoPanelOpen) closeCasinoPanel();
      else setSelectedExhibit(null);
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [selectedExhibit, isCasinoPanelOpen, closeCasinoPanel]);

  const handleRegisterLockTrigger = useCallback((trigger: (() => void) | null) => {
    lockTriggerRef.current = trigger;
  }, []);

  const handleLockChange = useCallback((locked: boolean) => {
    setIsLocked(locked);
    if (locked) setHasStarted(true);
    if (!locked) {
      setHoveredTarget(null);
    }
  }, []);

  const handleHoverChange = useCallback((target: InteractableData | null) => {
    setHoveredTarget(target);
  }, []);

  const handleInteract = useCallback((_target: InteractableData, _object: THREE.Object3D) => {
    // Individual interactables dispatch via their own `onInteract` handler
  }, []);

  const handleSelectExhibit = useCallback((exhibit: ExhibitMetadata) => {
    if (typeof document !== "undefined" && document.pointerLockElement) {
      document.exitPointerLock();
    }
    setSelectedExhibit(exhibit);
  }, []);

  const handleCloseExhibit = useCallback(() => {
    setSelectedExhibit(null);
  }, []);

  const hasOpenModal = selectedExhibit !== null || isCasinoPanelOpen;

  const handleOverlayClick = useCallback(() => {
    if (hasOpenModal) return;
    music.start();
    lockTriggerRef.current?.();
  }, [hasOpenModal, music.start]);

  const handleResumeFromExhibit = useCallback(() => {
    setSelectedExhibit(null);
    lockTriggerRef.current?.();
  }, []);

  return (
    <div className="future-museum fixed inset-0 h-screen w-screen overflow-hidden bg-black text-white select-none">
      {isClient && (
        <Canvas
          dpr={[RENDER.dprMin, RENDER.dprMax]}
          camera={{
            fov: 72,
            near: 0.1,
            far: 220,
            position: STATION_SPAWN_POINT,
          }}
          gl={{
            // Anti-aliasing is done by the post-processing composer; a multisampled default framebuffer would be wasted work
            antialias: false,
            powerPreference: "high-performance",
            toneMapping: THREE.ACESFilmicToneMapping,
            toneMappingExposure: 1.0,
          }}
        >
          <Scene
            onLockChange={handleLockChange}
            onHoverChange={handleHoverChange}
            onInteract={handleInteract}
            onRegisterLockTrigger={handleRegisterLockTrigger}
            onSelectExhibit={handleSelectExhibit}
            onRegisterPlayerApi={handleRegisterPlayerApi}
            zone={casino.zone}
            casino={casino.sceneProps}
            hasStarted={hasStarted}
            onTrainPromptChange={setTrainPrompt}
          />
        </Canvas>
      )}

      {/* Casino side panels (roulette / blackjack) */}
      {!isLocked && casino.panelNode}

      {/* Slow fade to black during portal transitions (no flash) */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-40 bg-black transition-opacity"
        style={{ opacity: casino.fading ? 1 : 0, transitionDuration: `${CASINO.fadeMs}ms` }}
      />

      {/* Minimal Center Reticle (visible while exploring) */}
      {isLocked && (
        <div className="pointer-events-none fixed inset-0 z-10 flex items-center justify-center">
          <div
            className={`rounded-full transition-all duration-150 ${
              hoveredTarget
                ? "h-2.5 w-2.5 bg-cyan-300 shadow-[0_0_10px_rgba(0,246,255,0.95)]"
                : "h-1.5 w-1.5 bg-white/75 shadow-[0_0_6px_rgba(255,255,255,0.5)]"
            }`}
          />
        </div>
      )}

      {/* Interaction prompt */}
      {isLocked && (trainPrompt || hoveredTarget) && (
        <div className="pointer-events-none fixed bottom-12 left-1/2 z-10 -translate-x-1/2">
          <div className="border border-white/20 bg-black/75 px-4 py-1.5 text-xs tracking-[0.2em] uppercase text-white/90 backdrop-blur-xs">
            {trainPrompt
              ? `${trainPrompt.withKey ? "[E] " : ""}${trainPrompt.text}`
              : `[E] ${hoveredTarget?.actionHint ?? hoveredTarget?.label}`}
          </div>
        </div>
      )}

      {/* Exhibit information card */}
      {!isLocked && selectedExhibit && (
        <ExhibitInfoCard
          exhibit={selectedExhibit}
          onClose={handleCloseExhibit}
          primaryAction={{ label: UI_TEXT.cardResume, onClick: handleResumeFromExhibit }}
        />
      )}

      {/* Start / pause menu, shared by the three museums (same keys, same layout) */}
      {!isLocked && !hasOpenModal && (
        <MenuPause
          theme="futur"
          section="Section III"
          titre="Le Futur"
          enPause={hasStarted}
          onReprendre={handleOverlayClick}
          musique={music.isAvailable ? { active: !music.isMuted, basculer: music.toggleMute } : undefined}
          enPlus={[
            ["Espace", "Sauter"],
            ["C", "S'accroupir"],
          ]}
        />
      )}
    </div>
  );
}
