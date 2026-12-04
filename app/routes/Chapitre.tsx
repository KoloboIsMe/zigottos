// Le contenu d'un chapitre du Présent : son compteur animé et sa mise en page.
// Partagé par la frise (present-frise.tsx) et la visite 3D (pages/Present/).
import { useEffect, useState, type CSSProperties } from "react";
import type { Section } from "./data";
import { Viz } from "./Viz";

export function Compteur({ chiffre, actif }: { chiffre: NonNullable<Section["chiffre"]>; actif: boolean }) {
  const [v, setV] = useState(0);

  useEffect(() => {
    if (!actif) {
      setV(0);
      return;
    }
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return setV(chiffre.valeur);
    let id = 0;
    const debut = performance.now();
    const tic = (t: number) => {
      const k = Math.min(1, Math.max(0, (t - debut) / 1400));
      setV(chiffre.valeur * (1 - (1 - k) ** 4));
      if (k < 1) id = requestAnimationFrame(tic);
    };
    id = requestAnimationFrame(tic);
    return () => cancelAnimationFrame(id);
  }, [actif, chiffre.valeur]);

  const d = chiffre.decimales ?? 0;
  return (
    <div className="chiffre">
      <strong>
        {chiffre.prefixe}
        {v.toLocaleString("fr-FR", { minimumFractionDigits: d, maximumFractionDigits: d })}
        {chiffre.suffixe}
      </strong>
      <p>{chiffre.legende}</p>
    </div>
  );
}

export function Plan({ s, actif }: { s: Section; actif: boolean }) {
  const Titre = s.genre === "intro" ? "h1" : "h2";
  return (
    <div className={`contenu ${s.viz && s.genre === "chapitre" ? "duo" : ""}`}>
      <header>
        {s.annee && <span className="pastille verre">{s.annee}</span>}
        <Titre>{s.titre}</Titre>
        {s.resume && <p className="resume">{s.resume}</p>}
        {s.chiffre && <Compteur chiffre={s.chiffre} actif={actif} />}
        {s.pistes && (
          <ul className="pistes">
            {s.pistes.map((p, i) => (
              <li className="verre" key={p} style={{ "--i": i } as CSSProperties}>{p}</li>
            ))}
          </ul>
        )}
        {s.genre === "intro" && <span className="invite verre">Faites défiler ↓</span>}
      </header>
      {s.viz && <Viz data={s.viz} />}
      {s.source && (
        <small className="source">
          Source :{" "}
          {s.source.url ? <a href={s.source.url} target="_blank" rel="noreferrer">{s.source.nom}</a> : s.source.nom}
        </small>
      )}
    </div>
  );
}
