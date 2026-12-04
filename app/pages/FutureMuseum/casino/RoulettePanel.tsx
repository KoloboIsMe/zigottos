import { useState } from "react";
import { useDialogFocus } from "../useDialogFocus";
import { CASINO } from "./casinoConstants";
import { BET_OPTIONS, CASINO_TEXT } from "./casinoText";
import type { PocketColor, RouletteBet } from "./rouletteLogic";

export interface RouletteResult {
  number: number;
  color: PocketColor;
  payout: number;
}

interface RoulettePanelProps {
  balance: number;
  spinning: boolean;
  result: RouletteResult | null;
  onSpin: (bet: RouletteBet, stake: number) => void;
  onResetBalance: () => void;
  onClose: () => void;
  onResume: () => void;
}

const T = CASINO_TEXT.roulette;

/** Side panel (the 3D wheel stays visible) to place a roulette bet and follow the spin */
export function RoulettePanel({
  balance,
  spinning,
  result,
  onSpin,
  onResetBalance,
  onClose,
  onResume,
}: RoulettePanelProps) {
  const panelRef = useDialogFocus<HTMLElement>();
  const [betValue, setBetValue] = useState(BET_OPTIONS[1].value);
  const [number, setNumber] = useState(17);
  const [stake, setStake] = useState<number>(CASINO.minStake);

  const option = BET_OPTIONS.find((o) => o.value === betValue) ?? BET_OPTIONS[0];
  const bet: RouletteBet = option.bet ?? { kind: "straight", number };
  const validNumber = Number.isInteger(number) && number >= 0 && number <= 36;
  const validStake = Number.isInteger(stake) && stake >= CASINO.minStake && stake <= balance;
  const canSpin = !spinning && validStake && (option.bet !== null || validNumber);

  let status: string = CASINO_TEXT.fictionalNotice;
  if (spinning) status = T.spinning;
  else if (result) status = `${T.result(result.number, result.color)}. ${result.payout > 0 ? T.won(result.payout) : T.lost}`;
  else if (!validStake && stake > balance) status = CASINO_TEXT.notEnough;

  return (
    <section
      ref={panelRef}
      role="dialog"
      aria-modal="true"
      aria-labelledby="roulette-title"
      tabIndex={-1}
      className="fm-panel fixed top-0 right-0 bottom-0 z-30 w-full max-w-sm overflow-y-auto p-6 select-text"
    >
      <header className="fm-rule flex items-start justify-between gap-4 border-b pb-4">
        <div>
          <h2 id="roulette-title" className="fm-neon text-xl font-light tracking-[0.12em] uppercase">
            {T.title}
          </h2>
          <p className="fm-text-muted fm-mono mt-1 text-sm">
            {CASINO_TEXT.balance} : {balance} {CASINO_TEXT.credits}
          </p>
        </div>
        <button type="button" onClick={onClose} className="fm-button shrink-0 px-3 py-1.5 text-xs uppercase">
          {CASINO_TEXT.close}
        </button>
      </header>

      <form
        className="mt-5 space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          if (canSpin) onSpin(bet, stake);
        }}
      >
        <div>
          <label htmlFor="roulette-bet" className="fm-text-muted mb-1.5 block text-sm">
            {T.betType}
          </label>
          <select
            id="roulette-bet"
            data-autofocus
            value={betValue}
            disabled={spinning}
            onChange={(e) => setBetValue(e.target.value)}
            className="fm-text w-full border border-white/20 bg-black px-3 py-2 text-sm"
          >
            {BET_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </div>

        {option.bet === null && (
          <div>
            <label htmlFor="roulette-number" className="fm-text-muted mb-1.5 block text-sm">
              {T.number}
            </label>
            <input
              id="roulette-number"
              type="number"
              min={0}
              max={36}
              step={1}
              value={number}
              disabled={spinning}
              onChange={(e) => setNumber(Number(e.target.value))}
              className="fm-text fm-mono w-full border border-white/20 bg-black px-3 py-2 text-sm"
            />
          </div>
        )}

        <div>
          <label htmlFor="roulette-stake" className="fm-text-muted mb-1.5 block text-sm">
            {CASINO_TEXT.stake} ({CASINO_TEXT.credits})
          </label>
          <input
            id="roulette-stake"
            type="number"
            min={CASINO.minStake}
            max={balance}
            step={CASINO.minStake}
            value={stake}
            disabled={spinning}
            onChange={(e) => setStake(Number(e.target.value))}
            className="fm-text fm-mono w-full border border-white/20 bg-black px-3 py-2 text-sm"
          />
        </div>

        <button
          type="submit"
          disabled={!canSpin}
          className="fm-button w-full px-5 py-2.5 text-sm tracking-[0.12em] uppercase disabled:cursor-not-allowed disabled:opacity-50"
        >
          {spinning ? T.spinning : T.spin}
        </button>
      </form>

      <p role="status" aria-live="polite" className="fm-text mt-5 min-h-[3rem] text-sm">
        {status}
      </p>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-4">
        <button type="button" onClick={onResetBalance} disabled={spinning} className="fm-text-muted text-xs underline">
          {CASINO_TEXT.resetBalance}
        </button>
        <button type="button" onClick={onResume} className="fm-button px-4 py-2 text-xs uppercase">
          {CASINO_TEXT.resume}
        </button>
      </div>
    </section>
  );
}
