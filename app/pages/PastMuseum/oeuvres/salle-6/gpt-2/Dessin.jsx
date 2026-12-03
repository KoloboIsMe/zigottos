export const VIEWBOX = "0 0 240 330";

// Œuvre : GPT-2 (2019), le modèle de langage « trop dangereux pour être
// publié », présenté comme une machine à écrire ancienne, « La Prédictive »,
// qui tape toute seule. Au-dessus du papier, son tableau « Mot suivant ? »
// montre comment elle écrit : pour chaque mot, elle calcule les suites les
// plus probables, choisit, puis tape le mot lettre par lettre.
// Les deux premières lignes ont été écrites par un humain ; la suite, en
// rouge, est prédite par la machine.
// Le cadre <svg>, le titre et les métadonnées sont ajoutés par <Oeuvre />.

const SERIF = "Georgia, 'Times New Roman', serif";
const MACHINE = "'Courier New', Courier, monospace";
const ENCRE = "#2A1E14";
const ROUGE = "#A02A22";

// Le papier : en Courier, chaque caractère mesure exactement 0,6 em
const TAILLE = 6.5;
const CAR = TAILLE * 0.6;
const MARGE = 62;
const AMORCE = ["Dans une vallée des Andes,", "des savants ont découvert un"];
const LIGNE_Y = [132, 144, 160];

// Ce que la machine prédit, mot après mot : les trois suites les plus
// probables, avec leur probabilité ; elle garde la première.
const ETAPES = [
  [["troupeau", 61], ["village", 22], ["trésor", 9]],
  [["de", 88], ["entier", 7], ["rare", 3]],
  [["licornes", 54], ["lamas", 25], ["chevaux", 12]],
  [["qui", 46], ["vivant", 31], ["roses", 8]],
];
// Position de chaque mot choisi sur la ligne prédite
const MOTS = ETAPES.reduce((liste, [[mot]]) => {
  const x = liste.length ? liste.at(-1).x + (liste.at(-1).mot.length + 1) * CAR : MARGE;
  return [...liste, { mot, x }];
}, []);

// Calendrier : 2,5 s par mot, puis une pause, puis tout recommence
const CYCLE = 12;
const PAS = 2.5;
const pc = (s) => `${((s / CYCLE) * 100).toFixed(2)}%`;
const debut = (k) => 0.5 + k * PAS;

const keyframes = ETAPES.map((_, k) => {
  const s = debut(k);
  const n = MOTS[k].mot.length;
  return `
  @keyframes pred-tableau-${k} { 0%, ${pc(s)} { opacity: 0; } ${pc(s + 0.15)}, ${pc(s + PAS - 0.15)} { opacity: 1; } ${pc(s + PAS)}, 100% { opacity: 0; } }
  @keyframes pred-choix-${k} { 0%, ${pc(s + 0.9)} { opacity: 0; } ${pc(s + 1)}, 100% { opacity: 1; } }
  @keyframes pred-mot-${k} {
    0%, ${pc(s + 1.2)} { transform: scaleX(0); animation-timing-function: steps(${n}, end); }
    ${pc(s + 1.2 + n * 0.09)}, ${pc(11.4)} { transform: scaleX(1); }
    ${pc(11.6)}, 100% { transform: scaleX(0); }
  }
  .pred-tableau-${k} { opacity: 0; animation: pred-tableau-${k} ${CYCLE}s linear infinite; }
  .pred-choix-${k} { opacity: 0; animation: pred-choix-${k} ${CYCLE}s linear infinite; }
  .pred-mot-${k} { transform: scaleX(0); animation: pred-mot-${k} ${CYCLE}s linear infinite; }`;
}).join("");

const ANIMATION = `
  .pred-ecrit { transform-box: fill-box; transform-origin: 0 50%; }
  ${keyframes}
  .pred-touche { animation: pred-frappe 0.36s ease-in-out infinite alternate; }
  @keyframes pred-frappe { 0%, 60% { transform: translateY(0); } 100% { transform: translateY(1.4px); } }
  @media (prefers-reduced-motion: reduce) {
    .pred-touche { animation: none; }
    [class*="pred-tableau-"], [class*="pred-choix-"], [class*="pred-mot-"] { animation: none !important; }
    .pred-tableau-0, .pred-choix-0, [class*="pred-mot-"] { opacity: 1; transform: none; }
  }
`;

