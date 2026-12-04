export const VIEWBOX = "0 0 240 330";

// Œuvre : « Attention Is All You Need » (2017), l'article qui a inventé le
// Transformer, présenté comme une sculpture en bronze : un penseur assis,
// le poing sous le menton, mais avec huit têtes, comme les huit « têtes
// d'attention » de l'article (qui avait aussi huit auteurs). Chaque tête
// regarde un mot différent de la phrase gravée sur le socle, et son regard
// passe d'un mot à l'autre. Les mots « il » et « L'animal » sont dorés :
// c'est l'exemple célèbre où l'attention comprend que « il » désigne l'animal.
// Le cadre <svg>, le titre et les métadonnées sont ajoutés par <Oeuvre />.

const SERIF = "'IM Fell English', Georgia, 'Times New Roman', serif";

// La phrase du socle, mot par mot : [mot, centre x, ligne]
const MOTS = [
  ["L'animal", 75.5, 0],
  ["n'a", 109, 0],
  ["pas", 131, 0],
  ["traversé", 164.5, 0],
  ["la", 57.5, 1],
  ["rue", 76, 1],
  ["car", 97, 1],
  ["il", 114.5, 1],
  ["était", 136.5, 1],
  ["fatigué", 171, 1],
];
const LIGNES_Y = [262, 284];
const DORES = ["L'animal", "il"];

// Les huit têtes, en éventail autour du cou
const COU = { x: 118, y: 102 };
const TETES = Array.from({ length: 8 }, (_, i) => {
  const a = ((-190 + (i * 180) / 7) * Math.PI) / 180;
  return { x: COU.x + 22 * Math.cos(a), y: COU.y + 22 * Math.sin(a), a };
});

// Chaque tête regarde trois mots à tour de rôle (3 s chacun)
const CIBLES = TETES.map((_, i) => [i % 10, (i + 3) % 10, (i + 7) % 10]);
const DUREE = 9;

const ANIMATION = `
  .penseur-regard { opacity: 0; animation: penseur-regard ${DUREE}s ease-in-out infinite; }
  @keyframes penseur-regard { 0% { opacity: 0; } 5%, 28% { opacity: 0.85; } 33%, 100% { opacity: 0; } }
  @media (prefers-reduced-motion: reduce) {
    .penseur-regard { animation: none; opacity: 0; }
    .penseur-regard.penseur-fixe { opacity: 0.85; }
  }
`;

function Tete({ x, y, a }) {
  const ux = Math.cos(a);
  const uy = Math.sin(a);
  return (
    <g>
      {/* Crâne, puis cheveux du côté opposé au visage */}
      <circle cx={x} cy={y} r="8" fill="url(#penseur-bronze)" stroke="#2E2012" strokeWidth="0.6" />
      <path
        d={`M${x - uy * 8} ${y + ux * 8} A8 8 0 0 1 ${x + uy * 8} ${y - ux * 8}`}
        transform={`rotate(180 ${x} ${y})`}
        fill="none"
        stroke="#3A2812"
        strokeWidth="2.6"
        opacity="0.55"
      />
      {/* Nez et arcade : le visage regarde vers l'extérieur */}
      <circle cx={x + ux * 7.6} cy={y + uy * 7.6 + 0.8} r="1.6" fill="url(#penseur-bronze)" stroke="#2E2012" strokeWidth="0.4" />
      <path d={`M${x + ux * 4 - 1.6} ${y + uy * 4 - 0.6} q1.6 1.4 3.2 0`} stroke="#2E2012" strokeWidth="0.7" fill="none" />
      {/* Reflet du bronze poli */}
      <circle cx={x - 2.5} cy={y - 3} r="1.8" fill="#E8C88A" opacity="0.35" />
    </g>
  );
}

