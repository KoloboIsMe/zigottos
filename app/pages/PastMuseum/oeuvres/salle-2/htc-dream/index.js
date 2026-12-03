// Fiche de l'œuvre : toutes les données de l'objet, et son dessin.
import Dessin, { VIEWBOX } from "./Dessin.jsx";

export default {
  id: "htc-dream",
  nom: "HTC Dream",
  annee: 2008,
  salle: "salle-2", // l'époque se déduit de la salle

  // L'objet tel qu'il est exposé
  presentation: {
    genre: "Gravure d'encyclopédie",
    technique: "Encre sépia sur papier",
    accroche: "mur", // "mur" | "socle" | "plafond"
  },

  description:
    "Premier téléphone vendu avec Android. Son écran glisse pour révéler un clavier complet, et une petite boule sert à naviguer. Face à l'iPhone sorti un an plus tôt, il propose un système ouvert que n'importe quel fabricant peut adopter.",
  leSaviezVous: "Aux États-Unis, il a été commercialisé sous le nom de T-Mobile G1.",
  motsCles: ["téléphone", "Android", "Google", "HTC"],

  dessin: { composant: Dessin, viewBox: VIEWBOX },
};
