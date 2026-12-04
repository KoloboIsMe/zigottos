export const VIEWBOX = "0 0 240 330";

// Œuvre : HTC Dream (2008), présenté comme une planche d'encyclopédie gravée.
// Le cadre <svg>, le titre et les métadonnées sont ajoutés par <Oeuvre />.

const ENCRE = "#3A2A1A";

function Clavier() {
  const touches = [];
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 7; c++) {
      touches.push(<rect key={`${r}-${c}`} x={132 + c * 6.6} y={141 + r * 6} width="4.6" height="4" />);
    }
  }
  return (
    <g fill="none" stroke={ENCRE} strokeWidth="0.6">
      {touches}
    </g>
  );
}

export default function GravureHTCDream() {
  return (
    <>
      <g filter="url(#patine)">
        {/* Cadre et passe-partout */}
        <rect width="240" height="330" fill="#3B2A1A" />
        <rect x="4" y="4" width="232" height="322" fill="none" stroke="#7A5A2E" strokeWidth="1.5" />
        <rect x="10" y="10" width="220" height="310" fill="#E9DDBE" />
        <rect x="22" y="22" width="196" height="286" fill="#E3D3AC" />

        {/* Rousseurs (taches de vieux papier) */}
        <g fill="#A8864E">
          <circle cx="190" cy="60" r="13" opacity="0.28" />
          <circle cx="196" cy="70" r="5" opacity="0.3" />
          <circle cx="50" cy="284" r="17" opacity="0.2" />
          <circle cx="176" cy="270" r="6" opacity="0.3" />
          <circle cx="64" cy="120" r="3" opacity="0.35" />
          <circle cx="160" cy="210" r="2.5" opacity="0.35" />
        </g>

        {/* Double filet d'encadrement */}
        <rect x="30" y="30" width="180" height="270" fill="none" stroke="#4A3826" strokeWidth="1.2" />
        <rect x="33" y="33" width="174" height="264" fill="none" stroke="#4A3826" strokeWidth="0.5" />

        {/* En-tête */}
        <g fontFamily="'IM Fell English', Georgia, 'Times New Roman', serif" fill={ENCRE}>
          <text x="38" y="47" fontSize="11" fontStyle="italic">Télécommunication.</text>
          <text x="202" y="47" fontSize="11" fontStyle="italic" textAnchor="end">Pl. XII.</text>
          <text x="120" y="65" textAnchor="middle" fontSize="11" letterSpacing="1.5">TÉLÉPHONE À GLISSIÈRE</text>
          <text x="120" y="78" textAnchor="middle" fontSize="11" fontStyle="italic">dit HTC Dream</text>
        </g>

        {/* Ombres en hachures */}
        <rect x="88" y="92" width="6" height="86" fill="url(#hach)" />
        <rect x="48" y="152" width="46" height="26" fill="url(#hach2)" />
        <polygon points="53,96 89,96 89,120 53,146" fill="url(#hach2)" opacity="0.7" />
        <rect x="174" y="88" width="6" height="44" fill="url(#hach)" />
        <rect x="128" y="160" width="52" height="18" fill="url(#hach2)" />
        <rect x="174" y="138" width="6" height="22" fill="url(#hach)" />

        {/* Fig. 1 (fermé) et Fig. 2 (ouvert) */}
        <g fill="none" stroke={ENCRE} strokeWidth="1.1">
          <rect x="48" y="92" width="46" height="86" rx="5" />
          <rect x="53" y="98" width="36" height="50" rx="1" />
          <path d="M48 152 h46" />
          <circle cx="71" cy="165" r="3.5" fill="#E3D3AC" />
          <rect x="54" y="162" width="8" height="4" />
          <rect x="80" y="162" width="8" height="4" />

          <rect x="128" y="88" width="52" height="44" rx="4" />
          <rect x="133" y="93" width="42" height="31" rx="1" />
          <rect x="128" y="138" width="52" height="22" rx="2" />
          <rect x="128" y="160" width="52" height="18" rx="5" />
          <circle cx="154" cy="169" r="3.5" fill="#E3D3AC" />

          {/* Flèche du glissement */}
          <path d="M188 136 V104" strokeDasharray="3 2" />
          <path d="M184 109 l4 -6 l4 6" />

          {/* Traits de renvoi vers A, B, C */}
          <path d="M176 100 L196 92 M176 149 L196 149 M158 169 L196 178" strokeWidth="0.6" />
        </g>
        <Clavier />

        {/* Lettres, figures, légende, signature */}
        <g fontFamily="'IM Fell English', Georgia, 'Times New Roman', serif" fontStyle="italic" fill={ENCRE} fontSize="11">
          <text x="199" y="95">A</text>
          <text x="199" y="153">B</text>
          <text x="199" y="182">C</text>
          <text x="71" y="196" textAnchor="middle">Fig. 1</text>
          <text x="154" y="196" textAnchor="middle">Fig. 2</text>
          <text x="44" y="219">A. Écran tactile</text>
          <text x="44" y="234">B. Clavier à glissière</text>
          <text x="44" y="249">C. Boule de navigation</text>
          <text x="202" y="292" textAnchor="end">Del. et sculp. MMVIII</text>
        </g>
        <path d="M44 260 H196" stroke={ENCRE} strokeWidth="0.5" />

        {/* Échelle graduée */}
        <g stroke={ENCRE} strokeWidth="0.8">
          <path d="M44 278 H92" />
          <path d="M44 274 V282 M56 276 V280 M68 274 V282 M80 276 V280 M92 274 V282" />
        </g>

        {/* Bords brunis */}
        <rect x="22" y="22" width="196" height="286" fill="url(#brule)" />
      </g>
    </>
  );
}
