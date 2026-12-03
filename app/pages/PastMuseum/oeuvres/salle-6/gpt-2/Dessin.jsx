export const VIEWBOX = "0 0 240 330";

// Œuvre : GPT-2 (2019), le modèle de langage « trop dangereux pour être
// publié », présenté comme un automate écrivain du XVIIIe siècle : un enfant
// de porcelaine assis à son pupitre, qui écrit tout seul à la plume, comme
// les célèbres automates des horlogers suisses. Son mécanisme tourne derrière
// une vitre ; un cordon rouge et un écriteau interdisent de le remonter.
// Sur la feuille : l'exemple des licornes publié par OpenAI. La première ligne
// a été écrite par un humain, la suite s'écrit toute seule, à l'encre rouge.
// Le cadre <svg>, le titre et les métadonnées sont ajoutés par <Oeuvre />.

const SERIF = "Georgia, 'Times New Roman', serif";
const ENCRE = "#2A1E14";
const ROUGE = "#8E2A2A";

// La feuille : une ligne écrite par un humain, puis la suite de la machine
const AMORCE = "Des licornes dans les Andes…";
const SUITE = ["Ils ont nommé ce troupeau,", "d'après sa corne unique,", "la Licorne d'Ovide."];
const TEXTE_X = 86;
const LIGNE_Y = (i) => 200 + i * 6.6;
const LARGEUR = (texte) => texte.length * 2.75; // largeur approximative en Georgia 5,4

// Le bras écrivain pivote autour de l'épaule ; la plume est à BRAS unités
const EPAULE = { x: 118, y: 150 };
const BRAS = 62;
const angle = (x) => {
  const s = Math.max(-0.95, Math.min(0.95, (x - EPAULE.x) / BRAS));
  return -((Math.asin(s) * 180) / Math.PI);
};

// Calendrier : chaque ligne s'écrit en DUREE secondes, puis tout recommence
const CYCLE = 12;
const DUREE = 2.4;
const DEBUTS = SUITE.map((_, i) => 1 + i * 2.6);
const pc = (s) => `${((s / CYCLE) * 100).toFixed(1)}%`;

const imagesBras = () => {
  const debut = angle(TEXTE_X); // chaque ligne commence au même bord gauche
  const fin = (i) => angle(TEXTE_X + LARGEUR(SUITE[i]));
  const etapes = [[0, debut]];
  SUITE.forEach((_, i) => {
    etapes.push([DEBUTS[i], debut], [DEBUTS[i] + DUREE, fin(i)]);
  });
  etapes.push([10.6, fin(SUITE.length - 1)], [11.6, debut], [CYCLE, debut]);
  return etapes.map(([t, a]) => `${pc(t)} { transform: rotate(${a.toFixed(1)}deg); }`).join(" ");
};

const imagesLignes = SUITE.map(
  (_, i) =>
    `@keyframes gpt-ligne-${i} { 0%, ${pc(DEBUTS[i])} { transform: scaleX(0); } ${pc(DEBUTS[i] + DUREE)}, ${pc(10.6)} { transform: scaleX(1); } ${pc(11.2)}, 100% { transform: scaleX(0); } }
  .gpt-ligne-${i} { animation: gpt-ligne-${i} ${CYCLE}s linear infinite; }`
).join("\n  ");

const ANIMATION = `
  .gpt-bras { transform-box: view-box; transform-origin: ${EPAULE.x}px ${EPAULE.y}px; animation: gpt-bras ${CYCLE}s ease-in-out infinite; }
  @keyframes gpt-bras { ${imagesBras()} }
  .gpt-ecrit { transform-box: fill-box; transform-origin: 0 50%; }
  ${imagesLignes}
  .gpt-rouage { transform-box: fill-box; transform-origin: center; animation: gpt-tourne 6s linear infinite; }
  .gpt-rouage-inverse { animation-direction: reverse; animation-duration: 4.4s; }
  .gpt-rouage-vite { animation-duration: 2.8s; }
  @keyframes gpt-tourne { to { transform: rotate(360deg); } }
  @media (prefers-reduced-motion: reduce) {
    .gpt-rouage { animation: none; }
    .gpt-bras { animation: none; transform: rotate(${angle(TEXTE_X + LARGEUR(SUITE[SUITE.length - 1])).toFixed(1)}deg); }
    .gpt-ecrit { animation: none !important; transform: none; }
  }
`;

