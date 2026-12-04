// Fiche de l'œuvre : toutes les données de l'objet, et son dessin.
import Dessin, { VIEWBOX } from "./Dessin.jsx";

export default {
  id: "attention",
  nom: "« Attention Is All You Need »",
  annee: 2017,
  date: "12 juin 2017",
  salle: "salle-6",

  presentation: {
    genre: "Sculpture en bronze",
    technique: "Bronze à patine verte, socle de pierre gravé",
    accroche: "socle",
    epaisseur: 40, // cm, épaisseur de l'objet dans la visite 3D
    socle: "pierre-noire", // socle de la visite 3D : "marbre" (par défaut) | "pierre-noire"
  },

  description:
    "Un article scientifique de huit chercheurs de Google, qui présente une nouvelle architecture : le Transformer. Son idée centrale, l'« attention », permet à la machine de regarder tous les mots d'une phrase à la fois et de décider lesquels comptent pour comprendre chacun des autres. Le penseur a huit têtes, comme les huit « têtes d'attention » de l'article : chacune regarde un mot différent de la phrase gravée sur le socle. Les mots dorés montrent l'exemple célèbre : grâce à l'attention, la machine comprend que « il » désigne l'animal.",
  leSaviezVous: "Le « T » de ChatGPT veut dire Transformer : presque toutes les intelligences artificielles qui écrivent aujourd'hui descendent de cet article.",
  motsCles: ["intelligence artificielle", "Transformer", "attention", "Google", "article scientifique"],

  dessin: { composant: Dessin, viewBox: VIEWBOX },
};
