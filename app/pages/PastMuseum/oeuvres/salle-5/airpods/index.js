// Fiche de l'œuvre : toutes les données de l'objet, et son dessin.
import Dessin, { VIEWBOX } from "./Dessin.jsx";

export default {
  id: "airpods",
  nom: "AirPods",
  annee: 2016,
  date: "7 septembre 2016",
  salle: "salle-5",

  presentation: {
    genre: "Affiche publicitaire Art déco",
    technique: "Lithographie en couleurs sur papier",
    accroche: "mur",
  },

  description:
    "Des écouteurs sans aucun fil, qui se rangent et se rechargent dans un petit boîtier. Comme la « T.S.F. » (télégraphie sans fil) des années 1920 avait libéré la radio de ses câbles, les AirPods libèrent la musique du fil des écouteurs. Les ciseaux viennent de couper le dernier.",
  leSaviezVous: "Ils ont été présentés le même jour que l'iPhone 7, le premier iPhone sans prise pour casque.",
  motsCles: ["écouteurs", "sans fil", "Bluetooth", "Apple", "musique"],

  dessin: { composant: Dessin, viewBox: VIEWBOX },
};
