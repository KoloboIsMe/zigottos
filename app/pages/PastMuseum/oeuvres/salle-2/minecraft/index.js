// Fiche de l'œuvre : toutes les données de l'objet, et son dessin.
import Dessin, { VIEWBOX } from "./Dessin.jsx";

export default {
  id: "minecraft",
  nom: "Minecraft",
  annee: 2009,
  salle: "salle-2",

  presentation: {
    genre: "Tapisserie médiévale",
    technique: "Laine teinte, points de croix",
    accroche: "mur",
  },

  description:
    "Un monde fait uniquement de blocs, où les joueurs creusent, récoltent et construisent ce qu'ils veulent. Créé par Markus Persson, le jeu sort en première version publique en 2009, sans scénario ni but imposé : sa seule règle tient dans la devise tissée sous le paysage, « Construis ton monde ».",
  leSaviezVous: "Il deviendra l'un des jeux vidéo les plus vendus de l'histoire.",
  motsCles: ["jeu vidéo", "blocs", "construction", "Markus Persson"],

  dessin: { composant: Dessin, viewBox: VIEWBOX },
};
