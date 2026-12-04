import { useCallback, useEffect, useRef, useState, type MutableRefObject, type ReactNode } from "react";
import type { CasinoSceneProps, WorldZone } from "../Scene";
import type { PlayerApi } from "../types";
import {
  dealerStep,
  deal,
  doubleDown,
  hit,
  initialState,
  newRound,
  stand,
  type BlackjackState,
} from "./blackjackLogic";
import { BlackjackPanel } from "./BlackjackPanel";
import { CASINO, casinoPos, MUSEUM_CASINO_PORTAL } from "./casinoConstants";
import { RoulettePanel, type PlacedBet, type RouletteResult } from "./RoulettePanel";
import type { RouletteSpin } from "./RouletteWheel";
import { WHEEL_ORDER, pocketColor, settleBets, spinPocketIndex } from "./rouletteLogic";
import { useCasinoBalance } from "./useCasinoBalance";

type CasinoPanel = "roulette" | "blackjack" | null;

interface UseCasinoOptions {
  playerApiRef: MutableRefObject<PlayerApi | null>;
  lockTriggerRef: MutableRefObject<(() => void) | null>;
  /** Called before a casino panel opens (close the museum overlays) */
  onPanelOpen: () => void;
}

function exitPointerLock() {
  if (typeof document !== "undefined" && document.pointerLockElement) document.exitPointerLock();
}

/**
 * Casino state for the page: current world zone and fade transition, fictional balance,
 * roulette spin and blackjack round, plus the side panels to render.
 */
