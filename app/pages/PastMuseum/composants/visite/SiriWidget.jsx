// <SiriWidget /> : démonstrateur Siri intégré au cartel, dans le style du musée.
import { useState, useEffect, useRef } from "react";

function getHeure() {
  return new Date().toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });
}

export default function SiriWidget() {
  const [phase, setPhase] = useState("idle"); // idle | listening | answered
  const [heure, setHeure] = useState("");
  const timerRef = useRef(null);

  useEffect(() => () => clearTimeout(timerRef.current), []);

  function demander() {
    if (phase !== "idle") return;
    setPhase("listening");
    timerRef.current = setTimeout(() => {
      setHeure(getHeure());
      setPhase("answered");
    }, 1600);
  }

  function reset() {
    setPhase("idle");
    setHeure("");
  }

  return (
    <aside className="siri-cartel" aria-label="Démonstration Siri">
      <p className="siri-cartel-titre">✦ Essayez Siri</p>

      <div className="siri-ecran">
        {phase === "idle" && (
          <span className="siri-invite">« Que puis-je faire pour vous ? »</span>
        )}
        {phase === "listening" && (
          <span className="siri-ecoute">
            <span className="siri-onde" /><span className="siri-onde" /><span className="siri-onde" />
            Écoute en cours…
          </span>
        )}
        {phase === "answered" && (
          <span className="siri-reponse">Il est <strong>{heure}</strong></span>
        )}
      </div>

      {phase !== "answered" ? (
        <button
          type="button"
          className="siri-btn"
          onClick={demander}
          disabled={phase === "listening"}
        >
          {phase === "idle" ? "Quelle heure est-il ?" : "…"}
        </button>
      ) : (
        <button type="button" className="siri-btn siri-btn--reset" onClick={reset}>
          Recommencer
        </button>
      )}
    </aside>
  );
}
