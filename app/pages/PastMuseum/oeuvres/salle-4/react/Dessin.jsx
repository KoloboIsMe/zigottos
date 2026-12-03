export const VIEWBOX = "0 0 240 330";

// Œuvre : React (2013), présenté comme un lustre Belle Époque en laiton et
// cristal, dont l'armature dessine l'atome du logo de React : trois orbites
// autour d'un cœur de verre bleu, parcourues par des électrons.
// Un lustre est un arbre, comme une interface React : la couronne <App />
// porte l'atome, qui porte les cartouches <Nav />, <Footer /> et <Liste />,
// dont la coupe porte les trois cristaux <Item />. Toutes les quelques
// secondes, la lumière descend de la couronne jusqu'aux cristaux, comme les
// données qui descendent de composant en composant.
// Le cadre <svg>, le titre et les métadonnées sont ajoutés par <Oeuvre />.

const MACHINE = "'Courier New', Courier, monospace";

// L'atome : trois orbites de RX × RY autour du cœur, tournées de 0°, 60° et 120°
const ATOME = { x: 120, y: 160 };
const RX = 76;
const RY = 26;
const ORBITES = [0, 60, 120];
const BLEU_REACT = "#61DAFB";
// Périmètre d'une ellipse (formule de Ramanujan), pour faire tourner les électrons
const PERIMETRE = Math.round(Math.PI * (3 * (RX + RY) - Math.sqrt((3 * RX + RY) * (RX + 3 * RY))));

// Bouts des orbites (où sont les bougies), rangés dans l'ordre du tour
const BOUTS = ORBITES.flatMap((deg) => {
  const a = (deg * Math.PI) / 180;
  return [1, -1].map((s) => ({ x: ATOME.x + s * RX * Math.cos(a), y: ATOME.y + s * RX * Math.sin(a) }));
}).sort((p, q) => Math.atan2(p.y - ATOME.y, p.x - ATOME.x) - Math.atan2(q.y - ATOME.y, q.x - ATOME.x));

const ANIMATION = `
  .lustre-lueur { animation: lustre-onde 4s ease-in-out infinite; opacity: 0.5; transform-box: fill-box; transform-origin: center; }
  .lustre-n1 { animation-delay: 0s; }
  .lustre-n2 { animation-delay: 0.45s; }
  .lustre-n3 { animation-delay: 0.9s; }
  .lustre-n4 { animation-delay: 1.35s; }
  @keyframes lustre-onde {
    0%, 35%, 100% { opacity: 0.5; transform: scale(1); }
    12% { opacity: 1; transform: scale(1.2); }
  }
  .lustre-flamme { transform-box: fill-box; transform-origin: 50% 100%; animation: lustre-vacille 1.7s ease-in-out infinite alternate; }
  @keyframes lustre-vacille { 50% { transform: scale(0.9, 1.08) skewX(2deg); } 100% { transform: scale(1.05, 0.95) skewX(-2deg); } }
  .lustre-electron { animation: lustre-orbite 3s linear infinite; }
  .lustre-e2 { animation-delay: -1s; }
  .lustre-e3 { animation-delay: -2s; }
  @keyframes lustre-orbite { to { stroke-dashoffset: -${PERIMETRE}; } }
  @media (prefers-reduced-motion: reduce) { .lustre-lueur, .lustre-flamme, .lustre-electron { animation: none; } }
`;

// Cartouche de laiton gravé : LE support unique de tous les textes du lustre.
// Même hauteur, même police, même marges partout ; la largeur est calculée
// exactement à partir du texte (en Courier, chaque caractère mesure 0,6 em).
const CARTOUCHE = { taille: 7, hauteur: 12, marge: 6 };
const largeurCartouche = (texte) => texte.length * CARTOUCHE.taille * 0.6 + 2 * CARTOUCHE.marge;

