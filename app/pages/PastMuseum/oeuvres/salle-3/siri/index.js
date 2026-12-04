import Dessin, { VIEWBOX } from "./Dessin.jsx";

export default {
  id: "siri",
  nom: "Siri (iPhone 4S)",
  annee: 2011,
  salle: "salle-3",

  presentation: {
    genre: "Planche d'anatomie scientifique",
    technique: "Gravure au burin, encre sur papier vergé",
    accroche: "mur",
  },

  description:
    "Intégré à l'iPhone 4S présenté en octobre 2011, Siri était le premier assistant vocal grand public piloté par intelligence artificielle. Il répondait aux questions, envoyait des messages et fixait des rappels à la voix, ouvrant la voie aux assistants intelligents modernes.",
  leSaviezVous:
    "Siri a été développé par SRI International, un laboratoire de recherche issu de Stanford. Apple l'a racheté en 2010, quelques mois avant de l'intégrer à l'iPhone 4S.",
  motsCles: ["assistant vocal", "intelligence artificielle", "Apple", "iPhone 4S"],

  dessin: { composant: Dessin, viewBox: VIEWBOX },
};
