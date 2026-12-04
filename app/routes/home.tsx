import type { Route } from "./+types/home";
import { HomePage } from "../home/HomePage";

export const links: Route.LinksFunction = () => [
  { rel: "stylesheet", href: "https://fonts.googleapis.com/css2?family=Marcellus&display=swap" },
];

export function meta({}: Route.MetaArgs) {
  return [
    { title: "Bienvenue... au musée de nos temps" },
    { name: "description", content: "Trois poissons, trois musées : passé, présent et futur." },
  ];
}

export default function Home() {
  return <HomePage />;
}
