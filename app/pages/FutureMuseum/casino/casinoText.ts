import type { Outcome } from "./blackjackLogic";
import type { PocketColor } from "./rouletteLogic";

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
    tableLabel: "Tapis de roulette",
    insideLabel: "Numéros, chevaux, transversales, carrés et sixains",
    chips: "Jeton",
    chipValue: (value: number) => `Jeton de ${value} crédits`,
    totalStake: "Mise totale",
    history: "Derniers numéros",
    noHistory: "Aucun tirage",
    clear: "Effacer",
    undo: "Annuler",
    rebet: "Rejouer",
    double: "Doubler",
    placeBets: "Placez vos jetons sur le tapis, puis lancez la roue.",
    noMoreBets: "Rien ne va plus…",
    betOn: (label: string, amount: number) => (amount > 0 ? `${label} — mise ${amount}` : label),
    totalResult: (stake: number, payout: number) =>
      payout > 0 ? `Gagné : ${payout} crédits pour ${stake} misés.` : `Perdu : ${stake} crédits misés.`,
    help:
      "Clic : poser un jeton. Clic droit : retirer la mise. Au clavier, flèches pour parcourir le tapis, Entrée pour miser, Suppr pour retirer.",
    columnShort: "2 à 1",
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


const SUIT_LABEL = { spades: "pique", hearts: "cœur", diamonds: "carreau", clubs: "trèfle" } as const;
const RANK_LABEL: Record<string, string> = { A: "As", J: "Valet", Q: "Dame", K: "Roi" };

/** Screen-reader friendly card name, e.g. "Dame de cœur" */
export function cardLabel(card: { rank: string; suit: keyof typeof SUIT_LABEL }): string {
  return `${RANK_LABEL[card.rank] ?? card.rank} de ${SUIT_LABEL[card.suit]}`;
}
