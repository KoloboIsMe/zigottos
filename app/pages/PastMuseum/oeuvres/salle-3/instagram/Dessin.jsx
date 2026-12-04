export const VIEWBOX = "0 0 240 330";

// Œuvre : Instagram (2010), présenté comme une carte de visite commerciale
// victorienne — chromolithographie sur carton, bords dorés, ornements fleuris.

const OR    = "#C9A35B";
const BRUN  = "#3D2B1F";
const CREME = "#F5EDD8";
const ROUGE = "#8B2020";

function Ornement({ x, y, r = 0 }) {
  return (
    <g transform={`translate(${x},${y}) rotate(${r})`} fill={OR} opacity="0.7">
      <path d="M0-6 Q3-3 0 0 Q-3-3 0-6Z" />
      <path d="M0 6 Q3 3 0 0 Q-3 3 0 6Z" />
      <path d="M-6 0 Q-3-3 0 0 Q-3 3-6 0Z" />
      <path d="M 6 0 Q 3-3 0 0 Q 3 3 6 0Z" />
    </g>
  );
}

function Bordure() {
  const motifs = [];
  for (let x = 24; x <= 216; x += 16) {
    motifs.push(<circle key={`h${x}`} cx={x} cy={22}  r="2" fill={OR} opacity="0.6" />);
    motifs.push(<circle key={`b${x}`} cx={x} cy={308} r="2" fill={OR} opacity="0.6" />);
  }
  for (let y = 38; y <= 292; y += 16) {
    motifs.push(<circle key={`g${y}`} cx={22}  cy={y} r="2" fill={OR} opacity="0.6" />);
    motifs.push(<circle key={`d${y}`} cx={218} cy={y} r="2" fill={OR} opacity="0.6" />);
  }
  return <g>{motifs}</g>;
}

export default function CarteInstagram() {
  return (
    <g filter="url(#patine)">
      {/* Fond carton */}
      <rect width="240" height="330" fill={BRUN} />
      <rect x="6"  y="6"  width="228" height="318" fill={OR}    opacity="0.4" />
      <rect x="10" y="10" width="220" height="310" fill={CREME} />
      <rect x="14" y="14" width="212" height="302" fill="none" stroke={OR} strokeWidth="1.2" />
      <rect x="18" y="18" width="204" height="294" fill="none" stroke={OR} strokeWidth="0.5" />

      <Bordure />
      <Ornement x={24}  y={22} />
      <Ornement x={216} y={22} />
      <Ornement x={24}  y={308} />
      <Ornement x={216} y={308} />

      {/* En-tête */}
      <g fontFamily="'IM Fell English', Georgia, 'Times New Roman', serif" fill={BRUN}>
        <text x="120" y="44" textAnchor="middle" fontSize="9" letterSpacing="3" fill={OR}>✦ MAISON FONDÉE EN 2010 ✦</text>
        <text x="120" y="68" textAnchor="middle" fontSize="22" fontStyle="italic" fontWeight="bold">Instagram</text>
        <text x="120" y="78" textAnchor="middle" fontSize="8" letterSpacing="1.5">PHOTOGRAPHIE &amp; PARTAGE</text>
        <text x="120" y="88" textAnchor="middle" fontSize="8" letterSpacing="1.5">D'IMAGES</text>
      </g>
      <line x1="30" y1="94" x2="210" y2="94" stroke={OR} strokeWidth="0.8" />

      {/* Illustration centrale : appareil photo stylisé */}
      <g fill="none" stroke={BRUN} strokeWidth="1.2">
        {/* Corps appareil */}
        <rect x="68" y="108" width="104" height="76" rx="8" fill={CREME} stroke={BRUN} strokeWidth="1.2" />
        {/* Objectif */}
        <circle cx="120" cy="146" r="26" fill={CREME} />
        <circle cx="120" cy="146" r="22" fill="none" stroke={BRUN} strokeWidth="1" />
        <circle cx="120" cy="146" r="16" fill="none" stroke={BRUN} strokeWidth="0.8" />
        <circle cx="120" cy="146" r="9"  fill={BRUN} opacity="0.15" />
        <circle cx="120" cy="146" r="4"  fill={BRUN} opacity="0.4" />
        {/* Reflet objectif */}
        <circle cx="113" cy="139" r="3" fill="white" opacity="0.35" />
        {/* Viseur */}
        <rect x="152" y="112" width="12" height="8" rx="2" fill={CREME} stroke={BRUN} strokeWidth="0.8" />
        {/* Flash */}
        <rect x="74" y="112" width="14" height="8" rx="2" fill={CREME} stroke={BRUN} strokeWidth="0.8" />
        {/* Déclencheur */}
        <rect x="148" y="104" width="10" height="6" rx="2" fill={CREME} stroke={BRUN} strokeWidth="0.8" />
        {/* Sangle */}
        <path d="M68 120 Q50 110 52 96 Q54 84 68 86" strokeDasharray="3 2" />
        <path d="M172 120 Q190 110 188 96 Q186 84 172 86" strokeDasharray="3 2" />
      </g>

      {/* Hachures d'ombre */}
      <rect x="148" y="108" width="24" height="76" fill="url(#hach)" opacity="0.2" />

      {/* Filtre vintage — petits carrés */}
      <g fill={OR} opacity="0.12">
        {[0,1,2,3,4].map(i => (
          <rect key={i} x={68 + i*21} y={108} width="20" height="76" />
        ))}
      </g>

      {/* Banderole */}
      <rect x="30" y="196" width="180" height="18" rx="1" fill={ROUGE} opacity="0.85" />
      <text x="120" y="209" textAnchor="middle" fontSize="10" letterSpacing="2"
        fontFamily="'IM Fell English', Georgia, 'Times New Roman', serif"
        fill={CREME}>Partagez vos instants</text>

      {/* Corps texte */}
      <g fontFamily="'IM Fell English', Georgia, 'Times New Roman', serif" fill={BRUN} fontSize="9.5">
        <text x="120" y="222" textAnchor="middle">Lancé le 6 octobre 2010 sur iPhone,</text>
        <text x="120" y="234" textAnchor="middle">Instagram propose filtres et cadre carré</text>
        <text x="120" y="246" textAnchor="middle">pour embellir chaque photographie.</text>
      </g>

      {/* Pied de carte */}
      <line x1="30" y1="258" x2="210" y2="258" stroke={OR} strokeWidth="0.8" />
      <g fontFamily="'IM Fell English', Georgia, 'Times New Roman', serif" fill={BRUN}>
        <text x="120" y="271" textAnchor="middle" fontSize="8" letterSpacing="1">SYSTROM &amp; KRIEGER — SAN FRANCISCO</text>
        <text x="120" y="283" textAnchor="middle" fontSize="8" fontStyle="italic">Racheté par Facebook en 2012</text>
      </g>

      {/* Bords brunis */}
      <rect width="240" height="330" fill="url(#brule)" />
    </g>
  );
}
