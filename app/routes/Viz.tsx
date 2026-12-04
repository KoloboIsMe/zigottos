import { useId, type CSSProperties } from "react";
import type { Viz as VizData } from "./data";
import Camembert from "../components/camembert/camembert";

const fr = (n: number) => n.toLocaleString("fr-FR");

/** Dataviz sans dépendance : il suffit de modifier les données dans data.ts. */
export function Viz({ data }: { data: VizData }) {
  const idAire = useId();
  if (data.type === "jalons") {
    return (
      <ol className="jalons verre">
        {data.points.map((p, i) => (
          <li key={p.date} style={{ "--i": i } as CSSProperties}>
            <strong>{p.date}</strong>
            <span>{p.texte}</span>
          </li>
        ))}
      </ol>
    );
  }

  if (data.type === "camembert") {
    return (
      <div className="viz verre">
        <Camembert titre={data.titre} donnees={data.points} />
      </div>
    );
  }

  const max = (data.type === "barres" && data.max) || Math.max(...data.points.map((p) => p.valeur));

  if (data.type === "barres") {
    return (
      <figure className="viz verre">
        <div className="barres">
          {data.points.map((p, i) => (
            <div className="colonne" key={p.label} style={{ "--i": i, "--h": p.valeur / max } as CSSProperties}>
              <div className="piste">
                <div className="barre"><b>{p.texte ?? fr(p.valeur)}</b></div>
              </div>
              <span>{p.label}</span>
            </div>
          ))}
        </div>
        <figcaption>{data.unite}</figcaption>
      </figure>
    );
  }

  // courbe (abscisses régulièrement espacées)
  const L = 600, H = 260, m = 30;
  const xy = data.points.map((p, i) => [
    m + (i * (L - 2 * m)) / Math.max(1, data.points.length - 1),
    H - m - (p.valeur / max) * (H - 2 * m),
  ]);
  const trace = xy.map(([x, y], i) => `${i ? "L" : "M"}${x},${y}`).join(" ");

  return (
    <figure className="viz verre">
      <svg viewBox={`0 0 ${L} ${H}`} role="img" aria-label={data.points.map((p) => `${p.label} : ${p.valeur}`).join(", ")}>
        <defs>
          <linearGradient id={idAire} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="var(--accent)" stopOpacity=".5" />
            <stop offset="1" stopColor="var(--accent)" stopOpacity="0" />
          </linearGradient>
        </defs>
        <path className="aire" d={`${trace} L${L - m},${H - m} L${m},${H - m} Z`} fill={`url(#${idAire})`} />
        <path className="trace" d={trace} pathLength={1} />
        {xy.map(([x, y], i) => (
          <g key={data.points[i].label} className="point" style={{ "--i": i } as CSSProperties}>
            <circle cx={x} cy={y} r="5" />
            <text x={x} y={y - 12}>{fr(data.points[i].valeur)}</text>
            <text className="axe" x={x} y={H - 6}>{data.points[i].label}</text>
          </g>
        ))}
      </svg>
      <figcaption>{data.unite}</figcaption>
    </figure>
  );
}
