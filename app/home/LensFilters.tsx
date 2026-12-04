import { LENS_SIZES } from "./bubble";

/**
 * Carte de déplacement d'une lentille : rouge = décalage horizontal, vert = vertical,
 * gris neutre = aucun déplacement. Une échelle négative va chercher les pixels vers
 * le centre, ce qui agrandit légèrement ce qui est derrière la bulle.
 */
const lensMap = `data:image/svg+xml,${encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64">
    <linearGradient id="r"><stop stop-color="#000"/><stop offset="1" stop-color="#f00"/></linearGradient>
    <linearGradient id="g" x2="0" y2="1"><stop stop-color="#000"/><stop offset="1" stop-color="#0f0"/></linearGradient>
    <radialGradient id="edge"><stop offset=".45" stop-color="#808000" stop-opacity="0"/><stop offset="1" stop-color="#808000"/></radialGradient>
    <rect width="64" height="64" fill="url(#r)"/>
    <rect width="64" height="64" fill="url(#g)" style="mix-blend-mode:screen"/>
    <circle cx="32" cy="32" r="32" fill="url(#edge)"/>
  </svg>`,
)}`;

export function LensFilters() {
  return (
    <svg width="0" height="0" className="lens-filters">
      {LENS_SIZES.map((size) => (
        <filter
          key={size}
          id={`bubble-lens-${size}`}
          x="0"
          y="0"
          width={size}
          height={size}
          filterUnits="userSpaceOnUse"
          colorInterpolationFilters="sRGB"
        >
          <feImage href={lensMap} x="0" y="0" width={size} height={size} preserveAspectRatio="none" result="map" />
          <feDisplacementMap in="SourceGraphic" in2="map" scale={-size * 0.14} xChannelSelector="R" yChannelSelector="G" />
        </filter>
      ))}
    </svg>
  );
}
