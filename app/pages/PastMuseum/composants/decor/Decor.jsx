// <Decor decor={salle.decor} /> : l'arrière-plan de la salle, en couches,
// du fond vers l'avant : mur → lambris → sol → éléments.
// Tout est décrit dans les données de la salle (donnees/salles.js).
import { ELEMENTS_DECOR } from "./elements.jsx";

export default function Decor({ decor }) {
  return (
    <div className="decor" aria-hidden="true">
      <div className="decor-mur" />
      <div className="decor-lambris" />
      <div className={`decor-sol decor-sol-${decor.sol}`} />
      {decor.elements.map((el, i) => {
        const def = ELEMENTS_DECOR[el.type];
        if (!def) {
          console.warn(`[musée] élément de décor inconnu : « ${el.type} »`);
          return null;
        }
        const { composant: Element, largeur } = def;
        return (
          <div key={i} className={`decor-element decor-${el.position ?? "gauche"}`} style={{ width: largeur }}>
            <Element />
          </div>
        );
      })}
    </div>
  );
}
