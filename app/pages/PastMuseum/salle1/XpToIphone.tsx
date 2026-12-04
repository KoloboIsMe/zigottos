import { useEffect, useRef, useState, type CSSProperties, type MouseEvent } from "react";
import "./XpToIphone.css";
import type { MuseumObjectData } from "./museum";
import { XpBoot, XpWelcome, XpWorkspace, IphoneScreen, type WorkspaceState } from "./screens";
import { SimCursor, sleep, useSimCursor } from "./sim";

export type Phase = "xp-boot" | "xp-welcome" | "xp-tour" | "morphing" | "iphone";

interface Props {
  iphonePlaque: MuseumObjectData;
  /** Called once the iPhone has landed — use it to unlock museum navigation. */
  onComplete?: () => void;
}

/* ── Timing (ms) ─────────────────────────────────────────────
   MORPH_MS must stay in sync with the animation delays in the CSS
   (the last animation, the plaque, ends at 4.8 s). */
const BOOT_MS = 3600;
const WELCOME_MS = 2200;
const TYPE_MS = 75;
const IE_LOAD_MS = 1600; // pause after typing, before Facebook shows
const SETTLE_MS = 400;   // lets a window or tab finish appearing
const MORPH_MS = 4800;
const URL = "www.facebook.com";

/* The phone's *screen* size. The PC rectangle morphs into exactly this
   rectangle; the bezel then grows around it. */
const PHONE_SCREEN = { w: 224, h: 336 };

const START: WorkspaceState = {
  selected: null,
  ie: "closed",
  typed: "",
  fbTab: "feed",
  wii: { explorer: false, props: false, front: "explorer", tab: "general" },
};

/* ── The tour ────────────────────────────────────────────────
   One step = one click (or Space) from the visitor. The fake mouse
   moves to `target`, clicks it, `run` changes the screen, and then
   everything waits for the visitor again.
   To reorder, add or remove steps, edit this list only. */
interface StepApi {
  set: (change: (s: WorkspaceState) => WorkspaceState) => void;
  signal: AbortSignal;
}
interface Step {
  label: string;          // shown to the visitor: what the next click does
  target: string;         // data-sim="…" of the element to click
  double?: boolean;       // desktop icons open with a double-click
  run: (api: StepApi) => void | Promise<void>;
}

const openFacebook: Step = {
  label: "Ouvrir Internet Explorer",
  target: "icon-ie",
  double: true,
  run: async ({ set, signal }) => {
    set(s => ({ ...s, selected: null, ie: "loading", typed: "", fbTab: "feed" }));
    await sleep(SETTLE_MS, signal);
    for (let i = 1; i <= URL.length; i++) {
      set(s => ({ ...s, typed: URL.slice(0, i) }));
      await sleep(TYPE_MS, signal);
    }
    await sleep(IE_LOAD_MS, signal);
    set(s => ({ ...s, ie: "facebook" }));
  },
};

const fbStep = (tab: WorkspaceState["fbTab"], label: string): Step => ({
  label,
  target: `fb-tab-${tab}`,
  run: ({ set }) => set(s => ({ ...s, fbTab: tab })),
});

const wiiStep = (label: string, target: string, change: Partial<WorkspaceState["wii"]>): Step => ({
  label,
  target,
  run: ({ set }) => set(s => ({ ...s, selected: null, wii: { ...s.wii, ...change } })),
});

const STEPS: Step[] = [
  openFacebook,
  fbStep("histoire", "Facebook : Histoire"),
  fbStep("impact", "Facebook : Impact"),
  fbStep("chiffres", "Facebook : En chiffres"),
  { label: "Fermer Facebook", target: "ie-close", run: ({ set }) => set(s => ({ ...s, ie: "closed" })) },
  { ...wiiStep("Ouvrir la Nintendo Wii", "icon-wii", { explorer: true, front: "explorer" }), double: true },
  wiiStep("Wii : voir les détails", "wii-thumb", { props: true, front: "props", tab: "general" }),
  wiiStep("Wii : Histoire", "wii-tab-histoire", { tab: "histoire" }),
  wiiStep("Wii : Impact", "wii-tab-impact", { tab: "impact" }),
  wiiStep("Fermer les propriétés", "wii-ok", { props: false, front: "explorer" }),
  wiiStep("Fermer la fenêtre Wii", "wii-explorer-close", { explorer: false }),
];

