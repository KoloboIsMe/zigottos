export const VIEWBOX = "0 0 240 330";

// Œuvre : la blockchain du Bitcoin (2009), présentée comme une bibliothèque
// de volumes enchaînés. Chaque volume = un bloc, chaque chaîne = le lien
// vers le bloc précédent. Le cadre <svg> et les métadonnées sont ajoutés par <Oeuvre />.

const OR = "#B08E45";
const OR_VIF = "#D9B25C";
const FER = "#5E5A50";

const VOLUMES = [
  { x: 26, haut: 104, cuir: "#6E1E1A", numero: "0", genesis: true },
  { x: 62, haut: 112, cuir: "#5A2E1A", numero: "I" },
  { x: 98, haut: 108, cuir: "#4A3020", numero: "II" },
  { x: 134, haut: 116, cuir: "#5E3A22", numero: "III" },
];
const LARGEUR = 28;
const BAS = 226;
const Y_FERMOIR = 196;

function Volume({ x, haut, cuir, numero, genesis }) {
  const or = genesis ? OR_VIF : OR;
  const milieu = x + LARGEUR / 2 - 1;
  const ySceau = haut + (BAS - haut) / 2 + 12;
  const nerfs = [haut + 8, haut + 42, BAS - 34, BAS - 10];

  return (
    <g>
      <rect x={x} y={haut} width={LARGEUR} height={BAS - haut} fill={cuir} rx="2" />
      <rect x={x + LARGEUR - 5} y={haut} width="5" height={BAS - haut} fill="#000" opacity="0.22" />

      {/* Nerfs du dos, filets dorés */}
      {nerfs.map((y) => (
        <g key={y}>
          <rect x={x} y={y} width={LARGEUR} height="4" fill="#000" opacity="0.3" />
          <rect x={x} y={y} width={LARGEUR} height="1.2" fill={or} opacity="0.8" />
        </g>
      ))}

      {/* Pièce de titre : numéro du bloc */}
      <rect x={x + 4} y={haut + 16} width={LARGEUR - 8} height="22" fill="#1E100A" stroke={or} strokeWidth="0.8" />
      <text x={milieu} y={haut + 32} textAnchor="middle" fontSize="13" fill={or} fontFamily="'IM Fell English', Georgia, 'Times New Roman', serif">
        {numero}
      </text>

      {/* Genesis : médaillon doré. Les autres : sceau de cire */}
      {genesis ? (
        <>
          <circle cx={milieu} cy={ySceau} r="9" fill="none" stroke={or} strokeWidth="1.4" />
          <text x={milieu} y={ySceau + 5} textAnchor="middle" fontSize="13" fill={or} fontFamily="'IM Fell English', Georgia, 'Times New Roman', serif">
            ₿
          </text>
        </>
      ) : (
        <>
          <circle cx={milieu} cy={ySceau} r="7" fill="#8E2A2A" />
          <circle cx={milieu} cy={ySceau} r="4.5" fill="none" stroke="#5E1A1A" strokeWidth="1" />
        </>
      )}

      {/* Fermoirs où s'accrochent les chaînes */}
      <circle cx={x + 1} cy={Y_FERMOIR} r="2.6" fill="none" stroke={OR} strokeWidth="1.4" />
      <circle cx={x + LARGEUR - 1} cy={Y_FERMOIR} r="2.6" fill="none" stroke={OR} strokeWidth="1.4" />
    </g>
  );
}

// Dessine une chaîne qui pend entre deux points (courbe), maillon par maillon.
// Les maillons sont espacés régulièrement le long de la courbe et alternent :
// un maillon vu de face (anneau), puis un vu de profil (barrette).
const PAS = 3.4; // distance entre deux maillons

function Chaine({ x1, y1, x2, y2, creux, ouverte = false }) {
  const mx = (x1 + x2) / 2;
  const my = Math.max(y1, y2) + creux;
  const point = (t) => [
    (1 - t) ** 2 * x1 + 2 * (1 - t) * t * mx + t ** 2 * x2,
    (1 - t) ** 2 * y1 + 2 * (1 - t) * t * my + t ** 2 * y2,
  ];

  // Longueur de la courbe, mesurée en petits morceaux
  const N = 60;
  const longueurs = [0];
  for (let i = 1; i <= N; i++) {
    const [ax, ay] = point((i - 1) / N);
    const [bx, by] = point(i / N);
    longueurs.push(longueurs[i - 1] + Math.hypot(bx - ax, by - ay));
  }
  const total = longueurs[N];
  const maillons = Math.max(2, Math.round(total / PAS));
  const tPour = (d) => {
    let i = 1;
    while (i < N && longueurs[i] < d) i++;
    const r = (d - longueurs[i - 1]) / (longueurs[i] - longueurs[i - 1] || 1);
    return (i - 1 + r) / N;
  };

  const items = [];
  for (let i = 0; i < maillons; i++) {
    const t = tPour(((i + 0.5) * total) / maillons);
    const [x, y] = point(t);
    const [ax, ay] = point(Math.max(0, t - 0.01));
    const [bx, by] = point(Math.min(1, t + 0.01));
    const tourner = `rotate(${(Math.atan2(by - ay, bx - ax) * 180) / Math.PI} ${x} ${y})`;

    if (ouverte && i === maillons - 1) {
      // Dernier maillon ouvert : le prochain bloc n'est pas encore accroché
      items.push(<path key={i} d={`M${x - 1.4} ${y - 1.6} A2.4 1.6 0 1 0 ${x + 2.2} ${y - 0.6}`} transform={tourner} />);
    } else if (i % 2 === 0) {
      items.push(<ellipse key={i} cx={x} cy={y} rx="2.5" ry="1.6" transform={tourner} />);
    } else {
      items.push(<rect key={i} x={x - 2.6} y={y - 0.6} width="5.2" height="1.2" rx="0.6" fill={FER} stroke="none" transform={tourner} />);
    }
  }
  return <g fill="none" stroke={FER} strokeWidth="1.1">{items}</g>;
}

