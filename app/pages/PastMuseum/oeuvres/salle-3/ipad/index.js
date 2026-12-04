import Dessin, { VIEWBOX } from "./Dessin.jsx";

export default {
  id: "ipad",
  nom: "iPad (1re génération)",
  annee: 2010,
  salle: "salle-3",

  presentation: {
    genre: "Dessin de brevet",
    technique: "Encre sur papier vergé, plume et lavis",
    accroche: "socle",
  },

  description:
    "Dévoilé par Steve Jobs le 27 janvier 2010, le premier iPad proposait un écran tactile de 9,7 pouces dans un boîtier aluminium de moins d'1,5 cm d'épaisseur. Il créait une nouvelle catégorie entre le smartphone et l'ordinateur portable, sans clavier physique ni stylet.",
  leSaviezVous:
    "Steve Jobs avait présenté l'iPad comme « le meilleur appareil pour naviguer sur le Web, lire des e-mails, regarder des photos et des vidéos ».",
  motsCles: ["tablette", "tactile", "Apple", "Steve Jobs", "iOS"],

  dessin: { composant: Dessin, viewBox: VIEWBOX },
};
