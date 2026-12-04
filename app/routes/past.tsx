import type { Route } from "./+types/past";
import { useSearchParams } from "react-router";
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

// /was?depuis=present : on revient du Présent, par la dernière salle
// (la salle 1 n'est pas à refaire)
export default function PastRoute() {
  const [params] = useSearchParams();
  return <Musee salleDeDepart={params.get("depuis") === "present" ? "salle-6" : undefined} />;
}
