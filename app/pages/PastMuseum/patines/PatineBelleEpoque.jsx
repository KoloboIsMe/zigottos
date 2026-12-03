// <Salle4Defs /> : patine LÉGÈRE et matières de la salle 4 (styles 1880-1935).
// Plus jeune que la salle 2 : bords moins déformés, couleurs moins passées, grain plus fin.
// À placer UNE SEULE FOIS dans la page de la salle.

export const PATINE_SALLE4 = {
  DEFORMATION: 0.5, // salle 2 : 3
  SATURATION: 0.85, // salle 2 : 0.7
  GRAIN: 0.25, // salle 2 : 0.7
};

function Degrade({ id, couleurs, horizontal = false }) {
  return (
    <linearGradient id={id} x1="0" y1="0" x2={horizontal ? "1" : "0"} y2={horizontal ? "0" : "1"}>
      {couleurs.map((c, i) => (
        <stop key={i} offset={i / (couleurs.length - 1)} stopColor={c} />
      ))}
    </linearGradient>
  );
}

export default function Salle4Defs({ reglages = PATINE_SALLE4 }) {
  const { DEFORMATION, SATURATION, GRAIN } = reglages;
  return (
    <svg aria-hidden="true" focusable="false" style={{ position: "absolute", width: 0, height: 0, overflow: "hidden" }}>
      <defs>
        <filter id="s4-patine" x="-5%" y="-5%" width="110%" height="110%" colorInterpolationFilters="sRGB">
          <feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="2" seed="11" result="ondes" />
          <feDisplacementMap in="SourceGraphic" in2="ondes" scale={DEFORMATION} xChannelSelector="R" yChannelSelector="G" result="deforme" />
          <feColorMatrix in="deforme" type="saturate" values={SATURATION} result="terni" />
          <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="3" seed="4" result="bruit" />
          <feColorMatrix in="bruit" type="matrix" values={`0 0 0 0 0.3  0 0 0 0 0.22  0 0 0 0 0.12  ${GRAIN} 0 0 0 -0.16`} result="grain" />
          <feComposite in="grain" in2="terni" operator="in" result="grainDecoupe" />
          <feBlend in="grainDecoupe" in2="terni" mode="multiply" />
        </filter>
        <filter id="s4-flou" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="3.5" />
        </filter>

        {/* Bois d'acajou, velours, laiton, papier */}
        <Degrade id="s4-acajou" couleurs={["#93452A", "#6A2C18", "#4A1C0E"]} />
        <Degrade id="s4-acajou-h" couleurs={["#5A2414", "#8A3E24", "#5A2414"]} horizontal />
        <radialGradient id="s4-velours" cx="50%" cy="40%" r="75%">
          <stop offset="0" stopColor="#7E2633" />
          <stop offset="1" stopColor="#3C0D16" />
        </radialGradient>
        <Degrade id="s4-laiton" couleurs={["#F3DC92", "#C29A45", "#86652A"]} />
        <Degrade id="s4-papier" couleurs={["#F4ECD6", "#E4D5B0"]} />
        <Degrade id="s4-pcb" couleurs={["#4C8A56", "#2E5E38"]} />
        <Degrade id="s4-metal" couleurs={["#F2F2EE", "#A8A9A4", "#D9DAD5"]} />

        {/* Marbre du socle */}
        <Degrade id="s4-marbre" couleurs={["#F4F1EA", "#E2DDD2", "#CFC9BC"]} horizontal />

        {/* Lustre : verre opalin et halo des ampoules */}
        <Degrade id="s4-opaline" couleurs={["#FFF6E0", "#EBCB8C"]} />
        <radialGradient id="s4-halo" cx="50%" cy="50%" r="50%">
          <stop offset="0" stopColor="#FFE9A8" stopOpacity="0.95" />
          <stop offset="0.4" stopColor="#FFD77A" stopOpacity="0.45" />
          <stop offset="1" stopColor="#FFD77A" stopOpacity="0" />
        </radialGradient>

        {/* Projecteur de musée */}
        <linearGradient id="s4-lumiere" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#FFF6DC" stopOpacity="0.22" />
          <stop offset="1" stopColor="#FFF6DC" stopOpacity="0" />
        </linearGradient>

        {/* Affiche Art déco : ciel au crépuscule et mer */}
        <Degrade id="s4-ciel" couleurs={["#1F3A4A", "#4F6E78", "#E3A35A", "#F3CF85"]} />
        <Degrade id="s4-mer" couleurs={["#2A5E66", "#163842"]} />
      </defs>
    </svg>
  );
}
