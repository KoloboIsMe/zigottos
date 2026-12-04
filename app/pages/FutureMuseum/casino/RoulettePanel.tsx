import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type MouseEvent, type ReactNode } from "react";
import { useDialogFocus } from "../useDialogFocus";
import { CASINO } from "./casinoConstants";
import { CASINO_TEXT } from "./casinoText";
import {
  BOARD_COLUMNS,
  COLUMN_SPOTS,
  DOZEN_SPOTS,
  EVEN_MONEY_SPOTS,
  LATTICE_I,
  LATTICE_J_MAX,
  LATTICE_J_MIN,
  ZERO_SPOT,
  boardNumber,
  latticeSpot,
  type BoardSpot,
} from "./rouletteBoard";
import { pocketColor, type PocketColor } from "./rouletteLogic";

export interface RouletteResult {
  id: number;
  number: number;
  color: PocketColor;
  stake: number;
  payout: number;
}

export interface PlacedBet {
  spot: BoardSpot;
  amount: number;
}

interface RoulettePanelProps {
  balance: number;
  spinning: boolean;
  result: RouletteResult | null;
  history: readonly number[];
  lastBets: readonly PlacedBet[];
  onSpin: (bets: PlacedBet[]) => void;
  onResetBalance: () => void;
  onClose: () => void;
  onResume: () => void;
}

const T = CASINO_TEXT.roulette;
const { chips, table } = CASINO.roulette;

/** Board geometry (px) */
const CELL_W = 46;
const CELL_H = 40;
const ZERO_W = 46;
const OUTSIDE_H = 32;
const HIT = 14;
const BOARD_W = ZERO_W + BOARD_COLUMNS * CELL_W + CELL_W;
const INSIDE_H = 3 * CELL_H;

const cellColor = (n: number) => table[pocketColor(n)];

function chipColor(amount: number): string {
  let color: string = chips[0].color;
  for (const chip of chips) if (amount >= chip.value) color = chip.color;
  return color;
}

const formatAmount = (amount: number) => (amount >= 1000 ? `${Math.round(amount / 100) / 10}k` : String(amount));

function Chip({ amount, style }: { amount: number; style?: CSSProperties }) {
  return (
    <span
      aria-hidden="true"
      className="pointer-events-none absolute z-20 flex h-[22px] w-[22px] -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 border-dashed border-white text-[9px] font-bold text-white shadow-[0_2px_4px_rgba(0,0,0,0.6)]"
      style={{ background: chipColor(amount), ...style }}
    >
      {formatAmount(amount)}
    </span>
  );
}

/** Lattice spot center and hit-box size inside the numbers area */
function latticeBox(i: number, j: number) {
  const x = ZERO_W + (i * CELL_W) / 2;
  const y = (j * CELL_H) / 2;
  const onColumn = i % 2 === 1;
  const rowCenter = j % 2 === 1 && j !== 6;
  const w = onColumn ? CELL_W - HIT : HIT;
  const h = rowCenter ? CELL_H - HIT : HIT;
  return { x, y, w, h };
}

/**
 * Bottom-sheet European roulette table: pick a chip, place chips on numbers, lines, corners
 * and outside bets, then spin. The 3D wheel stays visible above it.
 */
