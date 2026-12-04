export const VIEWBOX = "0 0 240 330";

// Œuvre : Apple Watch (2015), présentée comme un sphygmographe, l'instrument
// inventé en 1860 par Étienne-Jules Marey pour dessiner le pouls sur une bande
// de papier. La montre affiche son cœur qui bat ; à chaque battement, le stylet
// en laiton se soulève et trace la pulsation sur le papier qui défile.
// Le cadre <svg>, le titre et les métadonnées sont ajoutés par <Oeuvre />.

const SERIF = "'IM Fell English', Georgia, 'Times New Roman', serif";
const SANS = "-apple-system, 'Helvetica Neue', Helvetica, Arial, sans-serif";

// Un battement de cœur dure PERIODE secondes et fait défiler LONGUEUR px de papier.
const PERIODE = 0.84; // ≈ 72 battements par minute
const LONGUEUR = 28;
const STYLET_X = 120; // là où le stylet touche le papier
const BASE_Y = 220; // ligne de repos du tracé
const PIVOT = { x: 156, y: 220 };

// Forme d'une pulsation : [part de la période, hauteur au-dessus de la ligne].
// Montée brusque, redescente, petit rebond (l'« onde dicrote » qu'observait Marey).
const PULSATION = [
  [0, 0],
  [0.55, 0],
  [0.62, 14],
  [0.75, 3],
  [0.8, 5],
  [1, 0],
];

// Le stylet est un levier de longueur L : pour monter de h, il tourne de asin(h / L).
const L = PIVOT.x - STYLET_X;
const angle = (h) => ((Math.asin(h / L) * 180) / Math.PI).toFixed(1);
const IMAGES_STYLET = PULSATION.map(([t, h]) => `${t * 100}% { transform: rotate(${angle(h)}deg); }`).join("\n    ");

const ANIMATION = `
  .montre-papier { animation: montre-defile ${PERIODE}s linear infinite; }
  @keyframes montre-defile { to { transform: translateX(-${LONGUEUR}px); } }
  .montre-stylet { transform-box: view-box; transform-origin: ${PIVOT.x}px ${PIVOT.y}px; animation: montre-stylet ${PERIODE}s linear infinite; }
  @keyframes montre-stylet {
    ${IMAGES_STYLET}
  }
  .montre-coeur { transform-box: fill-box; transform-origin: center; animation: montre-bat ${PERIODE}s ease-out infinite; }
  @keyframes montre-bat { 0%, 55%, 100% { transform: scale(1); } 62% { transform: scale(1.3); } }
  @media (prefers-reduced-motion: reduce) {
    .montre-papier, .montre-stylet, .montre-coeur { animation: none; }
  }
`;

// Tracé du pouls, répété de la gauche du papier jusqu'à une période après le stylet
function Trace() {
  let d = "";
  for (let x0 = STYLET_X - 6 * LONGUEUR; x0 <= STYLET_X; x0 += LONGUEUR) {
    for (const [t, h] of PULSATION) {
      d += `${d ? "L" : "M"}${(x0 + t * LONGUEUR).toFixed(1)} ${BASE_Y - h} `;
    }
  }
  return <path d={d} fill="none" stroke="#2A1E14" strokeWidth="1.1" strokeLinejoin="round" />;
}

// Quadrillage du papier (il défile avec le tracé)
function Quadrillage() {
  const lignes = [];
  for (let x = 20; x <= 230; x += 7) {
    lignes.push(<line key={x} x1={x} y1="202" x2={x} y2="226" />);
  }
  return (
    <g stroke="#C8452D" strokeWidth="0.35" opacity="0.45">
      {lignes}
      {[207, 214, 221].map((y) => (
        <line key={y} x1="20" y1={y} x2="230" y2={y} />
      ))}
    </g>
  );
}

function Coeur() {
  return <path className="montre-coeur" d="M120 132 C112 126 110 120 114 117.5 C116.5 116 119 117 120 119.5 C121 117 123.5 116 126 117.5 C130 120 128 126 120 132 Z" fill="#E0573A" />;
}

