// Fiche de l'œuvre : toutes les données de l'objet, et son dessin.
import Dessin, { VIEWBOX } from "./Dessin.jsx";

export default {
  id: "rgpd",
  nom: "RGPD",
  annee: 2018,
  date: "25 mai 2018",
  salle: "salle-6",

  presentation: {
    genre: "Coffre de la Renaissance",
    technique: "Bois cerclé de fer, couvercle peint, clés de laiton",
    accroche: "socle",
    epaisseur: 56, // cm, épaisseur de l'objet dans la visite 3D
  },

  description:
    "Le Règlement général sur la protection des données s'applique dans toute l'Union européenne depuis le 25 mai 2018. Il dit que nos données personnelles nous appartiennent, comme les lettres gardées dans ce coffre : une entreprise doit demander notre accord avant de s'en servir. Les trois clés sont trois de nos droits : voir ce qu'une entreprise sait de nous (l'accès), corriger ce qui est faux (la rectification) et faire effacer nos données (le « droit à l'oubli »).",
  leSaviezVous: "Une entreprise qui ne le respecte pas risque une amende allant jusqu'à 20 millions d'euros ou 4 % de son chiffre d'affaires mondial.",
  motsCles: ["données personnelles", "vie privée", "Union européenne", "cookies", "loi"],

  dessin: { composant: Dessin, viewBox: VIEWBOX },
};
