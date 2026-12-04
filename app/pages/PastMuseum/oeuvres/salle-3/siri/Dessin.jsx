export const VIEWBOX = "0 0 240 330";

// Œuvre : Siri (2011), présenté comme une planche d'anatomie de l'oreille
// et de la voix — gravure scientifique sur papier vergé jauni.

const ENCRE = "#2A1E10";

export default function PlancheSiri() {
  return (
    <g filter="url(#patine)">
      {/* Fond papier vergé */}
      <rect width="240" height="330" fill="#E8D8B0" />
      <rect x="4" y="4" width="232" height="322" fill="none" stroke="#8A6830" strokeWidth="1" />
      <rect x="10" y="10" width="220" height="310" fill="#E2D0A0" />

      {/* Lignes vergées */}
      {Array.from({ length: 28 }, (_, i) => (
        <line key={i} x1="10" y1={10 + i * 11} x2="230" y2={10 + i * 11}
          stroke="#C8A860" strokeWidth="0.18" opacity="0.5" />
      ))}

      {/* Rousseurs */}
      <circle cx="42"  cy="52"  r="8"  fill="#A07828" opacity="0.2" />
      <circle cx="198" cy="280" r="12" fill="#A07828" opacity="0.18" />
      <circle cx="170" cy="60"  r="5"  fill="#A07828" opacity="0.22" />

      {/* En-tête */}
      <g fontFamily="'IM Fell English', Georgia, 'Times New Roman', serif" fill={ENCRE}>
        <text x="120" y="30" textAnchor="middle" fontSize="8" letterSpacing="2">PHILOSOPHIE NATURELLE — ACOUSTIQUE</text>
        <text x="120" y="46" textAnchor="middle" fontSize="13" fontWeight="bold" letterSpacing="1">DE LA VOIX ARTIFICIELLE</text>
        <text x="120" y="59" textAnchor="middle" fontSize="9" fontStyle="italic">Siri, assistant vocal — iPhone 4S, MMXI</text>
        <line x1="28" y1="64" x2="212" y2="64" stroke={ENCRE} strokeWidth="0.7" />
      </g>

      {/* Fig. 1 : iPhone 4S schématique */}
      <g fill="none" stroke={ENCRE} strokeWidth="1.1">
        <rect x="42" y="76" width="56" height="100" rx="7" />
        <rect x="48" y="86" width="44" height="72" rx="1" />
        {/* Écran Siri */}
        <rect x="48" y="86" width="44" height="72" rx="1" fill="#E2D0A0" stroke={ENCRE} strokeWidth="0.6" />
        {/* Ondes Siri */}
        {[0,1,2,3,4].map(i => (
          <ellipse key={i} cx="70" cy="122" rx={6 + i * 5} ry={3 + i * 2.5}
            fill="none" stroke={ENCRE} strokeWidth="0.5" opacity={0.9 - i * 0.15} />
        ))}
        {/* Micro */}
        <rect x="67" y="112" width="6" height="10" rx="3" fill={ENCRE} opacity="0.2" />
        <path d="M64 120 Q64 126 70 126 Q76 126 76 120" strokeWidth="0.8" />
        <line x1="70" y1="126" x2="70" y2="130" strokeWidth="0.8" />
        {/* Bouton home */}
        <circle cx="70" cy="170" r="4" />
        <rect x="67.5" y="167.5" width="5" height="5" rx="1.2" fill="none" />
        {/* Écouteur */}
        <rect x="58" y="80" width="24" height="4" rx="2" />
      </g>
      <rect x="86" y="76" width="12" height="100" fill="url(#hach)" opacity="0.25" />

      {/* Fig. 2 : schéma de la chaîne vocale */}
      <g fill="none" stroke={ENCRE} strokeWidth="0.9">
        {/* Bouche */}
        <ellipse cx="162" cy="90" rx="18" ry="10" />
        <path d="M148 90 Q162 98 176 90" fill={ENCRE} opacity="0.12" />
        {/* Ondes sonores */}
        {[1,2,3].map(i => (
          <path key={i}
            d={`M176 90 Q${176 + i*10} ${82 + i*4} ${176 + i*10} 90 Q${176 + i*10} ${98 - i*4} ${176 + i*10} 90`}
            strokeWidth="0.6" opacity={0.8 - i * 0.2} />
        ))}
        {/* Oreille stylisée */}
        <path d="M148 118 Q136 110 136 122 Q136 134 148 130 Q152 128 150 122 Q148 116 144 118 Q140 120 140 124 Q140 128 144 128" />
        {/* Cerveau schématique */}
        <ellipse cx="162" cy="152" rx="22" ry="18" />
        <path d="M140 152 Q148 140 162 138 Q176 140 184 152" strokeWidth="0.6" />
        <path d="M140 152 Q148 164 162 166 Q176 164 184 152" strokeWidth="0.6" />
        <path d="M162 134 V170" strokeWidth="0.5" strokeDasharray="2 2" />
        {/* Flèche voix → cerveau */}
        <path d="M162 102 V132" strokeDasharray="3 2" />
        <path d="M158 128 l4 6 l4-6" />
      </g>

      {/* Traits de renvoi */}
      <g stroke={ENCRE} strokeWidth="0.5" strokeDasharray="3 2">
        <line x1="98"  y1="90"  x2="118" y2="86" />
        <line x1="98"  y1="122" x2="118" y2="122" />
        <line x1="98"  y1="170" x2="118" y2="170" />
      </g>
      <g fontFamily="'IM Fell English', Georgia, 'Times New Roman', serif" fontStyle="italic" fill={ENCRE} fontSize="9">
        <text x="120" y="89">A</text>
        <text x="120" y="125">B</text>
        <text x="120" y="173">C</text>
        <text x="46"  y="74"  fontSize="8">Fig. 1</text>
        <text x="136" y="74"  fontSize="8">Fig. 2</text>
      </g>

      {/* Légende */}
      <line x1="28" y1="192" x2="212" y2="192" stroke={ENCRE} strokeWidth="0.5" />
      <g fontFamily="'IM Fell English', Georgia, 'Times New Roman', serif" fontStyle="italic" fill={ENCRE} fontSize="10">
        <text x="34" y="207">A.  Écouteur — réception de la voix</text>
        <text x="34" y="221">B.  Traitement par intelligence artificielle</text>
        <text x="34" y="235">C.  Réponse synthétisée</text>
      </g>

      {/* Note de bas de page */}
      <line x1="28" y1="248" x2="212" y2="248" stroke={ENCRE} strokeWidth="0.4" />
      <g fontFamily="'IM Fell English', Georgia, 'Times New Roman', serif" fill={ENCRE} fontSize="8.5">
        <text x="34" y="261">« Que puis-je faire pour vous ? »</text>
        <text x="34" y="273">Premier assistant vocal grand public piloté par</text>
        <text x="34" y="285">intelligence artificielle, présenté avec l'iPhone 4S.</text>
      </g>

      {/* Échelle */}
      <g stroke={ENCRE} strokeWidth="0.8">
        <path d="M34 300 H80" />
        <path d="M34 296 V304 M57 298 V302 M80 296 V304" />
      </g>
      <text x="57" y="314" textAnchor="middle" fontSize="8"
        fontFamily="'IM Fell English', Georgia, 'Times New Roman', serif"
        fontStyle="italic" fill={ENCRE}>0 — 5 cm</text>

      {/* Signature */}
      <text x="206" y="314" textAnchor="end" fontSize="8"
        fontFamily="'IM Fell English', Georgia, 'Times New Roman', serif"
        fontStyle="italic" fill={ENCRE}>Del. et sculp. MMXI</text>

      {/* Bords brunis */}
      <rect width="240" height="330" fill="url(#brule)" />
    </g>
  );
}
