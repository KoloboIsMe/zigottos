// Les trois époques du musée.
// « Aujourd'hui » est calculé : le musée reste juste d'une année sur l'autre.

const AUJOURDHUI = new Date().getFullYear();

export const EPOQUES = {
  passe: {
    id: "passe",
    nom: "Passé",
    debut: 2006,
    fin: 2019,
  },
  present: {
    id: "present",
    nom: "Présent",
    debut: 2020,
    fin: AUJOURDHUI,
  },
  futur: {
    id: "futur",
    nom: "Futur",
    debut: AUJOURDHUI + 1,
    fin: 2040,
  },
};

// « Passé (2006 – 2019) »

export function libelleEpoque(epoque) {
  return `${epoque.nom} (${epoque.debut} – ${epoque.fin})`;
}
