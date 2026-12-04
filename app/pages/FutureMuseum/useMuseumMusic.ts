import { useCallback, useEffect, useRef, useState } from "react";

const MUSIC_CANDIDATES = [
  "/audio/future-museum/ambient.mp3",
  "/audio/future-museum/ambient.ogg",
  "/audio/future-museum/ambient.webm",
  "/audio/future-museum/ambient.wav",
] as const;

const MUTE_STORAGE_KEY = "zigottos:future-museum:music-muted";
const TARGET_VOLUME = 0.35;
const FADE_DURATION_MS = 1200;

function isTypingTarget(target: EventTarget | null): boolean {
  const el = target as HTMLElement | null;
  if (!el) return false;
  const tag = el.tagName;
  return tag === "INPUT" || tag === "TEXTAREA" || el.isContentEditable;
}

export interface MuseumMusicState {
  /** True once a valid audio file has been found in `public/audio/future-museum/` */
  isAvailable: boolean;
  /** Whether the user has muted background music */
  isMuted: boolean;
  /** Trigger playback (call from a user gesture such as "Click to explore") */
  start: () => void;
  /** Toggle mute/unmute */
  toggleMute: () => void;
}

/**
 * Automatically detects and plays looping ambient music placed in
 * `public/audio/future-museum/ambient.{mp3,ogg,webm,wav}` with smooth fade-in,
 * autoplay-policy compliance, `M` mute toggle, and clean disposal on unmount.
 */
export function useMuseumMusic(): MuseumMusicState {
  const [isAvailable, setIsAvailable] = useState(false);
  const [isMuted, setIsMuted] = useState(false);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const fadeRafRef = useRef<number | null>(null);
  const isMutedRef = useRef(false);
  const wantsPlayRef = useRef(false);

  const cancelFade = useCallback(() => {
    if (fadeRafRef.current !== null) {
      cancelAnimationFrame(fadeRafRef.current);
      fadeRafRef.current = null;
    }
  }, []);

  const fadeVolume = useCallback(
    (audio: HTMLAudioElement, to: number, durationMs: number, onComplete?: () => void) => {
      cancelFade();
      const from = audio.volume;
      if (Math.abs(to - from) < 0.002 || durationMs <= 0) {
        audio.volume = Math.max(0, Math.min(1, to));
        onComplete?.();
        return;
      }

      const startTime = performance.now();
      const step = (now: number) => {
        const progress = Math.min(1, (now - startTime) / durationMs);
        const eased = progress * (2 - progress); // ease-out quad
        audio.volume = Math.max(0, Math.min(1, from + (to - from) * eased));
        if (progress < 1) {
          fadeRafRef.current = requestAnimationFrame(step);
        } else {
          fadeRafRef.current = null;
          onComplete?.();
        }
      };

      fadeRafRef.current = requestAnimationFrame(step);
    },
    [cancelFade]
  );

  const playIfAllowed = useCallback(() => {
    const audio = audioRef.current;
    if (!audio || isMutedRef.current) return;

    if (!audio.paused) {
      fadeVolume(audio, TARGET_VOLUME, 400);
      return;
    }

    audio.volume = 0;
    const playPromise = audio.play();
    if (playPromise) {
      playPromise
        .then(() => {
          if (!isMutedRef.current && audioRef.current === audio) {
            fadeVolume(audio, TARGET_VOLUME, FADE_DURATION_MS);
          }
        })
        .catch(() => {
          // Blocked until next user gesture — will retry on interaction
        });
    }
  }, [fadeVolume]);

  const start = useCallback(() => {
    wantsPlayRef.current = true;
    playIfAllowed();
  }, [playIfAllowed]);

  const toggleMute = useCallback(() => {
    setIsMuted((prev) => {
      const next = !prev;
      isMutedRef.current = next;
      try {
        window.localStorage.setItem(MUTE_STORAGE_KEY, next ? "1" : "0");
      } catch {
        // Ignore storage errors
      }

      const audio = audioRef.current;
      if (audio) {
        if (next) {
          fadeVolume(audio, 0, 300, () => {
            if (isMutedRef.current) audio.pause();
          });
        } else {
          wantsPlayRef.current = true;
          playIfAllowed();
        }
      }
      return next;
    });
  }, [fadeVolume, playIfAllowed]);

  // Hydrate mute preference & probe for an ambient audio track on client mount
  useEffect(() => {
    if (typeof window === "undefined") return;

    try {
      const saved = window.localStorage.getItem(MUTE_STORAGE_KEY) === "1";
      isMutedRef.current = saved;
      setIsMuted(saved);
    } catch {
      // Ignore storage errors
    }

    const controller = new AbortController();
    let disposed = false;

    async function detectAndInitAudio() {
      for (const url of MUSIC_CANDIDATES) {
        try {
          const res = await fetch(url, {
            method: "HEAD",
            signal: controller.signal,
          });
          if (!res.ok) continue;

          const contentType = (res.headers.get("content-type") ?? "").toLowerCase();
          if (contentType.includes("text/html")) continue;

          if (disposed) return;

          const audio = new Audio(url);
          audio.loop = true;
          audio.preload = "auto";
          audio.volume = 0;
          audioRef.current = audio;
          setIsAvailable(true);

          if (wantsPlayRef.current && !isMutedRef.current) {
            playIfAllowed();
          }
          return;
        } catch {
          if (disposed) return;
        }
      }
    }

    void detectAndInitAudio();

    return () => {
      disposed = true;
      controller.abort();
      cancelFade();
      const audio = audioRef.current;
      if (audio) {
        audio.pause();
        audio.removeAttribute("src");
        audio.load();
        audioRef.current = null;
      }
    };
  }, [cancelFade, playIfAllowed]);

  // Keyboard shortcut: press `M` to mute/unmute when music is available
  useEffect(() => {
    if (!isAvailable) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.repeat || isTypingTarget(event.target)) return;
      if (event.code === "KeyM" || event.key.toLowerCase() === "m") {
        toggleMute();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isAvailable, toggleMute]);

  return {
    isAvailable,
    isMuted,
    start,
    toggleMute,
  };
}
