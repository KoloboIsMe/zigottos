// Fiche de l'œuvre : toutes les données de l'objet, et son dessin.
import Dessin, { VIEWBOX } from "./Dessin.jsx";

export default {
  id: "apple-watch",
  nom: "Apple Watch",
  annee: 2015,
  date: "24 avril 2015",
  salle: "salle-5",

  presentation: {
    genre: "Instrument scientifique : sphygmographe",
    technique: "Acier, verre saphir, laiton, acajou et papier quadrillé",
    accroche: "socle",
  },

  description:
    "Une montre qui est aussi un petit ordinateur : elle affiche les messages, compte les pas et surtout écoute le cœur. Elle est montrée ici comme un sphygmographe, l'instrument inventé en 1860 par le physiologiste Étienne-Jules Marey : attaché au poignet, il dessinait les battements du pouls sur une bande de papier. Un siècle et demi plus tard, le même geste tient dans une montre.",
  leSaviezVous: "La version « Edition » en or 18 carats coûtait jusqu'à 17 000 dollars.",
  motsCles: ["montre connectée", "Apple", "santé", "rythme cardiaque", "objet connecté"],

  dessin: { composant: Dessin, viewBox: VIEWBOX },
};
