/**
 * Layout of a European roulette betting table (French labels) and the bet hidden behind
 * every chip spot. Pure data, no rendering.
 *
 * Inside area: 12 columns of 3 numbers (top row 3, 6 … 36; bottom row 1, 4 … 34).
 * Chip spots form a lattice (i, j):
 * - i = 2c + 1 is the center of column c, i = 2c is the line left of it (i = 0: next to zero);
 * - j = 2r + 1 is the center of row r (r = 0 top), j = 2 / 4 are the lines between rows,
 *   j = 6 is the bottom edge (streets and six lines).
 */
import { betPayout, type RouletteBet } from "./rouletteLogic";

export const BOARD_COLUMNS = 12;
export const LATTICE_I = BOARD_COLUMNS * 2; // 0 … 23
export const LATTICE_J_MIN = 1;
export const LATTICE_J_MAX = 6;

export interface BoardSpot {
  key: string;
  bet: RouletteBet;
  /** French name read by screen readers and shown in the bet list */
  label: string;
  /** Numbers highlighted on hover / focus */
  numbers: number[];
}

/** Number printed at column c (0-11), row r (0 = top) */
export function boardNumber(c: number, r: number): number {
  return 3 * c + (3 - r);
}

const street = (c: number) => [3 * c + 1, 3 * c + 2, 3 * c + 3];
const sorted = (numbers: number[]) => [...numbers].sort((a, b) => a - b);

const payoutText = (bet: RouletteBet) => `paie ${betPayout(bet)} pour 1`;

function insideSpot(name: string, numbers: number[]): BoardSpot {
  const list = sorted(numbers);
  const bet: RouletteBet =
    list.length === 1 ? { kind: "straight", number: list[0] } : { kind: "inside", numbers: list };
  return { key: `in:${list.join("-")}`, bet, label: `${name} ${list.join("-")}, ${payoutText(bet)}`, numbers: list };
}

/** The bet behind lattice spot (i, j), or null where no bet exists */
export function latticeSpot(i: number, j: number): BoardSpot | null {
  if (i < 0 || i >= LATTICE_I || j < LATTICE_J_MIN || j > LATTICE_J_MAX) return null;
  const c = Math.floor(i / 2);
  const onColumn = i % 2 === 1;
  const rowCenter = j % 2 === 1;
  const rAbove = j / 2 - 1;
  const rBelow = j / 2;

  if (j === 6) {
    if (onColumn) return insideSpot("Transversale pleine", street(c));
    if (i === 0) return insideSpot("Carré", [0, 1, 2, 3]);
    return insideSpot("Sixain", [...street(c - 1), ...street(c)]);
  }
  if (onColumn) {
    if (rowCenter) return insideSpot("Plein", [boardNumber(c, (j - 1) / 2)]);
    return insideSpot("Cheval", [boardNumber(c, rAbove), boardNumber(c, rBelow)]);
  }
  // Line left of column c
  if (i === 0) {
    if (rowCenter) return insideSpot("Cheval", [0, boardNumber(0, (j - 1) / 2)]);
    return insideSpot("Transversale", [0, boardNumber(0, rAbove), boardNumber(0, rBelow)]);
  }
  if (rowCenter) {
    const r = (j - 1) / 2;
    return insideSpot("Cheval", [boardNumber(c - 1, r), boardNumber(c, r)]);
  }
  return insideSpot("Carré", [
    boardNumber(c - 1, rAbove),
    boardNumber(c, rAbove),
    boardNumber(c - 1, rBelow),
    boardNumber(c, rBelow),
  ]);
}

export const ZERO_SPOT: BoardSpot = insideSpot("Plein", [0]);

const range = (from: number, to: number) => Array.from({ length: to - from + 1 }, (_, k) => from + k);

function outsideSpot(key: string, name: string, bet: RouletteBet, numbers: number[]): BoardSpot {
  return { key, bet, label: `${name}, ${payoutText(bet)}`, numbers };
}

/** "2 à 1" column bets, listed top row first (as printed on the table) */
export const COLUMN_SPOTS: BoardSpot[] = ([3, 2, 1] as const).map((column) =>
  outsideSpot(
    `col:${column}`,
    `Colonne ${column}`,
    { kind: "column", column },
    range(1, 36).filter((n) => ((n - 1) % 3) + 1 === column)
  )
);

export const DOZEN_SPOTS: BoardSpot[] = ([1, 2, 3] as const).map((dozen) =>
  outsideSpot(
    `dozen:${dozen}`,
    `${dozen === 1 ? "1re" : `${dozen}e`} douzaine (${dozen * 12 - 11}-${dozen * 12})`,
    { kind: "dozen", dozen },
    range(dozen * 12 - 11, dozen * 12)
  )
);

const RED = new Set([1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36]);

/** Even-money row, in table order: Manque, Pair, Rouge, Noir, Impair, Passe */
export const EVEN_MONEY_SPOTS: (BoardSpot & { short: string })[] = [
  { ...outsideSpot("low", "Manque (1-18)", { kind: "half", half: "low" }, range(1, 18)), short: "1-18" },
  { ...outsideSpot("even", "Pair", { kind: "parity", parity: "even" }, range(1, 36).filter((n) => n % 2 === 0)), short: "PAIR" },
  { ...outsideSpot("red", "Rouge", { kind: "color", color: "red" }, range(1, 36).filter((n) => RED.has(n))), short: "ROUGE" },
  { ...outsideSpot("black", "Noir", { kind: "color", color: "black" }, range(1, 36).filter((n) => !RED.has(n))), short: "NOIR" },
  { ...outsideSpot("odd", "Impair", { kind: "parity", parity: "odd" }, range(1, 36).filter((n) => n % 2 === 1)), short: "IMPAIR" },
  { ...outsideSpot("high", "Passe (19-36)", { kind: "half", half: "high" }, range(19, 36)), short: "19-36" },
];