export default function PenseurAttention() {
  const regards = [];
  TETES.forEach((t, i) => {
    CIBLES[i].forEach((m, k) => {
      const [, mx, ligne] = MOTS[m];
      regards.push(
        <line
          key={`${i}-${k}`}
          className={`penseur-regard${k === 0 ? " penseur-fixe" : ""}`}
          x1={t.x + Math.cos(t.a) * 4}
          y1={t.y + Math.sin(t.a) * 4}
          x2={mx}
          y2={LIGNES_Y[ligne] - 8}
          stroke="#FFD86A"
          strokeWidth="0.7"
          strokeLinecap="round"
          style={{ animationDelay: `${-(k * 3 + i * 0.37)}s` }}
        />
      );
    });
  });

  return (
    <>
      <style>{ANIMATION}</style>
      <defs>
        <linearGradient id="penseur-bronze" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#B8925A" />
          <stop offset="0.45" stopColor="#6E4E26" />
          <stop offset="1" stopColor="#33230F" />
        </linearGradient>
        <linearGradient id="penseur-pierre" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#D8D2C4" />
          <stop offset="1" stopColor="#A9A294" />
        </linearGradient>
      </defs>

      <g filter="url(#s4-patine)">
        {/* Projecteur */}
        <polygon points="108,0 132,0 222,300 18,300" fill="url(#s4-lumiere)" />

        {/* Socle de pierre gravé */}
        <ellipse cx="120" cy="308" rx="104" ry="6" fill="#000" opacity="0.3" filter="url(#s4-flou)" />
        <rect x="20" y="236" width="200" height="8" fill="url(#penseur-pierre)" stroke="#8A8478" strokeWidth="0.5" />
        <rect x="26" y="244" width="188" height="52" fill="url(#penseur-pierre)" />
        <rect x="26" y="244" width="188" height="2" fill="#000" opacity="0.12" />
        <rect x="18" y="296" width="204" height="10" fill="url(#penseur-pierre)" stroke="#8A8478" strokeWidth="0.5" />
        <text x="120" y="303.5" textAnchor="middle" fontSize="6" letterSpacing="3" fontFamily={SERIF} fill="#5A544A">
          MMXVII
        </text>
        <g fontFamily={SERIF} fontSize="9" textAnchor="middle">
          {MOTS.map(([mot, x, ligne]) => {
            const dore = DORES.includes(mot);
            return (
              <g key={mot}>
                <text x={x} y={LIGNES_Y[ligne]} fill={dore ? "#9A6E1E" : "#4A443A"} fontWeight={dore ? "bold" : "normal"}>
                  {mot}
                </text>
                {dore && <rect x={x - mot.length * 2.4} y={LIGNES_Y[ligne] + 2.5} width={mot.length * 4.8} height="0.8" fill="#9A6E1E" />}
              </g>
            );
          })}
        </g>

        {/* Le rocher et le penseur, d'un seul bronze */}
        <path d="M62 236 L68 214 Q74 198 94 196 L120 198 Q136 202 140 214 L148 236 Z" fill="url(#penseur-bronze)" stroke="#2E2012" strokeWidth="0.6" />
        <path d="M74 214 Q90 206 104 210 M118 214 Q130 210 138 222" stroke="#2E2012" strokeWidth="0.6" fill="none" opacity="0.6" />

        {/* Torse penché en avant */}
        <path d="M80 198 Q70 166 86 146 Q98 132 116 134 Q132 138 134 156 Q136 178 124 192 L90 204 Z" fill="url(#penseur-bronze)" stroke="#2E2012" strokeWidth="0.6" />
        <path d="M90 150 Q98 170 92 192" stroke="#2E2012" strokeWidth="0.6" fill="none" opacity="0.5" />

        {/* Jambe : cuisse, mollet, pied */}
        <path d="M86 186 Q116 176 146 178 Q154 181 152 192 Q118 198 90 204 Z" fill="url(#penseur-bronze)" stroke="#2E2012" strokeWidth="0.6" />
        <path d="M140 188 Q154 200 150 228 L134 228 Q137 208 136 190 Z" fill="url(#penseur-bronze)" stroke="#2E2012" strokeWidth="0.6" />
        <path d="M130 226 Q148 224 158 231 Q158 235 151 235 L130 235 Z" fill="url(#penseur-bronze)" stroke="#2E2012" strokeWidth="0.6" />

        {/* Bras : le coude sur le genou, le poing sous le menton */}
        <path d="M110 140 Q128 144 148 174 L140 184 Q122 160 104 152 Z" fill="url(#penseur-bronze)" stroke="#2E2012" strokeWidth="0.6" />
        <path d="M140 184 Q150 156 145 128 L135 128 Q140 156 132 180 Z" fill="url(#penseur-bronze)" stroke="#2E2012" strokeWidth="0.6" />
        <ellipse cx="140" cy="124" rx="8" ry="5.5" fill="url(#penseur-bronze)" stroke="#2E2012" strokeWidth="0.6" />
        <path d="M135 122 v4 M139 121 v5 M143 121.5 v4" stroke="#2E2012" strokeWidth="0.5" opacity="0.6" />

        {/* Cou, collerette, et les huit têtes */}
        <path d="M108 140 L110 112 H126 L128 138 Z" fill="url(#penseur-bronze)" stroke="#2E2012" strokeWidth="0.6" />
        <circle cx={COU.x} cy={COU.y} r="13" fill="url(#penseur-bronze)" stroke="#2E2012" strokeWidth="0.6" />
        {TETES.map((t, i) => (
          <Tete key={i} {...t} />
        ))}

        {/* Reflets du bronze et taches de vert-de-gris */}
        <path d="M86 156 Q84 172 88 188" stroke="#E8C88A" strokeWidth="1.4" opacity="0.3" fill="none" strokeLinecap="round" />
        <path d="M100 186 Q120 182 140 182" stroke="#E8C88A" strokeWidth="1.2" opacity="0.3" fill="none" strokeLinecap="round" />
        <g fill="#5E8A72" opacity="0.4">
          <ellipse cx="78" cy="226" rx="5" ry="2" />
          <ellipse cx="144" cy="214" rx="2" ry="4" />
          <ellipse cx="96" cy="176" rx="3" ry="1.6" />
        </g>
      </g>

      {/* Les regards (hors patine, pour des traits nets) */}
      {regards}
    </>
  );
}
