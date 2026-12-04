import { useEffect, useRef, useState } from "react";
import "./XpToIphone.css";
import type { MuseumObjectData } from "./museum";
import { XpBoot, XpWelcome, XpWorkspace, type DesktopIcon, type WorkspaceState } from "./screens";
import { SimCursor, sleep, useSimCursor } from "./sim";

/* Salle 1 : un bureau Windows XP qui se joue tout seul, comme une vidéo
   (pas de bouton, pas de touche Espace). Le PC démarre, puis une souris
   ouvre Internet Explorer et Facebook en 2006 (Histoire, Impact, chiffres),
   puis la page de l'iPhone, et enfin la Nintendo Wii : son dossier, ses
   propriétés (Histoire, Impact), puis un double-clic la lance comme un jeu,
   et le jeu mène au musée du Passé (onComplete).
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
const WII_MS = 8400; // chargement du jeu (5,3 s), puis plongée dans l'écran et ouverture du musée
const CHARGEMENT_S = 5;
const LECTURE = { court: 1200, onglet: 3800, iphone: 7500 }; // temps laissé pour lire
const BULLE_MS = 2200; // la bulle d'une nouvelle étape, le temps de la lire avant que la souris parte
const URL = "www.facebook.com";

const START: WorkspaceState = {
  selected: null,
  ie: "closed",
  typed: "",
  fbTab: "feed",
  iphone: "closed",
  front: "ie",
  wii: { explorer: false, props: false, front: "explorer", tab: "general" },
};

// Dans la fenêtre de chargement de la Wii, quelques mots sur la console
const ASTUCES = [
  "Sortie fin 2006, la Wii mise sur le geste plutôt que sur la puissance.",
  "La Wii Remote détecte les mouvements et pointe vers l'écran.",
  "Plus de 100 millions de consoles : toute la famille joue sur le canapé.",
];

// Le scénario de la « vidéo » : la souris va sur une cible (data-sim),
// clique (deux fois pour une icône), l'écran change, puis on laisse lire
type Etape = {
  cible: string;
  double?: boolean;
  lire: number;
  bulle?: number; // annonce une nouvelle étape (index dans BULLES) avant ce geste
  action: (api: Api) => void | Promise<void>;
};
type Api = { set: (f: (s: WorkspaceState) => WorkspaceState) => void; signal: AbortSignal };

// Les étapes annoncées dans la bulle de Windows, en bas à droite
const BULLES = [
  { titre: "Facebook · 2004", texte: "Le réseau social s'ouvre à tout le monde en 2006 : ouvrons-le dans Internet Explorer." },
  { titre: "iPhone · 2007", texte: "Apple présente un téléphone sans clavier : allons voir sa page." },
  { titre: "Nintendo Wii · 2006", texte: "Une console qui se joue en bougeant. Lançons le jeu : il mène au musée du Passé." },
];

// Ouvrir Facebook : la fenêtre s'ouvre, l'adresse se tape, puis la page s'affiche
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

// Les fenêtres de la Wii (dossier, propriétés)
const wii = (f: (w: WorkspaceState["wii"]) => Partial<WorkspaceState["wii"]>) => ({ set }: Api) =>
  set((s) => ({ ...s, selected: null, wii: { ...s.wii, ...f(s.wii) } }));
const ongletWii = (tab: WorkspaceState["wii"]["tab"]): Etape => ({
  cible: `wii-tab-${tab}`,
  lire: LECTURE.onglet,
  action: wii(() => ({ tab })),
});

const onglet = (tab: WorkspaceState["fbTab"]): Etape => ({
  cible: `fb-tab-${tab}`,
  lire: LECTURE.onglet,
  action: ({ set }) => set((s) => ({ ...s, fbTab: tab })),
});

const SCENARIO: Etape[] = [
  { cible: "icon-ie", double: true, lire: LECTURE.onglet, bulle: 0, action: ouvrirFacebook },
  onglet("histoire"),
  onglet("impact"),
  onglet("chiffres"),
  { cible: "ie-close", lire: LECTURE.court, action: ({ set }) => set((s) => ({ ...s, ie: "closed" })) },
  // L'icône ouvre directement la page d'Apple, sans retaper l'adresse
  {
    cible: "icon-iphone",
    double: true,
    lire: LECTURE.iphone,
    bulle: 1,
    action: ({ set }) => set((s) => ({ ...s, selected: null, iphone: "page", front: "iphone" })),
  },
  { cible: "iphone-close", lire: LECTURE.court, action: ({ set }) => set((s) => ({ ...s, iphone: "closed" })) },
  // La Wii : son dossier, puis ses propriétés (Histoire, Impact)
  { cible: "icon-wii", double: true, lire: LECTURE.court, bulle: 2, action: wii(() => ({ explorer: true, front: "explorer" })) },
  {
    cible: "wii-thumb",
    double: true,
    lire: LECTURE.court,
    action: wii(() => ({ props: true, front: "props", tab: "general" })),
  },
  ongletWii("histoire"),
  ongletWii("impact"),
  { cible: "wii-ok", lire: LECTURE.court, action: wii(() => ({ props: false, front: "explorer" })) },
  // Le dernier geste : un double-clic sur la console la lance comme un jeu (voir plus bas)
  { cible: "wii-thumb", double: true, lire: 500, action: () => {} },
];

// La fenêtre de chargement, comme une copie de fichiers sous Windows XP :
// le disque vole de la console vers le dossier du musée, la barre verte avance
function LancementWii({ seconde }: { seconde: number }) {
  const reste = Math.max(0, CHARGEMENT_S - seconde);
  const fini = reste === 0;
  return (
    <div className="xp-lance" role="dialog" aria-label="Lancement de Nintendo Wii">
      <div className="ie-titlebar">
        <span className="ie-title">{fini ? "Lancement terminé" : "Lancement de Nintendo Wii…"}</span>
        <div className="ie-winbtns">
          <span className="ie-btn ie-close">✕</span>
        </div>
      </div>
      <div className="xp-lance-corps">
        <div className="xp-lance-vol" aria-hidden="true">
          <div className="xp-lance-source">
            <span className="xp-lance-wii">Wii</span>
          </div>
          {!fini && <span className="xp-lance-disque" />}
          <div className="xp-lance-cible">
            <img className="xp-lance-musee" src="/favicon.svg" alt="" />
          </div>
        </div>
        <p className="xp-lance-quoi">{fini ? "Le jeu est prêt." : "Chargement de « Le musée du Passé »…"}</p>
        <p>{"De « Nintendo Wii » vers « C:\\Musée\\Le Passé »"}</p>
        <div className="xp-lance-barre">
          <span />
        </div>
        <p>{fini ? "Ouverture du musée…" : `Temps restant estimé : ${reste} seconde${reste > 1 ? "s" : ""}`}</p>
        <fieldset className="xp-lance-astuce">
          <legend>Le saviez-vous ?</legend>
          <p key={Math.min(Math.floor(seconde / 2), ASTUCES.length - 1)}>
            {ASTUCES[Math.min(Math.floor(seconde / 2), ASTUCES.length - 1)]}
          </p>
        </fieldset>
        <div className="wii-btn">Annuler</div>
      </div>
    </div>
  );
}

export default function XpToIphone({ iphonePlaque, onComplete }: Props) {
  const [phase, setPhase] = useState<Phase>("xp-boot");
  const [desk, setDesk] = useState<WorkspaceState>(START);
  const [seconde, setSeconde] = useState(0);
  const [bulle, setBulle] = useState<number | null>(null);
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
        if (etape.bulle !== undefined) {
          setBulle(etape.bulle);
          await sleep(BULLE_MS, signal);
        }
        await souris.moveTo(etape.cible, signal);
        await sleep(180, signal);
        await souris.click(etape.cible, signal);
        if (etape.double) {
          if (etape.cible.startsWith("icon-")) {
            const icone = etape.cible.slice(5) as DesktopIcon;
            setDesk((s) => ({ ...s, selected: icone }));
          }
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
    // Le dossier de la Wii se referme, la fenêtre de chargement prend sa place
    setDesk((s) => ({ ...s, wii: { ...s.wii, explorer: false, props: false } }));
    setSeconde(0);
    const t = window.setInterval(() => setSeconde((n) => n + 1), 1000);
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
        {(phase === "xp-desktop" || phase === "wii") && (
          <>
            <XpWorkspace s={desk} iphone={iphonePlaque} />
            {phase === "wii" && <LancementWii seconde={seconde} />}
            {/* La bulle de Windows, au-dessus de l'horloge : l'étape en cours */}
            {phase === "xp-desktop" && bulle !== null && (
              <div className="xp-bulle" key={bulle} role="status">
                <span className="xp-bulle-icone" aria-hidden="true">i</span>
                <div>
                  <b>
                    Étape {bulle + 1} sur {BULLES.length} · {BULLES[bulle].titre}
                  </b>
                  {BULLES[bulle].texte}
                </div>
                <span className="xp-bulle-x" aria-hidden="true">✕</span>
              </div>
            )}
          </>
        )}
      </div>
      {phase === "xp-desktop" && <SimCursor attach={cursor.attach} />}

      {/* Le passage au musée : Windows « copie » le jeu de la Wii vers le musée,
          puis l'écran plonge dans la fenêtre et s'ouvre sur le Passé */}
      {phase === "wii" && (
        <div className="xp-vers-musee" aria-live="polite">
          <p>Salle 2</p>
          <h2>Le musée du Passé</h2>
          <span />
        </div>
      )}
    </div>
  );
}
