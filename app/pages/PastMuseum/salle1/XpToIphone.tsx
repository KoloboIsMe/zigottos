import { useEffect, useRef, useState } from "react";
import "./XpToIphone.css";
import type { MuseumObjectData } from "./museum";
import { XpBoot, XpWelcome, XpWorkspace, type DesktopIcon, type WorkspaceState } from "./screens";
import { SimCursor, sleep, useSimCursor } from "./sim";
import { WiiArt } from "./wii";

/* Salle 1 : un bureau Windows XP qui se joue tout seul, comme une vidéo
   (pas de bouton, pas de touche Espace). Le PC démarre, puis une souris
   ouvre Internet Explorer et Facebook en 2006 (Histoire, Impact, chiffres),
   puis l'iPhone et son cartel, et double-clique enfin sur la Nintendo Wii :
   elle se lance comme un jeu, et le jeu mène au musée du Passé (onComplete).
   Pour changer l'ordre ou le rythme, il suffit de modifier SCENARIO. */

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
const LECTURE = { court: 1200, onglet: 3800, iphone: 6500 }; // temps laissé pour lire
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

// Le scénario de la « vidéo » : la souris va sur une cible (data-sim),
// clique (deux fois pour une icône), l'écran change, puis on laisse lire
type Etape = { cible: string; double?: boolean; lire: number; action: (api: Api) => void | Promise<void> };
type Api = { set: (f: (s: WorkspaceState) => WorkspaceState) => void; signal: AbortSignal };

const ouvrirFacebook = async ({ set, signal }: Api) => {
  set((s) => ({ ...s, selected: null, ie: "loading", typed: "", fbTab: "feed", front: "ie" }));
  await sleep(SETTLE_MS, signal);
  for (let i = 1; i <= URL.length; i++) {
    set((s) => ({ ...s, typed: URL.slice(0, i) }));
    await sleep(TYPE_MS, signal);
  }
  await sleep(IE_LOAD_MS, signal);
  set((s) => ({ ...s, ie: "facebook" }));
};
const onglet = (tab: WorkspaceState["fbTab"]): Etape => ({
  cible: `fb-tab-${tab}`,
  lire: LECTURE.onglet,
  action: ({ set }) => set((s) => ({ ...s, fbTab: tab })),
});

const SCENARIO: Etape[] = [
  { cible: "icon-ie", double: true, lire: LECTURE.onglet, action: ouvrirFacebook },
  onglet("histoire"),
  onglet("impact"),
  onglet("chiffres"),
  { cible: "ie-close", lire: LECTURE.court, action: ({ set }) => set((s) => ({ ...s, ie: "closed" })) },
  {
    cible: "icon-iphone",
    double: true,
    lire: LECTURE.iphone,
    action: ({ set }) => set((s) => ({ ...s, selected: null, iphone: true, front: "iphone" })),
  },
  { cible: "iphone-close", lire: LECTURE.court, action: ({ set }) => set((s) => ({ ...s, iphone: false })) },
  // Le dernier geste : la Wii se lance comme un jeu (voir plus bas)
  { cible: "icon-wii", double: true, lire: 0, action: () => {} },
];

export default function XpToIphone({ iphonePlaque, onComplete }: Props) {
  const [phase, setPhase] = useState<Phase>("xp-boot");
  const [desk, setDesk] = useState<WorkspaceState>(START);
  const [astuce, setAstuce] = useState(0);
  const sceneRef = useRef<HTMLDivElement>(null);
  const cursor = useSimCursor(sceneRef);
  const cursorRef = useRef(cursor);
  cursorRef.current = cursor;
  const completeRef = useRef(onComplete);
  completeRef.current = onComplete;

  /* ── Démarrage et ouverture de session ── */
  useEffect(() => {
    let id: number | undefined;
    if (phase === "xp-boot") id = window.setTimeout(() => setPhase("xp-welcome"), BOOT_MS);
    if (phase === "xp-welcome") id = window.setTimeout(() => setPhase("xp-desktop"), WELCOME_MS);
    return () => window.clearTimeout(id);
  }, [phase]);

  /* ── Sur le bureau, la vidéo se joue toute seule ── */
  useEffect(() => {
    if (phase !== "xp-desktop") return;
    const controller = new AbortController();
    const { signal } = controller;
    const souris = cursorRef.current;
    (async () => {
      await sleep(1400, signal); // le temps de voir le bureau
      for (const etape of SCENARIO) {
        await souris.moveTo(etape.cible, signal);
        await sleep(180, signal);
        await souris.click(etape.cible, signal);
        if (etape.double) {
          const icone = etape.cible.slice(5) as DesktopIcon;
          setDesk((s) => ({ ...s, selected: icone }));
          await sleep(110, signal);
          await souris.click(etape.cible, signal);
        }
        await etape.action({ set: setDesk, signal });
        await sleep(etape.lire, signal);
      }
      setPhase("wii");
    })().catch(() => {
      /* scène quittée en cours de route */
    });
    return () => controller.abort();
  }, [phase]);

  /* ── Le jeu Wii se lance, puis le musée prend le relais ── */
  useEffect(() => {
    if (phase !== "wii") return;
    const t = window.setInterval(() => setAstuce((a) => (a + 1) % ASTUCES.length), 2000);
    const id = window.setTimeout(() => completeRef.current?.(), WII_MS);
    return () => {
      window.clearTimeout(id);
      window.clearInterval(t);
    };
  }, [phase]);

  return (
    <div ref={sceneRef} className={`xti-scene xti-scene--${phase}`}>
      <div className="xti-pc">
        {phase === "xp-boot" && <XpBoot />}
        {phase === "xp-welcome" && <XpWelcome />}
        {phase === "xp-desktop" && <XpWorkspace s={desk} iphone={iphonePlaque} />}
      </div>
      {phase === "xp-desktop" && <SimCursor attach={cursor.attach} />}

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
