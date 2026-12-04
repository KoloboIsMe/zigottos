import { useEffect, useRef, useState, type MouseEvent } from "react";
import "./XpToIphone.css";
import type { MuseumObjectData } from "./museum";
import { XpBoot, XpWelcome, XpWorkspace, type DesktopIcon, type WorkspaceState } from "./screens";
import { sleep } from "./sim";
import { WiiArt } from "./wii";

/* Salle 1 : un vrai bureau Windows XP, que le visiteur utilise avec sa
   propre souris. Il démarre tout seul, puis :
     - Internet Explorer ouvre Facebook en 2006 (onglets Histoire, Impact…) ;
     - l'iPhone ouvre une fenêtre avec le téléphone et son cartel ;
     - la Nintendo Wii se lance comme un jeu, et le jeu mène au musée du
       Passé (onComplete) : pas de bouton, pas de touche Espace. */

export type Phase = "xp-boot" | "xp-welcome" | "xp-desktop" | "wii";

interface Props {
  iphonePlaque: MuseumObjectData;
  /** Appelé quand le jeu Wii est lancé : le musée prend le relais. */
  onComplete?: () => void;
}

/* ── Durées (ms) ── */
const BOOT_MS = 3600;
const WELCOME_MS = 2200;
const TYPE_MS = 75;
const IE_LOAD_MS = 1600; // pause après la saisie, avant que Facebook s'affiche
const SETTLE_MS = 400;
const WII_MS = 6200; // écran de lancement du jeu Wii, jusqu'au fondu au blanc
const URL = "www.facebook.com";

const START: WorkspaceState = {
  selected: null,
  ie: "closed",
  typed: "",
  fbTab: "feed",
  iphone: false,
  front: "ie",
};

// Sur l'écran de chargement de la Wii, quelques mots sur la console
const ASTUCES = [
  "Sortie fin 2006, la Wii mise sur le geste plutôt que sur la puissance.",
  "La Wii Remote détecte les mouvements et pointe vers l'écran.",
  "Plus de 100 millions de consoles : toute la famille joue sur le canapé.",
];

export default function XpToIphone({ iphonePlaque, onComplete }: Props) {
  const [phase, setPhase] = useState<Phase>("xp-boot");
  const [desk, setDesk] = useState<WorkspaceState>(START);
  const [astuce, setAstuce] = useState(0);
  const ieRun = useRef<AbortController | null>(null);
  const completeRef = useRef(onComplete);
  completeRef.current = onComplete;

  /* ── Démarrage, ouverture de session, puis le jeu Wii : tout seuls ── */
  useEffect(() => {
    let id: number | undefined;
    if (phase === "xp-boot") id = window.setTimeout(() => setPhase("xp-welcome"), BOOT_MS);
    if (phase === "xp-welcome") id = window.setTimeout(() => setPhase("xp-desktop"), WELCOME_MS);
    if (phase === "wii") {
      const t = window.setInterval(() => setAstuce((a) => (a + 1) % ASTUCES.length), 2000);
      id = window.setTimeout(() => completeRef.current?.(), WII_MS);
      return () => {
        window.clearTimeout(id);
        window.clearInterval(t);
      };
    }
    return () => window.clearTimeout(id);
  }, [phase]);

  useEffect(() => () => ieRun.current?.abort(), []);

  /* ── Internet Explorer : on tape l'adresse, puis Facebook s'affiche ── */
  async function ouvrirIE() {
    if (desk.ie !== "closed") return setDesk((s) => ({ ...s, front: "ie" }));
    ieRun.current?.abort();
    const controller = new AbortController();
    ieRun.current = controller;
    const { signal } = controller;
    setDesk((s) => ({ ...s, selected: null, ie: "loading", typed: "", fbTab: "feed", front: "ie" }));
    try {
      await sleep(SETTLE_MS, signal);
      for (let i = 1; i <= URL.length; i++) {
        setDesk((s) => ({ ...s, typed: URL.slice(0, i) }));
        await sleep(TYPE_MS, signal);
      }
      await sleep(IE_LOAD_MS, signal);
      setDesk((s) => ({ ...s, ie: "facebook" }));
    } catch {
      /* fenêtre fermée pendant le chargement */
    }
  }

  function ouvrir(icone: DesktopIcon) {
    if (icone === "ie") void ouvrirIE();
    if (icone === "iphone") setDesk((s) => ({ ...s, selected: null, iphone: true, front: "iphone" }));
    if (icone === "wii") setPhase("wii");
  }

  /* ── Les clics du visiteur : on regarde ce qu'il a touché (data-sim) ── */
  function cible(e: MouseEvent) {
    return (e.target as HTMLElement).closest<HTMLElement>("[data-sim]")?.dataset.sim ?? "";
  }

  function clic(e: MouseEvent) {
    if (phase !== "xp-desktop") return;
    const sim = cible(e);
    if (sim.startsWith("icon-")) {
      setDesk((s) => ({ ...s, selected: sim.slice(5) as DesktopIcon }));
    } else if (sim.startsWith("fb-tab-")) {
      setDesk((s) => ({ ...s, fbTab: sim.slice(7) as WorkspaceState["fbTab"] }));
    } else if (sim === "ie-close") {
      ieRun.current?.abort();
      setDesk((s) => ({ ...s, ie: "closed" }));
    } else if (sim === "iphone-close") {
      setDesk((s) => ({ ...s, iphone: false }));
    } else if (sim === "ie-window") {
      setDesk((s) => ({ ...s, front: "ie" }));
    } else if (sim === "iphone-window") {
      setDesk((s) => ({ ...s, front: "iphone" }));
    } else {
      setDesk((s) => ({ ...s, selected: null }));
    }
  }

  function doubleClic(e: MouseEvent) {
    if (phase !== "xp-desktop") return;
    const sim = cible(e);
    if (sim.startsWith("icon-")) ouvrir(sim.slice(5) as DesktopIcon);
  }

  return (
    <div className={`xti-scene xti-scene--${phase}`} onClick={clic} onDoubleClick={doubleClic}>
      <div className="xti-pc">
        {phase === "xp-boot" && <XpBoot />}
        {phase === "xp-welcome" && <XpWelcome />}
        {phase === "xp-desktop" && (
          <>
            <XpWorkspace s={desk} iphone={iphonePlaque} />
            {/* La bulle d'aide de Windows, au-dessus de l'horloge */}
            {desk.ie === "closed" && !desk.iphone && (
              <div className="xp-bulle" role="status">
                <b>Bienvenue dans le Passé</b>
                Double-cliquez sur une icône du bureau pour l'ouvrir. La Nintendo Wii vous emmène dans le musée.
              </div>
            )}
          </>
        )}
      </div>

      {/* Le jeu Wii se lance : disque qui tourne, puis fondu vers le musée */}
      {phase === "wii" && (
        <div className="wii-jeu" aria-live="polite">
          <div className="wii-jeu-console">
            <WiiArt className="wii-jeu-art" />
          </div>
          <div className="wii-jeu-logo">Wii</div>
          <div className="wii-jeu-disque" aria-hidden="true">
            <span>Le Passé</span>
          </div>
          <p className="wii-jeu-titre">Le musée du Passé</p>
          <p className="wii-jeu-astuce" key={astuce}>
            {ASTUCES[astuce]}
          </p>
          <p className="wii-jeu-charge">Chargement du jeu…</p>
          <div className="wii-jeu-blanc" />
        </div>
      )}
    </div>
  );
}
