// Les salles du musée. Chaque salle appartient à une époque, couvre une
// période, et décrit son propre décor et sa propre patine.
//
// Pour créer une salle : ajouter un objet ici. Elle apparaît automatiquement
// dans le plan du musée ; elle affiche « en préparation » tant qu'aucune
// œuvre n'y est rangée.
import PatineAncienne from "../patines/PatineAncienne.jsx";
import PatineBelleEpoque from "../patines/PatineBelleEpoque.jsx";

// Décor commun aux salles anciennes, que chaque salle peut modifier
const DECOR_ANCIEN = {
  mur: "#27322A",
  lambris: "#1F2822",
  sol: "parquet", // "parquet" | "marbre" | "beton"
  texte: "#F4F1EA",
  accent: "#C9A35B",
  cartelFond: "#F4EEDC",
  cartelTexte: "#2C2C2A",
  policeTitre: "'IM Fell English', Georgia, 'Times New Roman', serif",
  elements: [], // éléments d'arrière-plan : voir composants/decor/elements.jsx
};

// Décor des salles « Belle Époque / Art déco » (salles 4 et 5)
const DECOR_BELLE_EPOQUE = {
  ...DECOR_ANCIEN,
  mur: "#34444A",
  lambris: "#2A373C",
  sol: "marbre",
  texte: "#EFE4C8",
  accent: "#C29A45",
  cartelFond: "#F4ECD6",
  policeTitre: "'IM Fell English', Georgia, 'Times New Roman', serif",
};

export const SALLES = [
  {
    id: "salle-1",
    numero: 1,
    titre: "Le Web 2.0",
    epoque: "passe",
    debut: 2006,
    fin: 2007,
    patine: PatineAncienne,
    decor: DECOR_ANCIEN,
  },
  {
    id: "salle-2",
    numero: 2,
    titre: "Les premiers blocs",
    epoque: "passe",
    debut: 2008,
    fin: 2009,
    patine: PatineAncienne,
    decor: {
      ...DECOR_ANCIEN,
      elements: [{ type: "banc", position: "gauche" }],
    },
  },
  {
    id: "salle-3",
    numero: 3,
    titre: "Les écrans tactiles partout",
    epoque: "passe",
    debut: 2010,
    fin: 2011,
    patine: PatineAncienne,
    decor: DECOR_ANCIEN,
  },
  {
    id: "salle-4",
    numero: 4,
    titre: "La grande bascule",
    epoque: "passe",
    debut: 2012,
    fin: 2013,
    patine: PatineBelleEpoque,
    decor: {
      ...DECOR_BELLE_EPOQUE,
      elements: [{ type: "banc", position: "droite" }],
    },
  },
  {
    id: "salle-5",
    numero: 5,
    titre: "Les machines apprennent",
    epoque: "passe",
    debut: 2014,
    fin: 2016,
    patine: PatineBelleEpoque,
    decor: {
      ...DECOR_BELLE_EPOQUE,
      elements: [{ type: "banc", position: "gauche" }],
    },
  },
  {
    id: "salle-6",
    numero: 6,
    titre: "Le monde d'avant",
    epoque: "passe",
    debut: 2017,
    fin: 2019,
    patine: PatineBelleEpoque,
    decor: DECOR_ANCIEN,
  },
];
