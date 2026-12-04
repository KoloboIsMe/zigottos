import type { ReactNode } from "react";
import { Link } from "react-router";
import "./menu-pause.css";

/* Le menu commun aux trois époques (Passé, Présent, Futur) : il s'affiche
   au début de la visite et à chaque fois qu'on appuie sur Échap. Même
   structure, mêmes touches et mêmes mots partout ; seul l'habillage change
   (theme). Cliquer n'importe où reprend la visite. */

export type Touche = [touches: string, action: string];

// Les touches communes, dans le même ordre partout
export const TOUCHES_COMMUNES: Touche[] = [
  ["Z Q S D / Flèches", "Marcher"],
  ["Souris", "Regarder"],
  ["Maj", "Courir"],
  ["E / Clic", "Interagir"],
  ["V", "Octet"],
  ["M", "Musique"],
  ["Échap", "Pause"],
];

interface Props {
  theme: "passe" | "present" | "futur";
  section: string; // « Section I »…
  titre: string; // « Le Passé »…
  enPause: boolean; // false : début de la visite
  onReprendre: () => void;
  musique?: { active: boolean; basculer: () => void };
  /** Touches propres à l'époque, ajoutées après les touches communes */
  enPlus?: Touche[];
  children?: ReactNode;
}

export function MenuPause({ theme, section, titre, enPause, onReprendre, musique, enPlus = [], children }: Props) {
  return (
    <div className={`menu-pause menu-pause--${theme}`} onClick={onReprendre} role="dialog" aria-label={enPause ? "Pause" : titre}>
      <div className="menu-pause-carte">
        <p className="menu-pause-section">{enPause ? `${section} · Pause` : section}</p>
        <h1 className="menu-pause-titre">{titre}</h1>

        <div className="menu-pause-boutons">
          <button
            type="button"
            className="menu-pause-bouton menu-pause-bouton--principal"
            onClick={(e) => {
              e.stopPropagation();
              onReprendre();
            }}
          >
            {enPause ? "Reprendre la visite" : "Cliquer pour entrer"}
          </button>
          {musique && (
            <button
              type="button"
              className="menu-pause-bouton"
              aria-pressed={musique.active}
              onClick={(e) => {
                e.stopPropagation();
                musique.basculer();
              }}
            >
              Musique : {musique.active ? "oui" : "non"}
            </button>
          )}
        </div>

        <ul className="menu-pause-touches">
          {[...TOUCHES_COMMUNES, ...enPlus].map(([t, a]) => (
            <li key={t}>
              <kbd>{t}</kbd> {a}
            </li>
          ))}
        </ul>
        {children}
      </div>

      <nav className="menu-pause-nav" onClick={(e) => e.stopPropagation()}>
        <Link to="/">Accueil</Link>
      </nav>
    </div>
  );
}
