import { useCallback, useEffect, useRef, useState, type MouseEvent } from "react";
import { useNavigate } from "react-router";
import { PHONE_QUERY, REDUCED_MOTION_QUERY } from "./media";

const DURATION = 1000;

export type Depart = (event: MouseEvent<HTMLAnchorElement>, to: string) => void;

/**
 * Au clic, le poisson nage vers le centre de l'écran en s'éloignant, puis on navigue.
 * Sur téléphone ou en mouvement réduit, on laisse <Link> naviguer immédiatement.
 */
export function useDeparture() {
  const navigate = useNavigate();
  const [leaving, setLeaving] = useState(false);
  const running = useRef<Animation | null>(null);

  const depart = useCallback<Depart>(
    (event, to) => {
      // Ouverture dans un nouvel onglet, etc. : comportement natif du lien.
      if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      if (running.current) return event.preventDefault();
      if (matchMedia(PHONE_QUERY).matches || matchMedia(REDUCED_MOTION_QUERY).matches) return;

      const link = event.currentTarget;
      const body = link.querySelector<HTMLElement>(".fish-depart");
      if (!body) return;
      event.preventDefault();

      const box = link.getBoundingClientRect();
      const x = window.innerWidth / 2 - (box.left + box.width / 2);
      const y = window.innerHeight / 2 - (box.top + box.height / 2);

      link.classList.add("fish-leaving");
      setLeaving(true);
      running.current = body.animate(
        [
          { transform: "translate(0, 0) scale(1)", opacity: 1 },
          { transform: `translate(${x * 0.55}px, ${y * 0.55}px) scale(0.55)`, opacity: 1, offset: 0.45 },
          { transform: `translate(${x}px, ${y}px) scale(0.06)`, opacity: 0 },
        ],
        { duration: DURATION, easing: "cubic-bezier(0.4, 0, 0.6, 1)", fill: "forwards" },
      );
      // `finished` est rejetée si l'animation est annulée (départ de la page) : on n'insiste pas.
      running.current.finished.then(() => navigate(to), () => {});
    },
    [navigate],
  );

  useEffect(() => () => running.current?.cancel(), []);

  return { leaving, depart };
}