export default function SphygmographeAppleWatch() {
  return (
    <>
      <style>{ANIMATION}</style>
      <defs>
        <clipPath id="montre-encre">
          <rect x="47" y="201" width={STYLET_X - 47} height="26" />
        </clipPath>
        <clipPath id="montre-feuille">
          <rect x="46" y="201" width="148" height="26" />
        </clipPath>
      </defs>

      <g filter="url(#s4-patine)">
        {/* Projecteur */}
        <polygon points="108,0 132,0 222,300 18,300" fill="url(#s4-lumiere)" />

        {/* Colonne de marbre */}
        <ellipse cx="120" cy="266" rx="86" ry="5" fill="#000" opacity="0.3" filter="url(#s4-flou)" />
        <rect x="50" y="262" width="140" height="10" fill="url(#s4-marbre)" />
        <rect x="60" y="272" width="120" height="58" fill="url(#s4-marbre)" />
        <rect x="50" y="270" width="140" height="2" fill="#000" opacity="0.12" />
        <g fill="none" stroke="#9A948A" strokeWidth="0.6" opacity="0.5">
          <path d="M72 278 C88 296 74 312 92 330" />
          <path d="M164 276 C152 298 170 314 158 330" />
        </g>

        {/* Socle de l'instrument en acajou, et sa plaque */}
        <rect x="26" y="234" width="188" height="6" rx="1" fill="url(#s4-acajou-h)" />
        <rect x="30" y="240" width="180" height="22" fill="url(#s4-acajou)" />
        <rect x="78" y="242" width="84" height="18" rx="1.5" fill="url(#s4-laiton)" stroke="#6A4E1E" strokeWidth="0.5" />
        <g fontFamily={SERIF} textAnchor="middle" fill="#3A2A1A">
          <text x="120" y="250.5" fontSize="7.5" letterSpacing="1.2">SPHYGMOGRAPHE</text>
          <text x="120" y="257.5" fontSize="5.5" letterSpacing="2">MMXV</text>
        </g>

        {/* Support de la montre (caché derrière le papier) */}
        <rect x="116" y="190" width="8" height="46" fill="url(#s4-laiton)" />

        {/* Bracelet sport, refermé derrière le support */}
        <rect x="104" y="64" width="32" height="136" rx="12" fill="#3A3F4B" />
        <rect x="104" y="64" width="32" height="14" rx="7" fill="#000" opacity="0.25" />
        <rect x="107" y="80" width="3" height="20" rx="1.5" fill="#FFFFFF" opacity="0.1" />
        {[84, 92, 100].map((y) => (
          <circle key={y} cx="120" cy={y} r="1.5" fill="#1E2128" />
        ))}

        {/* Boîtier en acier et écran */}
        <rect x="90" y="104" width="60" height="70" rx="16" fill="url(#s4-metal)" stroke="#8A8B86" strokeWidth="0.8" />
        <rect x="95" y="109" width="50" height="60" rx="12" fill="#0B0B0D" />
        <path d="M99 113 h22 l-18 26 Z" fill="#FFFFFF" opacity="0.07" />

        {/* Digital Crown et bouton latéral */}
        <rect x="149" y="122" width="6" height="13" rx="2" fill="url(#s4-metal)" stroke="#8A8B86" strokeWidth="0.5" />
        {[124.5, 127, 129.5, 132].map((y) => (
          <line key={y} x1="150" y1={y} x2="155" y2={y} stroke="#8A8B86" strokeWidth="0.5" />
        ))}
        <rect x="149" y="143" width="3" height="16" rx="1" fill="url(#s4-metal)" />

        {/* Rouleaux et bande de papier */}
        {[46, 194].map((x) => (
          <g key={x}>
            <rect x={x - 3} y="214" width="6" height="22" fill="url(#s4-laiton)" />
            <circle cx={x} cy="214" r="13" fill="url(#s4-laiton)" stroke="#6A4E1E" strokeWidth="0.6" />
          </g>
        ))}
        <rect x="46" y="201" width="148" height="26" fill="url(#s4-papier)" />
        <rect x="46" y="201" width="148" height="1" fill="#000" opacity="0.12" />
        {[46, 194].map((x) => (
          <g key={x}>
            <circle cx={x} cy="214" r="6" fill="url(#s4-laiton)" stroke="#6A4E1E" strokeWidth="0.6" />
            <circle cx={x} cy="214" r="1.5" fill="#6A4E1E" />
          </g>
        ))}

        {/* Poteau du pivot du stylet */}
        <rect x={PIVOT.x - 3} y={PIVOT.y} width="6" height="16" fill="url(#s4-laiton)" />
      </g>

      {/* Parties animées (hors patine, pour bouger nettement) */}
      <g clipPath="url(#montre-feuille)">
        <g className="montre-papier">
          <Quadrillage />
        </g>
      </g>
      <g clipPath="url(#montre-encre)">
        <g className="montre-papier">
          <Trace />
        </g>
      </g>

      {/* Stylet : un levier qui pivote et dont la pointe écrit */}
      <g className="montre-stylet">
        <path d={`M${PIVOT.x} ${PIVOT.y - 1.5} L${STYLET_X + 2} ${BASE_Y - 0.6} L${STYLET_X} ${BASE_Y} L${STYLET_X + 2} ${BASE_Y + 0.6} L${PIVOT.x} ${PIVOT.y + 1.5} Z`} fill="#86652A" />
      </g>
      <circle cx={PIVOT.x} cy={PIVOT.y} r="3.5" fill="#C29A45" stroke="#6A4E1E" strokeWidth="0.6" />

      {/* Écran : le cœur bat au même rythme que le tracé */}
      <Coeur />
      <text x="120" y="153" textAnchor="middle" fontSize="16" fontFamily={SANS} fontWeight="600" fill="#F4F1EA">
        72
      </text>
      <text x="120" y="161" textAnchor="middle" fontSize="5" fontFamily={SANS} letterSpacing="1" fill="#E0573A">
        BPM
      </text>
    </>
  );
}
