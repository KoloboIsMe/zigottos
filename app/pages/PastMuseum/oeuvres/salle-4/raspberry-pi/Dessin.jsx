export const VIEWBOX = "0 0 240 330";

// Œuvre : Raspberry Pi (2012), peint comme une nature morte hollandaise du
// XVIIe siècle dans un cadre doré : une coupe d'étain pleine de framboises,
// une bougie, une nappe de lin, et la carte posée sur la table parmi les fruits.
// Son câble pend au bord de la table comme l'écorce de citron des vieux
// maîtres, et un papillon de nuit s'est posé sur la nappe : motif classique
// des natures mortes, et clin d'œil au tout premier « bug » informatique.
// La toile est « signée » à la plume par Eben Upton, le créateur du
// Raspberry Pi (signature dessinée pour l'œuvre, pas sa vraie signature).
// Le cadre <svg>, le titre et les métadonnées sont ajoutés par <Oeuvre />.

// Écriture à la plume (polices manuscrites courantes selon le système)
const PLUME = "'Segoe Script', 'Snell Roundhand', 'Brush Script MT', 'URW Chancery L', 'Z003', cursive";
const SANS = "Helvetica, Arial, sans-serif";

// La carte est dessinée en millimètres (85,6 × 56) puis posée à plat sur la
// table, vue d'un peu au-dessus et de la droite.
const X0 = 76;
const Y0 = 242;
const MATRICE = `matrix(1.2 0 -0.35 0.42 ${X0} ${Y0})`;
const P = (x, y, z = 0) => [X0 + 1.2 * x - 0.35 * y, Y0 + 0.42 * y - z];
const pts = (...liste) => liste.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");

const ANIMATION = `
  .nm-flamme { transform-box: fill-box; transform-origin: 50% 100%; animation: nm-vacille 1.9s ease-in-out infinite alternate; }
  @keyframes nm-vacille { 50% { transform: scale(0.88, 1.08) skewX(3deg); } 100% { transform: scale(1.04, 0.94) skewX(-2deg); } }
  .nm-lueur { animation: nm-lueur 3.1s ease-in-out infinite alternate; }
  @keyframes nm-lueur { to { opacity: 0.75; } }
  .nm-aile { transform-box: fill-box; transform-origin: 100% 50%; animation: nm-aile 5s ease-in-out infinite; }
  .nm-aile-d { transform-origin: 0% 50%; }
  @keyframes nm-aile { 0%, 90%, 100% { transform: scaleX(1); } 94% { transform: scaleX(0.6); } }
  .nm-plume { transform-box: fill-box; transform-origin: 0 50%; transform: scaleX(0); animation: nm-ecrit 2.6s ease-in-out 0.6s forwards; }
  .nm-plume-2 { animation-delay: 3.2s; animation-duration: 2s; }
  @keyframes nm-ecrit { to { transform: scaleX(1); } }
  .nm-paraphe { stroke-dasharray: 90; stroke-dashoffset: 90; animation: nm-paraphe 0.9s ease-out 5.2s forwards; }
  @keyframes nm-paraphe { to { stroke-dashoffset: 0; } }
  @media (prefers-reduced-motion: reduce) {
    .nm-flamme, .nm-lueur, .nm-aile { animation: none; }
    .nm-plume { animation: none; transform: none; }
    .nm-paraphe { animation: none; stroke-dashoffset: 0; }
  }
`;

// Un bloc posé sur la carte (port, puce…), avec son dessus et ses deux faces visibles
function Boite({ x, y, l, p, h, dessus, face, cote }) {
  const z = h + 1.6; // posé sur l'épaisseur de la carte
  return (
    <g>
      <polygon points={pts(P(x + l, y, 1.6), P(x + l, y + p, 1.6), P(x + l, y + p, z), P(x + l, y, z))} fill={cote} />
      <polygon points={pts(P(x, y + p, 1.6), P(x + l, y + p, 1.6), P(x + l, y + p, z), P(x, y + p, z))} fill={face} />
      <polygon points={pts(P(x, y, z), P(x + l, y, z), P(x + l, y + p, z), P(x, y + p, z))} fill={dessus} />
    </g>
  );
}