/* After the last step, one more click starts the morph into the iPhone. */
const FINAL_LABEL = "Découvrir la suite";
const TOTAL = STEPS.length + 1;

export default function XpToIphone({ iphonePlaque, onComplete }: Props) {
  const [phase, setPhase] = useState<Phase>("xp-boot");
  const [desk, setDesk] = useState<WorkspaceState>(START);
  const [step, setStep] = useState(0);
  const [busy, setBusy] = useState(false);
  const [skipped, setSkipped] = useState(false);
  const [scaleAB, setScaleAB] = useState({ a: 0.4, b: 0.4 });

  const sceneRef = useRef<HTMLDivElement>(null);
  const runningRef = useRef<AbortController | null>(null);
  const completeRef = useRef(onComplete);
  completeRef.current = onComplete;
  const cursor = useSimCursor(sceneRef);

  /* ── Only boot, welcome and the morph play on their own ── */
  useEffect(() => {
    let id: number | undefined;
    if (phase === "xp-boot") id = window.setTimeout(() => setPhase("xp-welcome"), BOOT_MS);
    if (phase === "xp-welcome") id = window.setTimeout(() => setPhase("xp-tour"), WELCOME_MS);
    if (phase === "morphing") id = window.setTimeout(() => setPhase("iphone"), MORPH_MS);
    return () => window.clearTimeout(id);
  }, [phase]);

  /* ── Stop any running step if the scene is removed ── */
  useEffect(() => () => runningRef.current?.abort(), []);

  /* ── Tell the museum when we're done ── */
  useEffect(() => {
    if (phase === "iphone") completeRef.current?.();
  }, [phase]);

  /* ── Advance by one step ── */
  async function advance() {
    // Clicks made while the mouse is still moving are ignored.
    if (phase !== "xp-tour" || (runningRef.current && !runningRef.current.signal.aborted)) return;
    if (step >= STEPS.length) {
      startMorph();
      return;
    }

    const current = STEPS[step];
    const controller = new AbortController();
    const { signal } = controller;
    runningRef.current = controller;
    setBusy(true);

    try {
      await cursor.moveTo(current.target, signal);
      await sleep(180, signal);
      await cursor.click(current.target, signal);
      if (current.double) {
        const icon = current.target === "icon-ie" ? "ie" : "wii";
        setDesk(s => ({ ...s, selected: icon }));
        await sleep(110, signal);
        await cursor.click(current.target, signal);
      }
      await current.run({ set: setDesk, signal });
      await sleep(SETTLE_MS, signal);
      setStep(n => n + 1);
      setBusy(false);
      runningRef.current = null;
    } catch (error) {
      if (!signal.aborted) throw error;
    }
  }

  /* ── Space bar = click ── */
  const advanceRef = useRef(advance);
  advanceRef.current = advance;
  useEffect(() => {
    if (phase !== "xp-tour") return;
    function onKey(e: KeyboardEvent) {
      if (e.code !== "Space") return;
      // Focused controls and form fields keep their normal Space behaviour.
      const el = e.target as HTMLElement | null;
      if (el?.closest?.("input, textarea, select, button, a, [contenteditable='true']")) return;
      // If the visitor has scrolled the scene mostly out of view, Space scrolls as usual.
      const r = sceneRef.current?.getBoundingClientRect();
      if (!r || Math.min(r.bottom, window.innerHeight) - Math.max(r.top, 0) < r.height / 2) return;
      e.preventDefault(); // don't scroll the page
      if (!e.repeat) void advanceRef.current();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [phase]);

  function startMorph() {
    const el = sceneRef.current;
    if (!el) return;

    // Respect reduced-motion: go straight to the end state.
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setSkipped(true);
      setPhase("iphone");
      return;
    }

    // The PC fills the scene (W × H). After a 90° rotation its local width
    // becomes the visual height, so:  a (local x) → phone height, b (local y) → phone width.
    const { width: W, height: H } = el.getBoundingClientRect();
    setScaleAB({ a: PHONE_SCREEN.h / W, b: PHONE_SCREEN.w / H });
    setPhase("morphing");
  }

  function skip(e: MouseEvent) {
    e.stopPropagation(); // don't count as "next step"
    runningRef.current?.abort();
    setBusy(false);
    setSkipped(true);
    setPhase("iphone");
  }

  /* ── Derived ── */
  const showPc = phase !== "iphone";
  const showPhone = phase === "morphing" || phase === "iphone";
  const inWorkspace = phase === "xp-tour" || phase === "morphing";

  const sceneStyle = {
    "--a": scaleAB.a,
    "--b": scaleAB.b,
    "--phone-w": `${PHONE_SCREEN.w}px`,
    "--phone-h": `${PHONE_SCREEN.h}px`,
  } as CSSProperties;

  return (
    <div
      ref={sceneRef}
      className={`xti-scene xti-scene--${phase}${busy ? " xti-scene--busy" : ""}${skipped ? " xti-scene--skipped" : ""}`}
      style={sceneStyle}
      onClick={() => void advance()}
    >
      {showPhone && <div className="xti-vignette" />}

      {/* ── The PC: ONE element that stays mounted through the whole morph ── */}
      {showPc && (
        <div className="xti-pc" aria-hidden={phase === "morphing"}>
          {phase === "xp-boot" && <XpBoot />}
          {phase === "xp-welcome" && <XpWelcome />}
          {inWorkspace && <XpWorkspace s={desk} />}
        </div>
      )}

      {phase === "xp-tour" && (
        <>
          <SimCursor attach={cursor.attach} />
          {/* Its click bubbles up to the scene; it also serves keyboard users. */}
          <button type="button" className="xti-next" aria-disabled={busy}>
            {busy ? (
              "Patientez…"
            ) : (
              <>
                <b>{step < STEPS.length ? STEPS[step].label : FINAL_LABEL}</b>
                <span>Cliquez ou appuyez sur Espace · {step + 1}/{TOTAL}</span>
              </>
            )}
          </button>
        </>
      )}

      {/* ── The phone: bezel grows around the morphed rectangle ── */}
      {showPhone && (
        <>
          <div className="xti-plinth" />

          <div className="xti-phone-stage">
            <div className="xti-phone">
              <div className="xti-phone-bezel" />
              <div className="xti-phone-speaker" />
              <div className="xti-phone-screen">
                <div className="xti-phone-content">
                  <IphoneScreen />
                </div>
                <div className="xti-phone-flash" />
              </div>
              <div className="xti-home-btn" />
            </div>
          </div>

          <div className="xti-plaque-wrap">
            <aside className="xti-plaque" aria-label={`Cartel : ${iphonePlaque.name}`}>
              <div className="xti-plaque-number">{iphonePlaque.inventoryNumber}</div>
              <div className="xti-plaque-name">{iphonePlaque.name}</div>
              <div className="xti-plaque-year">{iphonePlaque.year}</div>
              <hr className="xti-plaque-rule" />
              <p className="xti-plaque-desc">{iphonePlaque.plaque.descriptionHistorique}</p>
              <p className="xti-plaque-why"><em>{iphonePlaque.plaque.pourquoiCestImportant}</em></p>
            </aside>
          </div>
        </>
      )}
    </div>
  );
}