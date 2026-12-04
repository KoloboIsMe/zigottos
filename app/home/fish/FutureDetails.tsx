/** Motifs technologiques : pistes de circuit, hexagones et nœuds lumineux. */
export function FutureDetails() {
  return (
    <g className="fish-circuit">
      <path d="M96 60h26l12-14h42M92 146h34l14 14h40l10-10h28M214 62l16 14h30M220 132h22l12-14" />
      <path d="M205 82l12-7 12 7v14l-12 7-12-7ZM229 96l12 7v14l-12 7-12-7v-14M102 76l9-5 9 5v11l-9 5-9-5Z" />
      <g className="fish-nodes">
        <circle cx="176" cy="46" r="3.5" />
        <circle cx="96" cy="60" r="3.5" />
        <circle cx="218" cy="150" r="3.5" />
        <circle cx="260" cy="76" r="3.5" />
        <circle cx="92" cy="146" r="3.5" />
      </g>
    </g>
  );
}
