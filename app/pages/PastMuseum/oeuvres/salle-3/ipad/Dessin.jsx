export const VIEWBOX = "0 0 240 330";

// Œuvre : iPad 1re génération (2010), présenté comme un dessin technique
// de brevet américain, sur papier jauni aux bords brunis.

const ENCRE = "#2A1E10";

export default function BrevetIPad() {
  return (
    <g filter="url(#patine)">
      {/* Fond papier jauni */}
      <rect width="240" height="330" fill="#EDE0B8" />
      <rect x="4" y="4" width="232" height="322" fill="none" stroke="#B8963A" strokeWidth="1" />
      <rect x="10" y="10" width="220" height="310" fill="#E8D8A8" />

      {/* Rousseurs */}
      <circle cx="210" cy="40" r="14" fill="#A87830" opacity="0.22" />
      <circle cx="30" cy="290" r="10" fill="#A87830" opacity="0.18" />
      <circle cx="180" cy="300" r="6"  fill="#A87830" opacity="0.25" />
      <circle cx="55"  cy="80"  r="4"  fill="#A87830" opacity="0.28" />

      {/* En-tête brevet */}
      <g fontFamily="'IM Fell English', Georgia, 'Times New Roman', serif" fill={ENCRE}>
        <text x="120" y="32" textAnchor="middle" fontSize="8" letterSpacing="2">UNITED STATES PATENT OFFICE</text>
        <text x="120" y="46" textAnchor="middle" fontSize="11" fontWeight="bold" letterSpacing="1">TABLET COMPUTING DEVICE</text>
        <text x="120" y="58" textAnchor="middle" fontSize="9" fontStyle="italic">dit iPad — Dépôt n° US 2010/0045678</text>
        <line x1="30" y1="63" x2="210" y2="63" stroke={ENCRE} strokeWidth="0.6" />
      </g>

      {/* Vue de face — tablette */}
      <g fill="none" stroke={ENCRE} strokeWidth="1.1">
        {/* Corps */}
        <rect x="72" y="74" width="96" height="130" rx="10" />
        {/* Écran */}
        <rect x="80" y="84" width="80" height="108" rx="2" />
        {/* Bouton home */}
        <circle cx="120" cy="202" r="5" />
        <rect x="117" y="199" width="6" height="6" rx="1.5" fill="none" />
        {/* Caméra */}
        <circle cx="120" cy="80" r="1.5" />
        {/* Bouton power */}
        <rect x="155" y="74" width="8" height="3" rx="1" />
        {/* Volume */}
        <rect x="72" y="100" width="3" height="8" rx="1" />
        <rect x="72" y="112" width="3" height="8" rx="1" />
      </g>

      {/* Hachures d'ombre sur le corps */}
      <rect x="155" y="74" width="13" height="130" fill="url(#hach)" opacity="0.35" />
      <rect x="72"  y="185" width="96" height="19"  fill="url(#hach2)" opacity="0.25" />

      {/* Contenu écran schématique */}
      <g fill="none" stroke={ENCRE} strokeWidth="0.6" opacity="0.7">
        <rect x="84" y="88" width="72" height="10" rx="1" />
        <rect x="84" y="102" width="32" height="32" rx="2" />
        <rect x="120" y="102" width="32" height="32" rx="2" />
        <rect x="84" y="138" width="32" height="32" rx="2" />
        <rect x="120" y="138" width="32" height="32" rx="2" />
      </g>

      {/* Vue de profil */}
      <g fill="none" stroke={ENCRE} strokeWidth="1.1">
        <rect x="178" y="100" width="12" height="78" rx="3" />
        <rect x="180" y="106" width="8" height="66" rx="1" />
      </g>
      <rect x="183" y="100" width="4" height="78" fill="url(#hach)" opacity="0.3" />

      {/* Traits de renvoi */}
      <g stroke={ENCRE} strokeWidth="0.55" strokeDasharray="3 2">
        <line x1="168" y1="84"  x2="196" y2="78" />
        <line x1="168" y1="139" x2="196" y2="139" />
        <line x1="168" y1="196" x2="196" y2="196" />
      </g>
      <g fontFamily="'IM Fell English', Georgia, 'Times New Roman', serif" fontStyle="italic" fill={ENCRE} fontSize="9">
        <text x="198" y="81">A</text>
        <text x="198" y="142">B</text>
        <text x="198" y="199">C</text>
        <text x="76" y="72" fontSize="8">Fig. 1</text>
        <text x="176" y="98" fontSize="8">Fig. 2</text>
      </g>

      {/* Légende */}
      <line x1="30" y1="222" x2="210" y2="222" stroke={ENCRE} strokeWidth="0.5" />
      <g fontFamily="'IM Fell English', Georgia, 'Times New Roman', serif" fontStyle="italic" fill={ENCRE} fontSize="10">
        <text x="36" y="236">A.  Écran tactile multi-points, 9,7 po.</text>
        <text x="36" y="250">B.  Processeur Apple A4</text>
        <text x="36" y="264">C.  Bouton principal (Home)</text>
      </g>

      {/* Échelle */}
      <g stroke={ENCRE} strokeWidth="0.8">
        <path d="M36 282 H90" />
        <path d="M36 278 V286 M54 280 V284 M72 278 V286 M90 278 V286" />
      </g>
      <text x="63" y="296" textAnchor="middle" fontSize="8"
        fontFamily="'IM Fell English', Georgia, 'Times New Roman', serif"
        fontStyle="italic" fill={ENCRE}>0 — 5 cm</text>

      {/* Signature */}
      <text x="204" y="310" textAnchor="end" fontSize="8"
        fontFamily="'IM Fell English', Georgia, 'Times New Roman', serif"
        fontStyle="italic" fill={ENCRE}>Del. et sculp. MMX</text>

      {/* Bords brunis */}
      <rect width="240" height="330" fill="url(#brule)" />
    </g>
  );
}
