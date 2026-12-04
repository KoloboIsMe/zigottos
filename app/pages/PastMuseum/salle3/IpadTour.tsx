import { useEffect, useRef, useState, type MouseEvent } from "react";
import "./ipadTour.css";
import { HomeScreen, Instagram, Siri, type IgFilter, type IgView, type SiriAsk, type SiriState } from "./ipadScreens";
import { sleep, useExit, useSimCursor } from "./sim";

interface Props {
  /** Called once the whole visit is finished — use it to unlock museum navigation. */
  onComplete?: () => void;
}

interface IpadState {
  app: "home" | "instagram";
  ig: { view: IgView; liked: boolean; filter: IgFilter };
  siri: SiriState | null;
  holding: boolean; // home button being held down
}

const SILENT: SiriState = { ask: "idle", listening: false, heard: "", answered: false };
const START: IpadState = { app: "home", ig: { view: "feed", liked: false, filter: "normal" }, siri: null, holding: false };

const BOOT_MS = 2400;
const SETTLE_MS = 450;
const HOLD_MS = 900;
const LISTEN_MS = 600;
const TYPE_MS = 45;

/* ── Museum cards (cartels) ──────────────────────────────── */
type Section = "ipad" | "instagram" | "siri" | "end";
const CARDS: Record<Section, { year: string; name: string; text: string; why: string }> = {
  ipad: {
    year: "2010", name: "L'iPad",
    text: "Présenté le 27 janvier 2010, l'iPad sort le 3 avril aux États-Unis et le 28 mai en France.",
    why: "L'écran tactile prend de la place : on lit, on regarde et on joue directement avec les doigts.",
  },
  instagram: {
    year: "2010", name: "Instagram",
    text: "Lancée le 6 octobre 2010 sur iPhone. Sur iPad, elle s'affichait comme une app iPhone, agrandie à la demande : la version iPad n'arrive qu'en 2025.",
    why: "Une photo carrée, un filtre, un « J'aime » : l'image devient un langage. Facebook rachète l'app en 2012.",
  },
  siri: {
    year: "2011 – 2012", name: "Siri",
    text: "L'assistant vocal arrive avec l'iPhone 4S en 2011, puis sur l'iPad de 3e génération avec iOS 6 en 2012.",
    why: "On ne touche plus seulement la machine : on lui parle, et elle peut même ouvrir une application.",
  },
  end: {
    year: "2010 – 2012", name: "Un seul écran",
    text: "Sur le même iPad : des applications, des photos partagées et une voix qui répond.",
    why: "La tablette réunit le toucher, l'image et la parole.",
  },
};

/* ── The tour: one step = one click (or Space) ───────────── */
interface StepApi {
  set: (change: (s: IpadState) => IpadState) => void;
  signal: AbortSignal;
}
interface Step {
  label: string;
  target: string;
  section: Section;
  hold?: boolean; // long press instead of a tap
  run: (api: StepApi) => void | Promise<void>;
}

const ig = (label: string, target: string, change: Partial<IpadState["ig"]>): Step => ({
  label, target, section: "instagram",
  run: ({ set }) => set(s => ({ ...s, ig: { ...s.ig, ...change } })),
});

const speak = (label: string, ask: SiriAsk, sentence: string): Step => ({
  label, target: "siri-mic", section: "siri",
  run: async ({ set, signal }) => {
    const say = (change: Partial<SiriState>) => set(s => ({ ...s, siri: { ...SILENT, ...s.siri, ...change } }));
    say({ ask, listening: true, heard: "", answered: false });
    await sleep(LISTEN_MS, signal);
    for (let i = 1; i <= sentence.length; i++) {
      say({ heard: sentence.slice(0, i) });
      await sleep(TYPE_MS, signal);
    }
    await sleep(LISTEN_MS, signal);
    say({ listening: false, answered: true });
    if (ask === "ouvrir") { // iOS 6 let Siri launch apps
      await sleep(1100, signal);
      set(s => ({ ...s, siri: null, app: "instagram", ig: { ...s.ig, view: "feed" } }));
    }
  },
});

const STEPS: Step[] = [
  { label: "Ouvrir Instagram", target: "app-instagram", section: "instagram", run: ({ set }) => set(s => ({ ...s, app: "instagram" })) },
  ig("Regarder une photo", "ig-photo", { view: "photo" }),
  ig("Aimer la photo", "ig-like", { liked: true }),
  ig("Explorer", "ig-tab-explore", { view: "explore" }),
  ig("Prendre une photo", "ig-tab-camera", { view: "camera" }),
  ig("Filtre X-Pro II", "ig-filter-xpro", { filter: "xpro" }),
  ig("Filtre Earlybird", "ig-filter-earlybird", { filter: "earlybird" }),
  ig("Voir l'activité", "ig-tab-activity", { view: "activity" }),
  ig("Voir le profil", "ig-tab-profile", { view: "profile" }),
  { label: "Fermer Instagram", target: "home-btn", section: "ipad", run: ({ set }) => set(s => ({ ...s, app: "home" })) },
  { label: "Maintenir pour appeler Siri", target: "home-btn", section: "siri", hold: true, run: ({ set }) => set(s => ({ ...s, siri: SILENT })) },
  speak("Demander la météo", "meteo", "Quel temps fait-il à Paris ?"),
  speak("Créer un rappel", "rappel", "Rappelle-moi de visiter le musée demain"),
  speak("Ouvrir une app à la voix", "ouvrir", "Ouvre Instagram"),
  { label: "Revenir à l'accueil", target: "home-btn", section: "end", run: ({ set }) => set(s => ({ ...s, app: "home" })) },
];

