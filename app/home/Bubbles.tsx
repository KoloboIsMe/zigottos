import { useEffect, useState, type CSSProperties } from "react";
import { LensFilters } from "./LensFilters";
import { createBubble, type BubbleSpec } from "./bubble";
import { LENS_QUERY } from "./media";

/** Nombre d'emplacements fixes : il ne peut donc jamais y avoir plus de bulles que cela. */
const MAX_BUBBLES = 15;

function Bubble({ slot }: { slot: number }) {
  const [bubble, setBubble] = useState<BubbleSpec | null>(null);

  // Tirage après montage seulement : le rendu serveur ne contient aucune bulle.
  useEffect(() => {
    // Premières apparitions échelonnées sur une vingtaine de secondes.
    setBubble(createBubble(0, 0.8 + slot * 1.3 + Math.random()));
  }, [slot]);

  if (!bubble) return null;

  return (
    <i
      key={bubble.id} // nouvel élément = nouvelle animation
      className={`bubble ${bubble.lens ? `bubble-lens-${bubble.size}` : ""}`}
      style={
        {
          "--size": `${bubble.size}px`,
          "--x": `${bubble.x}%`,
          "--sway": `${bubble.sway}px`,
          "--duration": `${bubble.duration}s`,
          "--delay": `${bubble.delay}s`,
        } as CSSProperties
      }
      onAnimationEnd={(e) => {
        if (e.animationName === "bubble-rise") setBubble(createBubble(bubble.id + 1, Math.random() * 3));
      }}
    />
  );
}

export function Bubbles() {
  const [refraction, setRefraction] = useState(false);

  useEffect(() => {
    // Seul Chromium applique un filtre SVG dans backdrop-filter. Safari accepte la syntaxe
    // sans l'appliquer, donc @supports ne suffit pas : `userAgentData` sert à le reconnaître.
    setRefraction("userAgentData" in navigator && matchMedia(LENS_QUERY).matches);
  }, []);

  return (
    <div className={`bubbles ${refraction ? "bubbles-refract" : ""}`} aria-hidden="true">
      {refraction && <LensFilters />}
      {Array.from({ length: MAX_BUBBLES }, (_, slot) => (
        <Bubble key={slot} slot={slot} />
      ))}
    </div>
  );
}
