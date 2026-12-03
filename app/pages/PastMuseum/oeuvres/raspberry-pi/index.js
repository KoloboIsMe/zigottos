// Fiche de l'œuvre : toutes les données de l'objet, et son dessin.
import Dessin, { VIEWBOX } from "./Dessin.jsx";

export default {
  id: "raspberry-pi",
  nom: "Raspberry Pi",
  annee: 2012,
  salle: "salle-4",

  presentation: {
    genre: "Nature morte à la manière hollandaise",
    technique: "Huile sur toile, cadre de bois doré",
    accroche: "mur",
  },

  description:
    "Un ordinateur complet de la taille d'une carte de crédit, vendu environ 35 dollars. Conçu pour apprendre la programmation aux élèves, il est devenu le jouet préféré des bricoleurs du monde entier. Le peintre l'a posé parmi les framboises, comme un fruit de plus : son câble pend au bord de la table comme l'écorce de citron des vieux maîtres, et un papillon de nuit s'est posé sur la nappe. En bas à gauche, la toile est signée par Eben Upton, le créateur du Raspberry Pi.",
  leSaviezVous: "Le premier « bug » informatique de l'histoire était un vrai papillon de nuit, retrouvé coincé dans un ordinateur en 1947. Le Raspberry Pi, lui, a été conçu à Cambridge par une fondation dédiée à l'éducation.",
  motsCles: ["ordinateur", "éducation", "électronique", "Cambridge"],

  dessin: { composant: Dessin, viewBox: VIEWBOX },
};
