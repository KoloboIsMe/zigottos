import { useEffect, useState } from "react";
import { useDialogFocus } from "../useDialogFocus";
import { canDouble, handValue, type BlackjackState, type Card } from "./blackjackLogic";
import { CASINO } from "./casinoConstants";
import { CASINO_TEXT, cardLabel } from "./casinoText";

interface BlackjackPanelProps {
  balance: number;
  state: BlackjackState;
  onDeal: (stake: number) => void;
  onHit: () => void;
  onStand: () => void;
  onDouble: () => void;
  onNewRound: () => void;
  onResetBalance: () => void;
  onClose: () => void;
  onResume: () => void;
}

const T = CASINO_TEXT.blackjack;

function HandList({ cards, hideSecond }: { cards: Card[]; hideSecond: boolean }) {
  return (
    <ul className="fm-text mt-1 list-inside list-disc text-sm">
      {cards.map((card, i) => (
        <li key={i}>{hideSecond && i === 1 ? T.hiddenCard : cardLabel(card)}</li>
      ))}
    </ul>
  );
}

/** Side panel to play blackjack against the rule-based croupier (cards also shown on the 3D table) */
export function BlackjackPanel({
  balance,
  state,
  onDeal,
  onHit,
  onStand,
  onDouble,
  onNewRound,
  onResetBalance,
  onClose,
  onResume,
}: BlackjackPanelProps) {
  const panelRef = useDialogFocus<HTMLElement>();
  const [stake, setStake] = useState<number>(CASINO.minStake);
  const validStake = Number.isInteger(stake) && stake >= CASINO.minStake && stake <= balance;

  // The action buttons change with each phase: keep keyboard focus inside the panel
  useEffect(() => {
    const panel = panelRef.current;
    if (!panel) return;
    (panel.querySelector<HTMLElement>("[data-autofocus]") ?? panel).focus();
  }, [state.phase, panelRef]);

  const hideHole = state.phase === "playerTurn";
  const playerTotal = handValue(state.player).total;
  const dealerTotal = hideHole ? handValue(state.dealer.slice(0, 1)).total : handValue(state.dealer).total;

  const croupierLine =
    state.phase === "settled" && state.outcome
      ? `${T.outcomes[state.outcome]}${state.payout > 0 ? ` +${state.payout} ${CASINO_TEXT.credits}` : ""}`
      : state.phase === "betting" && stake > balance
        ? CASINO_TEXT.notEnough
        : T.croupierLines[state.phase === "settled" ? "betting" : state.phase];

  return (
    <section
      ref={panelRef}
      role="dialog"
      aria-modal="true"
      aria-labelledby="blackjack-title"
      aria-describedby="blackjack-rules"
      tabIndex={-1}
      className="fm-panel fixed top-0 right-0 bottom-0 z-30 w-full max-w-sm overflow-y-auto p-6 select-text"
    >
      <header className="fm-rule flex items-start justify-between gap-4 border-b pb-4">
        <div>
          <h2 id="blackjack-title" className="fm-neon text-xl font-light tracking-[0.12em] uppercase">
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

      <p id="blackjack-rules" className="fm-text-muted mt-4 text-sm">
        {T.rules} {CASINO_TEXT.fictionalNotice}
      </p>

      <p role="status" aria-live="polite" className="fm-neon mt-4 min-h-[1.5rem] text-base">
        {croupierLine}
      </p>

      {state.phase !== "betting" && (
        <div className="mt-4 space-y-4">
          <div>
            <h3 className="fm-text text-sm font-medium">
              {T.dealer} — <span className="fm-mono">{T.total} {dealerTotal}{hideHole ? " +?" : ""}</span>
            </h3>
            <HandList cards={state.dealer} hideSecond={hideHole} />
          </div>
          <div>
            <h3 className="fm-text text-sm font-medium">
              {T.player} — <span className="fm-mono">{T.total} {playerTotal}</span> ·{" "}
              <span className="fm-mono">
                {CASINO_TEXT.stake} {state.stake}
              </span>
            </h3>
            <HandList cards={state.player} hideSecond={false} />
          </div>
        </div>
      )}

      <div className="mt-5 space-y-3">
        {state.phase === "betting" && (
          <form
            className="space-y-3"
            onSubmit={(e) => {
              e.preventDefault();
              if (validStake) onDeal(stake);
            }}
          >
            <label htmlFor="blackjack-stake" className="fm-text-muted block text-sm">
              {CASINO_TEXT.stake} ({CASINO_TEXT.credits})
            </label>
            <input
              id="blackjack-stake"
              data-autofocus
              type="number"
              min={CASINO.minStake}
              max={balance}
              step={CASINO.minStake}
              value={stake}
              onChange={(e) => setStake(Number(e.target.value))}
              className="fm-text fm-mono w-full border border-white/20 bg-black px-3 py-2 text-sm"
            />
            <button
              type="submit"
              disabled={!validStake}
              className="fm-button w-full px-5 py-2.5 text-sm uppercase disabled:cursor-not-allowed disabled:opacity-50"
            >
              {T.deal}
            </button>
          </form>
        )}

        {state.phase === "playerTurn" && (
          <div className="grid grid-cols-3 gap-2">
            <button type="button" data-autofocus onClick={onHit} className="fm-button px-3 py-2.5 text-sm uppercase">
              {T.hit}
            </button>
            <button type="button" onClick={onStand} className="fm-button px-3 py-2.5 text-sm uppercase">
              {T.stand}
            </button>
            <button
              type="button"
              onClick={onDouble}
              disabled={!canDouble(state, balance)}
              className="fm-button px-3 py-2.5 text-sm uppercase disabled:cursor-not-allowed disabled:opacity-50"
            >
              {T.double}
            </button>
          </div>
        )}

        {state.phase === "settled" && (
          <button type="button" data-autofocus onClick={onNewRound} className="fm-button w-full px-5 py-2.5 text-sm uppercase">
            {T.newRound}
          </button>
        )}
      </div>

      <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-4">
        <button
          type="button"
          onClick={onResetBalance}
          disabled={state.phase === "playerTurn" || state.phase === "dealerTurn"}
          className="fm-text-muted text-xs underline"
        >
          {CASINO_TEXT.resetBalance}
        </button>
        <button type="button" onClick={onResume} className="fm-button px-4 py-2 text-xs uppercase">
          {CASINO_TEXT.resume}
        </button>
      </div>
    </section>
  );
}