export function useCasino({ playerApiRef, lockTriggerRef, onPanelOpen }: UseCasinoOptions) {
  const [zone, setZone] = useState<WorldZone>("museum");
  const [fading, setFading] = useState(false);
  const [panel, setPanel] = useState<CasinoPanel>(null);
  const { balance, update: updateBalance, reset: resetBalance } = useCasinoBalance();

  // --- Portal transitions (slow fade, teleport while the screen is dark) ---
  const fadeTimer = useRef<number | null>(null);
  const transition = useCallback((action: () => void) => {
    if (fadeTimer.current !== null) return;
    setFading(true);
    fadeTimer.current = window.setTimeout(() => {
      action();
      setFading(false);
      fadeTimer.current = null;
    }, CASINO.fadeMs);
  }, []);
  useEffect(() => () => {
    if (fadeTimer.current !== null) window.clearTimeout(fadeTimer.current);
  }, []);

  const enterCasino = useCallback(() => {
    transition(() => {
      const [x, , z] = casinoPos(CASINO.spawn.x, 0, CASINO.spawn.z);
      playerApiRef.current?.teleport(x, z, CASINO.spawn.yaw);
      setZone("casino");
    });
  }, [transition, playerApiRef]);

  const exitCasino = useCallback(() => {
    transition(() => {
      setPanel(null);
      const [px, , pz] = MUSEUM_CASINO_PORTAL.position;
      // Back in front of the museum portal, facing away from it (+Z)
      playerApiRef.current?.teleport(px, pz + 2, Math.PI);
      setZone("museum");
    });
  }, [transition, playerApiRef]);

  // --- Roulette ---
  const [spin, setSpin] = useState<RouletteSpin | null>(null);
  const [rouletteResult, setRouletteResult] = useState<RouletteResult | null>(null);
  const [history, setHistory] = useState<number[]>([]);
  const [lastBets, setLastBets] = useState<PlacedBet[]>([]);
  const pendingBet = useRef<{ id: number; bets: PlacedBet[]; stake: number; pocketIndex: number } | null>(null);
  const spinCounter = useRef(0);

  /** All chips on the table are staked at once; the payout is added when the ball lands */
  const spinRoulette = useCallback(
    (bets: PlacedBet[]) => {
      const stake = bets.reduce((sum, b) => sum + b.amount, 0);
      if (pendingBet.current || stake <= 0 || stake > balance) return;
      updateBalance(-stake);
      const id = ++spinCounter.current;
      const pocketIndex = spinPocketIndex();
      pendingBet.current = { id, bets, stake, pocketIndex };
      setLastBets(bets);
      setSpin({ id, pocketIndex });
    },
    [balance, updateBalance]
  );

  const onSpinComplete = useCallback(
    (id: number) => {
      const pending = pendingBet.current;
      if (!pending || pending.id !== id) return;
      pendingBet.current = null;
      const n = WHEEL_ORDER[pending.pocketIndex];
      const payout = settleBets(
        pending.bets.map((b) => ({ bet: b.spot.bet, stake: b.amount })),
        n
      );
      if (payout > 0) updateBalance(payout);
      setRouletteResult({ id, number: n, color: pocketColor(n), stake: pending.stake, payout });
      setHistory((prev) => [n, ...prev].slice(0, CASINO.roulette.historyLength));
    },
    [updateBalance]
  );

  // --- Blackjack (rule-based croupier) ---
  const [blackjack, setBlackjack] = useState<BlackjackState>(() => initialState());
  const blackjackRef = useRef(blackjack);

  /** Applies a transition and pays out once when the round becomes settled */
  const applyBlackjack = useCallback(
    (next: BlackjackState) => {
      const prev = blackjackRef.current;
      // Side effects stay outside state updaters (React may run updaters twice in dev)
      if (prev.phase !== "settled" && next.phase === "settled" && next.payout > 0) updateBalance(next.payout);
      blackjackRef.current = next;
      setBlackjack(next);
    },
    [updateBalance]
  );

  // The croupier draws one card at a time, at a readable pace
  useEffect(() => {
    if (blackjack.phase !== "dealerTurn") return;
    const timer = window.setTimeout(() => applyBlackjack(dealerStep(blackjack)), CASINO.blackjack.dealerStepMs);
    return () => window.clearTimeout(timer);
  }, [blackjack, applyBlackjack]);

  // --- Panels ---
  const openPanel = useCallback(
    (next: Exclude<CasinoPanel, null>) => {
      exitPointerLock();
      onPanelOpen();
      if (next === "roulette") {
        const [x, , z] = casinoPos(...CASINO.roulette.wheel.position);
        playerApiRef.current?.faceTowards(x, CASINO.roulette.panelLookY, z);
      } else {
        // Sit the player at the table and frame the cards
        const { table, seat, cardRowsZ } = CASINO.blackjack;
        const [tx, , tz] = casinoPos(...table.position);
        playerApiRef.current?.teleport(tx, tz + table.radius + seat.distance, 0);
        const cardsZ = tz + (cardRowsZ[0] + cardRowsZ[1]) / 2;
        playerApiRef.current?.faceTowards(tx + seat.lookOffsetX, seat.lookY, cardsZ);
      }
      setPanel(next);
    },
    [onPanelOpen, playerApiRef]
  );

  const closePanel = useCallback(() => setPanel(null), []);
  const resume = useCallback(() => {
    setPanel(null);
    lockTriggerRef.current?.();
  }, [lockTriggerRef]);

  const sceneProps: CasinoSceneProps = {
    rouletteSpin: spin,
    onSpinComplete,
    blackjack: { player: blackjack.player, dealer: blackjack.dealer, phase: blackjack.phase },
    onOpenRoulette: useCallback(() => openPanel("roulette"), [openPanel]),
    onOpenBlackjack: useCallback(() => openPanel("blackjack"), [openPanel]),
    onEnter: enterCasino,
    onExit: exitCasino,
  };

  let panelNode: ReactNode = null;
  if (panel === "roulette") {
    panelNode = (
      <RoulettePanel
        balance={balance}
        spinning={pendingBet.current !== null}
        result={rouletteResult}
        history={history}
        lastBets={lastBets}
        onSpin={spinRoulette}
        onResetBalance={resetBalance}
        onClose={closePanel}
        onResume={resume}
      />
    );
  } else if (panel === "blackjack") {
    panelNode = (
      <BlackjackPanel
        balance={balance}
        state={blackjack}
        onDeal={(stake) => {
          if (stake > balance) return;
          updateBalance(-stake);
          applyBlackjack(deal(blackjack, stake));
        }}
        onHit={() => applyBlackjack(hit(blackjack))}
        onStand={() => applyBlackjack(stand(blackjack))}
        onDouble={() => {
          if (blackjack.stake > balance) return;
          updateBalance(-blackjack.stake);
          applyBlackjack(doubleDown(blackjack));
        }}
        onNewRound={() => applyBlackjack(newRound(blackjack))}
        onResetBalance={resetBalance}
        onClose={closePanel}
        onResume={resume}
      />
    );
  }

  return { zone, fading, isPanelOpen: panel !== null, closePanel, sceneProps, panelNode };
}
