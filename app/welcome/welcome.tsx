import { Link } from "react-router";

const pages = [
  { to: "/was", text: "Musée passé" },
  { to: "/is", text: "Musée présent" },
  { to: "/will", text: "Musée futur" },
];

export function Welcome() {
  return (
    <main className="flex min-h-screen items-center justify-center">
      <nav className="flex gap-8">
        {pages.map(({ to, text }) => (
          <Link key={to} to={to} className="text-blue-700 hover:underline dark:text-blue-500">
            {text}
          </Link>
        ))}
      </nav>
    </main>
  );
}