function Cartouche({ cx, y, texte }) {
  const { taille, hauteur } = CARTOUCHE;
  const l = largeurCartouche(texte);
  const x = cx - l / 2;
  return (
    <g>
      <rect x={x} y={y} width={l} height={hauteur} rx="2.5" fill="url(#s4-laiton)" stroke="#6A4E1E" strokeWidth="0.7" />
      <rect x={x + 1.6} y={y + 1.6} width={l - 3.2} height={hauteur - 3.2} rx="1.5" fill="none" stroke="#86652A" strokeWidth="0.4" />
      <circle cx={x + 3} cy={y + hauteur / 2} r="0.8" fill="#6A4E1E" />
      <circle cx={x + l - 3} cy={y + hauteur / 2} r="0.8" fill="#6A4E1E" />
      <text x={cx} y={y + hauteur / 2 + taille * 0.34} textAnchor="middle" fontSize={taille} fontFamily={MACHINE} fontWeight="bold" fill="#3A2A1A">
        {texte}
      </text>
    </g>
  );
}

// Pampille : goutte de cristal facettée
function Pampille({ x, y, l = 10 }) {
  return (
    <g>
      <line x1={x} y1={y - 3} x2={x} y2={y} stroke="#C29A45" strokeWidth="0.5" />
      <path d={`M${x} ${y} L${x + l * 0.28} ${y + l * 0.55} L${x} ${y + l} L${x - l * 0.28} ${y + l * 0.55} Z`} fill="#E6EEF2" stroke="#9FB4C0" strokeWidth="0.5" />
      <path d={`M${x} ${y} L${x} ${y + l} M${x - l * 0.28} ${y + l * 0.55} H${x + l * 0.28}`} stroke="#FFFFFF" strokeWidth="0.4" opacity="0.8" />
    </g>
  );
}

// Guirlande de perles de cristal, tendue entre deux bras
function Guirlande({ a, b, creux = 13 }) {
  const cx = (a.x + b.x) / 2;
  const cy = (a.y + b.y) / 2 + creux * 2;
  const perles = [];
  const n = Math.round(Math.hypot(b.x - a.x, b.y - a.y) / 4.5);
  for (let i = 1; i < n; i++) {
    const t = i / n;
    const x = (1 - t) ** 2 * a.x + 2 * (1 - t) * t * cx + t ** 2 * b.x;
    const y = (1 - t) ** 2 * a.y + 2 * (1 - t) * t * cy + t ** 2 * b.y;
    perles.push(<circle key={i} cx={x} cy={y} r="1.25" />);
  }
  return (
    <g fill="#EEF5F8" stroke="#9FB4C0" strokeWidth="0.35">
      {perles}
    </g>
  );
}

// Bras de lumière : bobèche, bougie et coupelle à pampilles
function Bougie({ x, y }) {
  return (
    <g>
      <path d={`M${x - 9} ${y} Q${x} ${y + 6} ${x + 9} ${y} Z`} fill="url(#s4-laiton)" stroke="#6A4E1E" strokeWidth="0.5" />
      <path d={`M${x - 4} ${y} L${x - 3} ${y - 7} H${x + 3} L${x + 4} ${y} Z`} fill="url(#s4-laiton)" />
      <rect x={x - 2.6} y={y - 21} width="5.2" height="14" rx="1" fill="#F6EFDF" stroke="#D9CBB0" strokeWidth="0.4" />
      <line x1={x} y1={y - 21} x2={x} y2={y - 23} stroke="#3A2A1A" strokeWidth="0.6" />
      {[-6, 0, 6].map((dx) => (
        <Pampille key={dx} x={x + dx} y={y + (dx === 0 ? 5 : 3)} l={dx === 0 ? 9 : 7} />
      ))}
    </g>
  );
}

function Flamme({ x, y }) {
  return (
    <path
      className="lustre-flamme"
      d={`M${x} ${y - 32} C${x + 3} ${y - 28} ${x + 3} ${y - 24} ${x} ${y - 23} C${x - 3} ${y - 24} ${x - 3} ${y - 28} ${x} ${y - 32} Z`}
      fill="#FFC94A"
      stroke="#FF9F2E"
      strokeWidth="0.4"
    />
  );
}

function Lueur({ x, y, r = 14, niveau, couleur = "s4-halo" }) {
  return <circle className={`lustre-lueur lustre-n${niveau}`} cx={x} cy={y} r={r} fill={`url(#${couleur})`} />;
}

