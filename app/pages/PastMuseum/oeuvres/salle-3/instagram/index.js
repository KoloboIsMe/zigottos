import Dessin, { VIEWBOX } from "./Dessin.jsx";

export default {
  id: "instagram",
  nom: "Instagram",
  annee: 2010,
  salle: "salle-3",

  presentation: {
    genre: "Carte de visite commerciale",
    technique: "Chromolithographie sur carton, dorure à chaud",
    accroche: "mur",
  },

  description:
    "Lancé le 6 octobre 2010 par Kevin Systrom et Mike Krieger, Instagram permettait de partager des photos carrées agrémentées de filtres vintage directement depuis un iPhone. L'application a atteint un million d'utilisateurs en deux mois, puis a été rachetée par Facebook en 2012.",
  leSaviezVous:
    "Le nom « Instagram » est une contraction d'« instant camera » et de « telegram ». Le premier filtre proposé s'appelait X-Pro II.",
  motsCles: ["réseau social", "photographie", "filtre", "Systrom", "Krieger"],

  dessin: { composant: Dessin, viewBox: VIEWBOX },
};
