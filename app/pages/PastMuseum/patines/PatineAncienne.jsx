// <Patine /> : les effets de vieillissement partagés par toutes les œuvres.
// Chaque salle la place une seule fois (voir composants/Salle.jsx, via donnees/salles.js).
// Les œuvres y font référence avec filter="url(#patine)", fill="url(#hach)", etc.
//
// Réglages utiles :
//  - DEFORMATION : bords irréguliers (0 = net, 3 = ancien, 6 = très abîmé)
//  - SATURATION  : couleurs passées (1 = neuf, 0.7 = ancien, 0.4 = très délavé)
//  - GRAIN       : intensité de la texture (0 = aucune, 0.7 = ancien)

export const REGLAGES_PATINE = {
  DEFORMATION: 3,
  SATURATION: 0.7,
  GRAIN: 0.7,
};

export default function Patine({ reglages = REGLAGES_PATINE }) {
  const { DEFORMATION, SATURATION, GRAIN } = reglages;
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      style={{ position: "absolute", width: 0, height: 0, overflow: "hidden" }}
    >
      <defs>
        {/* Le filtre principal : bords irréguliers + couleurs passées + grain */}
        <filter id="patine" x="-5%" y="-5%" width="110%" height="110%">
          <feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="2" seed="7" result="ondes" />
          <feDisplacementMap
            in="SourceGraphic"
            in2="ondes"
            scale={DEFORMATION}
            xChannelSelector="R"
            yChannelSelector="G"
            result="deforme"
          />
          {/* Chrome/Opera déplacent les pixels sans lissage (bords en escalier) :
              un flou très léger adoucit les marches, sans perdre l'effet ancien. */}
          <feGaussianBlur in="deforme" stdDeviation="0.45" result="deformeLisse" />
          <feColorMatrix in="deformeLisse" type="saturate" values={SATURATION} result="terni" />
          <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="3" seed="2" result="bruit" />
          <feColorMatrix
            in="bruit"
            type="matrix"
            values={`0 0 0 0 0.3  0 0 0 0 0.2  0 0 0 0 0.1  ${GRAIN} 0 0 0 -0.22`}
            result="grain"
          />
          <feComposite in="grain" in2="terni" operator="in" result="grainDecoupe" />
          <feBlend in="grainDecoupe" in2="terni" mode="multiply" />
        </filter>

        {/* Bords de papier brunis */}
        <radialGradient id="brule" cx="50%" cy="50%" r="68%">
          <stop offset="55%" stopColor="#7A5528" stopOpacity="0" />
          <stop offset="100%" stopColor="#6B4520" stopOpacity="0.55" />
        </radialGradient>

        {/* Décoloration par le soleil (haut des tissus) */}
        <linearGradient id="soleil" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#F4EEDC" stopOpacity="0.28" />
          <stop offset="0.55" stopColor="#F4EEDC" stopOpacity="0" />
        </linearGradient>

        {/* Hachures de gravure */}
        <pattern id="hach" width="3" height="3" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <line x1="0" y1="0" x2="0" y2="3" stroke="#4A3826" strokeWidth="0.7" />
        </pattern>
        <pattern id="hach2" width="4" height="4" patternUnits="userSpaceOnUse" patternTransform="rotate(-40)">
          <line x1="0" y1="0" x2="0" y2="4" stroke="#4A3826" strokeWidth="0.45" />
        </pattern>

        {/* Points de broderie (un « x » par pixel de laine) */}
        <pattern id="point" x="40" y="42" width="8" height="8" patternUnits="userSpaceOnUse">
          <path d="M1.5 1.5 L6.5 6.5 M6.5 1.5 L1.5 6.5" stroke="#000" strokeOpacity="0.13" strokeWidth="0.8" />
        </pattern>

        {/* Trame du tissu */}
        <pattern id="fil" width="4" height="3" patternUnits="userSpaceOnUse">
          <rect width="4" height="1" fill="#000" opacity="0.1" />
        </pattern>
      </defs>
    </svg>
  );
}
