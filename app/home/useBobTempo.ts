import { useCallback, useEffect, useRef } from "react";

const SLOW_RATE = 0.15;
const EASING = 0.08; // part de l'écart rattrapée à chaque image

/**
 * Ralentit puis relance l'ondulation d'un poisson sans à-coup.
 * Changer `animation-duration` en CSS ferait sauter le poisson : on agit donc sur
 * la vitesse de lecture. Au retour, on rattrape le retard pour reformer la vague.
 * La boucle requestAnimationFrame ne tourne que pendant la transition.
 */
export function useBobTempo() {
  const bobRef = useRef<HTMLSpanElement>(null);
  const frame = useRef(0);
  const origin = useRef<number | null>(null);

  const drive = useCallback((slow: boolean) => {
    cancelAnimationFrame(frame.current);
    const animation = bobRef.current?.getAnimations()[0];
    if (!animation) return; // mouvement réduit : rien à piloter

    const now = () => Number(document.timeline.currentTime);
    // Décalage entre l'horloge du document et l'animation avant toute perturbation.
    origin.current ??= now() - Number(animation.currentTime);

    const step = () => {
      const timing = animation.effect!.getComputedTiming();
      const cycle = Number(timing.duration) * 2; // aller + retour (alternate)
      const drift = now() - origin.current! - Number(animation.currentTime);
      const lag = ((((drift + cycle / 2) % cycle) + cycle) % cycle) - cycle / 2;
      const target = slow ? SLOW_RATE : Math.min(1.6, Math.max(0.5, 1 + lag / 1500));
      const rate = animation.playbackRate + (target - animation.playbackRate) * EASING;
      const settled = slow
        ? Math.abs(rate - SLOW_RATE) < 0.005
        : Math.abs(lag) < 15 && Math.abs(rate - 1) < 0.02;

      animation.playbackRate = settled ? target : rate;
      if (!settled) frame.current = requestAnimationFrame(step);
      else if (!slow) animation.playbackRate = 1;
    };
    step();
  }, []);

  useEffect(() => () => cancelAnimationFrame(frame.current), []);

  return {
    bobRef,
    slowDown: useCallback(() => drive(true), [drive]),
    resume: useCallback(() => drive(false), [drive]),
  };
}
