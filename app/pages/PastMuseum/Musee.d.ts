// Types du point d'entrée du musée du passé (écrit en JavaScript),
// pour que les routes TypeScript puissent l'importer.
import type { JSX } from "react";

export default function Musee(props: { salleDeDepart?: string }): JSX.Element;
