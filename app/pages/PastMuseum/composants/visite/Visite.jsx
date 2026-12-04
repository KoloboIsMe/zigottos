// <Visite /> : le musée en vue à la première personne. On marche d'une salle
// à l'autre, on s'approche des œuvres, on lit leur cartel.
//
// Commandes :
//   ordinateur : clic pour prendre la souris, ZQSD / WASD ou flèches pour marcher,
//                souris pour regarder, Maj pour presser le pas, E pour voir de près,
//                1 à 6 pour aller directement à une salle, V pour cacher ou rappeler Octet,
//                M pour couper ou remettre la musique,
//                Échap pour libérer la souris
//   téléphone  : manette en bas à gauche pour marcher, glisser pour regarder
//
// Octet, la mascotte du musée, flotte à côté du visiteur et le suit d'une
// salle à l'autre en le regardant ; V le cache ou le fait revenir.
//
// Tout est en CSS 3D (aucune bibliothèque) : la scène est construite une fois
// par React, puis seule la transformation de la caméra change à chaque image.
import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router";
import "../../styles/musee.css";
import "../../styles/visite.css";
import { sallesDeEpoque, oeuvresDeSalle, toutesLesSalles } from "../../catalogue.js";
import Oeuvre from "../Oeuvre.jsx";
import Cartel from "../Cartel.jsx";
import Piece from "./Piece.jsx";
import Mascotte from "./Mascotte.jsx";
import SiriWidget from "./SiriWidget.jsx";
import { creerMusique } from "./musique.js";
import { SALLES_INTERACTIVES } from "../../donnees/salles-interactives.js";
import { construirePlan, DIM } from "./plan3d.js";

const SALLES = sallesDeEpoque("passe");
const PLAN = construirePlan(SALLES, oeuvresDeSalle, SALLES_INTERACTIVES);
const PATINES = [...new Set(toutesLesSalles().map((s) => s.patine))];

const VITESSE = 330; // cm par seconde
const VITESSE_RAPIDE = 600;
const ROTATION_CLAVIER = 110; // degrés par seconde
const SENSIBILITE_SOURIS = 0.14;
const SENSIBILITE_DOIGT = 0.28;
const PORTEE = 600; // distance max pour viser une œuvre (le milieu de la salle est à 4,5 m des murs)
const ANGLE_VISEE = 42; // degrés
const DEPART = { x: 0, z: -150, yaw: 0, pitch: 0 };
const TOUCHES_MOUVEMENT = new Set([
  "KeyW", "KeyA", "KeyS", "KeyD", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "ShiftLeft", "ShiftRight",
]);

// Octet flotte devant le visiteur, sur le côté, et le suit en douceur
const OCTET = {
  avant: 165, // cm devant le visiteur
  cote: 85, // cm sur le côté (à droite, ou à gauche si un mur gêne)
  vol: 125, // cm entre le sol et le bas de l'écran
  taille: 0.75, // l'écran d'Octet mesure 64 cm de large, on le réduit
  souplesse: 2.8, // plus c'est grand, plus il rattrape vite sa place
  virage: 360, // degrés par seconde
};

const ECHELLE_PLAN = 0.03; // mini-plan : 1 cm → 0,03 px

