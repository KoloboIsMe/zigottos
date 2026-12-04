
// Fiche de l'œuvre : toutes les données de l'objet, et son dessin.

import Dessin, { VIEWBOX } from "./Dessin.jsx";

export default {
  id: "blockchain",
  nom: "Blockchain du Bitcoin",
  annee: 2009,
  date: "3 janvier 2009", // facultatif : date précise quand on la connaît
  salle: "salle-2",

  presentation: {
    genre: "Bibliothèque de volumes enchaînés",
    technique: "Cuir, laiton, fer forgé et acajou",
    accroche: "socle",
    epaisseur: 50, // cm, épaisseur de l'objet dans la visite 3D
  },

  description:
    "Le Bitcoin repose sur une chaîne de blocs : chaque bloc de transactions est relié au précédent, comme ces volumes enchaînés les uns aux autres. Le premier, le bloc Genesis, a été créé par un inconnu signant Satoshi Nakamoto.",
  leSaviezVous:
    "Le bloc Genesis contient le titre d'un article du Times paru le jour même, sur un nouveau sauvetage des banques par l'État britannique.",
  motsCles: ["Bitcoin", "blockchain", "cryptomonnaie", "Satoshi Nakamoto"],

  dessin: { composant: Dessin, viewBox: VIEWBOX },
};
