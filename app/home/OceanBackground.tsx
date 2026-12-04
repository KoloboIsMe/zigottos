/** Décor pur : dégradé, masses d'eau qui dérivent et rayons. Tout est animé en CSS. */
export function OceanBackground() {
  return (
    <div className="ocean-background" aria-hidden="true">
      <i className="ocean-current ocean-current-a" />
      <i className="ocean-current ocean-current-b" />
      <i className="ocean-rays" />
      <i className="ocean-rays ocean-rays-b" />
    </div>
  );
}
