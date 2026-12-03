export const VIEWBOX = "0 0 240 330";

// Œuvre : Docker (2013), présenté comme une affiche de compagnie maritime
// Art déco (années 1930), encadrée. Docker range chaque application dans un
// conteneur standard, comme les cargos transportent toutes les marchandises
// dans les mêmes boîtes. Le cadre <svg> et les métadonnées sont ajoutés par <Oeuvre />.

const DECO = "Futura, 'Century Gothic', 'Avenir Next', 'Trebuchet MS', sans-serif";
const C = {
  vermillon: "#C8452D",
  sarcelle: "#2F6B6B",
  ocre: "#D9A441",
  marine: "#1F3A4A",
  creme: "#EFE4C8",
};

const L = 30; // longueur d'un conteneur
const H = 14; // hauteur d'un conteneur

const CHARGEMENT = [
  // rangée du bas
  { x: 58, y: 182, nom: "web", c: C.vermillon },
  { x: 88, y: 182, nom: "api", c: C.sarcelle },
  { x: 118, y: 182, nom: "bdd", c: C.ocre, sombre: true },
  { x: 148, y: 182, nom: "cron", c: C.creme, sombre: true },
  { x: 178, y: 182, nom: "mail", c: C.vermillon },
  // rangée du milieu
  { x: 58, y: 168, nom: "auth", c: C.ocre, sombre: true },
  { x: 88, y: 168, nom: "logs", c: C.creme, sombre: true },
  { x: 118, y: 168, nom: "app", c: C.vermillon },
  { x: 148, y: 168, nom: "cdn", c: C.sarcelle },
  // rangée du haut (une place vide pour la mise à jour)
  { x: 88, y: 154, nom: "ui", c: C.sarcelle },
  { x: 118, y: 154, nom: "file", c: C.creme, sombre: true },
];

function Conteneur({ x, y, nom, c, sombre }) {
  return (
    <g>
      <rect x={x} y={y} width={L} height={H} fill={c} stroke={C.marine} strokeWidth="0.8" />
      <text x={x + L / 2} y={y + 10.5} textAnchor="middle" fontSize="11" fontFamily={DECO} fill={sombre ? C.marine : C.creme}>
        {nom}
      </text>
    </g>
  );
}

function Rayons() {
  const rayons = [];
  for (let i = 0; i < 9; i++) {
    const a1 = Math.PI + (i * Math.PI) / 9;
    const a2 = a1 + Math.PI / 18;
    const R = 200;
    rayons.push(
      <polygon
        key={i}
        points={`120,176 ${120 + R * Math.cos(a1)},${176 + R * Math.sin(a1)} ${120 + R * Math.cos(a2)},${176 + R * Math.sin(a2)}`}
        fill="#F8E2A8"
        opacity="0.22"
      />
    );
  }
  return <g>{rayons}</g>;
}