// Roue dentée
function Rouage({ cx, cy, r, dents, className }) {
  const pts = [];
  for (let i = 0; i < dents * 2; i++) {
    const a = (i * Math.PI) / dents;
    const rr = i % 2 ? r * 0.8 : r;
    pts.push(`${(cx + Math.cos(a) * rr).toFixed(2)},${(cy + Math.sin(a) * rr).toFixed(2)}`);
  }
  return (
    <g className={className}>
      <polygon points={pts.join(" ")} fill="url(#s4-laiton)" stroke="#6A4E1E" strokeWidth="0.5" />
      <circle cx={cx} cy={cy} r={r * 0.45} fill="none" stroke="#6A4E1E" strokeWidth="0.6" />
      <circle cx={cx} cy={cy} r={r * 0.15} fill="#6A4E1E" />
    </g>
  );
}

// L'enfant automate : tête de porcelaine, perruque poudrée, habit bleu
function Automate() {
  return (
    <g>
      {/* Habit et jabot de dentelle */}
      <path d="M80 200 Q78 166 88 156 Q100 150 112 152 Q124 156 124 176 L124 200 Z" fill="#2E4A7A" />
      <path d="M100 154 L96 176 L104 176 Z" fill="#F4F0E6" stroke="#C9C1AA" strokeWidth="0.4" />
      <path d="M96 160 h8 M95.5 166 h9 M95 172 h10" stroke="#C9C1AA" strokeWidth="0.4" />
      <g fill={"#D9B25C"}>
        <circle cx="90" cy="170" r="1.2" />
        <circle cx="90" cy="180" r="1.2" />
        <circle cx="90" cy="190" r="1.2" />
      </g>
      {/* Cou et tête, penchée vers la feuille */}
      <rect x="96" y="144" width="8" height="10" fill="#F1E2D2" />
      <circle cx="100" cy="132" r="13" fill="#F4E6D8" stroke="#C9B8A4" strokeWidth="0.5" />
      <circle cx="105" cy="137" r="2.6" fill="#E8A6A0" opacity="0.6" />
      <path d="M102 131 q2.5 1.6 5 0" stroke="#5A4030" strokeWidth="0.7" fill="none" />
      <path d="M108 139 q1.5 0.8 2.6 0" stroke="#B8706A" strokeWidth="0.7" fill="none" />
      {/* Perruque poudrée, boucles et ruban */}
      <path d="M87 132 Q86 116 100 116 Q113 116 113 126 Q106 122 96 124 Q90 126 90 136 Z" fill="#EEEAE2" stroke="#C9C1AA" strokeWidth="0.5" />
      <circle cx="88" cy="134" r="3.4" fill="#EEEAE2" stroke="#C9C1AA" strokeWidth="0.5" />
      <circle cx="88" cy="141" r="3.2" fill="#EEEAE2" stroke="#C9C1AA" strokeWidth="0.5" />
      <path d="M84 128 l-6 -3 l1 6 Z M84 128 l-6 4 l5 3 Z" fill="#1E1E1E" />
    </g>
  );
}

// Bras écrivain, dessiné pointant vers le bas ; il pivote autour de l'épaule
function BrasEcrivain() {
  const { x, y } = EPAULE;
  return (
    <g className="gpt-bras">
      <path d={`M${x - 6} ${y} Q${x - 7} ${y + 28} ${x - 4} ${y + 50} L${x + 5} ${y + 50} Q${x + 7} ${y + 26} ${x + 7} ${y} Z`} fill="#2E4A7A" stroke="#1E3256" strokeWidth="0.5" />
      <path d={`M${x - 6} ${y + 47} q5 4 11 0 l1 4 q-6 4 -13 0 Z`} fill="#F4F0E6" stroke="#C9C1AA" strokeWidth="0.4" />
      <ellipse cx={x} cy={y + 56} rx="4.2" ry="4" fill="#F4E6D8" stroke="#C9B8A4" strokeWidth="0.5" />
      {/* Plume d'oie : la pointe est à BRAS unités de l'épaule */}
      <path d={`M${x} ${y + BRAS} L${x + 14} ${y + 38}`} stroke="#3A2A1A" strokeWidth="0.7" />
      <path d={`M${x + 4} ${y + 54} Q${x + 18} ${y + 44} ${x + 22} ${y + 30} Q${x + 12} ${y + 40} ${x + 6} ${y + 52} Z`} fill="#F4F0E6" stroke="#C9C1AA" strokeWidth="0.4" />
    </g>
  );
}