// Le tableau « Mot suivant ? » d'une étape : trois lignes, la première choisie
function Tableau({ k }) {
  const lignes = ETAPES[k];
  return (
    <g className={`pred-tableau-${k}`}>
      <rect className={`pred-choix-${k}`} x="61" y="32" width="118" height="11" rx="1.5" fill={ROUGE} fillOpacity="0.25" stroke="#E0573A" strokeWidth="0.8" />
      {lignes.map(([mot, p], i) => {
        const y = 40 + i * 12;
        return (
          <g key={mot}>
            <text x="65" y={y} fontSize="7" fontFamily={MACHINE} fill="#F4ECD6">
              {mot}
            </text>
            <rect x="120" y={y - 5} width={p * 0.4} height="5" fill="#D9B25C" />
            <text x="176" y={y} textAnchor="end" fontSize="6.5" fontFamily={MACHINE} fill="#D9B25C">
              {p} %
            </text>
          </g>
        );
      })}
    </g>
  );
}

// Rangées de touches rondes, plus larges vers l'avant
function Clavier() {
  const touches = [];
  const rangees = [
    { y: 231, n: 10, demi: 62 },
    { y: 239.5, n: 10, demi: 68 },
    { y: 248, n: 9, demi: 66 },
  ];
  const frappees = new Set(["0-3", "1-6", "2-2", "0-8", "1-1"]);
  rangees.forEach(({ y, n, demi }, r) => {
    for (let i = 0; i < n; i++) {
      const x = 120 - demi + (i * 2 * demi) / (n - 1);
      const id = `${r}-${i}`;
      touches.push(
        <g key={id} className={frappees.has(id) ? "pred-touche" : undefined} style={frappees.has(id) ? { animationDelay: `${(i * 0.13) % 0.36}s` } : undefined}>
          <circle cx={x} cy={y} r="3.6" fill="#1A1A1A" stroke="#C9CCC6" strokeWidth="0.9" />
          <circle cx={x - 0.9} cy={y - 0.9} r="1" fill="#FFFFFF" opacity="0.25" />
        </g>
      );
    }
  });
  return (
    <g>
      {touches}
      <rect x="84" y="254" width="72" height="4" rx="2" fill="#1A1A1A" stroke="#C9CCC6" strokeWidth="0.8" />
    </g>
  );
}

