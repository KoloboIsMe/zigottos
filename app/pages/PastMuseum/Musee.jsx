// <Musee /> : point d'entrée. Un plan en haut pour passer d'une salle à
// l'autre, généré à partir des données (époques et salles), et deux façons
// de visiter : salle par salle, ou en marchant dans le musée (vue 3D).
// Plus tard, chaque salle pourra avoir sa propre adresse avec react-router :
//   <Route path="/salle/:id" element={<Salle id={...} />} />
import { useState } from "react";
import { toutesLesEpoques, sallesDeEpoque, oeuvresDeSalle } from "./catalogue.js";
import Salle from "./composants/Salle.jsx";
import Visite from "./composants/visite/Visite.jsx";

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
  bouton: (actif, vide) => ({
    minWidth: 32,
    minHeight: 32,
    padding: "4px 10px",
    border: "1px solid #5a5a50",
    background: actif ? "#c9a35b" : "transparent",
    color: actif ? "#151a16" : vide ? "#6a6a60" : "#f4f1ea",
    cursor: "pointer",
    fontFamily: "inherit",
  }),
  mode: {
    marginLeft: 10,
    minHeight: 32,
    padding: "4px 12px",
    border: "1px solid #c9a35b",
    background: "transparent",
    color: "#f4f1ea",
    cursor: "pointer",
    fontFamily: "inherit",
  },
  cadreVisite: { display: "flex", flexDirection: "column", height: "100dvh" },
};

export default function Musee({ salleDeDepart = "salle-2" }) {
  const [salleId, setSalleId] = useState(salleDeDepart);
  const [enVisite, setEnVisite] = useState(true);
  // Demande de déplacement dans la visite 3D (un nouvel objet à chaque clic)
  const [allerA, setAllerA] = useState(null);

  const choisirSalle = (id) => {
    setSalleId(id);
    if (enVisite) setAllerA({ id });
  };

  return (
    <div style={enVisite ? styles.cadreVisite : undefined}>
      <nav style={styles.plan} aria-label="Plan du musée">
        {toutesLesEpoques().map((epoque) => {
          const salles = sallesDeEpoque(epoque.id);
          if (salles.length === 0) return null;
          return (
            <span key={epoque.id} style={{ display: "contents" }}>
              <span style={styles.epoque}>{epoque.nom}</span>
              {salles.map((s) => {
                const vide = oeuvresDeSalle(s.id).length === 0;
                return (
                  <button
                    key={s.id}
                    style={styles.bouton(s.id === salleId, vide)}
                    onClick={() => choisirSalle(s.id)}
                    aria-current={s.id === salleId}
                    title={vide ? `${s.titre} (en préparation)` : s.titre}
                  >
                    {s.numero}
                  </button>
                );
              })}
            </span>
          );
        })}
        <button style={styles.mode} onClick={() => setEnVisite((v) => !v)} aria-pressed={enVisite}>
          {enVisite ? "Salle par salle" : "Visite 3D"}
        </button>
      </nav>
      {enVisite ? (
        <Visite allerA={allerA} onSalle={setSalleId} />
      ) : (
        // key : changer de salle repart de la première œuvre
        <Salle key={salleId} id={salleId} />
      )}
    </div>
  );
}
