// Fiche de l'œuvre : toutes les données de l'objet, et son dessin.
import Dessin, { VIEWBOX } from "./Dessin.jsx";

export default {
  id: "alexa",
  nom: "Amazon Echo et Alexa",
  annee: 2014,
  date: "6 novembre 2014",
  salle: "salle-5",

  presentation: {
    genre: "Phonographe à pavillon",
    technique: "Tissu acoustique, laiton, acajou",
    accroche: "socle",
  },

  description:
    "Une enceinte qui écoute et répond. On lui parle à voix haute, et l'assistante Alexa donne la météo, lance une musique ou allume la lumière. Comme le phonographe a fait entrer la musique dans les salons, l'Echo y fait entrer l'intelligence artificielle. Quand elle écoute, son anneau bleu s'allume.",
  leSaviezVous: "Le nom « Alexa » fait référence à la bibliothèque d'Alexandrie, qui rêvait de rassembler tout le savoir du monde.",
  motsCles: ["assistant vocal", "enceinte", "Amazon", "intelligence artificielle", "maison connectée"],

  dessin: { composant: Dessin, viewBox: VIEWBOX },
};