export default function MachinePredictive() {
  return (
    <>
      <style>{ANIMATION}</style>
      <defs>
        <linearGradient id="pred-email" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#3A3A3A" />
          <stop offset="0.5" stopColor="#1A1A1A" />
          <stop offset="1" stopColor="#0A0A0A" />
        </linearGradient>
        <linearGradient id="pred-rouleau" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#4A4A4A" />
          <stop offset="0.4" stopColor="#1A1A1A" />
          <stop offset="1" stopColor="#050505" />
        </linearGradient>
        {MOTS.map(({ mot, x }, k) => (
          <clipPath key={k} id={`pred-clip-${k}`}>
            <rect className={`pred-ecrit pred-mot-${k}`} x={x} y={LIGNE_Y[2] - 6} width={mot.length * CAR} height="8" />
          </clipPath>
        ))}
      </defs>

      <g filter="url(#s4-patine)">
        {/* Projecteur */}
        <polygon points="108,0 132,0 222,300 18,300" fill="url(#s4-lumiere)" />

        {/* Socle de marbre, plaque et fiche technique de la machine */}
        <ellipse cx="120" cy="266" rx="96" ry="5" fill="#000" opacity="0.3" filter="url(#s4-flou)" />
        <rect x="30" y="262" width="180" height="8" fill="url(#s4-marbre)" />
        <rect x="30" y="268" width="180" height="2" fill="#000" opacity="0.12" />
        <rect x="44" y="270" width="152" height="60" fill="url(#s4-marbre)" />
        <rect x="70" y="280" width="100" height="13" rx="1.5" fill="url(#s4-laiton)" stroke="#6A4E1E" strokeWidth="0.5" />
        <text x="120" y="289.5" textAnchor="middle" fontSize="7" letterSpacing="1.5" fontFamily={SERIF} fill="#3A2A1A">
          OPENAI · MMXIX
        </text>
        <rect x="66" y="300" width="108" height="20" rx="1.5" fill="#1A1A1A" stroke="#C9CCC6" strokeWidth="0.8" />
        <rect x="68.5" y="302.5" width="103" height="15" rx="1" fill="none" stroke="#D9B25C" strokeWidth="0.4" />
        <g fontFamily={SERIF} textAnchor="middle" fill="#D9B25C">
          <text x="120" y="309.5" fontSize="7" fontWeight="bold" letterSpacing="1">1,5 MILLIARD</text>
          <text x="120" y="316" fontSize="5.8" letterSpacing="1.5">DE PARAMÈTRES</text>
        </g>

        {/* Tableau « Mot suivant ? », monté sur le chariot */}
        <path d="M60 72 L38 178 M180 72 L202 178" stroke="url(#s4-laiton)" strokeWidth="1.6" />
        <rect x="54" y="12" width="132" height="62" rx="3" fill="url(#s4-laiton)" stroke="#6A4E1E" strokeWidth="0.6" />
        <rect x="58" y="16" width="124" height="54" rx="1.5" fill="#1A1612" />
        <text x="120" y="25" textAnchor="middle" fontSize="6" letterSpacing="1.5" fontFamily={SERIF} fill="#D9B25C">
          MOT SUIVANT ?
        </text>
        <path d="M66 27.5 H174" stroke="#D9B25C" strokeWidth="0.4" opacity="0.6" />

        {/* La feuille, glissée dans le rouleau */}
        <rect x="56" y="82" width="128" height="100" fill="url(#s4-papier)" stroke="#B8A57E" strokeWidth="0.5" />
        <text x="120" y="98" textAnchor="middle" fontSize="8" fontWeight="bold" fontFamily={MACHINE} fill={ENCRE}>
          GPT-2
        </text>
        <text x="120" y="107" textAnchor="middle" fontSize="5.6" fontFamily={MACHINE} fill={ENCRE}>
          - 14.II.MMXIX -
        </text>
        <g fontSize={TAILLE} fontFamily={MACHINE} fill={ENCRE}>
          {AMORCE.map((ligne, i) => (
            <text key={ligne} x={MARGE} y={LIGNE_Y[i]}>
              {ligne}
            </text>
          ))}
        </g>
        {/* Barre presse-papier */}
        <rect x="48" y="171" width="144" height="2" rx="1" fill="#C9CCC6" />
        <circle cx="80" cy="172" r="2.2" fill="#1A1A1A" />
        <circle cx="160" cy="172" r="2.2" fill="#1A1A1A" />

        {/* Rouleau, molettes et levier de retour du chariot */}
        <rect x="34" y="176" width="172" height="14" rx="7" fill="url(#pred-rouleau)" />
        {[28, 212].map((x) => (
          <g key={x}>
            <circle cx={x} cy="183" r="8" fill="url(#pred-rouleau)" stroke="#C9CCC6" strokeWidth="0.8" />
            <circle cx={x} cy="183" r="3" fill="#C9CCC6" />
          </g>
        ))}
        <path d="M30 176 Q22 166 12 162" stroke="#C9CCC6" strokeWidth="2.4" fill="none" strokeLinecap="round" />
        <circle cx="12" cy="162" r="2.4" fill="#C9CCC6" />

        {/* Corps en fonte émaillée noire, filet doré et nom de la machine */}
        <path d="M40 196 H200 L214 262 H26 Z" fill="url(#pred-email)" />
        <path d="M44 200 H196 L208 258 H32 Z" fill="none" stroke="#D9B25C" strokeWidth="0.6" />
        <circle cx="78" cy="200" r="9" fill="#2A1A1A" stroke="#C9CCC6" strokeWidth="0.8" />
        <circle cx="162" cy="200" r="9" fill="#2A1A1A" stroke="#C9CCC6" strokeWidth="0.8" />
        <circle cx="78" cy="200" r="3.5" fill="#8E2A2A" />
        <circle cx="162" cy="200" r="3.5" fill="#8E2A2A" />
        <path d="M98 214 A22 16 0 0 1 142 214 Z" fill="#0E0E0E" stroke="#C9CCC6" strokeWidth="0.6" />
        <g stroke="#C9CCC6" strokeWidth="0.5" opacity="0.8">
          {[-60, -40, -20, 0, 20, 40, 60].map((a) => (
            <line key={a} x1="120" y1="214" x2={120 + Math.sin((a * Math.PI) / 180) * 18} y2={214 - Math.cos((a * Math.PI) / 180) * 13} />
          ))}
        </g>
        <text x="120" y="224" textAnchor="middle" fontSize="6.5" letterSpacing="1.5" fontFamily={SERIF} fontStyle="italic" fill="#D9B25C">
          La Prédictive
        </text>
        <Clavier />
      </g>

      {/* Le tableau change à chaque mot (hors patine, pour rester net) */}
      {ETAPES.map((_, k) => (
        <Tableau key={k} k={k} />
      ))}

      {/* Les mots prédits, tapés lettre par lettre */}
      <g fontSize={TAILLE} fontFamily={MACHINE} fill={ROUGE}>
        {MOTS.map(({ mot, x }, k) => (
          <text key={mot} x={x} y={LIGNE_Y[2]} clipPath={`url(#pred-clip-${k})`}>
            {mot}
          </text>
        ))}
      </g>
    </>
  );
}
