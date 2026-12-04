/** Costume vintage porté par le poisson : veste, col, nœud papillon, boutons. */
export function PastDetails() {
  return (
    <g>
      {/* Veste */}
      <path d="M86 20H280V190H86c12-30 16-56 12-86S94 50 86 20Z" fill="#3b2a35" />
      <path d="M110 20v170M232 20v170M252 20v170" stroke="#f3dfb8" strokeOpacity=".12" strokeWidth="2" />
      {/* Plastron et revers */}
      <path d="M86 108c18 10 34 28 40 46l-30 24c6-22 4-48-10-70Z" fill="#fbf3e0" />
      <path d="M88 58c14 22 24 36 34 46l-14 4 8 9c4 14 8 26 10 37-12-22-28-38-40-46 4-16 4-32 2-50Z" fill="#6a4a5c" stroke="#d8b878" strokeWidth="1.5" />
      {/* Nœud papillon */}
      <path d="M108 143l-18-12v24ZM108 143l18-12v24Z" fill="#b32a36" stroke="#5e1019" strokeWidth="1.5" strokeLinejoin="round" />
      <rect x="103" y="137" width="10" height="12" rx="3" fill="#d0404b" />
      {/* Boutons et pochette */}
      <g fill="#e2c27e">
        <circle cx="198" cy="147" r="4" />
        <circle cx="213" cy="141" r="4" />
      </g>
      <path d="M214 74l5-9 5 6 5-8 3 11Z" fill="#fbf3e0" />
      <path d="M210 75h26" stroke="#d8b878" strokeWidth="2" />
    </g>
  );
}
