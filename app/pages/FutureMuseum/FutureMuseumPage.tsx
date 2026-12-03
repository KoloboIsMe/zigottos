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
import type { InteractableData, RoomSignId, RoomSignsState } from "./types";

export function FutureMuseumPage() {
  const [isClient, setIsClient] = useState(false);
  const [isLocked, setIsLocked] = useState(false);
  const [hoveredTarget, setHoveredTarget] = useState<InteractableData | null>(null);
  const [roomSigns, setRoomSigns] = useState<RoomSignsState>(DEFAULT_ROOM_SIGNS);
  const [editingSignId, setEditingSignId] = useState<RoomSignId | null>(null);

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

  // Allow Esc to close the sign editor cleanly
  useEffect(() => {
    if (!editingSignId) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setEditingSignId(null);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [editingSignId]);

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
    // Extensible hook for future museum exhibits
  }, []);

  const handleEditSign = useCallback((signId: RoomSignId) => {
    if (typeof document !== "undefined" && document.pointerLockElement) {
      document.exitPointerLock();
    }
    setEditingSignId(signId);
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

  const handleOverlayClick = useCallback(() => {
    if (editingSignId) return;
    lockTriggerRef.current?.();
  }, [editingSignId]);

  const handleDoneEditing = useCallback(() => {
    setEditingSignId(null);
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

      {/* Extensible Interaction Prompt (doorway signs & future exhibits) */}
      {isLocked && hoveredTarget && (
        <div className="pointer-events-none fixed bottom-12 left-1/2 z-10 -translate-x-1/2">
          <div className="border border-white/20 bg-black/75 px-4 py-1.5 text-xs tracking-[0.2em] uppercase text-white/90 backdrop-blur-xs">
            [E] {hoveredTarget.actionHint ?? hoveredTarget.label}
          </div>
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
                  Doorway Signage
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
                Close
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
                      ? "Left Room"
                      : item.id === "back"
                        ? "Back Room"
                        : "Right Room"}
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
                  Title
                </label>
                <input
                  id="sign-title-input"
                  type="text"
                  maxLength={60}
                  value={activeSignContent.title}
                  onChange={(e) =>
                    handleSignFieldChange(editingSignId, "title", e.target.value)
                  }
                  placeholder="Announce room theme..."
                  autoFocus
                  className="w-full border border-white/20 bg-black px-3.5 py-2.5 text-sm tracking-[0.1em] text-white placeholder-white/25 outline-none transition-colors focus:border-cyan-400/70"
                />
              </div>

              <div>
                <label
                  htmlFor="sign-subtitle-input"
                  className="mb-1.5 block text-[10px] tracking-[0.25em] uppercase text-white/55"
                >
                  Subtitle / Description (Optional)
                </label>
                <input
                  id="sign-subtitle-input"
                  type="text"
                  maxLength={100}
                  value={activeSignContent.subtitle}
                  onChange={(e) =>
                    handleSignFieldChange(editingSignId, "subtitle", e.target.value)
                  }
                  placeholder="Short description of upcoming exhibits..."
                  className="w-full border border-white/20 bg-black px-3.5 py-2.5 text-sm tracking-[0.06em] text-white placeholder-white/25 outline-none transition-colors focus:border-cyan-400/70"
                />
              </div>

              <div className="flex items-center justify-between pt-2">
                <button
                  type="button"
                  onClick={handleResetSigns}
                  className="cursor-pointer text-[10px] tracking-[0.2em] uppercase text-white/40 transition-colors hover:text-white/80"
                >
                  Reset Defaults
                </button>
                <button
                  type="submit"
                  className="cursor-pointer border border-white/30 bg-white/5 px-5 py-2 text-[11px] tracking-[0.25em] uppercase text-white transition-colors hover:border-cyan-300/70 hover:bg-cyan-400/10"
                >
                  Done &amp; Explore
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Semi-Transparent Start / Pause Overlay */}
      {!isLocked && !editingSignId && (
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
                Edit Room Signs
              </button>
            </div>

            <div className="mt-2 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-[11px] tracking-[0.16em] uppercase text-white/50">
              <span>WASD / ZQSD / Arrows · Move</span>
              <span>Shift · Sprint</span>
              <span>C · Crouch</span>
              <span>Space · Jump</span>
              <span>E · Interact / Edit Sign</span>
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
