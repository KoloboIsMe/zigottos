/**
 * European roulette rules (single zero, 37 pockets). Pure functions, no rendering.
 */

/** Pocket numbers in physical order around a European wheel, clockwise from zero */
export const WHEEL_ORDER = [
  0, 32, 15, 19, 4, 21, 2, 25, 17, 34, 6, 27, 13, 36, 11, 30, 8, 23, 10, 5, 24, 16, 33, 1, 20, 14,
  31, 9, 22, 18, 29, 7, 28, 12, 35, 3, 26,
] as const;

export const POCKET_COUNT = WHEEL_ORDER.length;

const RED_NUMBERS = new Set([1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36]);

export type PocketColor = "green" | "red" | "black";

export function pocketColor(n: number): PocketColor {
  if (n === 0) return "green";
  return RED_NUMBERS.has(n) ? "red" : "black";
}

export type RouletteBet =
  | { kind: "straight"; number: number }
  | { kind: "color"; color: "red" | "black" }
  | { kind: "parity"; parity: "even" | "odd" }
  | { kind: "half"; half: "low" | "high" }
  | { kind: "dozen"; dozen: 1 | 2 | 3 };

/** Payout multiplier (winnings per credit staked, stake returned on top) */
export function betPayout(bet: RouletteBet): number {
  switch (bet.kind) {
    case "straight":
      return 35;
    case "dozen":
      return 2;
    default:
      return 1;
  }
}

/** Zero loses every outside bet (no "la partage" rule) */
export function isWinningBet(bet: RouletteBet, n: number): boolean {
  switch (bet.kind) {
    case "straight":
      return bet.number === n;
    case "color":
      return n !== 0 && pocketColor(n) === bet.color;
    case "parity":
      return n !== 0 && (n % 2 === 0 ? "even" : "odd") === bet.parity;
    case "half":
      return n !== 0 && (n <= 18 ? "low" : "high") === bet.half;
    case "dozen":
      return n !== 0 && Math.ceil(n / 12) === bet.dozen;
  }
}

/** Credits returned to the player for a resolved bet (0 when lost, stake + winnings when won) */
export function settleBet(bet: RouletteBet, stake: number, n: number): number {
  return isWinningBet(bet, n) ? stake * (betPayout(bet) + 1) : 0;
}

/** Uniformly random winning pocket index in `WHEEL_ORDER` */
export function spinPocketIndex(random: () => number = Math.random): number {
  return Math.floor(random() * POCKET_COUNT) % POCKET_COUNT;
}
