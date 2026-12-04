import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router";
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

      {/* Semi-Transparent Start / Pause Overlay */}
      {!isLocked && !hasOpenModal && (
        <div
          onClick={handleOverlayClick}
          className="fixed inset-0 z-20 flex cursor-pointer flex-col items-center justify-center bg-black/60 backdrop-blur-[2px] transition-opacity duration-200"
        >
          <div className="flex flex-col items-center gap-6 px-6 text-center">
            <div className="space-y-2">
              <p className="text-[11px] tracking-[0.45em] uppercase text-white/45">
                Section III
              </p>
              <h1 className="text-3xl font-light tracking-[0.35em] uppercase text-white sm:text-4xl">
                Musée Futur
              </h1>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  handleOverlayClick();
                }}
                className="cursor-pointer border border-white/25 bg-black/50 px-7 py-2.5 text-xs tracking-[0.3em] uppercase text-white/90 transition-colors hover:border-white/60 hover:text-white"
              >
                {UI_TEXT.startExplore}
              </button>

              {music.isAvailable && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    music.toggleMute();
                  }}
                  className="cursor-pointer border border-white/15 bg-black/45 px-5 py-2.5 text-xs tracking-[0.25em] uppercase text-white/65 transition-colors hover:border-cyan-300/60 hover:text-white"
                >
                  {music.isMuted ? "Musique : OFF" : "Musique : ON"}
                </button>
              )}
            </div>

            <div className="mt-2 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-[11px] tracking-[0.16em] uppercase text-white/50">
              <span>WASD / ZQSD / Arrows · Move</span>
              <span>Shift · Sprint</span>
              <span>C · Crouch</span>
              <span>Space · Jump</span>
              <span>E / Clic · Interagir</span>
              {music.isAvailable && <span>M · Son</span>}
              <span>Esc · Pause</span>
            </div>
          </div>

          {/* Subtle navigation bar when paused so switching between museums stays effortless */}
          <nav
            aria-label="Museum navigation"
            onClick={(e) => e.stopPropagation()}
            className="fixed bottom-8 flex items-center gap-6 text-[11px] tracking-[0.25em] uppercase text-white/45"
          >
            <Link to="/" className="transition-colors hover:text-white">
              Accueil
            </Link>
            <span className="text-white/20">/</span>
            <Link to="/was" className="transition-colors hover:text-white">
              Musée Passé
            </Link>
            <span className="text-white/20">/</span>
            <Link to="/is" className="transition-colors hover:text-white">
              Musée Présent
            </Link>
          </nav>
        </div>
      )}
    </div>
  );
}
