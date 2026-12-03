export const VIEWBOX = "0 0 240 330";

// Œuvre : AirPods (2016), présentés comme une affiche publicitaire Art déco
// pour la « T.S.F. » (télégraphie sans fil) des années 1920 : les deux
// écouteurs flottent au-dessus de leur boîtier, dans un éventail de rayons,
// pendant qu'une paire de ciseaux coupe le dernier fil.
// Le cadre <svg> et les métadonnées sont ajoutés par <Oeuvre />.

const DECO = "Futura, 'Century Gothic', 'Avenir Next', 'Trebuchet MS', sans-serif";
const C = {
  nuit: "#1B2A3A",
  sarcelle: "#2F6B6B",
  ocre: "#D9A441",
  vermillon: "#C8452D",
  creme: "#EFE4C8",
  blanc: "#FBF8F0",
};

const ANIMATION = `
  .airpods-flotte { animation: airpods-flotte 3.5s ease-in-out infinite; }
  .airpods-flotte-2 { animation-delay: 0.6s; }
  @keyframes airpods-flotte { 50% { transform: translateY(-4px); } }
  .airpods-onde { animation: airpods-onde 2.4s ease-out infinite; opacity: 0; }
  .airpods-onde-2 { animation-delay: 0.8s; }
  .airpods-onde-3 { animation-delay: 1.6s; }
  @keyframes airpods-onde { 0% { opacity: 0; } 30% { opacity: 0.9; } 100% { opacity: 0; } }
  @media (prefers-reduced-motion: reduce) {
    .airpods-flotte, .airpods-onde { animation: none; }
    .airpods-onde { opacity: 0.6; }
  }
`;

function Rayons() {
  const rayons = [];
  const n = 16;
  for (let i = 0; i < n; i++) {
    const a1 = (i * 2 * Math.PI) / n;
    const a2 = a1 + Math.PI / n;
    const R = 220;
    rayons.push(
      <polygon
        key={i}
        points={`120,150 ${120 + R * Math.cos(a1)},${150 + R * Math.sin(a1)} ${120 + R * Math.cos(a2)},${150 + R * Math.sin(a2)}`}
        fill={C.ocre}
        opacity="0.13"
      />
    );
  }
  return <g>{rayons}</g>;
}

// Un écouteur : la tête ronde et sa tige ; miroir pour l'oreille droite
function Ecouteur({ x, y, miroir = false }) {
  const s = miroir ? -1 : 1;
  return (
    <g transform={`translate(${x} ${y}) scale(${s} 1)`}>
      <rect x="-1" y="6" width="8" height="40" rx="4" fill={C.blanc} stroke="#B9B3A4" strokeWidth="0.6" />
      <circle cx="3" cy="44" r="2.6" fill="#B9B3A4" />
      <ellipse cx="-2" cy="0" rx="12" ry="11" fill={C.blanc} stroke="#B9B3A4" strokeWidth="0.6" />
      <ellipse cx="-7" cy="1" rx="4" ry="5" fill="#3A3A3A" />
      <path d="M-8 -7 q6 -3 12 1" stroke="#FFFFFF" strokeWidth="1.5" fill="none" />
    </g>
  );
}

// Ondes sonores en arcs
function Ondes({ x, y, sens }) {
  return (
    <g fill="none" stroke={C.creme} strokeWidth="1.4" strokeLinecap="round">
      {[10, 17, 24].map((r, i) => (
        <path
          key={r}
          className={`airpods-onde airpods-onde-${i + 1}`}
          d={`M${x} ${y - r} A${r} ${r} 0 0 ${sens > 0 ? 1 : 0} ${x} ${y + r}`}
        />
      ))}
    </g>
  );
}

function Ciseaux() {
  return (
    <g transform="translate(176 230) rotate(-20)">
      <circle cx="-14" cy="-6" r="5" fill="none" stroke={C.vermillon} strokeWidth="2.5" />
      <circle cx="-14" cy="8" r="5" fill="none" stroke={C.vermillon} strokeWidth="2.5" />
      <path d="M-9 -4 L16 6 L-9 4" fill={C.creme} stroke={C.nuit} strokeWidth="0.6" />
      <path d="M-9 6 L16 -2 L-9 -2" fill={C.creme} stroke={C.nuit} strokeWidth="0.6" />
      <circle cx="0" cy="1" r="1.4" fill={C.nuit} />
    </g>
  );
}