export default function AfficheDocker() {
  return (
    <>
      <defs>
        <clipPath id="affiche-docker-cadre">
          <rect x="18" y="18" width="204" height="294" />
        </clipPath>
      </defs>
      <g filter="url(#s4-patine)">
        {/* Cadre noir et passe-partout */}
        <rect width="240" height="330" fill="#1C1C1C" />
        <rect x="8" y="8" width="224" height="314" fill="#EFE8D6" />

        <g clipPath="url(#affiche-docker-cadre)">
          {/* Ciel, soleil levant et rayons */}
          <rect x="18" y="18" width="204" height="170" fill="url(#s4-ciel)" />
          <Rayons />
          <circle cx="120" cy="176" r="36" fill="#F6D58E" />

          {/* Titre */}
          <text x="120" y="56" textAnchor="middle" fontSize="34" letterSpacing="8" fill={C.creme} fontFamily={DECO} fontWeight="bold">
            DOCKER
          </text>
          <rect x="54" y="64" width="132" height="1.5" fill={C.ocre} />
          <text x="120" y="80" textAnchor="middle" fontSize="11" letterSpacing="4" fill={C.creme} fontFamily={DECO}>
            LIGNE RÉGULIÈRE
          </text>

          {/* Mer et vagues */}
          <rect x="18" y="200" width="204" height="60" fill="url(#s4-mer)" />
          <g fill="none" stroke="#5E9A9A" strokeWidth="1.2" opacity="0.7">
            <path d="M18 212 l8 -4 l8 4 l8 -4 l8 4 l8 -4 l8 4 l8 -4 l8 4 l8 -4 l8 4 l8 -4 l8 4 l8 -4 l8 4 l8 -4 l8 4 l8 -4 l8 4 l8 -4 l8 4 l8 -4 l8 4 l8 -4 l8 4 l8 -4" />
            <path d="M18 230 l10 -4 l10 4 l10 -4 l10 4 l10 -4 l10 4 l10 -4 l10 4 l10 -4 l10 4 l10 -4 l10 4 l10 -4 l10 4 l10 -4 l10 4 l10 -4 l10 4 l10 -4 l10 4" />
          </g>

          {/* Le cargo */}
          <rect x="38" y="130" width="12" height="20" fill={C.vermillon} />
          <rect x="38" y="136" width="12" height="4" fill={C.marine} />
          <rect x="30" y="150" width="28" height="46" fill={C.creme} stroke={C.marine} strokeWidth="0.8" />
          {[158, 168, 178, 188].map((y) => (
            <g key={y} fill={C.marine}>
              <rect x="34" y={y} width="5" height="4" />
              <rect x="42" y={y} width="5" height="4" />
              <rect x="50" y={y} width="5" height="4" />
            </g>
          ))}
          {CHARGEMENT.map((c) => (
            <Conteneur key={c.nom} {...c} />
          ))}
          {/* Place libre qui attend la mise à jour */}
          <rect x="148" y="154" width={L} height={H} fill="none" stroke={C.creme} strokeWidth="0.8" strokeDasharray="2 2" />

          <polygon points="24,196 210,196 222,184 212,220 46,220 30,210" fill={C.marine} />
          <polygon points="30,210 216,210 212,220 46,220" fill="#9E2E22" />
          <rect x="24" y="196" width="190" height="1.5" fill={C.creme} opacity="0.6" />

          {/* La grue dépose le conteneur « v2 » : sa flèche entre par la droite, sous le titre */}
          <rect x="146" y="90" width="76" height="4" fill={C.marine} />
          <path d="M150 94 L156 90 L162 94 L168 90 L174 94 L180 90 L186 94 L192 90 L198 94 L204 90 L210 94 L216 90" stroke={C.creme} strokeWidth="0.6" fill="none" opacity="0.6" />
          <rect x="159" y="94" width="8" height="4" fill={C.marine} />
          <line x1="163" y1="98" x2="163" y2="120" stroke={C.marine} strokeWidth="1.4" />
          <path d="M156 124 L163 120 L170 124" stroke={C.marine} strokeWidth="1.2" fill="none" />
          <Conteneur x={148} y={124} nom="v2" c={C.ocre} sombre />

          {/* Bandeau du bas */}
          <rect x="18" y="258" width="204" height="54" fill={C.marine} />
          <g fontFamily={DECO} textAnchor="middle" fill={C.creme}>
            <text x="120" y="276" fontSize="11" letterSpacing="3">VOS APPLICATIONS</text>
            <text x="120" y="291" fontSize="11" letterSpacing="1.5">PARTOUT DANS LE MONDE</text>
            <text x="120" y="306" fontSize="11" letterSpacing="4" fill={C.ocre}>· MMXIII ·</text>
          </g>

          {/* Plis de l'affiche */}
          <line x1="18" y1="165" x2="222" y2="165" stroke="#FFFFFF" strokeOpacity="0.22" />
          <line x1="18" y1="166.2" x2="222" y2="166.2" stroke="#000" strokeOpacity="0.12" />

          {/* Coins usés */}
          <polygon points="18,18 26,18 18,25" fill="#EFE8D6" />
          <polygon points="222,312 213,312 222,304" fill="#EFE8D6" />
        </g>
      </g>
    </>
  );
}