export default function BibliothequeBlockchain() {
  return (
    <>
      <g filter="url(#patine)">
        {/* Fronton et corniche avec la plaque de titre */}
        <polygon points="8,46 120,16 232,46" fill="#5C3A1A" />
        <polygon points="20,44 120,22 220,44" fill="none" stroke="#3A2410" strokeWidth="1" />
        <rect x="4" y="44" width="232" height="13" fill="#6B4423" />
        <rect x="70" y="45" width="100" height="11" rx="1.5" fill={OR} />
        <text x="120" y="54" textAnchor="middle" fontSize="11" fill="#3A2410" fontFamily="'IM Fell English', Georgia, 'Times New Roman', serif" letterSpacing="3">
          BLOCKCHAIN
        </text>

        {/* Corps du meuble */}
        <rect x="10" y="57" width="220" height="233" fill="#4A2E14" />
        <rect x="22" y="64" width="196" height="166" fill="#22150B" />

        {/* Les blocs */}
        {VOLUMES.map((v) => (
          <Volume key={v.numero} {...v} />
        ))}

        {/* Le bloc suivant, en train de s'écrire */}
        <rect x="176" y="112" width="28" height="114" fill="none" stroke={OR} strokeWidth="1" strokeDasharray="3 3" opacity="0.75" />
        <text x="190" y="132" textAnchor="middle" fontSize="13" fill={OR} opacity="0.7" fontFamily="'IM Fell English', Georgia, 'Times New Roman', serif">IV</text>
        <path d="M191 210 Q197 176 213 146" stroke="#E8DCC0" strokeWidth="1.6" fill="none" />
        <path d="M196 186 Q206 168 213 146 Q202 160 194 182 Z" fill="#E8DCC0" opacity="0.85" />
        <rect x="183" y="214" width="16" height="12" rx="2" fill="#151515" />
        <rect x="187" y="209" width="8" height="6" fill="#151515" />

        {/* Étagère et tringle de fer */}
        <rect x="18" y="226" width="204" height="9" fill="#6B4423" />
        <rect x="18" y="235" width="204" height="3" fill="#3A2410" />
        <rect x="24" y="243" width="192" height="4" fill="#4E4B43" />
        <rect x="24" y="240" width="4" height="10" fill="#3A2410" />
        <rect x="212" y="240" width="4" height="10" fill="#3A2410" />

        {/* Chaînes : chaque bloc relié au suivant */}
        {VOLUMES.slice(0, -1).map((v, i) => (
          <Chaine
            key={i}
            x1={v.x + LARGEUR - 1}
            y1={Y_FERMOIR}
            x2={VOLUMES[i + 1].x + 1}
            y2={Y_FERMOIR}
            creux={9}
          />
        ))}
        {/* Genesis attaché à la tringle, dernier bloc tendu vers le suivant */}
        <Chaine x1={27} y1={Y_FERMOIR} x2={30} y2={244} creux={4} />
        <Chaine x1={161} y1={Y_FERMOIR} x2={176} y2={214} creux={4} ouverte />

        {/* Tiroir avec le vrai début du numéro (hash) du bloc Genesis */}
        <rect x="22" y="254" width="196" height="30" fill="#5C3A1A" stroke="#3A2410" />
        <rect x="40" y="261" width="160" height="16" fill={OR} />
        <text x="120" y="273" textAnchor="middle" fontSize="11" fill="#3A2410" fontFamily="'IM Fell English', Georgia, 'Times New Roman', serif">
          N° 000000000019d6…
        </text>

        {/* Pieds */}
        <rect x="14" y="290" width="18" height="12" fill="#3A2410" />
        <rect x="208" y="290" width="18" height="12" fill="#3A2410" />
      </g>
    </>
  );
}
