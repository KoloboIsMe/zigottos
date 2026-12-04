// <Visite3D /> : le moteur des visites à la première personne, partagé par le
// musée du Passé (Visite.jsx) et le Présent (pages/Present/). On y marche, on
// regarde autour de soi, on vise ce qui est devant soi et on agit avec E.
// Octet, la mascotte, flotte à côté du visiteur et le suit partout.
//
// Commandes :
//   ordinateur : clic pour prendre la souris, ZQSD / WASD ou flèches pour marcher,
//                souris pour regarder, Maj pour presser le pas, E pour agir,
//                chiffres pour aller directement à une zone numérotée,
//                V pour cacher ou rappeler Octet, M pour couper ou remettre la musique,
//                Échap pour libérer la souris
//   téléphone  : manette en bas à gauche pour marcher, glisser pour regarder
//
// Tout est en CSS 3D (aucune bibliothèque) : la scène est construite une fois
// par React, puis seule la transformation de la caméra change à chaque image.
//
// Le monde est décrit par un « plan » :
//   pieces   : les zones traversées, de l'entrée vers le fond (z0 > z1), avec
//              éventuellement numero (touches chiffres, mini-plan) et titre
//   cibles   : ce qu'on peut viser : { type, x, z, libelle, portee?, angle? } ;
//              type "porte" (vers), "experience" (id), ou tout autre type que
//              la prop « loupe » sait ouvrir
//   libre(x, z), pieceEn(z), longueur, largeur, OEIL (hauteur des yeux)
//   visibles(camera, demiChamp) (facultatif) : un booléen par zone, faux si la
//              zone ne peut pas être vue d'ici ; elle n'est alors pas dessinée
//   depart(piece) : { x, z, yaw } quand on se téléporte dans une zone
import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router";
import "../../styles/visite.css";
import Mascotte from "./Mascotte.jsx";
import { MenuPause } from "../../../../components/menu-pause/MenuPause";
import { creerMusique } from "./musique.js";

const VITESSE = 330; // cm par seconde
const VITESSE_RAPIDE = 600;
const SENSIBILITE_SOURIS = 0.14;
const SENSIBILITE_DOIGT = 0.28;
const PORTEE = 600; // distance max pour viser une cible
const ANGLE_VISEE = 28; // degrés
const TOUCHES_MOUVEMENT = new Set([
  "KeyW", "KeyA", "KeyS", "KeyD", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "ShiftLeft", "ShiftRight",
]);

// Octet flotte devant le visiteur, sur la droite (hors du centre de l'écran),
// et le suit en douceur
const OCTET = {
  avant: 150, // cm devant le visiteur
  cote: 125, // cm sur le côté (à droite ; plus près, puis à gauche si un mur gêne)
  vol: 125, // cm entre le sol et le bas de l'écran
  taille: 0.75, // l'écran d'Octet mesure 64 cm de large, on le réduit
  souplesse: 2.8, // plus c'est grand, plus il rattrape vite sa place
  virage: 360, // degrés par seconde
};

const ECHELLE_PLAN = 0.03; // mini-plan : 1 cm → 0,03 px

