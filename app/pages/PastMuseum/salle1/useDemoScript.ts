import { useCallback, useEffect, useRef, useState, type MutableRefObject } from "react";

export interface Step {
  tx: number;
  ty: number;
  action: () => void;
  label: string;
}

interface Pos { x: number; y: number }

interface UseDemoScript {
  cursor: Pos;
  travelling: boolean;
  stepIndex: number;
  advance: () => void;
  done: boolean;
}

const TRAVEL_SPEED = 0.06;
const ARRIVE_THRESHOLD = 2;

export function useDemoScript(
  stepsRef: MutableRefObject<Step[]>,
  sceneW: number,
  sceneH: number,
): UseDemoScript {
  const [stepIndex, setStepIndex] = useState(-1);
  const [cursor, setCursor] = useState<Pos>({ x: sceneW / 2, y: sceneH / 2 });
  const [travelling, setTravelling] = useState(false);
  const [done, setDone] = useState(false);

  const rafRef = useRef<number>(0);
  const cursorRef = useRef<Pos>(cursor);
  const travellingRef = useRef(false);
  const stepIndexRef = useRef(-1);

  function travelTo(target: Pos, onArrived: () => void) {
    cancelAnimationFrame(rafRef.current);
    travellingRef.current = true;
    setTravelling(true);

    function frame() {
      const cur = cursorRef.current;
      const dx = target.x - cur.x;
      const dy = target.y - cur.y;
      const dist = Math.sqrt(dx * dx + dy * dy);

      if (dist < ARRIVE_THRESHOLD) {
        cursorRef.current = target;
        setCursor({ ...target });
        travellingRef.current = false;
        setTravelling(false);
        onArrived();
        return;
      }

      const next: Pos = { x: cur.x + dx * TRAVEL_SPEED, y: cur.y + dy * TRAVEL_SPEED };
      cursorRef.current = next;
      setCursor({ ...next });
      rafRef.current = requestAnimationFrame(frame);
    }

    rafRef.current = requestAnimationFrame(frame);
  }

  const advance = useCallback(() => {
    if (travellingRef.current) return;

    const nextIndex = stepIndexRef.current + 1;
    const steps = stepsRef.current;
    if (nextIndex >= steps.length) {
      setDone(true);
      return;
    }

    stepIndexRef.current = nextIndex;
    setStepIndex(nextIndex);

    const step = steps[nextIndex];
    const target: Pos = { x: step.tx * sceneW, y: step.ty * sceneH };

    travelTo(target, () => {
      // Read fresh step from ref at arrival time
      stepsRef.current[nextIndex].action();
    });
  // sceneW/sceneH intentionally omitted — positions recalculate on next advance
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => () => cancelAnimationFrame(rafRef.current), []);

  return { cursor, travelling, stepIndex, advance, done };
}
