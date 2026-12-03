import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router";
import { Canvas } from "@react-three/fiber";
import * as THREE from "three";
import { MUSEUM_SPAWN_POINT } from "./MuseumStructure";
import {
  DEFAULT_ROOM_SIGNS,
  ROOM_SIGN_PLACEMENTS,
  loadRoomSigns,
  saveRoomSigns,
} from "./RoomSigns";
import { Scene } from "./Scene";
import type { ExhibitMetadata } from "./exhibitsData";
import type { InteractableData, RoomSignId, RoomSignsState } from "./types";

export function FutureMuseumPage() {
  const [isClient, setIsClient] = useState(false);
  const [isLocked, setIsLocked] = useState(false);
  const [hoveredTarget, setHoveredTarget] = useState<InteractableData | null>(null);
  const [roomSigns, setRoomSigns] = useState<RoomSignsState>(DEFAULT_ROOM_SIGNS);
  const [editingSignId, setEditingSignId] = useState<RoomSignId | null>(null);
  const [selectedExhibit, setSelectedExhibit] = useState<ExhibitMetadata | null>(null);

  const lockTriggerRef = useRef<(() => void) | null>(null);

  // Guard WebGL Canvas & localStorage hydration for React Router SSR compatibility
  useEffect(() => {
    setIsClient(true);
    setRoomSigns(loadRoomSigns());
    return () => {
      if (typeof document !== "undefined" && document.pointerLockElement) {
        document.exitPointerLock();
      }
    };
  }, []);

  // Allow Esc to close open modals cleanly
  useEffect(() => {
    if (!editingSignId && !selectedExhibit) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setEditingSignId(null);
        setSelectedExhibit(null);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [editingSignId, selectedExhibit]);

  const handleRegisterLockTrigger = useCallback((trigger: (() => void) | null) => {
    lockTriggerRef.current = trigger;
  }, []);

  const handleLockChange = useCallback((locked: boolean) => {
    setIsLocked(locked);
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

  const handleEditSign = useCallback((signId: RoomSignId) => {
    if (typeof document !== "undefined" && document.pointerLockElement) {
      document.exitPointerLock();
    }
    setSelectedExhibit(null);
    setEditingSignId(signId);
  }, []);

  const handleSelectExhibit = useCallback((exhibit: ExhibitMetadata) => {
    if (typeof document !== "undefined" && document.pointerLockElement) {
      document.exitPointerLock();
    }
    setEditingSignId(null);
    setSelectedExhibit(exhibit);
  }, []);

  const handleSignFieldChange = useCallback(
    (signId: RoomSignId, field: "title" | "subtitle", value: string) => {
      setRoomSigns((prev) => {
        const next: RoomSignsState = {
          ...prev,
          [signId]: {
            ...prev[signId],
            [field]: value,
          },
        };
        saveRoomSigns(next);
        return next;
      });
    },
    []
  );

  const handleResetSigns = useCallback(() => {
    setRoomSigns(DEFAULT_ROOM_SIGNS);
    saveRoomSigns(DEFAULT_ROOM_SIGNS);
  }, []);

  const hasOpenModal = editingSignId !== null || selectedExhibit !== null;

  const handleOverlayClick = useCallback(() => {
    if (hasOpenModal) return;
    lockTriggerRef.current?.();
  }, [hasOpenModal]);

  const handleDoneEditing = useCallback(() => {
    setEditingSignId(null);
    lockTriggerRef.current?.();
  }, []);

  const handleResumeFromExhibit = useCallback(() => {
    setSelectedExhibit(null);
    lockTriggerRef.current?.();
  }, []);

  const activeSignPlacement = editingSignId
    ? ROOM_SIGN_PLACEMENTS.find((p) => p.id === editingSignId)
    : null;
  const activeSignContent = editingSignId ? roomSigns[editingSignId] : null;

  return (
    <div className="fixed inset-0 h-screen w-screen overflow-hidden bg-black text-white select-none">
      {isClient && (
        <Canvas
          dpr={[1, 2]}
          camera={{
            fov: 72,
            near: 0.1,
            far: 220,
            position: MUSEUM_SPAWN_POINT,
          }}
          gl={{
            antialias: true,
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
            roomSigns={roomSigns}
            onEditSign={handleEditSign}
            onSelectExhibit={handleSelectExhibit}
          />
        </Canvas>
      )}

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

      {/* Extensible Interaction Prompt (exhibits & doorway signs) */}
      {isLocked && hoveredTarget && (
        <div className="pointer-events-none fixed bottom-12 left-1/2 z-10 -translate-x-1/2">
          <div className="border border-white/20 bg-black/75 px-4 py-1.5 text-xs tracking-[0.2em] uppercase text-white/90 backdrop-blur-xs">
            [E] {hoveredTarget.actionHint ?? hoveredTarget.label}
          </div>
        </div>
      )}

      {/* Exhibit Description Popup Modal */}
      {!isLocked && selectedExhibit && (
        <div
          className="fixed inset-0 z-30 flex items-center justify-center bg-black/75 px-4 backdrop-blur-xs"
          onClick={() => setSelectedExhibit(null)}
        >
          <article
            role="dialog"
            aria-modal="true"
            aria-labelledby="exhibit-modal-title"
            className="w-full max-w-xl border border-white/20 bg-black/92 p-6 shadow-[0_0_48px_rgba(0,0,0,0.95)] sm:p-7 select-text"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 border-b border-white/10 pb-4">
              <div>
                <p className="text-[10px] tracking-[0.35em] uppercase text-cyan-300/80">
                  {selectedExhibit.roomName} · {selectedExhibit.horizon}
                </p>
                <h2
                  id="exhibit-modal-title"
                  className="mt-1.5 text-xl font-light tracking-[0.18em] uppercase text-white sm:text-2xl"
                >
                  {selectedExhibit.title}
                </h2>
                <p className="mt-1 text-xs tracking-[0.12em] uppercase text-white/45">
                  {selectedExhibit.category}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedExhibit(null)}
                className="cursor-pointer border border-white/15 px-3 py-1 text-[10px] tracking-[0.2em] uppercase text-white/60 transition-colors hover:border-white/45 hover:text-white"
              >
                Fermer
              </button>
            </div>

            <div className="mt-5 space-y-4">
              <p className="text-sm font-medium tracking-[0.03em] text-white/90">
                {selectedExhibit.tagline}
              </p>

              <div className="space-y-3 text-sm leading-relaxed text-white/65">
                {selectedExhibit.description.map((paragraph, idx) => (
                  <p key={idx}>{paragraph}</p>
                ))}
              </div>
            </div>

            {/* Technical metadata strip */}
            <div className="mt-6 grid grid-cols-1 gap-2 border-t border-white/10 pt-4 sm:grid-cols-3">
              {selectedExhibit.specs.map((spec) => (
                <div
                  key={spec.label}
                  className="border border-white/10 bg-white/[0.02] px-3 py-2"
                >
                  <p className="text-[9px] tracking-[0.25em] uppercase text-white/40">
                    {spec.label}
                  </p>
                  <p className="mt-0.5 text-xs tracking-[0.06em] text-white/85">
                    {spec.value}
                  </p>
                </div>
              ))}
            </div>

            <div className="mt-6 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={handleResumeFromExhibit}
                className="cursor-pointer border border-white/30 bg-white/5 px-5 py-2 text-[11px] tracking-[0.25em] uppercase text-white transition-colors hover:border-cyan-300/70 hover:bg-cyan-400/10"
              >
                Reprendre l&apos;exploration
              </button>
            </div>
          </article>
        </div>
      )}

      {/* Live 3D Doorway Sign Editor Modal */}
      {!isLocked && editingSignId && activeSignPlacement && activeSignContent && (
        <div
          className="fixed inset-0 z-30 flex items-center justify-center bg-black/75 px-4 backdrop-blur-xs"
          onClick={() => setEditingSignId(null)}
        >
          <div
            className="w-full max-w-lg border border-white/20 bg-black/90 p-6 shadow-[0_0_40px_rgba(0,0,0,0.9)] select-text"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-5 flex items-center justify-between gap-4">
              <div>
                <p className="text-[10px] tracking-[0.35em] uppercase text-white/45">
                  Panneaux des salles
                </p>
                <h2 className="mt-1 text-base font-light tracking-[0.22em] uppercase text-white">
                  {activeSignPlacement.roomLabel}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setEditingSignId(null)}
                className="cursor-pointer border border-white/15 px-2.5 py-1 text-[10px] tracking-[0.2em] uppercase text-white/60 transition-colors hover:border-white/40 hover:text-white"
              >
                Fermer
              </button>
            </div>

            {/* Room selector tabs */}
            <div className="mb-5 grid grid-cols-3 gap-2">
              {ROOM_SIGN_PLACEMENTS.map((item) => {
                const isActive = item.id === editingSignId;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setEditingSignId(item.id)}
                    className={`cursor-pointer border px-2 py-2 text-[10px] tracking-[0.2em] uppercase transition-colors ${
                      isActive
                        ? "border-cyan-400/70 bg-cyan-400/10 text-cyan-200"
                        : "border-white/15 bg-white/[0.02] text-white/55 hover:border-white/35 hover:text-white/85"
                    }`}
                  >
                    {item.id === "left"
                      ? "Futur proche"
                      : item.id === "back"
                        ? "Futur lointain"
                        : "Futur moyen"}
                  </button>
                );
              })}
            </div>

            <form
              className="space-y-4"
              onSubmit={(e) => {
                e.preventDefault();
                handleDoneEditing();
              }}
            >
              <div>
                <label
                  htmlFor="sign-title-input"
                  className="mb-1.5 block text-[10px] tracking-[0.25em] uppercase text-white/55"
                >
                  Titre
                </label>
                <input
                  id="sign-title-input"
                  type="text"
                  maxLength={60}
                  value={activeSignContent.title}
                  onChange={(e) =>
                    handleSignFieldChange(editingSignId, "title", e.target.value)
                  }
                  placeholder="Annoncer le thème de la salle..."
                  autoFocus
                  className="w-full border border-white/20 bg-black px-3.5 py-2.5 text-sm tracking-[0.1em] text-white placeholder-white/25 outline-none transition-colors focus:border-cyan-400/70"
                />
              </div>

              <div>
                <label
                  htmlFor="sign-subtitle-input"
                  className="mb-1.5 block text-[10px] tracking-[0.25em] uppercase text-white/55"
                >
                  Sous-titre / Description (Optionnel)
                </label>
                <input
                  id="sign-subtitle-input"
                  type="text"
                  maxLength={100}
                  value={activeSignContent.subtitle}
                  onChange={(e) =>
                    handleSignFieldChange(editingSignId, "subtitle", e.target.value)
                  }
                  placeholder="Courte description du contenu de la salle..."
                  className="w-full border border-white/20 bg-black px-3.5 py-2.5 text-sm tracking-[0.06em] text-white placeholder-white/25 outline-none transition-colors focus:border-cyan-400/70"
                />
              </div>

              <div className="flex items-center justify-between pt-2">
                <button
                  type="button"
                  onClick={handleResetSigns}
                  className="cursor-pointer text-[10px] tracking-[0.2em] uppercase text-white/40 transition-colors hover:text-white/80"
                >
                  Réinitialiser
                </button>
                <button
                  type="submit"
                  className="cursor-pointer border border-white/30 bg-white/5 px-5 py-2 text-[11px] tracking-[0.25em] uppercase text-white transition-colors hover:border-cyan-300/70 hover:bg-cyan-400/10"
                >
                  Valider &amp; Explorer
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Semi-Transparent Start / Pause Overlay */}
      {!isLocked && !hasOpenModal && (
        <div
          role="button"
          tabIndex={0}
          onClick={handleOverlayClick}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              handleOverlayClick();
            }
          }}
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
              <div className="border border-white/25 bg-black/50 px-7 py-2.5 text-xs tracking-[0.3em] uppercase text-white/90 transition-colors hover:border-white/60 hover:text-white">
                Click to explore
              </div>

              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setEditingSignId("left");
                }}
                className="cursor-pointer border border-white/15 bg-black/45 px-5 py-2.5 text-xs tracking-[0.25em] uppercase text-white/65 transition-colors hover:border-cyan-300/60 hover:text-white"
              >
                Modifier les panneaux
              </button>
            </div>

            <div className="mt-2 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-[11px] tracking-[0.16em] uppercase text-white/50">
              <span>WASD / ZQSD / Arrows · Move</span>
              <span>Shift · Sprint</span>
              <span>C · Crouch</span>
              <span>Space · Jump</span>
              <span>E / Clic · Interagir</span>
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
