export const VIEWBOX = "0 0 240 330";

// Œuvre : le RGPD (2018), présenté comme un coffre de la Renaissance en bois
// cerclé de fer. Son couvercle ouvert est peint aux douze étoiles de l'Union
// européenne ; à l'intérieur, nos données : lettres, photo, empreinte digitale,
// carte d'identité. Le coffre a trois serrures, et chaque clé porte l'un de
// nos droits : l'accès, la rectification, l'oubli. De temps en temps, la clé
// de l'oubli tourne… et la photo disparaît du coffre.
// Le cadre <svg>, le titre et les métadonnées sont ajoutés par <Oeuvre />.

const SERIF = "Georgia, 'Times New Roman', serif";
const FER = "#2E2E2C";
const OR = "#D9B25C";

const SERRURES = [
  { x: 72, droit: "Accès" },
  { x: 120, droit: "Rectification" },
  { x: 168, droit: "Oubli", oubli: true },
];
const Y_SERRURE = 226;

const ANIMATION = `
  .rgpd-cle { transform-box: view-box; transform-origin: 168px ${Y_SERRURE}px; animation: rgpd-tourne 8s ease-in-out infinite; }
  @keyframes rgpd-tourne { 0%, 20%, 80%, 100% { transform: rotate(0deg); } 30%, 70% { transform: rotate(90deg); } }
  .rgpd-photo { animation: rgpd-oubli 8s ease-in-out infinite; }
  @keyframes rgpd-oubli { 0%, 30%, 85%, 100% { opacity: 1; } 40%, 75% { opacity: 0; } }
  @media (prefers-reduced-motion: reduce) { .rgpd-cle, .rgpd-photo { animation: none; } }
`;

function Etoiles({ cx, cy, r, taille }) {
  return (
    <g fill={OR}>
      {Array.from({ length: 12 }, (_, i) => {
        const a = (i * Math.PI) / 6;
        const x = cx + Math.cos(a) * r;
        const y = cy + Math.sin(a) * r;
        const pts = Array.from({ length: 10 }, (_, k) => {
          const b = -Math.PI / 2 + (k * Math.PI) / 5;
          const rr = k % 2 ? taille * 0.42 : taille;
          return `${(x + Math.cos(b) * rr).toFixed(2)},${(y + Math.sin(b) * rr).toFixed(2)}`;
        });
        return <polygon key={i} points={pts.join(" ")} />;
      })}
    </g>
  );
}

function Rivets({ points }) {
  return (
    <g fill="#5A5A56">
      {points.map(([x, y]) => (
        <circle key={`${x},${y}`} cx={x} cy={y} r="1.3" />
      ))}
    </g>
  );
}

// Serrure : écusson de fer, trou de serrure, et la clé avec son étiquette
function Serrure({ x, droit, oubli }) {
  const y = Y_SERRURE;
  return (
    <g>
      <path d={`M${x - 9} ${y - 12} H${x + 9} V${y + 4} Q${x + 9} ${y + 12} ${x} ${y + 14} Q${x - 9} ${y + 12} ${x - 9} ${y + 4} Z`} fill="#4A4A46" stroke={FER} strokeWidth="0.8" />
      <Rivets points={[[x - 6, y - 9], [x + 6, y - 9], [x, y + 10]]} />
      <circle cx={x} cy={y - 1} r="2" fill="#0E0E0E" />
      <path d={`M${x - 1.2} ${y} L${x + 1.2} ${y} L${x + 1.8} ${y + 5} L${x - 1.8} ${y + 5} Z`} fill="#0E0E0E" />

      {/* La clé (son anneau, vu de face) et le fil de l'étiquette */}
      <g className={oubli ? "rgpd-cle" : undefined}>
        <path d={`M${x} ${y} V${y + 9}`} stroke="url(#s4-laiton)" strokeWidth="2" />
        <circle cx={x} cy={y + 14} r="5" fill="none" stroke="url(#s4-laiton)" strokeWidth="2.2" />
        <circle cx={x - 3.2} cy={y + 17} r="1.6" fill="none" stroke="url(#s4-laiton)" strokeWidth="1.2" />
        <circle cx={x + 3.2} cy={y + 17} r="1.6" fill="none" stroke="url(#s4-laiton)" strokeWidth="1.2" />
      </g>
      <path d={`M${x} ${y + 19} Q${x + 2} ${y + 23} ${x} ${y + 26}`} stroke="#8A7A5A" strokeWidth="0.6" fill="none" />
      <rect x={x - 23} y={y + 26} width="46" height="12" rx="1.5" fill="#F4ECD6" stroke="#8A7A5A" strokeWidth="0.6" />
      <circle cx={x - 19} cy={y + 32} r="1" fill="none" stroke="#8A7A5A" strokeWidth="0.5" />
      <text x={x + 2} y={y + 34.2} textAnchor="middle" fontSize="6.2" fontFamily={SERIF} fontStyle="italic" fill="#3A2A1A">
        {droit}
      </text>
    </g>
  );
}

