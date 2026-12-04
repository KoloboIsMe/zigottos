/**
 * Blackjack rules against a rule-based dealer. Pure, immutable state transitions.
 * House rules: 6-deck shoe, dealer stands on soft 17, blackjack pays 3:2,
 * double down on the first two cards only, no split and no insurance.
 */

export type Suit = "spades" | "hearts" | "diamonds" | "clubs";
export type Rank = "A" | "2" | "3" | "4" | "5" | "6" | "7" | "8" | "9" | "10" | "J" | "Q" | "K";

export interface Card {
  suit: Suit;
  rank: Rank;
}

const SUITS: Suit[] = ["spades", "hearts", "diamonds", "clubs"];
const RANKS: Rank[] = ["A", "2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K"];
const DECK_COUNT = 6;
/** Reshuffle when less than this share of the shoe remains */
const RESHUFFLE_RATIO = 0.25;
const DEALER_STAND_TOTAL = 17;

export type Phase = "betting" | "playerTurn" | "dealerTurn" | "settled";
export type Outcome = "blackjack" | "win" | "push" | "lose" | "bust";

export interface BlackjackState {
  shoe: Card[];
  player: Card[];
  dealer: Card[];
  stake: number;
  phase: Phase;
  outcome: Outcome | null;
  /** Credits returned to the player when the round is settled */
  payout: number;
}

export function createShoe(random: () => number = Math.random): Card[] {
  const cards: Card[] = [];
  for (let d = 0; d < DECK_COUNT; d++) {
    for (const suit of SUITS) for (const rank of RANKS) cards.push({ suit, rank });
  }
  // Fisher–Yates shuffle
  for (let i = cards.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [cards[i], cards[j]] = [cards[j], cards[i]];
  }
  return cards;
}

export function initialState(random?: () => number): BlackjackState {
  return { shoe: createShoe(random), player: [], dealer: [], stake: 0, phase: "betting", outcome: null, payout: 0 };
}

/** Best total of a hand (aces count 11 unless that busts) and whether it is soft */
export function handValue(cards: Card[]): { total: number; soft: boolean } {
  let total = 0;
  let aces = 0;
  for (const card of cards) {
    if (card.rank === "A") {
      aces++;
      total += 11;
    } else if (card.rank === "J" || card.rank === "Q" || card.rank === "K") {
      total += 10;
    } else {
      total += Number(card.rank);
    }
  }
  while (total > 21 && aces > 0) {
    total -= 10;
    aces--;
  }
  return { total, soft: aces > 0 };
}

export function isBlackjack(cards: Card[]): boolean {
  return cards.length === 2 && handValue(cards).total === 21;
}

function draw(shoe: Card[], random?: () => number): { card: Card; shoe: Card[] } {
  const source = shoe.length < DECK_COUNT * 52 * RESHUFFLE_RATIO ? createShoe(random) : shoe;
  return { card: source[0], shoe: source.slice(1) };
}

function settle(state: BlackjackState): BlackjackState {
  const player = handValue(state.player).total;
  const dealer = handValue(state.dealer).total;
  let outcome: Outcome;
  let payout: number;
  if (player > 21) {
    outcome = "bust";
    payout = 0;
  } else if (isBlackjack(state.player) && !isBlackjack(state.dealer)) {
    outcome = "blackjack";
    payout = state.stake + Math.floor(state.stake * 1.5);
  } else if (isBlackjack(state.dealer) && !isBlackjack(state.player)) {
    outcome = "lose";
    payout = 0;
  } else if (dealer > 21 || player > dealer) {
    outcome = "win";
    payout = state.stake * 2;
  } else if (player === dealer) {
    outcome = "push";
    payout = state.stake;
  } else {
    outcome = "lose";
    payout = 0;
  }
  return { ...state, phase: "settled", outcome, payout };
}

/** Starts a round: deals two cards each (dealer's second card stays face down in the UI) */
export function deal(state: BlackjackState, stake: number, random?: () => number): BlackjackState {
  let shoe = state.shoe;
  const hands: Card[][] = [[], []];
  for (let i = 0; i < 4; i++) {
    const next = draw(shoe, random);
    shoe = next.shoe;
    hands[i % 2].push(next.card);
  }
  const dealt: BlackjackState = {
    ...state,
    shoe,
    player: hands[0],
    dealer: hands[1],
    stake,
    phase: "playerTurn",
    outcome: null,
    payout: 0,
  };
  // Naturals end the round immediately
  return isBlackjack(dealt.player) || isBlackjack(dealt.dealer) ? settle(dealt) : dealt;
}

export function hit(state: BlackjackState, random?: () => number): BlackjackState {
  if (state.phase !== "playerTurn") return state;
  const { card, shoe } = draw(state.shoe, random);
  const next = { ...state, shoe, player: [...state.player, card] };
  const total = handValue(next.player).total;
  if (total > 21) return settle(next);
  return total === 21 ? { ...next, phase: "dealerTurn" } : next;
}

export function stand(state: BlackjackState): BlackjackState {
  return state.phase === "playerTurn" ? { ...state, phase: "dealerTurn" } : state;
}

export function canDouble(state: BlackjackState, balance: number): boolean {
  return state.phase === "playerTurn" && state.player.length === 2 && balance >= state.stake;
}

/** Doubles the stake, draws exactly one card, then hands over to the dealer */
export function doubleDown(state: BlackjackState, random?: () => number): BlackjackState {
  if (state.phase !== "playerTurn" || state.player.length !== 2) return state;
  const { card, shoe } = draw(state.shoe, random);
  const next = { ...state, shoe, stake: state.stake * 2, player: [...state.player, card] };
  return handValue(next.player).total > 21 ? settle(next) : { ...next, phase: "dealerTurn" };
}

/** One dealer step: draws below 17 (stands on soft 17), otherwise settles the round */
export function dealerStep(state: BlackjackState, random?: () => number): BlackjackState {
  if (state.phase !== "dealerTurn") return state;
  if (handValue(state.dealer).total < DEALER_STAND_TOTAL) {
    const { card, shoe } = draw(state.shoe, random);
    return { ...state, shoe, dealer: [...state.dealer, card] };
  }
  return settle(state);
}

/** Back to the betting phase, keeping the shoe */
export function newRound(state: BlackjackState): BlackjackState {
  return { ...state, player: [], dealer: [], stake: 0, phase: "betting", outcome: null, payout: 0 };
}