export function RoulettePanel({
  balance,
  spinning,
  result,
  history,
  lastBets,
  onSpin,
  onResetBalance,
  onClose,
  onResume,
}: RoulettePanelProps) {
  const panelRef = useDialogFocus<HTMLElement>();
  const [chipValue, setChipValue] = useState<number>(chips[0].value);
  const [bets, setBets] = useState<Map<string, PlacedBet>>(() => new Map());
  const [undoStack, setUndoStack] = useState<{ key: string; spot: BoardSpot; amount: number }[]>([]);
  const [highlight, setHighlight] = useState<number[]>([]);
  const [focus, setFocus] = useState({ i: 1, j: 1 });
  const [notice, setNotice] = useState<string | null>(null);
  const spotRefs = useRef(new Map<string, HTMLButtonElement>());
  const shownResult = useRef<number | null>(null);

  const total = [...bets.values()].reduce((sum, b) => sum + b.amount, 0);
  const lastTotal = lastBets.reduce((sum, b) => sum + b.amount, 0);

  // A finished spin clears the table (the "Rejouer" button can put the same bets back)
  useEffect(() => {
    if (result && shownResult.current !== result.id) {
      shownResult.current = result.id;
      setBets(new Map());
      setUndoStack([]);
      setNotice(null);
    }
  }, [result]);

  const addChip = (spot: BoardSpot) => {
    if (spinning) return;
    if (total + chipValue > balance) {
      setNotice(CASINO_TEXT.notEnough);
      return;
    }
    setNotice(null);
    setBets((prev) => {
      const next = new Map(prev);
      const current = next.get(spot.key);
      next.set(spot.key, { spot, amount: (current?.amount ?? 0) + chipValue });
      return next;
    });
    setUndoStack((prev) => [...prev, { key: spot.key, spot, amount: chipValue }]);
  };

  const removeSpot = (spot: BoardSpot) => {
    if (spinning || !bets.has(spot.key)) return;
    setBets((prev) => {
      const next = new Map(prev);
      next.delete(spot.key);
      return next;
    });
    setUndoStack((prev) => prev.filter((u) => u.key !== spot.key));
  };

  const undo = () => {
    const last = undoStack[undoStack.length - 1];
    if (!last || spinning) return;
    setUndoStack((prev) => prev.slice(0, -1));
    setBets((prev) => {
      const next = new Map(prev);
      const current = next.get(last.key);
      if (!current) return next;
      if (current.amount <= last.amount) next.delete(last.key);
      else next.set(last.key, { ...current, amount: current.amount - last.amount });
      return next;
    });
  };

  const replaceAll = (placed: readonly PlacedBet[]) => {
    const sum = placed.reduce((s, b) => s + b.amount, 0);
    if (sum > balance) {
      setNotice(CASINO_TEXT.notEnough);
      return;
    }
    setNotice(null);
    setBets(new Map(placed.map((b) => [b.spot.key, b])));
    setUndoStack([]);
  };

  const spotProps = (spot: BoardSpot) => ({
    onClick: () => addChip(spot),
    onContextMenu: (e: MouseEvent) => {
      e.preventDefault();
      removeSpot(spot);
    },
    onMouseEnter: () => setHighlight(spot.numbers),
    onMouseLeave: () => setHighlight([]),
    onFocus: () => setHighlight(spot.numbers),
    onBlur: () => setHighlight([]),
    "aria-label": T.betOn(spot.label, bets.get(spot.key)?.amount ?? 0),
    disabled: spinning,
  });

  const onOutsideKey = (spot: BoardSpot) => (e: KeyboardEvent) => {
    if (e.key === "Delete" || e.key === "Backspace") {
      e.preventDefault();
      removeSpot(spot);
    }
  };

  // Roving focus over the inside lattice: one Tab stop, arrows move between spots
  const onLatticeKey = (e: KeyboardEvent) => {
    let { i, j } = focus;
    if (e.key === "ArrowRight") i = Math.min(LATTICE_I - 1, i + 1);
    else if (e.key === "ArrowLeft") i = Math.max(0, i - 1);
    else if (e.key === "ArrowUp") j = Math.max(LATTICE_J_MIN, j - 1);
    else if (e.key === "ArrowDown") j = Math.min(LATTICE_J_MAX, j + 1);
    else if (e.key === "Delete" || e.key === "Backspace") {
      e.preventDefault();
      const spot = latticeSpot(i, j);
      if (spot) removeSpot(spot);
      return;
    } else return;
    e.preventDefault();
    setFocus({ i, j });
    spotRefs.current.get(`${i},${j}`)?.focus();
  };

  const winning = result && !spinning ? result.number : null;
  const isLit = (n: number) => highlight.includes(n);
  const cellStyle = (n: number): CSSProperties => ({
    background: cellColor(n),
    boxShadow:
      n === winning ? `inset 0 0 0 3px ${table.winRing}` : isLit(n) ? "inset 0 0 0 2px rgba(255,255,255,0.9)" : undefined,
    filter: isLit(n) ? "brightness(1.25)" : undefined,
  });

  // --- Inside area: printed numbers + lattice of chip spots ---
  const numberCells: ReactNode[] = [];
  for (let c = 0; c < BOARD_COLUMNS; c++) {
    for (let r = 0; r < 3; r++) {
      const n = boardNumber(c, r);
      numberCells.push(
        <div
          key={n}
          aria-hidden="true"
          className="absolute flex items-center justify-center border border-white/40 text-sm font-semibold text-white"
          style={{ left: ZERO_W + c * CELL_W, top: r * CELL_H, width: CELL_W, height: CELL_H, ...cellStyle(n) }}
        >
          {n}
        </div>
      );
    }
  }

  const latticeButtons: ReactNode[] = [];
  const latticeChips: ReactNode[] = [];
  for (let i = 0; i < LATTICE_I; i++) {
    for (let j = LATTICE_J_MIN; j <= LATTICE_J_MAX; j++) {
      const spot = latticeSpot(i, j);
      if (!spot) continue;
      const { x, y, w, h } = latticeBox(i, j);
      const isFocusStop = focus.i === i && focus.j === j;
      latticeButtons.push(
        <button
          key={spot.key}
          type="button"
          ref={(el) => {
            if (el) spotRefs.current.set(`${i},${j}`, el);
            else spotRefs.current.delete(`${i},${j}`);
          }}
          tabIndex={isFocusStop ? 0 : -1}
          onKeyDown={onLatticeKey}
          className="absolute z-10 rounded-sm outline-none hover:bg-white/15 focus-visible:ring-2 focus-visible:ring-[#ffd166] disabled:cursor-not-allowed"
          style={{ left: x - w / 2, top: y - h / 2, width: w, height: h }}
          {...spotProps(spot)}
          onFocus={() => {
            setFocus({ i, j });
            setHighlight(spot.numbers);
          }}
        />
      );
      const placed = bets.get(spot.key);
      if (placed) latticeChips.push(<Chip key={spot.key} amount={placed.amount} style={{ left: x, top: y }} />);
    }
  }

  const outsideButton = (spot: BoardSpot, content: ReactNode, style: CSSProperties, extra?: CSSProperties) => {
    const placed = bets.get(spot.key);
    return (
      <button
        key={spot.key}
        type="button"
        onKeyDown={onOutsideKey(spot)}
        className="absolute flex items-center justify-center border border-white/40 text-xs font-semibold tracking-wide text-white outline-none hover:bg-white/15 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#ffd166] disabled:cursor-not-allowed"
        style={{ ...style, ...extra }}
        {...spotProps(spot)}
      >
        {content}
        {placed && <Chip amount={placed.amount} style={{ left: "50%", top: "50%" }} />}
      </button>
    );
  };

  let status: string = notice ?? T.placeBets;
  if (spinning) status = T.noMoreBets;
  else if (!notice && result) status = `${T.result(result.number, result.color)}. ${T.totalResult(result.stake, result.payout)}`;

  return (
    <section
      ref={panelRef}
      role="dialog"
      aria-modal="true"
      aria-labelledby="roulette-title"
      aria-describedby="roulette-help"
      tabIndex={-1}
      className="fm-panel fixed inset-x-0 bottom-0 z-30 max-h-[56vh] overflow-y-auto px-4 py-3 select-none"
    >
      <header className="flex flex-wrap items-center gap-x-6 gap-y-2">
        <h2 id="roulette-title" className="fm-neon text-lg font-light tracking-[0.12em] uppercase">
          {T.title}
        </h2>
        <p className="fm-text fm-mono text-sm">
          {CASINO_TEXT.balance} : {balance} · {T.totalStake} : {total}
        </p>
        <div className="flex items-center gap-1.5" aria-label={T.history}>
          <span className="fm-text-muted text-xs">{T.history} :</span>
          {history.length === 0 && <span className="fm-text-muted text-xs">{T.noHistory}</span>}
          <ol className="flex gap-1">
            {history.map((n, k) => (
              <li
                key={k}
                className="flex h-6 w-6 items-center justify-center rounded-sm text-xs font-semibold text-white"
                style={{ background: cellColor(n), outline: k === 0 ? `2px solid ${table.winRing}` : undefined }}
              >
                {n}
              </li>
            ))}
          </ol>
        </div>
        <div className="ml-auto flex gap-2">
          <button type="button" onClick={onResume} className="fm-button px-3 py-1.5 text-xs uppercase">
            {CASINO_TEXT.resume}
          </button>
          <button type="button" onClick={onClose} className="fm-button px-3 py-1.5 text-xs uppercase">
            {CASINO_TEXT.close}
          </button>
        </div>
      </header>

      <div className="mt-3 flex flex-wrap items-start gap-4">
        {/* Betting table */}
        <div className="max-w-full overflow-x-auto pb-1">
          <div
            role="group"
            aria-label={T.tableLabel}
            className="relative rounded-md border border-white/30 p-2"
            style={{ background: table.felt }}
          >
            <div className="relative" style={{ width: BOARD_W, height: INSIDE_H + 2 * OUTSIDE_H }}>
              {/* Zero */}
              {outsideButton(
                ZERO_SPOT,
                <span className="text-base">0</span>,
                { left: 0, top: 0, width: ZERO_W, height: INSIDE_H, borderTopLeftRadius: 999, borderBottomLeftRadius: 999 },
                cellStyle(0)
              )}

              {/* Numbers and the lattice of inside bets (single Tab stop) */}
              {numberCells}
              <div role="group" aria-label={T.insideLabel}>
                {latticeButtons}
              </div>
              {latticeChips}

              {/* Columns "2 à 1" */}
              {COLUMN_SPOTS.map((spot, r) =>
                outsideButton(spot, T.columnShort, {
                  left: ZERO_W + BOARD_COLUMNS * CELL_W,
                  top: r * CELL_H,
                  width: CELL_W,
                  height: CELL_H,
                })
              )}

              {/* Dozens */}
              {DOZEN_SPOTS.map((spot, d) =>
                outsideButton(spot, spot.label.split(" (")[0].replace("douzaine", "12"), {
                  left: ZERO_W + d * 4 * CELL_W,
                  top: INSIDE_H,
                  width: 4 * CELL_W,
                  height: OUTSIDE_H,
                })
              )}

              {/* Even-money bets */}
              {EVEN_MONEY_SPOTS.map((spot, k) =>
                outsideButton(
                  spot,
                  spot.key === "red" || spot.key === "black" ? (
                    <span
                      aria-hidden="true"
                      className="inline-block h-4 w-7 rotate-45 border border-white/70"
                      style={{ background: spot.key === "red" ? table.red : table.black }}
                    />
                  ) : (
                    spot.short
                  ),
                  { left: ZERO_W + k * 2 * CELL_W, top: INSIDE_H + OUTSIDE_H, width: 2 * CELL_W, height: OUTSIDE_H }
                )
              )}
            </div>
          </div>
        </div>

        {/* Chips and actions */}
        <div className="flex min-w-[15rem] flex-1 flex-col gap-3">
          <div role="radiogroup" aria-label={T.chips} className="flex gap-2">
            {chips.map((chip) => {
              const selected = chip.value === chipValue;
              return (
                <button
                  key={chip.value}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  aria-label={T.chipValue(chip.value)}
                  data-autofocus={selected ? true : undefined}
                  onClick={() => setChipValue(chip.value)}
                  className={`flex h-10 w-10 items-center justify-center rounded-full border-2 border-dashed text-xs font-bold text-white transition-transform outline-none focus-visible:ring-2 focus-visible:ring-[#ffd166] ${
                    selected ? "scale-110 border-white shadow-[0_0_0_3px_rgba(255,209,102,0.9)]" : "border-white/60"
                  }`}
                  style={{ background: chip.color }}
                >
                  {chip.value}
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-4 gap-1.5">
            <button type="button" onClick={undo} disabled={spinning || undoStack.length === 0} className="fm-button px-2 py-1.5 text-xs uppercase disabled:opacity-50">
              {T.undo}
            </button>
            <button type="button" onClick={() => replaceAll([])} disabled={spinning || total === 0} className="fm-button px-2 py-1.5 text-xs uppercase disabled:opacity-50">
              {T.clear}
            </button>
            <button
              type="button"
              onClick={() => replaceAll(lastBets)}
              disabled={spinning || lastBets.length === 0 || total > 0 || lastTotal > balance}
              className="fm-button px-2 py-1.5 text-xs uppercase disabled:opacity-50"
            >
              {T.rebet}
            </button>
            <button
              type="button"
              onClick={() => replaceAll([...bets.values()].map((b) => ({ ...b, amount: b.amount * 2 })))}
              disabled={spinning || total === 0 || total * 2 > balance}
              className="fm-button px-2 py-1.5 text-xs uppercase disabled:opacity-50"
            >
              {T.double}
            </button>
          </div>

          <button
            type="button"
            onClick={() => onSpin([...bets.values()])}
            disabled={spinning || total === 0 || total > balance}
            className="fm-button w-full px-4 py-2.5 text-sm tracking-[0.12em] uppercase disabled:cursor-not-allowed disabled:opacity-50"
          >
            {spinning ? T.spinning : `${T.spin} (${total})`}
          </button>

          <p role="status" aria-live="polite" className="fm-text min-h-[2.5rem] text-sm">
            {status}
          </p>
          <p id="roulette-help" className="fm-text-muted text-xs">
            {T.help} {CASINO_TEXT.fictionalNotice}
          </p>
          <button type="button" onClick={onResetBalance} disabled={spinning} className="fm-text-muted self-start text-xs underline">
            {CASINO_TEXT.resetBalance}
          </button>
        </div>
      </div>
    </section>
  );
}
