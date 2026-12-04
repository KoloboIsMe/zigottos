import { useEffect, useRef, useState } from "react";
import { sections } from "./data";
import { Plan } from "./Chapitre";
import "./frise.css";

const themes = [...new Set(sections.map((s) => s.theme))];

export default function Page() {
  const [actif, setActif] = useState(0);
  const plans = useRef<(HTMLElement | null)[]>([]);
  const racine = useRef<HTMLElement>(null);
  const reperes = useRef<(HTMLDivElement | null)[]>([]);

  const aller = (i: number) => reperes.current[i]?.scrollIntoView({ behavior: "smooth" });

  useEffect(() => {
    // Défilement natif conservé (molette, tactile, clavier), seule la barre est masquée.
    document.documentElement.classList.add("sans-barre");
    let id = 0;
    const maj = () => {
      id = 0;
      const pas = reperes.current[0]?.offsetHeight || window.innerHeight;
      const pos = -(reperes.current[0]?.parentElement?.getBoundingClientRect().top ?? 0) / pas;
      plans.current.forEach((el, i) => {
        if (!el) return;
        // t < 0 : le plan arrive ; t > 0 : il s'en va
        const t = Math.max(-1, Math.min(1, pos - i));
        el.style.setProperty("--in", String(Math.max(0, -t)));
        el.style.setProperty("--out", String(Math.max(0, t)));
        el.style.setProperty("--vu", String(Math.max(0, 1 - Math.abs(t) * 1.6)));
      });
      racine.current?.style.setProperty("--total", String(Math.max(0, Math.min(1, pos / (sections.length - 1)))));
      setActif(Math.max(0, Math.min(sections.length - 1, Math.round(pos))));
    };
    const demander = () => { id ||= requestAnimationFrame(maj); };
    maj();
    addEventListener("scroll", demander, { passive: true });
    addEventListener("resize", demander);
    return () => {
      removeEventListener("scroll", demander);
      removeEventListener("resize", demander);
      cancelAnimationFrame(id);
      document.documentElement.classList.remove("sans-barre");
    };
  }, []);

  const courant = sections[actif];

  return (
    <main className="frise" ref={racine} data-genre={courant.genre}>
      <div className="scene">
        <div className="fond" aria-hidden="true">
          <i className="halo a" /><i className="halo b" /><i className="halo c" />
          <i className="boule" />
          <i className="grille" />
        </div>

        {sections.map((s, i) => (
          <section
            key={s.id}
            ref={(el) => { plans.current[i] = el; }}
            className={`plan ${s.genre} entree-${s.entree} ${i === actif ? "actif" : ""}`}
            inert={i !== actif}
          >
            <Plan s={s} actif={i === actif} />
          </section>
        ))}

        <nav className="dock verre" aria-label="Chapitres">
          {themes.map((t) => (
            <button
              key={t}
              className={courant.theme === t ? "on" : ""}
              onClick={() => aller(sections.findIndex((s) => s.theme === t))}
            >
              {t}
            </button>
          ))}
          <i className="progression" />
        </nav>
      </div>

      {/* Repères invisibles : un écran de défilement par plan */}
      <div className="reperes" aria-hidden="true">
        {sections.map((s, i) => (
          <div key={s.id} ref={(el) => { reperes.current[i] = el; }} />
        ))}
      </div>
    </main>
  );
}