export default function LustreReact() {
  const orbite = (deg) => `rotate(${deg} ${ATOME.x} ${ATOME.y})`;
  const basGauche = BOUTS.find((b) => b.y > ATOME.y + 10 && b.x < ATOME.x);
  const basDroit = BOUTS.find((b) => b.y > ATOME.y + 10 && b.x > ATOME.x);
  const NAV = { x: 70, y: 246 };
  const FOOTER = { x: 170, y: 246 };

  return (
    <>
      <style>{ANIMATION}</style>
      <defs>
        <radialGradient id="lustre-verre-bleu" cx="38%" cy="35%" r="70%">
          <stop offset="0" stopColor="#F2FDFF" />
          <stop offset="0.45" stopColor={BLEU_REACT} />
          <stop offset="1" stopColor="#1E7FA0" />
        </radialGradient>
        <radialGradient id="lustre-halo-bleu" cx="50%" cy="50%" r="50%">
          <stop offset="0" stopColor="#C9F3FF" stopOpacity="0.95" />
          <stop offset="0.4" stopColor={BLEU_REACT} stopOpacity="0.45" />
          <stop offset="1" stopColor={BLEU_REACT} stopOpacity="0" />
        </radialGradient>
      </defs>

      <g filter="url(#s4-patine)">
        {/* Pavillon au plafond et chaîne */}
        <path d="M98 0 H142 Q140 8 128 11 H112 Q100 8 98 0 Z" fill="url(#s4-laiton)" stroke="#6A4E1E" strokeWidth="0.6" />
        <circle cx="120" cy="13" r="2.5" fill="url(#s4-laiton)" />
        {[19, 27, 35].map((y, i) =>
          i % 2 === 0 ? (
            <ellipse key={y} cx="120" cy={y} rx="2.8" ry="4.6" fill="none" stroke="#86652A" strokeWidth="1.5" />
          ) : (
            <rect key={y} x="119" y={y - 4.6} width="2" height="9.2" rx="1" fill="#86652A" />
          )
        )}

        {/* Couronne <App /> : bandeau gravé surmonté de fleurons */}
        {[100, 110, 120, 130, 140].map((x) => (
          <path key={x} d={`M${x} 52 Q${x - 4} 46 ${x} 41 Q${x + 4} 46 ${x} 52 Z`} fill="url(#s4-laiton)" stroke="#6A4E1E" strokeWidth="0.4" />
        ))}
        <path d="M94 62 Q120 74 146 62 Z" fill="url(#s4-laiton)" stroke="#6A4E1E" strokeWidth="0.5" />
        <Cartouche cx={120} y={50} texte="<App />" />
        {[96, 106, 116, 124, 134, 144].map((x) => (
          <Pampille key={x} x={x} y={66 + (x > 100 && x < 140 ? 2 : 0)} l={7} />
        ))}

        {/* Fût central tourné : boule, vase, bague */}
        <rect x="118" y="62" width="4" height="196" fill="url(#s4-laiton)" />
        <circle cx="120" cy="84" r="4.5" fill="url(#s4-laiton)" stroke="#6A4E1E" strokeWidth="0.4" />
        <path d="M120 90 C130 96 130 112 122 122 H118 C110 112 110 96 120 90 Z" fill="url(#s4-laiton)" stroke="#6A4E1E" strokeWidth="0.5" />
        <rect x="113" y="122" width="14" height="3" rx="1" fill="url(#s4-laiton)" />

        {/* Les trois orbites de l'atome, en laiton ourlé */}
        {ORBITES.map((deg) => (
          <ellipse key={`o${deg}`} cx={ATOME.x} cy={ATOME.y} rx={RX} ry={RY} transform={orbite(deg)} fill="none" stroke="#5A4018" strokeWidth="5.5" />
        ))}
        {ORBITES.map((deg) => (
          <ellipse key={`l${deg}`} cx={ATOME.x} cy={ATOME.y} rx={RX} ry={RY} transform={orbite(deg)} fill="none" stroke="url(#s4-laiton)" strokeWidth="3.5" />
        ))}
        {ORBITES.map((deg) => (
          <ellipse key={`f${deg}`} cx={ATOME.x} cy={ATOME.y} rx={RX} ry={RY} transform={orbite(deg)} fill="none" stroke="#FFF3C4" strokeWidth="0.6" opacity="0.6" />
        ))}

        {/* Guirlandes de perles entre les bras */}
        {BOUTS.map((b, i) => (
          <Guirlande key={`g${i}`} a={b} b={BOUTS[(i + 1) % BOUTS.length]} />
        ))}

        {/* Le cœur de l'atome : globe de verre bleu dans sa cage */}
        <circle cx={ATOME.x} cy={ATOME.y} r="15.5" fill="url(#s4-laiton)" stroke="#6A4E1E" strokeWidth="0.5" />
        <circle cx={ATOME.x} cy={ATOME.y} r="13" fill="url(#lustre-verre-bleu)" />
        <ellipse cx={ATOME.x} cy={ATOME.y} rx="5" ry="13" fill="none" stroke="#C29A45" strokeWidth="0.7" opacity="0.8" />
        <circle cx={ATOME.x - 4.5} cy={ATOME.y - 5} r="2.6" fill="#FFFFFF" opacity="0.75" />

        {/* Une bougie au bout de chaque orbite */}
        {BOUTS.map((b) => (
          <Bougie key={`b${b.x},${b.y}`} x={b.x} y={b.y} />
        ))}

        {/* Médaillons <Nav /> et <Footer />, suspendus par un fil de perles */}
        <Guirlande a={{ x: basGauche.x, y: basGauche.y + 13 }} b={{ x: NAV.x, y: NAV.y }} creux={1} />
        <Guirlande a={{ x: basDroit.x, y: basDroit.y + 13 }} b={{ x: FOOTER.x, y: FOOTER.y }} creux={1} />
        <Cartouche cx={NAV.x} y={NAV.y} texte="<Nav />" />
        <Cartouche cx={FOOTER.x} y={FOOTER.y} texte="<Footer />" />

        {/* <Liste />, sa coupe et ses trois cristaux <Item /> */}
        <Cartouche cx={120} y={258} texte="<Liste />" />
        <rect x="98" y="271" width="44" height="3" rx="1.5" fill="url(#s4-laiton)" stroke="#6A4E1E" strokeWidth="0.4" />
        <path d="M100 274 H140 Q136 285 120 287 Q104 285 100 274 Z" fill="url(#s4-laiton)" stroke="#6A4E1E" strokeWidth="0.6" />
        <Pampille x={106} y={284} l={12} />
        <Pampille x={134} y={284} l={12} />
        <line x1="120" y1="287" x2="120" y2="290" stroke="#C29A45" strokeWidth="0.6" />
        <circle cx="120" cy="294" r="4" fill="#E6EEF2" stroke="#9FB4C0" strokeWidth="0.5" />
        <circle cx="118.8" cy="292.8" r="1.2" fill="#FFFFFF" />
        <Pampille x={120} y={299} l={9} />
        <Cartouche cx={120} y={313} texte="3 × <Item />" />
      </g>

      {/* Électrons : des éclats bleus qui parcourent les orbites */}
      {ORBITES.map((deg, i) => (
        <ellipse
          key={`e${deg}`}
          className={`lustre-electron lustre-e${i + 1}`}
          cx={ATOME.x}
          cy={ATOME.y}
          rx={RX}
          ry={RY}
          transform={orbite(deg)}
          fill="none"
          stroke={BLEU_REACT}
          strokeWidth="3"
          strokeLinecap="round"
          strokeDasharray={`7 ${PERIMETRE - 7}`}
        />
      ))}

      {/* Flammes et halos (hors patine, pour rester nets) : l'onde descend l'arbre */}
      {BOUTS.map((b) => (
        <Flamme key={`f${b.x},${b.y}`} x={b.x} y={b.y} />
      ))}
      <Lueur x={120} y={50} r={16} niveau={1} />
      <Lueur x={ATOME.x} y={ATOME.y} r={28} niveau={2} couleur="lustre-halo-bleu" />
      {BOUTS.map((b) => (
        <Lueur key={`h${b.x},${b.y}`} x={b.x} y={b.y - 28} niveau={3} />
      ))}
      <Lueur x={120} y={294} r={13} niveau={4} />
    </>
  );
}
