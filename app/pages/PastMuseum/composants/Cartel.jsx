// <Cartel oeuvre={...} /> : le panneau du musée, entièrement généré
// à partir de la fiche de l'œuvre. Aucun texte n'est écrit ici.
import { libelleEpoque } from "../catalogue.js";

export default function Cartel({ oeuvre }) {
  const { nom, annee, date, presentation, description, leSaviezVous, salle, epoque } = oeuvre;
  return (
    <article className="cartel" aria-live="polite">
      <p className="cartel-genre">{presentation.genre}</p>
      <h2>
        {nom} <span>{date ?? annee}</span>
      </h2>
      <p className="cartel-technique">{presentation.technique}</p>
      <p>{description}</p>
      {leSaviezVous && (
        <p className="cartel-savez">
          <strong>Le saviez-vous ?</strong> {leSaviezVous}
        </p>
      )}
      <p className="cartel-lieu">
        Salle {salle.numero} · {salle.titre} - {libelleEpoque(epoque)}
      </p>
    </article>
  );
}
