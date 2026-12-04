export const VIEWBOX = "0 0 240 330";

// Œuvre : Amazon Echo et Alexa (2014), présentée comme un phonographe
// Belle Époque : le cylindre de l'Echo remplace la boîte à musique, et un
// grand pavillon en laiton diffuse sa voix. L'anneau bleu tourne quand
// Alexa écoute, et quelques notes s'échappent du pavillon.
// Le cadre <svg>, le titre et les métadonnées sont ajoutés par <Oeuvre />.

const SERIF = "'IM Fell English', Georgia, 'Times New Roman', serif";

const ANIMATION = `
  .alexa-anneau { animation: alexa-ecoute 2.4s linear infinite; }
  @keyframes alexa-ecoute { to { stroke-dashoffset: -110; } }
  .alexa-note { animation: alexa-note 4s ease-in-out infinite; opacity: 0; }
  .alexa-note-2 { animation-delay: 1.3s; }
  .alexa-note-3 { animation-delay: 2.6s; }
  @keyframes alexa-note {
    0% { opacity: 0; transform: translate(0, 0); }
    20% { opacity: 1; }
    100% { opacity: 0; transform: translate(-14px, -26px); }
  }
  @media (prefers-reduced-motion: reduce) {
    .alexa-anneau, .alexa-note { animation: none; }
    .alexa-note { opacity: 0.8; }
  }
`;

// Petits trous du tissu acoustique, en quinconce
function Perforations() {
  const trous = [];
  for (let r = 0; r < 9; r++) {
    for (let c = 0; c < 7; c++) {
      const x = 101 + c * 6.5 + (r % 2 ? 3.2 : 0);
      if (x > 141) continue;
      trous.push(<circle key={`${r}-${c}`} cx={x} cy={160 + r * 6.5} r="1.3" fill="#0B0B0C" />);
    }
  }
  return <g>{trous}</g>;
}

// Nervures du pavillon : du col jusqu'au bord
function Nervures() {
  const lignes = [];
  const col = [178, 101];
  const centre = [205, 58];
  const axe = [Math.cos((33 * Math.PI) / 180), Math.sin((33 * Math.PI) / 180)];
  for (let i = -3; i <= 3; i++) {
    const t = (i / 3) * 30;
    const bord = [centre[0] + axe[0] * t, centre[1] + axe[1] * t];
    lignes.push(<line key={i} x1={col[0]} y1={col[1]} x2={bord[0]} y2={bord[1]} stroke="#86652A" strokeWidth="0.7" opacity="0.7" />);
  }
  return <g>{lignes}</g>;
}

function Note({ x, y, classe }) {
  return (
    <text className={`alexa-note ${classe}`} x={x} y={y} fontSize="14" fill="#F3DC92" fontFamily={SERIF}>
      ♪
    </text>
  );
}

export default function PhonographeAlexa() {
  return (
    <>
      <style>{ANIMATION}</style>

      <g filter="url(#s4-patine)">
        {/* Projecteur */}
        <polygon points="108,0 132,0 222,300 18,300" fill="url(#s4-lumiere)" />

        {/* Ombre au sol */}
        <ellipse cx="120" cy="304" rx="84" ry="6" fill="#000" opacity="0.3" filter="url(#s4-flou)" />

        {/* Meuble en acajou */}
        <rect x="56" y="222" width="128" height="10" rx="2" fill="url(#s4-acajou-h)" />
        <rect x="62" y="232" width="116" height="60" fill="url(#s4-acajou)" />
        <rect x="68" y="238" width="104" height="48" fill="none" stroke="#C29A45" strokeWidth="0.8" opacity="0.6" />
        {[66, 168].map((x) => (
          <path key={x} d={`M${x} 292 h6 l-1 12 h-4 Z`} fill="url(#s4-acajou)" />
        ))}

        {/* Plaque gravée */}
        <rect x="78" y="246" width="84" height="32" rx="2" fill="url(#s4-laiton)" stroke="#6A4E1E" strokeWidth="0.6" />
        <g fontFamily={SERIF} textAnchor="middle" fill="#3A2A1A">
          <text x="120" y="260" fontSize="11" fontStyle="italic">« Alexa ? »</text>
          <text x="120" y="273" fontSize="11" letterSpacing="1.5">MMXIV</text>
        </g>

        {/* Socle en laiton du cylindre */}
        <ellipse cx="120" cy="222" rx="30" ry="6" fill="url(#s4-laiton)" />

        {/* Le cylindre Echo */}
        <rect x="96" y="118" width="48" height="104" fill="#232326" />
        <rect x="96" y="118" width="10" height="104" fill="#FFFFFF" opacity="0.06" />
        <rect x="134" y="118" width="10" height="104" fill="#000" opacity="0.25" />
        <Perforations />
        <ellipse cx="120" cy="222" rx="24" ry="5" fill="#1A1A1C" />

        {/* Tube du pavillon, qui sort du cylindre */}
        <path d="M142 168 C164 168 170 132 178 102" fill="none" stroke="url(#s4-laiton)" strokeWidth="7" strokeLinecap="round" />
        <circle cx="143" cy="168" r="5" fill="url(#s4-laiton)" />

        {/* Le pavillon */}
        <polygon points="174,98 182,104 231.8,75.4 178.2,40.6" fill="url(#s4-laiton)" />
        <Nervures />
        <ellipse cx="205" cy="58" rx="32" ry="11" transform="rotate(33 205 58)" fill="url(#s4-laiton)" stroke="#86652A" strokeWidth="1" />
        <ellipse cx="205" cy="58" rx="26" ry="7.5" transform="rotate(33 205 58)" fill="#3A2A1A" />
      </g>

      {/* Haut du cylindre et anneau bleu (hors patine, pour rester nets) */}
      <ellipse cx="120" cy="118" rx="24" ry="6" fill="#2E2E32" />
      <ellipse cx="120" cy="118" rx="24" ry="6" fill="none" stroke="#1B4F66" strokeWidth="2.5" />
      <ellipse
        className="alexa-anneau"
        cx="120"
        cy="118"
        rx="24"
        ry="6"
        fill="none"
        stroke="#4FD3FF"
        strokeWidth="2.5"
        strokeDasharray="22 88"
      />
      <ellipse cx="120" cy="118" rx="30" ry="10" fill="#4FD3FF" opacity="0.12" filter="url(#s4-flou)" />

      {/* Notes qui s'échappent du pavillon */}
      <Note x={196} y={34} classe="alexa-note-1" />
      <Note x={214} y={46} classe="alexa-note-2" />
      <Note x={184} y={40} classe="alexa-note-3" />
    </>
  );
}
