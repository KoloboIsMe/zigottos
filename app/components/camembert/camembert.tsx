
import "./camembert.css";

type DonneeCamembert = {
  label: string;
  valeur: number;
  couleur: string;
};

type CamembertProps = {
  titre: string;
  donnees: DonneeCamembert[];
};

const formatPourcentage = new Intl.NumberFormat("fr-FR", {
  style: "percent",
  maximumFractionDigits: 1,
});

export default function Camembert({ titre, donnees }: CamembertProps) {
  const total = donnees.reduce((somme, item) => somme + item.valeur, 0);

  if (total === 0) {
    return <p>Aucune réponse à afficher.</p>;
  }

  let position = 0;

  const segments = donnees.map((item) => {
    const debut = position;
    const proportion = item.valeur / total;
    position += proportion * 100;

    return { ...item, debut, fin: position, proportion };
  });

  const couleurs = segments
    .map(({ couleur, debut, fin }) => `${couleur} ${debut}% ${fin}%`)
    .join(", ");

  return (
    <figure className="camembert">
      <figcaption>{titre}</figcaption>

      <div className="camembert__contenu">
        <div
          className="camembert__graphique"
          style={{ background: `conic-gradient(${couleurs})` }}
          aria-hidden="true"
        />

        <ul className="camembert__legende">
          {segments.map(({ label, couleur, proportion }) => (
            <li key={label}>
              <span
                className="camembert__pastille"
                style={{ backgroundColor: couleur }}
                aria-hidden="true"
              />
              <span>{label}</span>
              <strong>{formatPourcentage.format(proportion)}</strong>
            </li>
          ))}
        </ul>
      </div>
    </figure>
  );
}