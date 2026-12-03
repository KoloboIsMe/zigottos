// Fiche de l'œuvre : toutes les données de l'objet, et son dessin.
import Dessin, { VIEWBOX } from "./Dessin.jsx";

export default {
  id: "react",
  nom: "React",
  annee: 2013,
  salle: "salle-4",

  presentation: {
    genre: "Lustre Belle Époque en forme d'atome",
    technique: "Laiton, verre opalin et cristal",
    accroche: "plafond",
  },

  description:
    "Une bibliothèque JavaScript publiée en open source par Facebook. Une interface y est un arbre de composants, comme ce lustre : la couronne <App /> porte ses branches, qui portent leurs lumières. Son armature dessine l'atome bleu du logo de React. Regardez la lumière descendre de branche en branche : c'est ainsi que les données circulent dans React.",
  leSaviezVous: "Ce musée est lui-même construit avec React.",
  motsCles: ["JavaScript", "interface", "composants", "Facebook", "open source"],

  dessin: { composant: Dessin, viewBox: VIEWBOX },
};
