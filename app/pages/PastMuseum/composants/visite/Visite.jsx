// <Visite /> : le musée du Passé en vue à la première personne. On marche
// d'une salle à l'autre, on s'approche des œuvres, on lit leur cartel.
// Le moteur (déplacements, Octet, musique…) est dans Visite3D.jsx ; ce fichier
// lui donne le musée : ses salles, ses œuvres, ses cartels et son air 8 bits.
import "../../styles/musee.css";
import { sallesDeEpoque, oeuvresDeSalle, toutesLesSalles } from "../../catalogue.js";
import { SALLES_INTERACTIVES } from "../../donnees/salles-interactives.js";
import Oeuvre from "../Oeuvre.jsx";
import Cartel from "../Cartel.jsx";
import Piece from "./Piece.jsx";
import Visite3D from "./Visite3D.jsx";
import SiriWidget from "./SiriWidget.jsx";
import { construirePlan } from "./plan3d.js";

const SALLES = sallesDeEpoque("passe");
const PLAN = construirePlan(SALLES, oeuvresDeSalle, SALLES_INTERACTIVES);
const PATINES = [...new Set(toutesLesSalles().map((s) => s.patine))];

// Une œuvre visée : son genre et son nom
function Visee(ci) {
  if (ci.type !== "oeuvre") return <p className="v-visee-nom">{ci.libelle}</p>;
  return (
    <>
      <p className="v-visee-genre">{ci.oeuvre.presentation.genre}</p>
      <p className="v-visee-nom">
        {ci.oeuvre.nom} <span>{ci.oeuvre.date ?? ci.oeuvre.annee}</span>
      </p>
    </>
  );
}

// Une œuvre vue de près, avec son cartel complet
function Loupe(ci) {
  if (ci.type !== "oeuvre") return null;
  const { oeuvre } = ci;
  return {
    label: oeuvre.nom,
    style: {
      "--cartel-fond": oeuvre.salle.decor.cartelFond,
      "--cartel-texte": oeuvre.salle.decor.cartelTexte,
      "--police-titre": oeuvre.salle.decor.policeTitre,
    },
    contenu: (
      <>
        <figure className="v-loupe-oeuvre">
          <Oeuvre oeuvre={oeuvre} />
        </figure>
        <Cartel oeuvre={oeuvre} />
        {oeuvre.id === "siri" && <SiriWidget />}
      </>
    ),
  };
}

function Bandeau(piece) {
  if (!piece.salle) return null;
  return (
    <>
      <p>
        Salle {piece.salle.numero} · {piece.salle.periode}
      </p>
      <h2>{piece.salle.titre}</h2>
      {piece.vide && <p className="v-bandeau-vide">En préparation</p>}
    </>
  );
}

const AIDE = {
  titre: "Cliquer pour entrer dans le musée",
  lignes: (
    <p>
      <kbd>E</kbd> pour voir une œuvre de près · <kbd>1</kbd> à <kbd>6</kbd> pour changer de salle ·{" "}
      <kbd>V</kbd> pour cacher Octet · <kbd>M</kbd> pour la musique · <kbd>Échap</kbd> pour libérer la souris
    </p>
  ),
};

// allerA : { id } d'une salle où se rendre ; onSalle(id) : salle où l'on entre ;
// onExperience(id) : le visiteur veut entrer dans une salle interactive
export default function Visite({ allerA, onSalle, onExperience }) {
  return (
    <>
      {PATINES.map((Patine, i) => (
        <Patine key={i} />
      ))}
      <Visite3D
        plan={PLAN}
        rendrePiece={(p) => <Piece piece={p} salles={SALLES} />}
        visee={Visee}
        loupe={Loupe}
        action={(ci) => (ci.type === "oeuvre" ? "voir de près" : "y aller")}
        bandeau={Bandeau}
        aide={AIDE}
        label="Visite du musée en vue à la première personne, avec Octet, la mascotte"
        allerA={allerA}
        onSalle={(id) => id !== "hall" && onSalle?.(id)}
        onExperience={onExperience}
      />
    </>
  );
}
