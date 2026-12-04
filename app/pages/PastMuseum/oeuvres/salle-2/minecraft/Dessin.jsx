export const VIEWBOX = "0 0 240 330";

// Œuvre : Minecraft (2009), présenté comme une tapisserie médiévale usée.
// Chaque pixel est un point de laine. Paysage original, sans textures copiées.
// Le cadre <svg>, le titre et les métadonnées sont ajoutés par <Oeuvre />.

const ROUGE = "#7A2E22";
const OCRE = "#C9A35B";
const PASTEL = "#2F4A6A"; // bleu de pastel, teinture médiévale
const LAINE = "#E8DCC0";

// - Le paysage : 20 × 21 points de laine -
const COLS = 20;
const ROWS = 21;
const SOL = [13,13,12,12,11,11,12,12,13,13,13,12,11,10,10,10,11,12,13,13];
const LOIN = [9,8,8,9,10,10,9,8,8,9,10,10,9,9,10,10,9,8,8,9];
const NUAGES = new Set(["2,3","3,3","4,3","3,2","8,5","9,5","10,5","9,4"]);
const SOLEIL = new Set(["16,1","17,1","16,2","17,2"]);
const TRONC = new Set(["4,9","4,10"]);
const FEUILLES = new Set(["3,6","4,6","5,6","3,7","4,7","5,7","3,8","4,8","5,8","4,5"]);
const TOUR = new Set(["13,3","15,3"]);
for (let r = 4; r < 10; r++) for (let c = 13; c < 16; c++) TOUR.add(`${c},${r}`);

function couleur(c, r) {
  const k = `${c},${r}`;
  const sol = SOL[c];
  if (k === "14,6" || k === "14,9") return "#3A2A1E"; // fenêtre et porte
  if (TOUR.has(k)) return (c + r) % 2 ? "#B8AE98" : "#A39A84";
  if (TRONC.has(k)) return "#5C3418";
  if (FEUILLES.has(k)) return (c + r) % 3 ? "#3F5A22" : "#55702E";
  if (r < sol) {
    if (SOLEIL.has(k)) return "#D9A441";
    if (NUAGES.has(k)) return LAINE;
    if (r >= LOIN[c]) return "#7C8A5A";
    return r < 5 ? "#4F6F92" : "#7F98AE";
  }
  if (r === sol) return c % 3 ? "#5E7A2E" : "#7A9440";
  if (c === 6 && r === 18) return "#D9A441"; // une pépite cachée
  if (r <= sol + 2) return (c * 5 + r) % 4 ? "#7A4A24" : "#5C3418";
  return (c + r * 2) % 3 ? "#8A8478" : "#6C665C";
}

function Scene() {
  const points = [];
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      points.push(<rect key={`${c}-${r}`} x={40 + c * 8} y={42 + r * 8} width="8" height="8" fill={couleur(c, r)} />);
    }
  }
  return <g>{points}</g>;
}

function Bordure() {
  const motifs = [];
  for (let x = 28; x < 212; x += 12) {
    motifs.push(<rect key={`h${x}`} x={x} y="28" width="4" height="4" fill={ROUGE} />);
    motifs.push(<rect key={`b${x}`} x={x} y="278" width="4" height="4" fill={ROUGE} />);
  }
  for (let y = 40; y < 276; y += 12) {
    motifs.push(<rect key={`g${y}`} x="26" y={y} width="4" height="4" fill={ROUGE} />);
    motifs.push(<rect key={`d${y}`} x="210" y={y} width="4" height="4" fill={ROUGE} />);
  }
  return <g>{motifs}</g>;
}

function Frange() {
  const fils = [];
  for (let x = 20; x < 222; x += 4) {
    if ((x * 13) % 7 === 0) continue; // quelques fils manquants
    fils.push(<rect key={x} x={x} y="288" width="2" height={8 + ((x * 7) % 11)} fill={OCRE} />);
  }
  return <g>{fils}</g>;
}

function Passants() {
  const p = [];
  for (let x = 26; x < 214; x += 31) p.push(<rect key={x} x={x} y="12" width="12" height="12" fill="#6A2A1E" />);
  return <g>{p}</g>;
}

const losange = (x) => `${x},249 ${x + 4},254 ${x},259 ${x - 4},254`;

export default function TapisserieMinecraft() {
  return (
    <g shapeRendering="crispEdges">
      <g filter="url(#patine)">
        {/* Cordon d'accroche */}
        <path d="M30 18 L120 3 L210 18" stroke="#8E6B3A" strokeWidth="1.2" fill="none" />
        <circle cx="120" cy="3" r="2.5" fill="#8E6B3A" />
        <Passants />
        <Frange />

        {/* Bordures rouge et ocre */}
        <rect x="18" y="20" width="204" height="270" fill={ROUGE} />
        <rect x="24" y="26" width="192" height="258" fill={OCRE} />
        <rect x="32" y="34" width="176" height="242" fill={ROUGE} />
        <Bordure />

        {/* Le paysage tissé */}
        <Scene />
        <rect x="40" y="42" width="160" height="168" fill="url(#point)" />

        {/* Ancienne reprise cousue */}
        <rect x="112" y="170" width="16" height="16" fill="#8C877C" />
        <rect x="112" y="170" width="16" height="16" fill="none" stroke="#5E5A50" strokeWidth="0.7" strokeDasharray="1.5 1.5" />

        {/* Titre tissé */}
        <rect x="40" y="214" width="160" height="22" fill={LAINE} />
        <text x="120" y="229" textAnchor="middle" fontSize="12" letterSpacing="4" fill={ROUGE} fontFamily="'IM Fell English', Georgia, 'Times New Roman', serif">
          MINECRAFT
        </text>

        {/* Bande bleue avec la devise du jeu */}
        <rect x="40" y="240" width="160" height="28" fill={PASTEL} />
        <polygon points={losange(47)} fill={OCRE} />
        <polygon points={losange(193)} fill={OCRE} />
        <text x="120" y="258" textAnchor="middle" fontSize="9" letterSpacing="0.5" fill={OCRE} fontFamily="'IM Fell English', Georgia, 'Times New Roman', serif">
          CONSTRUIS TON MONDE
        </text>

        {/* Usure : trame, soleil, taches, trous de mites */}
        <rect x="18" y="20" width="204" height="270" fill="url(#fil)" />
        <rect x="18" y="20" width="204" height="270" fill="url(#soleil)" />
        <ellipse cx="88" cy="200" rx="26" ry="14" fill="#5A4026" opacity="0.18" />
        {[[168, 274], [30, 151]].map(([x, y]) => (
          <g key={x}>
            {/* Trou de mite : bord effiloché, fils qui dépassent */}
            <ellipse cx={x} cy={y} rx="3.4" ry="2.8" fill="#E8D9B4" opacity="0.6" />
            <ellipse cx={x} cy={y} rx="2.4" ry="1.9" fill="#1A110A" />
            <g stroke="#E8D9B4" strokeWidth="0.45" strokeLinecap="round">
              <line x1={x - 2.2} y1={y - 0.4} x2={x - 0.6} y2={y + 0.6} />
              <line x1={x + 2} y1={y - 1} x2={x + 0.8} y2={y + 0.2} />
              <line x1={x + 0.3} y1={y + 1.8} x2={x + 0.9} y2={y + 0.4} />
            </g>
          </g>
        ))}

        {/* Tringle en bois */}
        <rect x="6" y="14" width="228" height="9" rx="4" fill="#6B4423" />
        <circle cx="7" cy="18" r="7" fill="#A8833B" />
        <circle cx="233" cy="18" r="7" fill="#A8833B" />
      </g>
    </g>
  );
}
