// Fiche de l'œuvre : toutes les données de l'objet, et son dessin.
import Dessin, { VIEWBOX } from "./Dessin.jsx";

export default {
  id: "gpt-2",
  nom: "GPT-2",
  annee: 2019,
  date: "14 février 2019",
  salle: "salle-6",

  presentation: {
    genre: "Machine à écrire prédictive",
    technique: "Fonte émaillée, acier chromé, laiton, papier",
    accroche: "socle",
  },

  description:
    "Un programme d'OpenAI qui a appris à écrire en lisant des millions de pages web : on lui donne le début d'un texte, il invente la suite. Comme cette machine à écrire qui tape toute seule, il écrit un mot à la fois : il calcule les suites les plus probables (le tableau « Mot suivant ? »), en choisit une, puis recommence. Ses textes étaient si crédibles qu'OpenAI a d'abord refusé de le publier en entier, de peur qu'il serve à fabriquer de fausses informations : la presse l'a surnommé l'IA « trop dangereuse pour être publiée ». Sur la feuille, les deux premières lignes viennent d'un humain, la suite en rouge est prédite par la machine.",
  leSaviezVous: "Neuf mois plus tard, en novembre 2019, le modèle complet a finalement été publié. Ses successeurs sont des centaines de fois plus grands.",
  motsCles: ["intelligence artificielle", "OpenAI", "génération de texte", "désinformation"],

  dessin: { composant: Dessin, viewBox: VIEWBOX },
};
