// Le catalogue relie les données entre elles :
//   œuvre → salle → époque
// Chaque œuvre renvoyée est « complète » : elle connaît sa salle et son époque
// (objets entiers, pas seulement des identifiants), sans que la fiche ait à
// les recopier. Une seule source de vérité par information.
import { EPOQUES, libelleEpoque } from "./donnees/epoques.js";
import { SALLES } from "./donnees/salles.js";
import { OEUVRES } from "./oeuvres/index.js";

const sallesParId = new Map(
  SALLES.map((s) => [s.id, { ...s, epoque: EPOQUES[s.epoque], periode: `${s.debut} – ${s.fin}` }])
);

const oeuvresCompletes = OEUVRES.map((fiche) => {
  const salle = sallesParId.get(fiche.salle);
  return { ...fiche, salle, epoque: salle?.epoque };
});

// ---------- Vérifications (en développement seulement) ----------
// Elles préviennent dans la console si une fiche est incomplète ou mal rangée :
// indispensable quand le musée grandit.
const CHAMPS_OBLIGATOIRES = ["id", "nom", "annee", "salle", "description", "presentation", "dessin"];

if (import.meta.env?.DEV ?? process.env.NODE_ENV !== "production") {
  const ids = new Set();
  for (const o of oeuvresCompletes) {
    for (const champ of CHAMPS_OBLIGATOIRES) {
      if (o[champ] == null) console.warn(`[musée] « ${o.id ?? "?"} » : champ manquant « ${champ} »`);
    }
    if (ids.has(o.id)) console.warn(`[musée] identifiant en double : « ${o.id} »`);
    ids.add(o.id);
    if (!o.salle) {
      console.warn(`[musée] « ${o.id} » : salle inconnue`);
    } else if (o.annee < o.salle.debut || o.annee > o.salle.fin) {
      console.warn(`[musée] « ${o.id} » (${o.annee}) est rangé dans ${o.salle.id} (${o.salle.periode})`);
    }
  }
}

// ---------- Accès aux données ----------
export const toutesLesOeuvres = () => oeuvresCompletes;
export const getOeuvre = (id) => oeuvresCompletes.find((o) => o.id === id);
export const toutesLesSalles = () => [...sallesParId.values()];
export const getSalle = (id) => sallesParId.get(id);
export const toutesLesEpoques = () => Object.values(EPOQUES);

export const oeuvresDeSalle = (salleId) =>
  oeuvresCompletes.filter((o) => o.salle?.id === salleId).sort((a, b) => a.annee - b.annee);

export const sallesDeEpoque = (epoqueId) => toutesLesSalles().filter((s) => s.epoque.id === epoqueId);

export const rechercher = (texte) => {
  const t = texte.toLowerCase();
  return oeuvresCompletes.filter((o) =>
    [o.nom, o.description, ...(o.motsCles ?? [])].some((champ) => champ.toLowerCase().includes(t))
  );
};

// ---------- Format standard (schema.org) ----------
// Les mêmes données dans un format que comprennent les moteurs de recherche
// et d'autres logiciels. <Oeuvre /> l'intègre dans chaque image.
export function versJsonLd(o) {
  return {
    "@context": "https://schema.org",
    "@type": "VisualArtwork",
    identifier: o.id,
    name: o.nom,
    description: o.description,
    artform: o.presentation.genre,
    artMedium: o.presentation.technique,
    temporalCoverage: o.date ?? String(o.annee),
    keywords: (o.motsCles ?? []).join(", "),
    inLanguage: "fr",
    isPartOf: {
      "@type": "ExhibitionEvent",
      name: `Salle ${o.salle.numero} · ${o.salle.titre}`,
    },
    additionalProperty: [
      { "@type": "PropertyValue", name: "année", value: o.annee },
      { "@type": "PropertyValue", name: "salle", value: o.salle.id },
      { "@type": "PropertyValue", name: "époque", value: libelleEpoque(o.epoque) },
    ],
  };
}

export { libelleEpoque };
