// Éléments d'arrière-plan qu'une salle peut placer dans son décor.
// Pour en créer un nouveau (plante, porte, fenêtre, extincteur, panneau
// « Sortie », autre visiteur…) :
//   1. écrire son composant ici ;
//   2. l'ajouter dans ELEMENTS_DECOR ;
//   3. l'utiliser dans une salle : decor.elements: [{ type: "plante", position: "droite" }]

function Banc() {
  return (
    <svg viewBox="0 0 220 80" width="100%" aria-hidden="true">
      <ellipse cx="110" cy="76" rx="104" ry="4" fill="#000" opacity="0.25" />
      <rect x="24" y="40" width="10" height="36" fill="#2A1A0E" />
      <rect x="186" y="40" width="10" height="36" fill="#2A1A0E" />
      <rect x="6" y="28" width="208" height="14" rx="3" fill="#5A3A1E" />
      <rect x="6" y="28" width="208" height="4" rx="2" fill="#7A5230" />
      <rect x="10" y="22" width="200" height="8" rx="4" fill="#8E2A2A" />
    </svg>
  );
}

export const ELEMENTS_DECOR = {
  banc: { composant: Banc, largeur: "min(220px, 22vw)" },
};
