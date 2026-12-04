import type { Outcome } from "./blackjackLogic";
import type { PocketColor, RouletteBet } from "./rouletteLogic";

/** French interface strings of the sky casino (fictional credits only) */
export const CASINO_TEXT = {
  portalLabel: "CASINO",
  portalSubtitle: "JETONS FICTIFS",
  exitLabel: "MUSÉE",
  enterHint: "Entrer dans le casino",
  exitHint: "Retourner au musée",
  rouletteHint: "Jouer à la roulette",
  blackjackHint: "Jouer au blackjack",
  kioskScreen: "ROULETTE",
  fictionalNotice: "Crédits fictifs : aucun argent réel n'est en jeu.",
  balance: "Solde",
  credits: "crédits",
  resetBalance: "Remettre le solde à zéro",
  stake: "Mise",
  close: "Fermer",
  resume: "Reprendre l'exploration",
  notEnough: "Solde insuffisant pour cette mise.",
  roulette: {
    title: "Roulette européenne",
    betType: "Type de pari",
    number: "Numéro (0 à 36)",
    spin: "Lancer la roue",
    spinning: "La roue tourne…",
    result: (n: number, color: PocketColor) => `Résultat : ${n} ${COLOR_LABEL[color]}`,
    won: (amount: number) => `Gagné ! Vous récupérez ${amount} crédits.`,
    lost: "Perdu.",
  },
  blackjack: {
    title: "Blackjack",
    rules: "Le croupier tire jusqu'à 16 et reste à 17. Le blackjack paie 3 pour 2.",
    deal: "Distribuer",
    hit: "Tirer",
    stand: "Rester",
    double: "Doubler",
    newRound: "Nouvelle partie",
    player: "Votre main",
    dealer: "Main du croupier",
    hiddenCard: "carte cachée",
    total: "total",
    croupierLines: {
      betting: "Faites vos jeux.",
      playerTurn: "À vous de jouer.",
      dealerTurn: "Je révèle ma carte…",
    },
    outcomes: {
      blackjack: "Blackjack ! Superbe main.",
      win: "Vous gagnez cette manche.",
      push: "Égalité, votre mise vous est rendue.",
      lose: "La maison l'emporte.",
      bust: "Vous dépassez 21.",
    } satisfies Record<Outcome, string>,
  },
} as const;

const COLOR_LABEL: Record<PocketColor, string> = { green: "vert", red: "rouge", black: "noir" };

export type BetKind = RouletteBet["kind"];

/** Options of the roulette bet selector (value → label, payout shown to the player) */
export const BET_OPTIONS: { value: string; label: string; bet: RouletteBet | null }[] = [
  { value: "straight", label: "Plein (un numéro) — paie 35 pour 1", bet: null },
  { value: "red", label: "Rouge — paie 1 pour 1", bet: { kind: "color", color: "red" } },
  { value: "black", label: "Noir — paie 1 pour 1", bet: { kind: "color", color: "black" } },
  { value: "even", label: "Pair — paie 1 pour 1", bet: { kind: "parity", parity: "even" } },
  { value: "odd", label: "Impair — paie 1 pour 1", bet: { kind: "parity", parity: "odd" } },
  { value: "low", label: "Manque (1-18) — paie 1 pour 1", bet: { kind: "half", half: "low" } },
  { value: "high", label: "Passe (19-36) — paie 1 pour 1", bet: { kind: "half", half: "high" } },
  { value: "dozen1", label: "1re douzaine (1-12) — paie 2 pour 1", bet: { kind: "dozen", dozen: 1 } },
  { value: "dozen2", label: "2e douzaine (13-24) — paie 2 pour 1", bet: { kind: "dozen", dozen: 2 } },
  { value: "dozen3", label: "3e douzaine (25-36) — paie 2 pour 1", bet: { kind: "dozen", dozen: 3 } },
];

const SUIT_LABEL = { spades: "pique", hearts: "cœur", diamonds: "carreau", clubs: "trèfle" } as const;
const RANK_LABEL: Record<string, string> = { A: "As", J: "Valet", Q: "Dame", K: "Roi" };

/** Screen-reader friendly card name, e.g. "Dame de cœur" */
export function cardLabel(card: { rank: string; suit: keyof typeof SUIT_LABEL }): string {
  return `${RANK_LABEL[card.rank] ?? card.rank} de ${SUIT_LABEL[card.suit]}`;
}
