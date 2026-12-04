import type { Route } from "./+types/future";
import { FutureMuseumPage } from "../pages/FutureMuseum/FutureMuseumPage";

export function meta({}: Route.MetaArgs) {
  return [
    { title: "Musée Futur" },
    {
      name: "description",
      content: "Explore the hyper-futuristic procedural 3D Musée Futur.",
    },
  ];
}

export default function FutureRoute() {
  return <FutureMuseumPage />;
}
