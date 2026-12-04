// <Musee /> : point d'entrée. Un plan en haut pour passer d'une salle à
// l'autre, généré à partir des données (époques et salles).
// Les salles 1 et 3 sont des expériences interactives en plein écran (la 1 est
// un bureau Windows XP : lancer la Wii fait entrer dans le musée) ; les
// autres se visitent en marchant dans le musée (vue 3D). La visite commence
// par la salle 1, qu'il faut terminer pour déverrouiller la suite.
import { useEffect, useState } from "react";
import { MenuPause } from "../../components/menu-pause/MenuPause";
import { toutesLesEpoques, sallesDeEpoque, oeuvresDeSalle } from "./catalogue.js";
import { SALLES_INTERACTIVES } from "./donnees/salles-interactives.js";
import Visite from "./composants/visite/Visite.jsx";
import Salle1 from "./salle1/Salle1.jsx";
import Salle3 from "./salle3/Salle3.jsx";

const POLICE = "'IM Fell English', Georgia, 'Times New Roman', serif";

const styles = {
  plan: {
    display: "flex",
    flexWrap: "wrap",
    gap: 6,
    alignItems: "center",
    justifyContent: "center",
    padding: "10px 12px",
    background: "#151a16",
    color: "#b4b2a9",
    fontFamily: POLICE,
    fontSize: 14,
  },
  epoque: { marginRight: 4, letterSpacing: 2, textTransform: "uppercase", fontSize: 12 },
  bouton: (actif, vide, verrouille) => ({
    minWidth: 32,
    minHeight: 32,
    padding: "4px 10px",
    border: "1px solid #5a5a50",
    background: actif ? "#c9a35b" : "transparent",
    color: actif ? "#151a16" : vide || verrouille ? "#6a6a60" : "#f4f1ea",
    cursor: verrouille ? "not-allowed" : "pointer",
    fontFamily: "inherit",
  }),
  suite: {
    position: "absolute",
    bottom: 40,
    right: 40,
    zIndex: 60,
    padding: "12px 28px",
    background: "linear-gradient(to bottom, #ecd28a, #b98a24)",
    border: "1px solid #7a5a10",
    borderRadius: 2,
    font: `700 15px/1 ${POLICE}`,
    color: "#2a1c00",
    letterSpacing: "0.5px",
    boxShadow: "0 2px 12px rgba(0,0,0,0.5)",
    cursor: "pointer",
  },
  cadreVisite: { display: "flex", flexDirection: "column", height: "100dvh" },
};

// Une salle interactive, et le bouton vers la salle suivante une fois terminée
function Experience({ Salle, terminee, onComplete, suivante, numeroSuivante, allerA }) {
  return (
    <div style={{ position: "relative" }}>
      <Salle onComplete={onComplete} />
      {terminee && (
        <button onClick={() => allerA(suivante)} aria-label={`Passer à la salle ${numeroSuivante}`} style={styles.suite}>
          Salle {numeroSuivante} →
        </button>
      )}
    </div>
  );
}

export default function Musee({ salleDeDepart = "salle-1" }) {
  const [salleId, setSalleId] = useState(salleDeDepart);
  const [salle1Terminee, setSalle1Terminee] = useState(salleDeDepart !== "salle-1");
  const [salle3Terminee, setSalle3Terminee] = useState(false);
  // Demande de déplacement dans la visite 3D (un nouvel objet à chaque fois)
  const [demande, setDemande] = useState(() => ({ id: salleDeDepart }));
  // Salle interactive ouverte en plein écran (null : on est dans la visite 3D).
  // Elle ne s'ouvre que sur demande : traverser la salle en 3D ne l'ouvre pas.
  const [experience, setExperience] = useState(SALLES_INTERACTIVES.includes(salleDeDepart) ? salleDeDepart : null);

  // Échap ouvre le menu aussi dans les salles interactives (comme dans la 3D)
  const [pause, setPause] = useState(false);
  useEffect(() => {
    if (!experience) return;
    const touche = (e) => e.key === "Escape" && setPause((p) => !p);
    window.addEventListener("keydown", touche);
    return () => window.removeEventListener("keydown", touche);
  }, [experience]);

  function allerA(id) {
    setPause(false);
    setSalleId(id);
    if (SALLES_INTERACTIVES.includes(id)) {
      setExperience(id);
    } else {
      setExperience(null);
      setDemande({ id });
    }
  }

  return (
    <div style={{ position: "relative", ...(experience === "salle-3" ? undefined : styles.cadreVisite) }}>
      {experience && pause && (
        <MenuPause
          theme="passe"
          section="Section I"
          titre="Le Passé"
          enPause
          onReprendre={() => setPause(false)}
          enPlus={[["1 à 6", "Changer de salle"]]}
        />
      )}
      <nav style={styles.plan} aria-label="Plan du musée">
        {toutesLesEpoques().map((epoque) => {
          const salles = sallesDeEpoque(epoque.id);
          if (salles.length === 0) return null;
          return (
            <span key={epoque.id} style={{ display: "contents" }}>
              <span style={styles.epoque}>{epoque.nom}</span>
              {salles.map((s) => {
                const vide = !SALLES_INTERACTIVES.includes(s.id) && oeuvresDeSalle(s.id).length === 0;
                const verrouille = s.id !== "salle-1" && !salle1Terminee;
                return (
                  <button
                    key={s.id}
                    style={styles.bouton(s.id === salleId, vide, verrouille)}
                    onClick={() => {
                      if (!verrouille) allerA(s.id);
                    }}
                    aria-current={s.id === salleId}
                    title={
                      verrouille
                        ? "Terminez la salle 1 pour continuer"
                        : vide
                          ? `${s.titre} (en préparation)`
                          : s.titre
                    }
                  >
                    {s.numero}
                  </button>
                );
              })}
            </span>
          );
        })}
      </nav>

      {experience === "salle-1" ? (
        // Lancer la Wii sur le bureau Windows XP mène tout seul au musée, salle 2
        <div style={{ flex: 1, minHeight: 0 }}>
          <Salle1
            onComplete={() => {
              setSalle1Terminee(true);
              allerA("salle-2");
            }}
          />
        </div>
      ) : experience === "salle-3" ? (
        <Experience
          Salle={Salle3}
          terminee={salle3Terminee}
          onComplete={() => setSalle3Terminee(true)}
          suivante="salle-4"
          numeroSuivante={4}
          allerA={allerA}
        />
      ) : (
        // Dans la 3D, s'approcher du chevalet des salles 1 et 3 ouvre leur expérience
        <Visite allerA={demande} onSalle={setSalleId} onExperience={allerA} />
      )}
    </div>
  );
}