export default function AfficheAirPods() {
  return (
    <>
      <style>{ANIMATION}</style>
      <defs>
        <clipPath id="affiche-airpods-cadre">
          <rect x="18" y="18" width="204" height="294" />
        </clipPath>
        <linearGradient id="affiche-airpods-fond" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={C.nuit} />
          <stop offset="0.6" stopColor={C.sarcelle} />
          <stop offset="1" stopColor="#E3A35A" />
        </linearGradient>
        <linearGradient id="affiche-airpods-boitier" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#D8D3C6" />
          <stop offset="0.4" stopColor={C.blanc} />
          <stop offset="1" stopColor="#CFC9BA" />
        </linearGradient>
      </defs>

      <g filter="url(#s4-patine)">
        {/* Cadre noir et passe-partout */}
        <rect width="240" height="330" fill="#1C1C1C" />
        <rect x="8" y="8" width="224" height="314" fill="#EFE8D6" />

        <g clipPath="url(#affiche-airpods-cadre)">
          <rect x="18" y="18" width="204" height="240" fill="url(#affiche-airpods-fond)" />
          <Rayons />
          <circle cx="120" cy="150" r="58" fill="none" stroke={C.ocre} strokeWidth="1" opacity="0.6" />
          <circle cx="120" cy="150" r="64" fill="none" stroke={C.ocre} strokeWidth="0.5" opacity="0.4" />

          {/* Titre */}
          <text x="120" y="54" textAnchor="middle" fontSize="30" letterSpacing="6" fill={C.creme} fontFamily={DECO} fontWeight="bold">
            AIRPODS
          </text>
          <rect x="50" y="62" width="140" height="1.5" fill={C.ocre} />
          <text x="120" y="78" textAnchor="middle" fontSize="11" letterSpacing="2" fill={C.creme} fontFamily={DECO}>
            LA T.S.F. DANS L'OREILLE
          </text>

          {/* Boîtier de recharge, couvercle ouvert */}
          <ellipse cx="120" cy="222" rx="36" ry="5" fill="#000" opacity="0.25" />
          <path d="M86 178 H154 V202 Q154 222 132 222 H108 Q86 222 86 202 Z" fill="url(#affiche-airpods-boitier)" stroke="#B9B3A4" strokeWidth="0.6" />
          <rect x="86" y="176" width="68" height="3" fill="#B9B3A4" />
          <path d="M88 176 Q88 160 106 160 H134 Q152 160 152 176 Z" fill="url(#affiche-airpods-boitier)" stroke="#B9B3A4" strokeWidth="0.6" transform="rotate(-18 88 176)" />
          <circle cx="120" cy="196" r="1.6" fill="#7BC67B" />

          {/* Les deux écouteurs flottent au-dessus */}
          <g className="airpods-flotte">
            <Ecouteur x={98} y={112} />
          </g>
          <g className="airpods-flotte airpods-flotte-2">
            <Ecouteur x={142} y={112} miroir />
          </g>
          <Ondes x={78} y={112} sens={-1} />
          <Ondes x={162} y={112} sens={1} />

          {/* Le dernier fil, coupé */}
          <path d="M18 246 C50 232 90 252 130 238 S160 232 168 234" fill="none" stroke={C.blanc} strokeWidth="2" />
          <path d="M186 228 C196 224 208 230 222 222" fill="none" stroke={C.blanc} strokeWidth="2" />
          <g stroke={C.ocre} strokeWidth="1.2" strokeLinecap="round">
            <line x1="176" y1="216" x2="176" y2="210" />
            <line x1="184" y1="218" x2="188" y2="213" />
            <line x1="169" y1="218" x2="165" y2="213" />
          </g>
          <Ciseaux />

          {/* Bandeau du bas */}
          <rect x="18" y="258" width="204" height="54" fill={C.nuit} />
          <g fontFamily={DECO} textAnchor="middle" fill={C.creme}>
            <text x="120" y="276" fontSize="11" letterSpacing="3">ÉCOUTEZ</text>
            <text x="120" y="291" fontSize="11" letterSpacing="1.5">SANS AUCUN FIL</text>
            <text x="120" y="306" fontSize="11" letterSpacing="4" fill={C.ocre}>· MMXVI ·</text>
          </g>

          {/* Plis de l'affiche */}
          <line x1="18" y1="165" x2="222" y2="165" stroke="#FFFFFF" strokeOpacity="0.18" />
          <line x1="18" y1="166.2" x2="222" y2="166.2" stroke="#000" strokeOpacity="0.1" />

          {/* Coins usés */}
          <polygon points="18,18 26,18 18,25" fill="#EFE8D6" />
          <polygon points="222,312 213,312 222,304" fill="#EFE8D6" />
        </g>
      </g>
    </>
  );
}
