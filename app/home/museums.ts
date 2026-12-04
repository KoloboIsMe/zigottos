export type Era = "past" | "present" | "future";

export type Museum = { era: Era; to: "/was" | "/is" | "/will"; name: string };

// L'ordre du tableau est l'ordre d'affichage (gauche → droite, puis haut → bas).
export const museums: Museum[] = [
  { era: "past", to: "/was", name: "Past Museum" },
  { era: "present", to: "/is", name: "Present Museum" },
  { era: "future", to: "/will", name: "Future Museum" },
];