const METAL = { dessus: "#D9DAD5", face: "#9A9B96", cote: "#7A7B76" };
const NOIR = { dessus: "#2A2A2A", face: "#151515", cote: "#0E0E0E" };

function Carte() {
  const broches = [];
  for (let c = 0; c < 13; c++) {
    for (let r = 0; r < 2; r++) {
      const [x, y] = P(3 + c * 2.54, 2.4 + r * 2.54, 10.1);
      broches.push(<rect key={`${c}-${r}`} x={x - 0.6} y={y - 0.5} width="1.2" height="1" fill="#E9C766" />);
    }
  }
  return (
    <g>
      {/* Ombre portée sur la table */}
      <polygon points={pts(P(2, 3), P(92, 3), P(92, 62), P(2, 62))} fill="#000" opacity="0.45" filter="url(#s4-flou)" />

      {/* Carte SD qui dépasse à gauche, puis épaisseur et dessus du circuit */}
      <polygon points={pts(P(-14, 18, 0.6), P(0, 18, 0.6), P(0, 42, 0.6), P(-14, 42, 0.6))} fill="#2F4A6E" />
      <polygon points={pts(P(0, 56), P(85.6, 56), P(85.6, 56, 1.6), P(0, 56, 1.6))} fill="#1C3A22" />
      <polygon points={pts(P(85.6, 0), P(85.6, 56), P(85.6, 56, 1.6), P(85.6, 0, 1.6))} fill="#16301C" />
      <g transform={`translate(0 -1.6) ${MATRICE}`}>
        <rect x="0" y="0" width="85.6" height="56" rx="3" fill="#3F7A49" />
        {/* Pistes, logo framboise et inscription, imprimés à plat */}
        <g fill="none" stroke="#C9A23A" strokeWidth="0.5" opacity="0.55">
          <path d="M6 12 V30 H36" />
          <path d="M10 12 V26 H36" />
          <path d="M50 30 H60 V44" />
          <path d="M44 38 V52" />
          <path d="M20 40 H34 V50" />
        </g>
        <g transform="translate(56 18)">
          <path d="M0 -3 C-2 -7 -7 -7 -8 -4 C-5 -2 -2 -2 0 -3 Z M0 -3 C2 -7 7 -7 8 -4 C5 -2 2 -2 0 -3 Z" fill="#8FCB72" />
          {[[0, 0], [-3, 0], [3, 0], [-4.5, 3], [-1.5, 3], [1.5, 3], [4.5, 3], [-3, 6], [0, 6], [3, 6], [0, 8.6]].map(([x, y]) => (
            <circle key={`${x},${y}`} cx={x} cy={y} r="1.8" fill="#D2335F" />
          ))}
        </g>
        <text x="6" y="40" fontSize="5" fontFamily={SANS} fontWeight="bold" fill="#F4ECD6" opacity="0.9">Raspberry Pi</text>
        <text x="6" y="45" fontSize="3" fontFamily={SANS} fill="#F4ECD6" opacity="0.7">(c) 2011.12 · Model B</text>
      </g>

      {/* Composants, du fond vers le devant */}
      <Boite x={38} y={24} l={12} p={12} h={1.2} {...NOIR} />
      <Boite x={56} y={38} l={6} p={6} h={1} {...NOIR} />
      <Boite x={1} y={1} l={33.5} p={5.5} h={8.5} {...NOIR} />
      {broches}
      <Boite x={41} y={-2} l={10} p={10} h={11} dessus="#E2BC48" face="#B8922A" cote="#9A7820" />
      <Boite x={65} y={0} l={7} p={11} h={6} dessus="#4F7EAE" face="#35608A" cote="#28496A" />
      <Boite x={70} y={18} l={18} p={14} h={15} {...METAL} />
      <Boite x={64} y={36} l={24} p={16} h={13} {...METAL} />
      <Boite x={32} y={47} l={15} p={13} h={6} {...METAL} />
      <Boite x={-1} y={46} l={6} p={8} h={3} {...METAL} />
      {/* Ouvertures des prises USB et Ethernet, sur leur face visible */}
      <polygon points={pts(P(88, 20, 4), P(88, 30, 4), P(88, 30, 7.5), P(88, 20, 7.5))} fill="#1E1E1E" />
      <polygon points={pts(P(88, 20, 10.5), P(88, 30, 10.5), P(88, 30, 14), P(88, 20, 14))} fill="#1E1E1E" />
      <polygon points={pts(P(88, 39, 3), P(88, 49, 3), P(88, 49, 12), P(88, 39, 12))} fill="#1E1E1E" />
    </g>
  );
}

