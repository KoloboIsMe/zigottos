// <Musee /> : point d'entrée. Un plan en haut pour passer d'une salle à
// l'autre, généré à partir des données (époques et salles).
// Plus tard, chaque salle pourra avoir sa propre adresse avec react-router :
//   <Route path="/salle/:id" element={<Salle id={...} />} />
import { useState } from "react";
import { toutesLesEpoques, sallesDeEpoque, oeuvresDeSalle } from "./catalogue.js";
import Salle from "./composants/Salle.jsx";
import Salle1 from "./salle1/Salle1.jsx";
import Salle3 from "./salle3/Salle3.jsx";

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
    fontFamily: "Georgia, serif",
    fontSize: 14,
  },
  epoque: { marginRight: 4, letterSpacing: 2, textTransform: "uppercase", fontSize: 12 },
  bouton: (actif, vide, verrouille) => ({
    minWidth: 32,
    minHeight: 32,
    padding: "4px 10px",
    border: "1px solid #5a5a50",
    background: actif ? "#c9a35b" : "transparent",
    color: actif ? "#151a16" : (vide || verrouille) ? "#6a6a60" : "#f4f1ea",
    cursor: verrouille ? "not-allowed" : "pointer",
    fontFamily: "inherit",
  }),
};

export default function Musee({ salleDeDepart = "salle-1" }) {
  const [salleId, setSalleId] = useState(salleDeDepart);
  const [salle1Terminee, setSalle1Terminee] = useState(salleDeDepart !== "salle-1");
  const [salle3Terminee, setSalle3Terminee] = useState(false);

  function allerA(id) {
    setSalleId(id);
  }

  return (
    <>
      <nav style={styles.plan} aria-label="Plan du musée">
        {toutesLesEpoques().map((epoque) => {
          const salles = sallesDeEpoque(epoque.id);
          if (salles.length === 0) return null;
          return (
            <span key={epoque.id} style={{ display: "contents" }}>
              <span style={styles.epoque}>{epoque.nom}</span>
              {salles.map((s) => {
                const vide = s.id !== "salle-1" && s.id !== "salle-3" && oeuvresDeSalle(s.id).length === 0;
                const verrouille = s.id !== "salle-1" && !salle1Terminee;
                return (
                  <button
                    key={s.id}
                    style={styles.bouton(s.id === salleId, vide, verrouille)}
                    onClick={() => { if (!verrouille) allerA(s.id); }}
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

      {salleId === "salle-1" ? (
        <div style={{ position: "relative" }}>
          <Salle1 onComplete={() => setSalle1Terminee(true)} />
          {salle1Terminee && (
            <button
              onClick={() => allerA("salle-2")}
              aria-label="Passer à la salle 2"
              style={{
                position: "absolute",
                bottom: 40,
                right: 40,
                zIndex: 60,
                padding: "12px 28px",
                background: "linear-gradient(to bottom, #ecd28a, #b98a24)",
                border: "1px solid #7a5a10",
                borderRadius: 2,
                font: "700 15px/1 Georgia, serif",
                color: "#2a1c00",
                letterSpacing: "0.5px",
                boxShadow: "0 2px 12px rgba(0,0,0,0.5)",
                cursor: "pointer",
              }}
            >
              Salle 2 →
            </button>
          )}
        </div>
      ) : salleId === "salle-3" ? (
        <div style={{ position: "relative" }}>
          <Salle3 onComplete={() => setSalle3Terminee(true)} />
          {salle3Terminee && (
            <button
              onClick={() => allerA("salle-4")}
              aria-label="Passer à la salle 4"
              style={{
                position: "absolute",
                bottom: 40,
                right: 40,
                zIndex: 60,
                padding: "12px 28px",
                background: "linear-gradient(to bottom, #ecd28a, #b98a24)",
                border: "1px solid #7a5a10",
                borderRadius: 2,
                font: "700 15px/1 Georgia, serif",
                color: "#2a1c00",
                letterSpacing: "0.5px",
                boxShadow: "0 2px 12px rgba(0,0,0,0.5)",
                cursor: "pointer",
              }}
            >
              Salle 4 →
            </button>
          )}
        </div>
      ) : (
        <Salle key={salleId} id={salleId} />
      )}
    </>
  );
}
