import type { Route } from "./+types/present";
import Present3D from "../pages/Present/Present3D";

export function meta({}: Route.MetaArgs) {
  return [
    { title: "Le Présent" },
    {
      name: "description",
      content: "2020 → 2026 : l'effet boule de neige du numérique, à parcourir en 3D.",
    },
  ];
}

export default function PresentRoute() {
  return <Present3D />;
}
