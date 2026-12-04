import type { ReactNode } from "react";
import type { Era } from "../museums";

/** Silhouette commune, tête à gauche. */
const BODY = "M14 104C34 62 86 34 150 34c50 0 92 26 112 54 6 5 6 19 0 24-20 30-62 58-112 58-64 0-116-28-136-66Z";
const TAIL = "M252 96c20-10 36-40 60-46-6 20-14 34-14 50s8 32 14 52c-24-8-40-38-60-46Z";
const TOP_FIN = "M96 48c18-30 60-42 108-30-8 8-10 20-6 34Z";
const BOTTOM_FIN = "M130 164c8 20 28 32 58 30-6-8-8-20-4-34Z";
const SIDE_FIN = "M104 134c18-2 38 6 48 22-18 6-38 0-48-22Z";

const palettes: Record<Era, [string, string, string]> = {
  // haut du corps, bas du corps, nageoires
  past: ["#a8652f", "#f0cf8e", "#b9743a"],
  present: ["#f26a3d", "#ffd27a", "#ee8240"],
  future: ["#0a2a55", "#0d6c8f", "#0f4f80"],
};

export function FishShape({ era, children }: { era: Era; children: ReactNode }) {
  const [top, bottom, fin] = palettes[era];
  const skin = `fish-skin-${era}`;
  const clip = `fish-clip-${era}`;

  return (
    <>
      <defs>
        <linearGradient id={skin} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={top} />
          <stop offset="1" stopColor={bottom} />
        </linearGradient>
        <clipPath id={clip}>
          <path d={BODY} />
        </clipPath>
      </defs>

      <g className="fish-outline">
        <g className="fish-tail">
          <path d={TAIL} fill={fin} />
          <path className="fish-ray" d="M262 96l40-34M264 102h30M262 108l40 34" />
        </g>
        <g className="fish-fin fish-fin-top">
          <path d={TOP_FIN} fill={fin} />
          <path className="fish-ray" d="M120 44l14-17M148 38l12-19M176 40l10-17" />
        </g>
        <g className="fish-fin fish-fin-bottom">
          <path d={BOTTOM_FIN} fill={fin} />
        </g>
        <path d={BODY} fill={`url(#${skin})`} />
      </g>

      <g clipPath={`url(#${clip})`}>{children}</g>
      <path className="fish-contour" d={BODY} />

      {/* Tête */}
      <path className="fish-gill" d="M82 62c16 22 16 62 0 86" />
      <circle className="fish-eye" cx="50" cy="90" r="11" />
      <circle className="fish-pupil" cx="48" cy="90" r="6" />
      <circle cx="45.5" cy="87" r="2.2" fill="#fff" />
      <path className="fish-mouth" d="M16 108q12 6 22 2" />

      {/* Sur le poisson du passé, la nageoire est reculée pour laisser voir le nœud papillon. */}
      <g transform={era === "past" ? "translate(44 4)" : undefined}>
        <g className="fish-fin fish-fin-side">
          <path className="fish-contour" d={SIDE_FIN} fill={fin} />
        </g>
      </g>
    </>
  );
}
