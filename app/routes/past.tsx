import type { Route } from "./+types/past";
import Musee from "../pages/PastMuseum/Musee";

export function meta({}: Route.MetaArgs) {
  return [
    { title: "Musée du Passé" },
    {
      name: "description",
      content: "Les objets numériques de 2006 à 2019, exposés salle par salle comme des œuvres anciennes.",
    },
  ];
}

export default function PastRoute() {
  return <Musee />;
}