// onExperience(id) : le visiteur veut entrer dans une salle interactive
export default function Visite({ allerA, onSalle, onExperience }) {
  const navigate = useNavigate();
  const sceneRef = useRef(null);
  const mondeRef = useRef(null);
  const avatarRef = useRef(null);
  const octet = useRef({ x: 0, z: 0, cap: 180, pret: false, visible: true });
  const marche = useRef(null);
  const musique = useRef(null);
  const sonRef = useRef(true);
  const [son, setSon] = useState(true);
  const pointRef = useRef(null);
  const manetteRef = useRef(null);
  const camera = useRef({ ...DEPART });
  const touches = useRef(new Set());
  const manette = useRef({ x: 0, y: 0 });
  const perspective = useRef(800);
  const cibleRef = useRef(-1);
  const pieceRef = useRef(0);
  const ouverteRef = useRef(null);
  const glisse = useRef(null);

  const [verrou, setVerrou] = useState(false);
  const [commence, setCommence] = useState(false);
  const [tactile, setTactile] = useState(false);
  const [cible, setCible] = useState(-1);
  const [pieceIdx, setPieceIdx] = useState(0);
  const [ouverte, setOuverte] = useState(null);
  ouverteRef.current = ouverte;

  // - Caméra -
  const appliquer = () => {
    const c = camera.current;
    if (mondeRef.current) {
      mondeRef.current.style.transform =
        `translateZ(${perspective.current}px) rotateX(${c.pitch}deg) rotateY(${c.yaw}deg) ` +
        `translate3d(${-c.x}px, ${DIM.OEIL}px, ${-c.z}px)`;
    }
    const o = octet.current;
    if (avatarRef.current) {
      const t = OCTET.taille;
      avatarRef.current.style.transform =
        `translate3d(${o.x}px, ${-OCTET.vol}px, ${o.z}px) rotateY(${-o.cap}deg) scale3d(${t}, ${t}, ${t})`;
      avatarRef.current.style.visibility = o.visible && o.pret ? "" : "hidden";
      avatarRef.current.style.setProperty("--sol", `${OCTET.vol / t}px`);
    }
    if (pointRef.current) {
      const px = (c.x + DIM.L / 2) * ECHELLE_PLAN;
      const py = (PLAN.longueur + c.z) * ECHELLE_PLAN;
      pointRef.current.setAttribute("transform", `translate(${px} ${py}) rotate(${c.yaw})`);
    }
  };

  // Octet rejoint sa place, à côté et devant le visiteur, et le regarde
  const deplacerOctet = (dt) => {
    const c = camera.current;
    const o = octet.current;
    const a = (c.yaw * Math.PI) / 180;
    const [fx, fz, rx, rz] = [Math.sin(a), -Math.cos(a), Math.cos(a), Math.sin(a)];
    const places = [
      [OCTET.avant, OCTET.cote],
      [OCTET.avant, -OCTET.cote],
      [OCTET.avant * 0.7, 0],
    ];
    let tx = c.x + fx * 60;
    let tz = c.z + fz * 60;
    for (const [av, co] of places) {
      const x = c.x + fx * av + rx * co;
      const z = c.z + fz * av + rz * co;
      if (PLAN.libre(x, z)) {
        tx = x;
        tz = z;
        break;
      }
    }
    if (!o.pret) {
      Object.assign(o, { x: tx, z: tz, pret: true });
    }
    const k = 1 - Math.exp(-dt * OCTET.souplesse);
    const avant = [o.x, o.z];
    o.x += (tx - o.x) * k;
    o.z += (tz - o.z) * k;
    const vitesse = Math.hypot(o.x - avant[0], o.z - avant[1]) / Math.max(dt, 0.001);

    const vise = (Math.atan2(c.x - o.x, -(c.z - o.z)) * 180) / Math.PI;
    const ecart = ((vise - o.cap + 540) % 360) - 180;
    const pas = OCTET.virage * dt;
    o.cap += Math.max(-pas, Math.min(pas, ecart));

    const etat = vitesse > 40 ? "" : null;
    if (etat !== marche.current && avatarRef.current) {
      marche.current = etat;
      if (etat === null) avatarRef.current.removeAttribute("data-marche");
      else avatarRef.current.setAttribute("data-marche", etat);
    }
  };

  const teleporter = (index) => {
    const p = PLAN.pieces[index];
    if (!p) return;
    Object.assign(camera.current, { x: 0, z: p.z0 - DIM.EP / 2 - 50, yaw: 0, pitch: 0 });
    octet.current.pret = false;
    appliquer();
  };

  // - Musique 8 bits : elle ne peut démarrer qu'après un geste du visiteur -
  useEffect(() => {
    musique.current = creerMusique();
    const choix = window.localStorage?.getItem("musee-son") !== "non";
    sonRef.current = choix;
    setSon(choix);
    return () => musique.current?.fermer();
  }, []);
  const lancerMusique = () => {
    if (sonRef.current) musique.current?.demarrer();
  };
  const basculerSon = () => {
    const actif = !sonRef.current;
    sonRef.current = actif;
    setSon(actif);
    window.localStorage?.setItem("musee-son", actif ? "oui" : "non");
    if (actif) musique.current?.demarrer();
    else musique.current?.arreter();
  };
  const basculerSonRef = useRef(basculerSon);
  basculerSonRef.current = basculerSon;

  // Champ de vision : la diagonale de l'écran couvre environ 100°
  useEffect(() => {
    const scene = sceneRef.current;
    const ajuster = () => {
      const { width, height } = scene.getBoundingClientRect();
      perspective.current = Math.round(Math.hypot(width, height) * 0.42);
      scene.style.perspective = `${perspective.current}px`;
      appliquer();
    };
    ajuster();
    const obs = new ResizeObserver(ajuster);
    obs.observe(scene);
    setTactile(window.matchMedia("(pointer: coarse)").matches);
    return () => obs.disconnect();
  }, []);

  // Aller à une salle demandée par le plan du musée (en haut de la page)
  useEffect(() => {
    if (!allerA) return;
    const i = PLAN.pieces.findIndex((p) => p.id === allerA.id);
    if (i >= 0) teleporter(i);
  }, [allerA]);

  // Prévenir le parent quand on change de salle
  useEffect(() => {
    const id = PLAN.pieces[pieceIdx]?.salle?.id;
    if (id) onSalle?.(id);
  }, [pieceIdx]);

  // - Boucle d'animation -
  useEffect(() => {
    let raf;
    let avant = performance.now();
    const boucle = (t) => {
      const dt = Math.min(0.05, (t - avant) / 1000);
      avant = t;
      const c = camera.current;
      const k = touches.current;

      if (!ouverteRef.current) {
        let av = 0;
        let lat = 0;
        let tour = 0;
        if (k.has("KeyW") || k.has("ArrowUp")) av += 1;
        if (k.has("KeyS") || k.has("ArrowDown")) av -= 1;
        if (k.has("KeyA")) lat -= 1;
        if (k.has("KeyD")) lat += 1;
        if (k.has("ArrowLeft")) tour -= 1;
        if (k.has("ArrowRight")) tour += 1;
        av -= manette.current.y;
        lat += manette.current.x;
        const n = Math.hypot(av, lat);
        if (n > 1) {
          av /= n;
          lat /= n;
        }
        const vite = k.has("ShiftLeft") || k.has("ShiftRight");
        const v = (vite ? VITESSE_RAPIDE : VITESSE) * dt;
        c.yaw += tour * ROTATION_CLAVIER * dt;
        const a = (c.yaw * Math.PI) / 180;
        const s = Math.sin(a);
        const co = Math.cos(a);
        const dx = (s * av + co * lat) * v;
        const dz = (-co * av + s * lat) * v;
        // Un axe après l'autre : on glisse le long des murs au lieu de s'y coller
        if (dx && PLAN.libre(c.x + dx, c.z)) c.x += dx;
        if (dz && PLAN.libre(c.x, c.z + dz)) c.z += dz;
      }
      deplacerOctet(dt);
      appliquer();

      // Salle où se trouve le visiteur
      const p = PLAN.pieceEn(c.z);
      if (p >= 0 && p !== pieceRef.current) {
        pieceRef.current = p;
        setPieceIdx(p);
      }

      // Ce que le visiteur regarde : la cible la plus proche, devant lui
      const a = (c.yaw * Math.PI) / 180;
      const fx = Math.sin(a);
      const fz = -Math.cos(a);
      let meilleure = -1;
      let dMin = PORTEE;
      PLAN.cibles.forEach((ci, i) => {
        const vx = ci.x - c.x;
        const vz = ci.z - c.z;
        const d = Math.hypot(vx, vz);
        if (d > dMin || d < 1) return;
        const cos = (vx * fx + vz * fz) / d;
        if (!ci.mur && cos < Math.cos((ANGLE_VISEE * Math.PI) / 180)) return;
        meilleure = i;
        dMin = d;
      });
      if (meilleure !== cibleRef.current) {
        cibleRef.current = meilleure;
        setCible(meilleure);
      }
      raf = requestAnimationFrame(boucle);
    };
    raf = requestAnimationFrame(boucle);
    return () => cancelAnimationFrame(raf);
  }, []);

  // - Actions -
  const agir = () => {
    const ci = PLAN.cibles[cibleRef.current];
    if (!ci) return;
    if (ci.type === "oeuvre") {
      touches.current.clear();
      document.exitPointerLock?.();
      setOuverte(ci.oeuvre);
    } else if (ci.type === "porte") {
      document.exitPointerLock?.();
      navigate(ci.vers);
    } else if (ci.type === "experience") {
      touches.current.clear();
      document.exitPointerLock?.();
      onExperienceRef.current?.(ci.id);
    }
  };
  const agirRef = useRef(agir);
  const onExperienceRef = useRef(onExperience);
  onExperienceRef.current = onExperience;
  agirRef.current = agir;

  // - Clavier -
  useEffect(() => {
    const surBouton = (e) => e.target instanceof HTMLElement && e.target.closest("button, a, input, textarea");
    const bas = (e) => {
      if (ouverteRef.current) {
        if (e.key === "Escape") setOuverte(null);
        return;
      }
      if (e.altKey || e.ctrlKey || e.metaKey) return;
      if (e.code === "KeyM") {
        basculerSonRef.current();
        return;
      }
      if (sonRef.current) musique.current?.demarrer();
      if (TOUCHES_MOUVEMENT.has(e.code)) {
        e.preventDefault();
        touches.current.add(e.code);
        setCommence(true);
      } else if (e.code === "KeyE" || ((e.key === "Enter" || e.key === " ") && !surBouton(e))) {
        e.preventDefault();
        agirRef.current();
      } else if (e.code === "KeyV") {
        octet.current.visible = !octet.current.visible;
        octet.current.pret = false;
        appliquer();
      } else if (/^Digit[0-9]$/.test(e.code)) {
        const n = Number(e.code.slice(5));
        const i = n === 0 ? 0 : PLAN.pieces.findIndex((p) => p.salle?.numero === n);
        if (i >= 0) teleporter(i);
      }
    };
    const haut = (e) => touches.current.delete(e.code);
    const vider = () => touches.current.clear();
    window.addEventListener("keydown", bas);
    window.addEventListener("keyup", haut);
    window.addEventListener("blur", vider);
    return () => {
      window.removeEventListener("keydown", bas);
      window.removeEventListener("keyup", haut);
      window.removeEventListener("blur", vider);
    };
  }, []);

  // - Souris et doigt : regarder autour de soi -
  useEffect(() => {
    const changement = () => {
      const pris = document.pointerLockElement === sceneRef.current;
      setVerrou(pris);
      if (!pris) touches.current.clear();
    };
    document.addEventListener("pointerlockchange", changement);
    return () => document.removeEventListener("pointerlockchange", changement);
  }, []);

  const tourner = (dx, dy, sensibilite) => {
    const c = camera.current;
    c.yaw += dx * sensibilite;
    c.pitch = Math.max(-55, Math.min(55, c.pitch - dy * sensibilite));
  };

  const appui = (e) => {
    setCommence(true);
    lancerMusique();
    if (e.pointerType === "mouse" && e.button === 0 && !document.pointerLockElement) {
      try {
        const r = sceneRef.current.requestPointerLock?.();
        r?.catch?.(() => {});
      } catch {
        // Sans verrouillage de la souris, on regarde en faisant glisser
      }
    }
    glisse.current = { id: e.pointerId, x: e.clientX, y: e.clientY };
    sceneRef.current.setPointerCapture?.(e.pointerId);
  };
  const mouvement = (e) => {
    if (document.pointerLockElement === sceneRef.current) {
      tourner(e.movementX, e.movementY, SENSIBILITE_SOURIS);
      return;
    }
    const g = glisse.current;
    if (!g || g.id !== e.pointerId) return;
    // On « attrape » le décor : glisser vers la droite tourne vers la gauche
    tourner(-(e.clientX - g.x), -(e.clientY - g.y), SENSIBILITE_DOIGT);
    g.x = e.clientX;
    g.y = e.clientY;
  };
  const relache = (e) => {
    if (glisse.current?.id === e.pointerId) glisse.current = null;
  };

  // - Manette tactile -
  const manetteBouge = (e) => {
    const r = manetteRef.current.getBoundingClientRect();
    const rayon = r.width / 2;
    let x = (e.clientX - r.left - rayon) / rayon;
    let y = (e.clientY - r.top - rayon) / rayon;
    const n = Math.hypot(x, y);
    if (n > 1) {
      x /= n;
      y /= n;
    }
    manette.current = { x, y };
    manetteRef.current.style.setProperty("--mx", `${x * rayon * 0.6}px`);
    manetteRef.current.style.setProperty("--my", `${y * rayon * 0.6}px`);
  };
  const manetteAppui = (e) => {
    e.stopPropagation();
    setCommence(true);
    lancerMusique();
    manetteRef.current.setPointerCapture(e.pointerId);
    manetteBouge(e);
  };
  const manetteRelache = () => {
    manette.current = { x: 0, y: 0 };
    manetteRef.current?.style.setProperty("--mx", "0px");
    manetteRef.current?.style.setProperty("--my", "0px");
  };

  const ci = PLAN.cibles[cible];
  const piece = PLAN.pieces[pieceIdx];

  return (
    <div className="visite">
      {PATINES.map((Patine, i) => (
        <Patine key={i} />
      ))}

      <div
        ref={sceneRef}
        className={`visite-scene${verrou ? " verrou" : ""}`}
        role="application"
        aria-label="Visite du musée en vue à la première personne, avec Octet, la mascotte"
        onPointerDown={appui}
        onPointerMove={mouvement}
        onPointerUp={relache}
        onPointerCancel={relache}
      >
        <div ref={mondeRef} className="v-monde">
          {PLAN.pieces.map((p, i) => (
            <div key={p.id} className="v-calque" data-loin={Math.abs(i - pieceIdx) > 3 || undefined}>
              <Piece piece={p} salles={SALLES} />
            </div>
          ))}
          <Mascotte ref={avatarRef} />
        </div>
      </div>

      {/* - Interface par-dessus la scène - */}
      {piece?.salle && (
        <header key={piece.id} className="v-bandeau" aria-live="polite">
          <p>
            Salle {piece.salle.numero} · {piece.salle.periode}
          </p>
          <h2>{piece.salle.titre}</h2>
          {piece.vide && <p className="v-bandeau-vide">En préparation</p>}
        </header>
      )}

      <button
        type="button"
        className="v-son"
        onClick={basculerSon}
        aria-pressed={son}
        title={son ? "Couper la musique (M)" : "Remettre la musique (M)"}
      >
        {son ? "♪ Musique" : "♪ Silence"}
      </button>

      <svg
        className="v-miniplan"
        width={DIM.L * ECHELLE_PLAN + 26}
        height={PLAN.longueur * ECHELLE_PLAN + 2}
        aria-label="Plan : cliquer sur une salle pour s'y rendre"
      >
        {PLAN.pieces.map((p, i) => (
          <g key={p.id} className={i === pieceIdx ? "actif" : ""} onClick={() => teleporter(i)}>
            <title>{p.salle ? `Salle ${p.salle.numero} · ${p.salle.titre}` : "Hall d'entrée"}</title>
            <rect
              x={1}
              y={(PLAN.longueur + p.z1) * ECHELLE_PLAN + 1}
              width={DIM.L * ECHELLE_PLAN}
              height={(p.z0 - p.z1) * ECHELLE_PLAN - 2}
              className={p.vide ? "vide" : ""}
            />
            <text x={DIM.L * ECHELLE_PLAN + 8} y={(PLAN.longueur + (p.z0 + p.z1) / 2) * ECHELLE_PLAN + 4}>
              {p.salle ? p.salle.numero : "H"}
            </text>
          </g>
        ))}
        <g ref={pointRef}>
          <path d="M0 -5 L3.5 3.5 L0 2 L-3.5 3.5 Z" className="v-miniplan-moi" />
        </g>
      </svg>

      {ci && !ouverte && (
        <div className="v-visee">
          {ci.type === "oeuvre" ? (
            <>
              <p className="v-visee-genre">{ci.oeuvre.presentation.genre}</p>
              <p className="v-visee-nom">
                {ci.oeuvre.nom} <span>{ci.oeuvre.date ?? ci.oeuvre.annee}</span>
              </p>
            </>
          ) : (
            <p className="v-visee-nom">{ci.libelle}</p>
          )}
          <button type="button" onClick={agir}>
            {tactile ? "Toucher ici" : "E"} · {ci.type === "oeuvre" ? "voir de près" : "y aller"}
          </button>
        </div>
      )}

      {!verrou && !tactile && !ouverte && (
        <div className={`v-aide${commence ? " discrete" : ""}`}>
          {commence ? (
            <p>Cliquer dans la scène pour reprendre la souris</p>
          ) : (
            <>
              <p className="v-aide-titre">Cliquer pour entrer dans le musée</p>
              <p>
                <kbd>Z</kbd>
                <kbd>Q</kbd>
                <kbd>S</kbd>
                <kbd>D</kbd> ou flèches pour marcher · souris pour regarder · <kbd>Maj</kbd> pour presser le pas
              </p>
              <p>
                <kbd>E</kbd> pour voir une œuvre de près · <kbd>1</kbd> à <kbd>6</kbd> pour changer de salle ·{" "}
                <kbd>V</kbd> pour cacher Octet · <kbd>M</kbd> pour la musique ·{" "}
                <kbd>Échap</kbd> pour libérer la souris
              </p>
            </>
          )}
        </div>
      )}
      {tactile && !commence && (
        <div className="v-aide v-aide-tactile">
          <p className="v-aide-titre">Glisser pour regarder, la manette pour marcher</p>
        </div>
      )}

      {tactile && (
        <div
          ref={manetteRef}
          className="v-manette"
          aria-hidden="true"
          onPointerDown={manetteAppui}
          onPointerMove={(e) => e.buttons && manetteBouge(e)}
          onPointerUp={manetteRelache}
          onPointerCancel={manetteRelache}
        >
          <span />
        </div>
      )}

      {/* - Voir une œuvre de près, avec son cartel complet - */}
      {ouverte && (
        <div
          className="v-loupe"
          role="dialog"
          aria-modal="true"
          aria-label={ouverte.nom}
          style={{
            "--cartel-fond": ouverte.salle.decor.cartelFond,
            "--cartel-texte": ouverte.salle.decor.cartelTexte,
            "--police-titre": ouverte.salle.decor.policeTitre,
          }}
          onClick={(e) => e.target === e.currentTarget && setOuverte(null)}
        >
          <figure className="v-loupe-oeuvre">
            <Oeuvre oeuvre={ouverte} />
          </figure>
          <Cartel oeuvre={ouverte} />
          {ouverte.id === "siri" && <SiriWidget />}
          <button type="button" className="v-loupe-fermer" onClick={() => setOuverte(null)}>
            Retour à la visite
          </button>
        </div>
      )}
    </div>
  );
}
