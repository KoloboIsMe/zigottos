// <Oeuvre oeuvre={...} /> : affiche le dessin d'une œuvre ET y attache ses données.
// Le <svg> produit porte :
//  - <title> et <desc>     → lus par les lecteurs d'écran et les navigateurs
//  - <metadata> JSON-LD    → toutes les données au format standard schema.org
//  - des attributs data-*  → pour retrouver l'œuvre dans la page (CSS, tests, scripts)
// L'image et ses données restent donc liées, même copiées ou exportées.
import { useId } from "react";
import { versJsonLd } from "../catalogue.js";

export default function Oeuvre({ oeuvre, className }) {
  const id = useId();
  const { composant: Dessin, viewBox } = oeuvre.dessin;

  return (
    <svg
      viewBox={viewBox}
      width="100%"
      role="img"
      aria-labelledby={`${id}-titre ${id}-desc`}
      className={className}
      data-oeuvre={oeuvre.id}
      data-annee={oeuvre.annee}
      data-salle={oeuvre.salle.id}
      data-epoque={oeuvre.epoque.id}
    >
      <title id={`${id}-titre`}>{`${oeuvre.nom}, ${oeuvre.annee}`}</title>
      <desc id={`${id}-desc`}>{oeuvre.description}</desc>
      <metadata>{JSON.stringify(versJsonLd(oeuvre))}</metadata>
      <Dessin />
    </svg>
  );
}