// Framboise : grappe de petits grains, éclairée par la gauche
function Framboise({ x, y, r = 5 }) {
  const grains = [[0, 0]];
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3 + 0.3;
    grains.push([Math.cos(a) * r * 0.58, Math.sin(a) * r * 0.58]);
  }
  return (
    <g>
      <circle cx={x} cy={y} r={r} fill="#5E0619" />
      {grains.map(([dx, dy]) => (
        <circle key={`${dx},${dy}`} cx={x + dx} cy={y + dy} r={r * 0.46} fill="url(#nm-baie)" />
      ))}
      {grains.map(([dx, dy]) => (
        <circle key={`l${dx},${dy}`} cx={x + dx - r * 0.15} cy={y + dy - r * 0.16} r={r * 0.11} fill="#FFFFFF" opacity="0.55" />
      ))}
    </g>
  );
}

// Le tas de framboises dans la coupe, rangé en rangées (du fond vers le devant)
const TAS = [
  [161, 150, 5],
  [152, 156, 5.2], [170, 156, 5.2],
  [143, 163, 5.4], [160, 162, 5.6], [177, 163, 5.4],
  [136, 171, 5.4], [151, 169, 5.6], [168, 169, 5.6], [184, 171, 5.4],
  [131, 178, 5.2], [145, 177, 5.6], [160, 176, 5.8], [175, 177, 5.6], [189, 178, 5.2],
];

function Feuille({ x, y, angle, l = 14 }) {
  return (
    <g transform={`rotate(${angle} ${x} ${y})`}>
      <path d={`M${x} ${y} C${x + l * 0.3} ${y - l * 0.35} ${x + l * 0.75} ${y - l * 0.3} ${x + l} ${y} C${x + l * 0.75} ${y + l * 0.3} ${x + l * 0.3} ${y + l * 0.35} ${x} ${y} Z`} fill="#4E6B2E" />
      <path d={`M${x} ${y} L${x + l * 0.95} ${y}`} stroke="#8AA55A" strokeWidth="0.5" />
    </g>
  );
}

function Cadre() {
  return (
    <g>
      <rect x="4" y="4" width="232" height="322" fill="url(#s4-laiton)" stroke="#5A4018" strokeWidth="1" />
      <rect x="10" y="10" width="220" height="310" fill="none" stroke="#86652A" strokeWidth="2" />
      <rect x="14" y="14" width="212" height="302" fill="none" stroke="#F3DC92" strokeWidth="0.8" opacity="0.7" />
      <rect x="18" y="18" width="204" height="294" fill="#5A4018" />
      {/* Ornements d'angle */}
      {[[11, 11], [229, 11], [11, 319], [229, 319]].map(([x, y]) => (
        <g key={`${x},${y}`}>
          <circle cx={x} cy={y} r="6" fill="url(#s4-laiton)" stroke="#5A4018" strokeWidth="0.6" />
          <circle cx={x} cy={y} r="2.4" fill="#86652A" />
        </g>
      ))}
    </g>
  );
}