// Le contenu du coffre : nos données
function Donnees() {
  return (
    <g>
      {/* Lettre cachetée */}
      <g transform="rotate(-10 78 162)">
        <rect x="58" y="150" width="40" height="26" fill="#EFE4C8" stroke="#8A7A5A" strokeWidth="0.6" />
        <path d="M58 150 L78 165 L98 150" fill="none" stroke="#8A7A5A" strokeWidth="0.6" />
        <circle cx="78" cy="165" r="3" fill="#8E2A2A" />
      </g>

      {/* Carte d'identité */}
      <g transform="rotate(-6 182 170)">
        <rect x="170" y="160" width="26" height="17" rx="1.5" fill="#BFD3E6" stroke="#5A7A9A" strokeWidth="0.6" />
        <rect x="173" y="163" width="7" height="9" fill="#8AA6C2" />
        <path d="M183 165 H193 M183 168.5 H191 M183 172 H192" stroke="#5A7A9A" strokeWidth="0.7" />
      </g>

      {/* Fiche d'empreinte digitale */}
      <g transform="rotate(8 156 164)">
        <rect x="141" y="149" width="30" height="30" fill="#F4ECD6" stroke="#8A7A5A" strokeWidth="0.6" />
        <g fill="none" stroke="#3A2A1A" strokeWidth="0.55">
          {[3, 5.5, 8, 10.5].map((r) => (
            <ellipse key={r} cx="156" cy="166" rx={r * 0.75} ry={r} />
          ))}
        </g>
      </g>

      {/* Photo : la donnée que l'on peut faire oublier (son emplacement reste en pointillé) */}
      <g transform="rotate(4 119 162)">
        <rect x="105" y="144" width="28" height="34" fill="none" stroke="#C9B98A" strokeWidth="0.7" strokeDasharray="2 2" />
        <g className="rgpd-photo">
          <rect x="105" y="144" width="28" height="34" fill="#F8F4EA" stroke="#8A7A5A" strokeWidth="0.6" />
          <rect x="108" y="147" width="22" height="24" fill="#8A9AA8" />
          <circle cx="119" cy="156" r="4.5" fill="#4A5A68" />
          <path d="M110 171 Q119 158 128 171 Z" fill="#4A5A68" />
        </g>
      </g>
    </g>
  );
}

export default function CoffreRGPD() {
  return (
    <>
      <style>{ANIMATION}</style>
      <defs>
        <linearGradient id="rgpd-doublure" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#2A4C94" />
          <stop offset="1" stopColor="#16285A" />
        </linearGradient>
      </defs>

      <g filter="url(#s4-patine)">
        {/* Projecteur */}
        <polygon points="108,0 132,0 222,300 18,300" fill="url(#s4-lumiere)" />

        {/* Socle de marbre et sa plaque */}
        <ellipse cx="120" cy="286" rx="96" ry="5" fill="#000" opacity="0.3" filter="url(#s4-flou)" />
        <rect x="24" y="282" width="192" height="9" fill="url(#s4-marbre)" />
        <rect x="24" y="289" width="192" height="2" fill="#000" opacity="0.12" />
        <rect x="34" y="291" width="172" height="39" fill="url(#s4-marbre)" />
        <rect x="54" y="300" width="132" height="14" rx="1.5" fill="url(#s4-laiton)" stroke="#6A4E1E" strokeWidth="0.5" />
        <text x="120" y="310" textAnchor="middle" fontSize="6.8" letterSpacing="1" fontFamily={SERIF} fill="#3A2A1A">
          RÈGLEMENT (UE) 2016/679
        </text>

        {/* Couvercle ouvert : doublure peinte aux douze étoiles */}
        <polygon points="56,86 184,86 186,92 54,92" fill={FER} />
        <polygon points="54,92 186,92 194,176 46,176" fill="url(#rgpd-doublure)" />
        <polygon points="60,98 180,98 187,170 53,170" fill="none" stroke={OR} strokeWidth="0.8" />
        <Etoiles cx={120} cy={130} r={22} taille={3.2} />
        <text x="120" y="134.5" textAnchor="middle" fontSize="11" letterSpacing="1.5" fontFamily={SERIF} fill={OR}>
          RGPD
        </text>
        <text x="120" y="164" textAnchor="middle" fontSize="6" letterSpacing="2.5" fontFamily={SERIF} fill={OR}>
          MMXVIII
        </text>
        {/* Pentures de fer du couvercle */}
        <path d="M62 92 L56 176 M178 92 L184 176" stroke={FER} strokeWidth="5" />

        {/* Intérieur du coffre, puis nos données */}
        <polygon points="46,176 194,176 204,190 36,190" fill="#1A120A" />
        <Donnees />

        {/* Façade en bois cerclée de fer */}
        <rect x="36" y="190" width="168" height="88" fill="url(#s4-acajou)" />
        <path d="M36 205 H204 M36 238 H204" stroke="#000" strokeOpacity="0.15" strokeWidth="0.8" />
        <rect x="36" y="190" width="168" height="7" fill={FER} />
        <rect x="36" y="270" width="168" height="8" fill={FER} />
        <rect x="36" y="190" width="9" height="88" fill={FER} />
        <rect x="195" y="190" width="9" height="88" fill={FER} />
        <Rivets
          points={[
            [40.5, 202], [40.5, 236], [40.5, 266], [199.5, 202], [199.5, 236], [199.5, 266],
            [60, 193.5], [96, 193.5], [144, 193.5], [180, 193.5],
            [60, 274], [96, 274], [144, 274], [180, 274],
          ]}
        />
        {SERRURES.map((s) => (
          <Serrure key={s.droit} {...s} />
        ))}

        {/* Pieds */}
        <rect x="38" y="278" width="12" height="5" fill={FER} />
        <rect x="190" y="278" width="12" height="5" fill={FER} />
      </g>
    </>
  );
}
