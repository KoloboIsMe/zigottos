// Fiche de l'œuvre : toutes les données de l'objet, et son dessin.
import Dessin, { VIEWBOX } from "./Dessin.jsx";

export default {
  id: "docker",
  nom: "Docker",
  annee: 2013,
  salle: "salle-4",

  presentation: {
    genre: "Affiche lithographique Art déco",
    technique: "Lithographie en couleurs sur papier",
    accroche: "mur",
  },

  description:
    "Comme les conteneurs standard ont révolutionné le transport maritime, Docker range chaque application dans une « boîte » identique, qui fonctionne de la même façon sur n'importe quel ordinateur. La grue dépose ici une nouvelle version.",
  leSaviezVous: "L'idée et le nom viennent directement des conteneurs maritimes et des dockers qui les chargent.",
  motsCles: ["conteneurs", "serveurs", "déploiement", "cloud"],

  dessin: { composant: Dessin, viewBox: VIEWBOX },
};