export default function NatureMorteRaspberry() {
  return (
    <>
      <style>{ANIMATION}</style>
      <defs>
        <radialGradient id="nm-fond" cx="28%" cy="30%" r="85%">
          <stop offset="0" stopColor="#5E4C30" />
          <stop offset="0.45" stopColor="#2C2216" />
          <stop offset="1" stopColor="#110C07" />
        </radialGradient>
        <linearGradient id="nm-table" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#3A2616" />
          <stop offset="1" stopColor="#5A3A20" />
        </linearGradient>
        <radialGradient id="nm-baie" cx="35%" cy="30%" r="75%">
          <stop offset="0" stopColor="#F2557A" />
          <stop offset="0.5" stopColor="#B3123A" />
          <stop offset="1" stopColor="#6E0A22" />
        </radialGradient>
        <linearGradient id="nm-etain" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#D6D8D2" />
          <stop offset="0.35" stopColor="#9A9E98" />
          <stop offset="1" stopColor="#3E423E" />
        </linearGradient>
        <linearGradient id="nm-lin" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#F4EFE2" />
          <stop offset="1" stopColor="#B8B09A" />
        </linearGradient>
        <radialGradient id="nm-halo" cx="50%" cy="50%" r="50%">
          <stop offset="0" stopColor="#FFD98A" stopOpacity="0.55" />
          <stop offset="1" stopColor="#FFD98A" stopOpacity="0" />
        </radialGradient>
        <clipPath id="nm-ecrit-1">
          <rect className="nm-plume" x="50" y="284" width="96" height="16" />
        </clipPath>
        <clipPath id="nm-ecrit-2">
          <rect className="nm-plume nm-plume-2" x="64" y="298" width="90" height="12" />
        </clipPath>
        <clipPath id="nm-toile">
          <rect x="22" y="22" width="196" height="286" />
        </clipPath>
      </defs>

      <g filter="url(#s4-patine)">
        <Cadre />

        <g clipPath="url(#nm-toile)">
          {/* Fond sombre et table */}
          <rect x="22" y="22" width="196" height="286" fill="url(#nm-fond)" />
          <rect x="22" y="222" width="196" height="64" fill="url(#nm-table)" />
          <rect x="22" y="222" width="196" height="1.2" fill="#8A6040" opacity="0.6" />
          <rect x="22" y="286" width="196" height="22" fill="#1E120A" />
          <rect x="22" y="286" width="196" height="1.2" fill="#9A7050" opacity="0.5" />

          {/* Bougeoir et bougie */}
          <ellipse cx="54" cy="228" rx="15" ry="4" fill="#000" opacity="0.4" />
          <ellipse cx="54" cy="226" rx="14" ry="4" fill="url(#s4-laiton)" />
          <path d="M44 226 Q54 214 52 196 H56 Q54 214 64 226 Z" fill="url(#s4-laiton)" />
          <circle cx="54" cy="194" r="4" fill="url(#s4-laiton)" />
          <rect x="52" y="168" width="4" height="24" fill="url(#s4-laiton)" />
          <ellipse cx="54" cy="167" rx="11" ry="3" fill="url(#s4-laiton)" stroke="#6A4E1E" strokeWidth="0.5" />
          <rect x="49" y="118" width="10" height="48" fill="#EFE6D0" />
          <rect x="49" y="118" width="3" height="48" fill="#FFFFFF" opacity="0.35" />
          <path d="M57 118 v9 q1.5 3 0 5 z" fill="#E4D8BC" />
          <ellipse cx="54" cy="118" rx="5" ry="1.4" fill="#F7F0DE" />
          <line x1="54" y1="118" x2="54" y2="114" stroke="#2A1E14" strokeWidth="0.7" />

          {/* Coupe d'étain : arrière, framboises, puis lèvre avant */}
          <ellipse cx="160" cy="228" rx="16" ry="4" fill="#000" opacity="0.45" />
          <ellipse cx="160" cy="225" rx="15" ry="4" fill="url(#nm-etain)" />
          <path d="M154 224 Q160 212 157 200 H163 Q160 212 166 224 Z" fill="url(#nm-etain)" />
          <ellipse cx="160" cy="199" rx="6" ry="2" fill="url(#nm-etain)" />
          <ellipse cx="160" cy="182" rx="36" ry="6" fill="#2E302C" />
          <Feuille x={190} y={172} angle={-20} />
          <Feuille x={186} y={176} angle={25} l={12} />
          {TAS.map(([x, y, r]) => (
            <Framboise key={`${x},${y}`} x={x} y={y} r={r} />
          ))}
          <path d="M124 182 Q126 200 160 200 Q194 200 196 182 Q160 190 124 182 Z" fill="url(#nm-etain)" />
          <path d="M124 182 Q160 190 196 182" fill="none" stroke="#EEF0EA" strokeWidth="1" opacity="0.8" />
          <path d="M130 186 Q136 194 148 197" fill="none" stroke="#FFFFFF" strokeWidth="1.2" opacity="0.4" />

          {/* Nappe de lin qui retombe sur le devant de la table */}
          <path d="M150 246 L218 240 L218 310 Q206 304 196 310 Q186 304 176 310 Q170 298 160 286 Z" fill="url(#nm-lin)" />
          <path d="M160 286 L218 282" stroke="#9A9282" strokeWidth="0.8" fill="none" />
          <path d="M184 288 Q186 298 190 306" stroke="#9A9282" strokeWidth="0.6" fill="none" />
          <path d="M202 286 Q200 296 204 306" stroke="#9A9282" strokeWidth="0.6" fill="none" />
          <path d="M168 258 Q186 262 210 254" stroke="#C9C1AA" strokeWidth="0.6" fill="none" />

          {/* La carte, et le câble qui pend comme une écorce de citron */}
          <Carte />
          <path d="M56 262 C42 266 34 276 40 284 C46 292 30 292 32 300 C34 306 44 304 42 310" fill="none" stroke="#0E0E0E" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M56 261.4 C43 265 36 274 41 283" fill="none" stroke="#FFFFFF" strokeWidth="0.5" opacity="0.25" />

          {/* Framboises tombées, dont une sur la carte */}
          <Framboise x={112} y={250} r={4.2} />
          <Framboise x={178} y={268} r={4.6} />
          <Framboise x={192} y={276} r={4.2} />
          <Framboise x={138} y={280} r={4.4} />
          <Feuille x={124} y={282} angle={-10} l={11} />

          {/* Papillon de nuit posé sur la nappe : le premier « bug » */}
          <g transform="translate(200 262) rotate(-15)">
            <path className="nm-aile" d="M0 0 L-9 -3 Q-11 3 -2 3 Z" fill="#8A7A62" stroke="#4A3E2E" strokeWidth="0.4" />
            <path className="nm-aile nm-aile-d" d="M0 0 L9 -3 Q11 3 2 3 Z" fill="#8A7A62" stroke="#4A3E2E" strokeWidth="0.4" />
            <ellipse cx="0" cy="1" rx="1.4" ry="4" fill="#3A2E22" />
            <path d="M-0.5 -3 Q-3 -7 -4 -7 M0.5 -3 Q3 -7 4 -7" stroke="#3A2E22" strokeWidth="0.4" fill="none" />
          </g>
        </g>

      </g>

      {/* Signature du créateur, écrite à la plume en bas à gauche de la toile */}
      <g fill="#C9A15E" fontFamily={PLUME}>
        <text x="52" y="296" fontSize="10.5" clipPath="url(#nm-ecrit-1)">
          Raspberry Pi
        </text>
        <text x="66" y="306.5" fontSize="6.5" clipPath="url(#nm-ecrit-2)">
          Eben Upton, MMXII
        </text>
      </g>
      <path className="nm-paraphe" d="M60 309 C80 305 110 311 132 306 C140 304 146 302 150 304" fill="none" stroke="#C9A15E" strokeWidth="0.7" strokeLinecap="round" />

      {/* Lumière de la bougie (hors patine, pour rester nette) */}
      <g clipPath="url(#nm-toile)">
        <circle className="nm-lueur" cx="54" cy="108" r="70" fill="url(#nm-halo)" opacity="0.5" />
      </g>
      <path className="nm-flamme" d="M54 101 C57.5 106 57.5 111 54 114 C50.5 111 50.5 106 54 101 Z" fill="#FFC94A" stroke="#FF9F2E" strokeWidth="0.4" />
      <path d="M54 108 C55.2 110 55.2 112 54 113 C52.8 112 52.8 110 54 108 Z" fill="#FFF6D8" />
    </>
  );
}
