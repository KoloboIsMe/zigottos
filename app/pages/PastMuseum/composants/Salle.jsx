// <Salle id="salle-2" /> : une salle complète, construite uniquement
// à partir des données : décor, patine, œuvres et cartels.
// La même composant sert pour toutes les salles du musée.
import { useState, useEffect } from "react";
import "../styles/musee.css";
import { getSalle, oeuvresDeSalle } from "../catalogue.js";
import Decor from "./decor/Decor.jsx";
import Oeuvre from "./Oeuvre.jsx";
import Cartel from "./Cartel.jsx";

export default function Salle({ id }) {
  const salle = getSalle(id);
  const oeuvres = oeuvresDeSalle(id);
  const [index, setIndex] = useState(0);
  const total = oeuvres.length;

  useEffect(() => {
    if (total < 2) return;
    const onKey = (e) => {
      if (e.key === "ArrowLeft") setIndex((i) => (i - 1 + total) % total);
      if (e.key === "ArrowRight") setIndex((i) => (i + 1) % total);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [total]);

  // Sur téléphone : glisser vers la gauche ou la droite pour changer d'œuvre
  const [depart, setDepart] = useState(null);
  const debutGlisse = (e) => setDepart(e.touches[0].clientX);
  const finGlisse = (e) => {
    if (depart === null || total < 2) return;
    const dx = e.changedTouches[0].clientX - depart;
    if (Math.abs(dx) > 50) setIndex((i) => (i + (dx < 0 ? 1 : -1) + total) % total);
    setDepart(null);
  };

  if (!salle) return <p>Salle introuvable : {id}</p>;

  const { decor, patine: Patine } = salle;
  const oeuvre = oeuvres[Math.min(index, total - 1)];

  // Le décor de la salle devient des variables CSS
  const theme = {
    "--mur": decor.mur,
    "--lambris": decor.lambris,
    "--texte": decor.texte,
    "--accent": decor.accent,
    "--cartel-fond": decor.cartelFond,
    "--cartel-texte": decor.cartelTexte,
    "--police-titre": decor.policeTitre,
  };

  return (
    <main className="salle" style={theme} data-salle={salle.id} data-epoque={salle.epoque.id}>
      <Patine />
      <Decor decor={decor} />

      <header className="salle-plaque">
        <p>
          Salle {salle.numero} · {salle.periode}
        </p>
        <h1>{salle.titre}</h1>
      </header>

      {!oeuvre ? (
        <p className="salle-vide">Salle en préparation.</p>
      ) : (
        <>
          <div className="salle-scene" onTouchStart={debutGlisse} onTouchEnd={finGlisse}>
            <button
              className="salle-fleche"
              onClick={() => setIndex((i) => (i - 1 + total) % total)}
              aria-label="Œuvre précédente"
              disabled={total < 2}
            >
              ←
            </button>
            <figure key={oeuvre.id} className={`salle-oeuvre accroche-${oeuvre.presentation.accroche}`}>
              <Oeuvre oeuvre={oeuvre} />
            </figure>
            <button
              className="salle-fleche"
              onClick={() => setIndex((i) => (i + 1) % total)}
              aria-label="Œuvre suivante"
              disabled={total < 2}
            >
              →
            </button>
          </div>

          <Cartel oeuvre={oeuvre} />

          <nav className="salle-points" aria-label="Choisir une œuvre">
            {oeuvres.map((o, i) => (
              <button
                key={o.id}
                className={o.id === oeuvre.id ? "actif" : ""}
                onClick={() => setIndex(i)}
                aria-label={o.nom}
                aria-current={o.id === oeuvre.id}
              />
            ))}
          </nav>
        </>
      )}
    </main>
  );
}
