import { useCallback, useEffect, useRef, useState, type RefObject } from "react";

/* ════════════════════════════════════════════════════════════
   Simulation helpers
   - useExit      : keeps a closing window mounted long enough to animate out
   - sleep        : abortable pause
   - useSimCursor : the fake mouse (moves along a curve, then clicks)
   Targets are found through their data-sim="…" attribute.
   ════════════════════════════════════════════════════════════ */

const EXIT_MS = 200; // keep in sync with .win-leaving in the CSS

export function useExit<T>(value: T | null, ms = EXIT_MS) {
  const [kept, setKept] = useState<T | null>(value);
  if (value !== null && value !== kept) setKept(() => value);

  useEffect(() => {
    if (value !== null) return;
    const id = window.setTimeout(() => setKept(null), ms);
    return () => window.clearTimeout(id);
  }, [value, ms]);

  return { shown: value ?? kept, leaving: value === null && kept !== null };
}

export function sleep(ms: number, signal: AbortSignal) {
  return new Promise<void>((resolve, reject) => {
    if (signal.aborted) return reject(signal.reason);
    const onAbort = () => { window.clearTimeout(id); reject(signal.reason); };
    const id = window.setTimeout(() => { signal.removeEventListener("abort", onAbort); resolve(); }, ms);
    signal.addEventListener("abort", onAbort, { once: true });
  });
}

const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

export function useSimCursor(sceneRef: RefObject<HTMLDivElement | null>) {
  const cursorRef = useRef<HTMLDivElement>(null);
  const pos = useRef<{ x: number; y: number } | null>(null);

  const place = useCallback((x: number, y: number) => {
    pos.current = { x, y };
    if (cursorRef.current) cursorRef.current.style.transform = `translate(${x}px, ${y}px)`;
  }, []);

  /* Called when the cursor element mounts */
  const attach = useCallback((el: HTMLDivElement | null) => {
    cursorRef.current = el;
    const scene = sceneRef.current;
    if (!el) return;
    const p = pos.current ?? { x: (scene?.offsetWidth ?? 800) * 0.6, y: (scene?.offsetHeight ?? 560) * 0.65 };
    place(p.x, p.y);
  }, [place, sceneRef]);

  const find = useCallback(
    (id: string) => sceneRef.current?.querySelector<HTMLElement>(`[data-sim="${id}"]`) ?? null,
    [sceneRef],
  );

  /* Glide to the middle of a target, along a slight arc like a real hand */
  const moveTo = useCallback((id: string, signal: AbortSignal) => {
    const scene = sceneRef.current;
    const target = find(id);
    if (!scene || !target) return Promise.resolve();

    const s = scene.getBoundingClientRect();
    const r = target.getBoundingClientRect();
    const k = s.width / scene.offsetWidth || 1; // in case a parent scales the scene
    const to = { x: (r.left + r.width / 2 - s.left) / k, y: (r.top + r.height / 2 - s.top) / k };
    const from = pos.current ?? to;
    const dx = to.x - from.x;
    const dy = to.y - from.y;
    const dist = Math.hypot(dx, dy);
    // The visible mouse movement is the point of the tour, so it always plays.
    const ms = Math.min(1200, Math.max(500, 400 + dist * 1.4));
    const mid = { x: from.x + dx / 2 - dy * 0.15, y: from.y + dy / 2 + dx * 0.15 };

    return new Promise<void>((resolve, reject) => {
      if (signal.aborted) return reject(signal.reason);
      let frame = 0;
      let start: number | null = null;
      const onAbort = () => { cancelAnimationFrame(frame); reject(signal.reason); };
      const tick = (now: number) => {
        start ??= now;
        const t = ms ? Math.min(1, (now - start) / ms) : 1;
        const e = ease(t);
        const u = 1 - e;
        place(
          u * u * from.x + 2 * u * e * mid.x + e * e * to.x,
          u * u * from.y + 2 * u * e * mid.y + e * e * to.y,
        );
        if (t < 1) frame = requestAnimationFrame(tick);
        else {
          signal.removeEventListener("abort", onAbort);
          target.setAttribute("data-sim-state", "hover");
          resolve();
        }
      };
      signal.addEventListener("abort", onAbort, { once: true });
      frame = requestAnimationFrame(tick);
    });
  }, [find, place, sceneRef]);

  /* One visible click: button goes down, ring spreads, button comes back up */
  const click = useCallback(async (id: string, signal: AbortSignal) => {
    const scene = sceneRef.current;
    const target = find(id);
    const cursor = cursorRef.current;
    if (!scene || !pos.current) return;

    const ring = document.createElement("span");
    ring.className = "sim-ring";
    ring.style.left = `${pos.current.x}px`;
    ring.style.top = `${pos.current.y}px`;
    scene.appendChild(ring);
    window.setTimeout(() => ring.remove(), 500);

    cursor?.classList.add("sim-cursor--down");
    target?.setAttribute("data-sim-state", "press");
    try {
      await sleep(150, signal);
    } finally {
      cursor?.classList.remove("sim-cursor--down");
      target?.removeAttribute("data-sim-state");
    }
  }, [find, sceneRef]);

  return { attach, moveTo, click };
}

export function SimCursor({ attach }: { attach: (el: HTMLDivElement | null) => void }) {
  return (
    <div ref={attach} className="sim-cursor" aria-hidden="true">
      <svg width="18" height="27" viewBox="0 0 12 19">
        <path
          d="M0.5 0.5V16L4.2 12.5L6.6 18.2L9.4 17L7 11.5H11.8Z"
          fill="#fff" stroke="#000" strokeWidth="1" strokeLinejoin="round"
        />
      </svg>
    </div>
  );
}