export default function IpadTour({ onComplete }: Props) {
  const [booted, setBooted] = useState(false);
  const [ipad, setIpad] = useState<IpadState>(START);
  const [step, setStep] = useState(0);
  const [section, setSection] = useState<Section>("ipad");
  const [busy, setBusy] = useState(false);

  const sceneRef = useRef<HTMLDivElement>(null);
  const runningRef = useRef<AbortController | null>(null);
  const completeRef = useRef(onComplete);
  completeRef.current = onComplete;
  const cursor = useSimCursor(sceneRef);
  const done = step >= STEPS.length;

  const app = useExit(ipad.app === "home" ? null : ipad.app);
  const siri = useExit(ipad.siri);

  useEffect(() => {
    const id = window.setTimeout(() => setBooted(true), BOOT_MS);
    return () => window.clearTimeout(id);
  }, []);
  useEffect(() => () => runningRef.current?.abort(), []);
  useEffect(() => { if (done) completeRef.current?.(); }, [done]);

  async function advance() {
    if (!booted || done || runningRef.current) return; // ignore clicks while the finger is busy
    const current = STEPS[step];
    const controller = new AbortController();
    const { signal } = controller;
    runningRef.current = controller;
    setBusy(true);
    try {
      await cursor.moveTo(current.target, signal);
      await sleep(180, signal);
      if (current.hold) {
        setIpad(s => ({ ...s, holding: true }));
        await sleep(HOLD_MS, signal);
        setIpad(s => ({ ...s, holding: false }));
      }
      await cursor.click(current.target, signal);
      setSection(current.section);
      await current.run({ set: setIpad, signal });
      await sleep(SETTLE_MS, signal);
      setStep(n => n + 1);
      setBusy(false);
      runningRef.current = null;
    } catch (error) {
      if (!signal.aborted) throw error;
    }
  }

  function stop() {
    runningRef.current?.abort();
    runningRef.current = null;
    setBusy(false);
  }
  function skip(e: MouseEvent) {
    e.stopPropagation();
    stop();
    setBooted(true);
    setIpad(START);
    setSection("end");
    setStep(STEPS.length);
  }
  function replay(e: MouseEvent) {
    e.stopPropagation();
    stop();
    setIpad(START);
    setSection("ipad");
    setStep(0);
  }

  /* ── Space bar = click ── */
  const advanceRef = useRef(advance);
  advanceRef.current = advance;
  useEffect(() => {
    if (!booted || done) return;
    function onKey(e: KeyboardEvent) {
      if (e.code !== "Space" || e.defaultPrevented) return;
      const el = e.target as HTMLElement | null;
      if (el?.closest?.("input, textarea, select, button, a, [contenteditable='true']")) return;
      // Only while at least half of the scene is on screen; otherwise Space scrolls.
      const r = sceneRef.current?.getBoundingClientRect();
      if (!r || Math.min(r.bottom, window.innerHeight) - Math.max(r.top, 0) < r.height / 2) return;
      e.preventDefault();
      if (!e.repeat) void advanceRef.current();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [booted, done]);

  const card = CARDS[section];

  return (
    <div
      ref={sceneRef}
      className={`ipt-scene${!booted || done ? "" : busy ? " ipt-scene--busy" : " ipt-scene--ready"}`}
      onClick={() => void advance()}
    >
      <div className="ipt-stage">
        <div className="ipt-device">
          <div className="ipt-camera" />
          <div className="ipt-screen">
            {!booted ? (
              <div className="ipt-boot">iPad</div>
            ) : (
              <>
                <div className="ipt-status"><span>iPad</span><span>9:41</span><span className="ipt-battery" /></div>
                <div className="ipt-view">
                  <HomeScreen />
                  {app.shown && (
                    <div className={`ipt-layer${app.leaving ? " ipt-leave" : ""}`}>
                      <Instagram {...ipad.ig} />
                    </div>
                  )}
                  {siri.shown && (
                    <div className={`ipt-siri${siri.leaving ? " ipt-leave" : ""}`}>
                      <Siri s={siri.shown} />
                    </div>
                  )}
                </div>
              </>
            )}
          </div>
          <div className={`ipt-homebtn${ipad.holding ? " ipt-homebtn--held" : ""}`} data-sim="home-btn"><i /></div>
        </div>
      </div>

      <div className="ipt-side">
        <aside className="ipt-card" key={section} aria-live="polite">
          <div className="ipt-card-year">{card.year}</div>
          <div className="ipt-card-name">{card.name}</div>
          <hr />
          <p>{card.text}</p>
          <p><em>{card.why}</em></p>
        </aside>
        {done ? (
          <button type="button" className="ipt-next" onClick={replay}><b>Revoir la visite</b></button>
        ) : (
          <button type="button" className="ipt-next" aria-disabled={busy || !booted}>
            {!booted || busy ? "Patientez…" : (
              <>
                <b>{STEPS[step].label}</b>
                <span>Cliquez ou appuyez sur Espace · {step + 1}/{STEPS.length}</span>
              </>
            )}
          </button>
        )}
        {!done && <button type="button" className="ipt-skip" onClick={skip}>Passer l'animation</button>}
      </div>

      {booted && !done && (
        <div ref={cursor.attach} className="ipt-finger" aria-hidden="true"><i /></div>
      )}
    </div>
  );
}