export default function AutomateGPT2() {
  return (
    <>
      <style>{ANIMATION}</style>
      <defs>
        {SUITE.map((ligne, i) => (
          <clipPath key={i} id={`gpt-clip-${i}`}>
            <rect className={`gpt-ecrit gpt-ligne-${i}`} x={TEXTE_X - 1} y={LIGNE_Y(i + 1) - 5.5} width={LARGEUR(ligne) + 4} height="7.5" />
          </clipPath>
        ))}
      </defs>

      <g filter="url(#s4-patine)">
        {/* Projecteur */}
        <polygon points="108,0 132,0 222,300 18,300" fill="url(#s4-lumiere)" />
        <ellipse cx="120" cy="312" rx="96" ry="5" fill="#000" opacity="0.3" filter="url(#s4-flou)" />

        <Automate />

        {/* Pupitre et feuille */}
        <polygon points="66,224 174,224 168,190 72,190" fill="#8A5A34" stroke="#4A2A14" strokeWidth="0.8" />
        <polygon points="78,222 168,222 164,192 82,192" fill="url(#s4-papier)" stroke="#B8A57E" strokeWidth="0.5" />
        <text x={TEXTE_X} y={LIGNE_Y(0)} fontSize="5.4" fontFamily={SERIF} fill={ENCRE}>
          {AMORCE}
        </text>
        <rect x="62" y="224" width="116" height="8" fill="#6A3A1E" stroke="#4A2A14" strokeWidth="0.6" />
        {/* Encrier */}
        <rect x="150" y="181" width="12" height="9" rx="2" fill="#1A1A1A" />
        <rect x="153" y="178" width="6" height="4" fill="#1A1A1A" />

        {/* Meuble à mécanisme, avec sa vitre ronde */}
        <rect x="36" y="232" width="168" height="7" fill="url(#s4-acajou-h)" />
        <rect x="42" y="239" width="156" height="61" fill="url(#s4-acajou)" />
        <rect x="48" y="244" width="144" height="51" fill="none" stroke="url(#s4-laiton)" strokeWidth="1" />
        <circle cx="120" cy="268" r="21" fill="#1A120A" />
        <Rouage cx={112} cy={263} r={11} dents={12} className="gpt-rouage" />
        <Rouage cx={130} cy={276} r={8} dents={9} className="gpt-rouage gpt-rouage-inverse" />
        <Rouage cx={128} cy={256} r={5} dents={7} className="gpt-rouage gpt-rouage-vite" />
        <circle cx="120" cy="268" r="21" fill="#DDEFF2" fillOpacity="0.12" stroke="url(#s4-laiton)" strokeWidth="2.5" />
        <path d="M107 258 Q112 252 120 250" stroke="#FFFFFF" strokeOpacity="0.4" strokeWidth="1.5" fill="none" strokeLinecap="round" />
        {/* Clé de remontage, sur le côté */}
        <rect x="198" y="265" width="6" height="3" fill="url(#s4-laiton)" />
        <path d="M204 266.5 m0 0 c4 -8 10 -8 10 0 c0 8 -6 8 -10 0 Z" fill="url(#s4-laiton)" stroke="#6A4E1E" strokeWidth="0.5" />
        <rect x="36" y="300" width="168" height="10" fill="url(#s4-acajou-h)" />

        {/* Cordon rouge et écriteau */}
        {[14, 226].map((x) => (
          <g key={x}>
            <rect x={x - 2.5} y="278" width="5" height="48" fill="url(#s4-laiton)" />
            <circle cx={x} cy="278" r="5" fill="url(#s4-laiton)" />
            <ellipse cx={x} cy="326" rx="10" ry="3" fill="url(#s4-laiton)" />
          </g>
        ))}
        <path d="M14 283 Q120 322 226 283" fill="none" stroke="#8E2A2A" strokeWidth="4.5" />
        <path d="M108 302 L104 307 M132 302 L136 307" stroke="#6A6A66" strokeWidth="0.6" />
        <rect x="74" y="306" width="92" height="20" rx="1.5" fill="#F4ECD6" stroke={ROUGE} strokeWidth="1" />
        <g fontFamily={SERIF} textAnchor="middle" fill={ROUGE}>
          <text x="120" y="314.5" fontSize="7" fontWeight="bold" letterSpacing="1">TROP DANGEREUX</text>
          <text x="120" y="322" fontSize="5.6" fontStyle="italic">ne pas remonter le mécanisme</text>
        </g>
      </g>

      {/* La suite, écrite par la machine (hors patine, pour un trait net) */}
      <g fontFamily={SERIF} fontSize="5.4" fontStyle="italic" fill={ROUGE}>
        {SUITE.map((ligne, i) => (
          <text key={ligne} x={TEXTE_X} y={LIGNE_Y(i + 1)} clipPath={`url(#gpt-clip-${i})`}>
            {ligne}
          </text>
        ))}
      </g>

      {/* Le bras qui écrit, par-dessus la feuille */}
      <BrasEcrivain />
    </>
  );
}