// Props :
//   plan                   le monde (voir plus haut)
//   rendrePiece(p, i, actif, ici)  le décor d'une zone (actif : le visiteur y est ;
//                          ici : l'indice de la zone où il se trouve)
//   decor                  éléments du monde dessinés hors des zones
//   aChaqueImage(camera, plan)  appelé à chaque image (décor qui suit le visiteur)
//   loupe(cible)           { label, style, className, contenu } pour voir une cible
//                          de près, ou null si elle ne s'ouvre pas
//   visee(cible)           le texte affiché quand on vise la cible
//   action(cible)          le libellé du bouton (« voir de près », « y aller »…)
//   bandeau(piece)         le titre affiché en haut en entrant dans une zone
//   surcouche({ pieceIdx, teleporter })  interface en plus (navigation…)
//   miniplan               afficher le mini-plan cliquable (par défaut : oui)
//   partition, cleSon      la musique de fond, et où mémoriser son réglage
//   menu                   { theme, section, titre, enPlus } : le menu commun aux trois
//                          époques (au début, et à chaque Échap) ; voir MenuPause.tsx
//   className, label       classe CSS en plus, nom de la scène pour les lecteurs d'écran
//   allerA                 { id } : se téléporter dans la zone id (nouvel objet à chaque fois)
//   onSalle(id), onExperience(id)
export default function Visite3D({
  plan: PLAN,
  rendrePiece,
  decor,
  aChaqueImage,
  loupe = () => null,
  visee = (ci) => <p className="v-visee-nom">{ci.libelle}</p>,
  action = (ci) => (ci.type === "porte" || ci.type === "experience" ? "y aller" : "voir de près"),
  bandeau,
  surcouche,
  miniplan = true,
  partition,
  cleSon = "musee-son",
  menu,
  focale = 0.42, // perspective / diagonale de l'écran : plus c'est petit, plus on voit large
  className = "",
  label = "Visite en vue à la première personne, avec Octet, la mascotte",
  allerA,
  onSalle,
  onExperience,
}) {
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
  const camera = useRef(null);
  if (!camera.current) camera.current = { pitch: 0, ...PLAN.depart(PLAN.pieces[0], true) };
  const touches = useRef(new Set());
  const manette = useRef({ x: 0, y: 0 });
  const perspective = useRef(800);
  const cibleRef = useRef(-1);
  const pieceRef = useRef(0);
  const ouverteRef = useRef(null);
  const glisse = useRef(null);
  const calques = useRef([]);
  const demiChamp = useRef(60); // degrés, demi-diagonale de l'écran

  const [verrou, setVerrou] = useState(false);
  const [commence, setCommence] = useState(false);
  // Le menu : ouvert au début, et à chaque Échap (comme dans le Futur)
  const [menuOuvert, setMenuOuvert] = useState(true);
  const menuOuvertRef = useRef(true);
  menuOuvertRef.current = menuOuvert;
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
        `translate3d(${-c.x}px, ${PLAN.OEIL}px, ${-c.z}px)`;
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
      const px = (c.x + PLAN.largeur / 2) * ECHELLE_PLAN;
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
    // Toujours à environ 40° du regard : il reste sur le bord de l'écran
    const places = [
      [OCTET.avant, OCTET.cote],
      [OCTET.avant * 0.6, OCTET.cote * 0.6],
      [OCTET.avant, -OCTET.cote],
      [OCTET.avant * 0.6, -OCTET.cote * 0.6],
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
    Object.assign(camera.current, { yaw: 0, pitch: 0, ...PLAN.depart(p) });
    octet.current.pret = false;
    appliquer();
  };

  // - Musique : elle ne peut démarrer qu'après un geste du visiteur -
  useEffect(() => {
    musique.current = creerMusique(partition);
    const choix = window.localStorage?.getItem(cleSon) !== "non";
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
    window.localStorage?.setItem(cleSon, actif ? "oui" : "non");
    if (actif) musique.current?.demarrer();
    else musique.current?.arreter();
  };
  const basculerSonRef = useRef(basculerSon);
  basculerSonRef.current = basculerSon;

  // Champ de vision : avec la focale par défaut, la diagonale de l'écran couvre environ 100°
  useEffect(() => {
    const scene = sceneRef.current;
    const ajuster = () => {
      const { width, height } = scene.getBoundingClientRect();
      perspective.current = Math.round(Math.hypot(width, height) * focale);
      demiChamp.current = (Math.atan(Math.hypot(width, height) / 2 / perspective.current) * 180) / Math.PI;
      scene.style.perspective = `${perspective.current}px`;
      appliquer();
    };
    ajuster();
    const obs = new ResizeObserver(ajuster);
    obs.observe(scene);
    setTactile(window.matchMedia("(pointer: coarse)").matches);
    return () => obs.disconnect();
  }, []);

  // Aller à une zone demandée de l'extérieur (le plan en haut de la page…)
  useEffect(() => {
    if (!allerA) return;
    const i = PLAN.pieces.findIndex((p) => p.id === allerA.id);
    if (i >= 0) teleporter(i);
  }, [allerA]);

  // Prévenir le parent quand on change de salle
  useEffect(() => {
    const id = PLAN.pieces[pieceIdx]?.id;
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
        if (k.has("KeyW") || k.has("ArrowUp")) av += 1;
        if (k.has("KeyS") || k.has("ArrowDown")) av -= 1;
        // Les flèches font comme Z Q S D (comme dans le Futur) : la souris tourne
        if (k.has("KeyA") || k.has("ArrowLeft")) lat -= 1;
        if (k.has("KeyD") || k.has("ArrowRight")) lat += 1;
        av -= manette.current.y;
        lat += manette.current.x;
        const n = Math.hypot(av, lat);
        if (n > 1) {
          av /= n;
          lat /= n;
        }
        const vite = k.has("ShiftLeft") || k.has("ShiftRight");
        const v = (vite ? VITESSE_RAPIDE : VITESSE) * dt;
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
      aChaqueImageRef.current?.(c, PLAN);
      cacherInvisibles(c);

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
      let dMin = Infinity;
      PLAN.cibles.forEach((ci, i) => {
        const vx = ci.x - c.x;
        const vz = ci.z - c.z;
        const d = Math.hypot(vx, vz);
        if (d > Math.min(dMin, ci.portee ?? PORTEE) || d < 1) return;
        const cos = (vx * fx + vz * fz) / d;
        if (cos < Math.cos(((ci.angle ?? ANGLE_VISEE) * Math.PI) / 180)) return;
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

  // - Ne pas dessiner les zones qu'on ne peut pas voir -
  // Basculé directement dans le DOM, sans passer par React. Plus on regarde vers
  // le haut ou le bas, plus le champ s'élargit vu de dessus ; on garde une marge.
  const cacherInvisibles = (c) => {
    if (!PLAN.visibles) return;
    const pente = Math.cos((Math.min(50, Math.abs(c.pitch)) * Math.PI) / 180);
    const champ = (Math.atan(Math.tan((demiChamp.current * Math.PI) / 180) / pente) * 180) / Math.PI + 10;
    const vus = PLAN.visibles(c, champ);
    calques.current.forEach((el, i) => {
      if (!el) return;
      const cache = !vus[i];
      if (cache !== (el.dataset.cache === "")) {
        if (cache) el.dataset.cache = "";
        else delete el.dataset.cache;
      }
    });
  };

  // - Actions -
  // On libère soi-même la souris (œuvre ouverte, porte, salle interactive) :
  // ce n'est pas une pause, le menu ne doit pas s'ouvrir
  const sortieVoulue = useRef(false);
  const libererSouris = () => {
    if (document.pointerLockElement) sortieVoulue.current = true;
    document.exitPointerLock?.();
  };
  const agir = () => {
    const ci = PLAN.cibles[cibleRef.current];
    if (!ci) return;
    if (ci.type === "porte") {
      libererSouris();
      navigate(ci.vers);
    } else if (ci.type === "experience") {
      touches.current.clear();
      libererSouris();
      onExperienceRef.current?.(ci.id);
    } else if (loupeRef.current(ci)) {
      touches.current.clear();
      libererSouris();
      setOuverte(ci);
    }
  };
  const agirRef = useRef(agir);
  const onExperienceRef = useRef(onExperience);
  onExperienceRef.current = onExperience;
  const loupeRef = useRef(loupe);
  loupeRef.current = loupe;
  const aChaqueImageRef = useRef(aChaqueImage);
  aChaqueImageRef.current = aChaqueImage;
  agirRef.current = agir;

  // - Clavier -
  useEffect(() => {
    const surBouton = (e) => e.target instanceof HTMLElement && e.target.closest("button, a, input, textarea");
    const bas = (e) => {
      if (ouverteRef.current) {
        if (e.key === "Escape") setOuverte(null);
        return;
      }
      if (e.key === "Escape") {
        touches.current.clear();
        setMenuOuvert(true);
        return;
      }
      // Menu ouvert : la visite est en pause
      if (menuOuvertRef.current) return;
      if (e.altKey || e.ctrlKey || e.metaKey) return;
      // M et V suivent la lettre tapée (AZERTY comme QWERTY), comme dans le Futur
      const lettre = e.key.length === 1 ? e.key.toLowerCase() : "";
      if (lettre === "m") {
        basculerSonRef.current();
        return;
      }
      if (sonRef.current) musique.current?.demarrer();
      if (TOUCHES_MOUVEMENT.has(e.code)) {
        e.preventDefault();
        touches.current.add(e.code);
        setCommence(true);
      } else if (e.code === "KeyE" || (e.key === "Enter" && !surBouton(e))) {
        e.preventDefault();
        agirRef.current();
      } else if (lettre === "v") {
        octet.current.visible = !octet.current.visible;
        octet.current.pret = false;
        appliquer();
      } else if (/^Digit[0-9]$/.test(e.code)) {
        const n = Number(e.code.slice(5));
        const i = n === 0 ? 0 : PLAN.pieces.findIndex((p) => p.numero === n);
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
      if (!pris) {
        touches.current.clear();
        // Échap en souris verrouillée : le navigateur libère la souris sans
        // nous passer la touche ; c'est donc ici qu'on ouvre le menu
        if (!sortieVoulue.current) setMenuOuvert(true);
        sortieVoulue.current = false;
      }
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
    // Souris verrouillée : un clic agit, comme E (même chose dans le Futur)
    if (document.pointerLockElement === sceneRef.current && e.button === 0) {
      agirRef.current();
      return;
    }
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
    try {
      sceneRef.current.setPointerCapture?.(e.pointerId);
    } catch {
      // Souris déjà verrouillée : la capture est inutile
    }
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

  const lo = ouverte && loupe(ouverte);
  const titreBandeau = piece && bandeau?.(piece);

  // Le menu : cliquer reprend la visite (et verrouille la souris)
  const reprendre = () => {
    setMenuOuvert(false);
    setCommence(true);
    lancerMusique();
    try {
      const r = sceneRef.current?.requestPointerLock?.();
      r?.catch?.(() => {});
    } catch {
      // Sans verrouillage, on regarde en faisant glisser
    }
  };

  return (
    <div className={`visite ${className}`}>
      <div
        ref={sceneRef}
        className={`visite-scene${verrou ? " verrou" : ""}`}
        role="application"
        aria-label={label}
        onPointerDown={appui}
        onPointerMove={mouvement}
        onPointerUp={relache}
        onPointerCancel={relache}
      >
        <div ref={mondeRef} className="v-monde">
          {PLAN.pieces.map((p, i) => (
            <div
              key={p.id}
              ref={(el) => (calques.current[i] = el)}
              className="v-calque"
              data-loin={Math.abs(i - pieceIdx) > 3 || undefined}
            >
              {rendrePiece(p, i, i === pieceIdx, pieceIdx)}
            </div>
          ))}
          {decor}
          <Mascotte ref={avatarRef} />
        </div>
      </div>

      {/* - Interface par-dessus la scène - */}
      {titreBandeau && (
        <header key={piece.id} className="v-bandeau" aria-live="polite">
          {titreBandeau}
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

      {miniplan && (
        <svg
          className="v-miniplan"
          width={PLAN.largeur * ECHELLE_PLAN + 26}
          height={PLAN.longueur * ECHELLE_PLAN + 2}
          aria-label="Plan : cliquer sur une zone pour s'y rendre"
        >
          {PLAN.pieces.map((p, i) => (
            <g key={p.id} className={i === pieceIdx ? "actif" : ""} onClick={() => teleporter(i)}>
              <title>{p.titre}</title>
              <rect
                x={1}
                y={(PLAN.longueur + p.z1) * ECHELLE_PLAN + 1}
                width={PLAN.largeur * ECHELLE_PLAN}
                height={(p.z0 - p.z1) * ECHELLE_PLAN - 2}
                className={p.vide ? "vide" : ""}
              />
              <text x={PLAN.largeur * ECHELLE_PLAN + 8} y={(PLAN.longueur + (p.z0 + p.z1) / 2) * ECHELLE_PLAN + 4}>
                {p.numero ?? "H"}
              </text>
            </g>
          ))}
          <g ref={pointRef}>
            <path d="M0 -5 L3.5 3.5 L0 2 L-3.5 3.5 Z" className="v-miniplan-moi" />
          </g>
        </svg>
      )}

      {surcouche?.({ pieceIdx, teleporter })}

      {ci && !ouverte && (
        <div className="v-visee">
          {visee(ci)}
          <button type="button" onClick={agir}>
            {tactile ? "Toucher ici" : "E"} · {action(ci)}
          </button>
        </div>
      )}

      {menuOuvert && !tactile && !ouverte && (
        <MenuPause
          theme={menu?.theme ?? "passe"}
          section={menu?.section ?? ""}
          titre={menu?.titre ?? "Le musée"}
          enPause={commence}
          onReprendre={reprendre}
          musique={{ active: son, basculer: basculerSon }}
          enPlus={menu?.enPlus}
        />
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

      {/* - Voir une cible de près - */}
      {lo && (
        <div
          className={`v-loupe ${lo.className ?? ""}`}
          role="dialog"
          aria-modal="true"
          aria-label={lo.label}
          style={lo.style}
          onClick={(e) => e.target === e.currentTarget && setOuverte(null)}
        >
          {lo.contenu}
          <button type="button" className="v-loupe-fermer" onClick={() => setOuverte(null)} autoFocus>
            Retour à la visite
          </button>
        </div>
      )}
    </div>
  );
}
