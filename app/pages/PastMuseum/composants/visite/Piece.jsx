// <Piece piece={...} /> : une salle (ou le hall) en trois dimensions,
// faite de plans HTML placés avec des transformations CSS 3D :
// sol, plafond, murs, portes, œuvres, socles et bancs.
// Les couleurs viennent du décor de la salle (donnees/salles.js).
import Oeuvre from "../Oeuvre.jsx";
import { DIM, SOCLE, OEUVRE_MUR, OEUVRE_SOCLE, OEUVRE_PLAFOND } from "./plan3d.js";

const { L, P, H, EP, PORTE_L, PORTE_H } = DIM;
const RAPPORT = 330 / 240; // proportions des dessins (viewBox 240 × 330)

// Le navigateur dessine un plan 3D à sa taille d'origine puis l'agrandit quand
// on s'approche : le texte et les dessins deviennent flous. Les plans « nets »
// sont donc dessinés NETTETE fois plus grands, puis réduits en 3D.
const NETTETE = 3;

// Un plan de w × h, centré en (x, y, z), tourné de ry (autour de la verticale)
// puis de rx. Sans rotation, sa face visible regarde vers +z.
export function Plan({ w, h, x = 0, y = 0, z = 0, ry = 0, rx = 0, net = false, className = "", style, children }) {
  const rotation = `rotateY(${ry}deg) rotateX(${rx}deg)`;
  if (!net) {
    return (
      <div
        className={`v-plan ${className}`}
        style={{ width: w, height: h, transform: `translate3d(${x - w / 2}px, ${y - h / 2}px, ${z}px) ${rotation}`, ...style }}
      >
        {children}
      </div>
    );
  }
  const k = NETTETE;
  return (
    <div
      className="v-plan"
      style={{
        width: w * k,
        height: h * k,
        transform: `translate3d(${x - (w * k) / 2}px, ${y - (h * k) / 2}px, ${z}px) ${rotation} scale(${1 / k})`,
      }}
    >
      <div className={`v-plan-contenu ${className}`} style={{ width: w, height: h, transform: `scale(${k})`, ...style }}>
        {children}
      </div>
    </div>
  );
}

// Un pavé posé au sol (y = bas), sans face de dessous
function Boite({ x, z, w, d, h, y = 0, className, face }) {
  const cy = y - h / 2;
  return (
    <>
      <Plan w={w} h={h} x={x} y={cy} z={z + d / 2} net={!!face} className={`${className} v-face`}>
        {face}
      </Plan>
      <Plan w={w} h={h} x={x} y={cy} z={z - d / 2} ry={180} net={!!face} className={`${className} v-face`}>
        {face}
      </Plan>
      <Plan w={d} h={h} x={x - w / 2} y={cy} z={z} ry={-90} className={`${className} v-face-cote`} />
      <Plan w={d} h={h} x={x + w / 2} y={cy} z={z} ry={90} className={`${className} v-face-cote`} />
      <Plan w={w} h={d} x={x} y={y - h} z={z} rx={90} className={`${className} v-face-dessus`} />
    </>
  );
}

// Un mur d'un bord à l'autre de la salle, percé d'une porte ou non
function MurTraversant({ z, ry, porte }) {
  if (!porte) return <Plan w={L} h={H} y={-H / 2} z={z} ry={ry} className="v-mur" />;
  const cote = (L - PORTE_L) / 2;
  return (
    <>
      <Plan w={cote} h={H} x={-(L + PORTE_L) / 4} y={-H / 2} z={z} ry={ry} className="v-mur" />
      <Plan w={cote} h={H} x={(L + PORTE_L) / 4} y={-H / 2} z={z} ry={ry} className="v-mur" />
      <Plan w={PORTE_L} h={H - PORTE_H} y={-(H + PORTE_H) / 2} z={z} ry={ry} className="v-linteau" />
    </>
  );
}

// L'épaisseur d'une ouverture : montants et dessous du linteau
function Embrasure({ z }) {
  return (
    <>
      <Plan w={EP} h={PORTE_H} x={-PORTE_L / 2} y={-PORTE_H / 2} z={z} ry={90} className="v-montant" />
      <Plan w={EP} h={PORTE_H} x={PORTE_L / 2} y={-PORTE_H / 2} z={z} ry={-90} className="v-montant" />
      <Plan w={PORTE_L} h={EP} y={-PORTE_H} z={z} rx={-90} className="v-montant" />
    </>
  );
}

// Une porte fermée dans un mur plein (entrée du hall, sortie vers le Présent)
function PorteFermee({ z, ry, titre, sousTitre }) {
  const decale = ry === 180 ? -2 : 2;
  return (
    <>
      <Plan w={PORTE_L - 20} h={PORTE_H - 10} y={-(PORTE_H - 10) / 2} z={z + decale} ry={ry} className="v-porte">
        <span className="v-poignee" />
      </Plan>
      <Plaque z={z + decale} ry={ry} petit={sousTitre} grand={titre} />
    </>
  );
}

// La plaque au-dessus d'une porte
function Plaque({ z, ry, petit, grand }) {
  return (
    <Plan w={340} h={78} y={-(H + PORTE_H) / 2} z={z} ry={ry} net className="v-plaque">
      <small>{petit}</small>
      <span>{grand}</span>
    </Plan>
  );
}

// Petit cartel accroché à côté d'une œuvre
function Etiquette({ oeuvre }) {
  return (
    <>
      <strong>{oeuvre.nom}</strong>
      {oeuvre.date ?? oeuvre.annee}
      <em>{oeuvre.presentation.genre}</em>
    </>
  );
}

function OeuvreMurale({ item }) {
  const { oeuvre, cote, x, z } = item;
  const ry = cote < 0 ? 90 : -90; // tournée vers l'intérieur de la salle
  const w = OEUVRE_MUR.l;
  const h = w * RAPPORT;
  // « À droite de l'œuvre », pour quelqu'un qui la regarde
  const droite = cote < 0 ? -1 : 1;
  return (
    <>
      <Plan w={440} h={500} x={x - cote} y={-200} z={z} ry={ry} className="v-halo" />
      <Plan w={w} h={h} x={x - 4 * cote} y={OEUVRE_MUR.y} z={z} ry={ry} net className="v-oeuvre">
        <Oeuvre oeuvre={oeuvre} />
      </Plan>
      <Plan w={112} h={84} x={x - 2 * cote} y={-150} z={z + droite * (w / 2 + 76)} ry={ry} net className="v-etiquette">
        <Etiquette oeuvre={oeuvre} />
      </Plan>
    </>
  );
}

function OeuvreAuCentre({ item }) {
  const { oeuvre, type, x, z } = item;

  if (type === "chevalet") {
    return (
      <>
        <Plan w={8} h={260} x={-80} y={-130} z={z} className="v-pied" />
        <Plan w={8} h={260} x={80} y={-130} z={z} className="v-pied" />
        {[0, 180].map((ry) => (
          <Plan key={ry} w={210} h={140} y={-175} z={z + (ry ? -3 : 3)} ry={ry} net className="v-chevalet">
            <small>Salle en préparation</small>
            <span>De nouvelles œuvres arrivent bientôt.</span>
          </Plan>
        ))}
      </>
    );
  }

  if (type === "plafond") {
    const w = OEUVRE_PLAFOND.l;
    const h = w * RAPPORT;
    return [0, 180].map((ry) => (
      <Plan key={ry} w={w} h={h} x={x} y={-H + h / 2} z={z} ry={ry} net className="v-oeuvre">
        <Oeuvre oeuvre={oeuvre} />
      </Plan>
    ));
  }

  // Socle : l'objet est visible des deux côtés
  const w = OEUVRE_SOCLE.l;
  const h = w * RAPPORT;
  return (
    <>
      <Plan w={420} h={420} x={x} y={-1} z={z} rx={90} className="v-halo v-halo-sol" />
      <Boite
        x={x}
        z={z}
        w={SOCLE.l}
        d={SOCLE.p}
        h={SOCLE.h}
        className="v-socle"
        face={
          <span className="v-socle-texte">
            <strong>{oeuvre.nom}</strong>
            {oeuvre.date ?? oeuvre.annee}
          </span>
        }
      />
      {[0, 180].map((ry) => (
        <Plan key={ry} w={w} h={h} x={x} y={-SOCLE.h - h / 2} z={z} ry={ry} net className="v-oeuvre">
          <Oeuvre oeuvre={oeuvre} />
        </Plan>
      ))}
    </>
  );
}

function Banc({ banc }) {
  return (
    <>
      <Boite x={banc.x} z={banc.z} w={banc.l} d={banc.p} h={36} className="v-banc-pied" />
      <Boite x={banc.x} z={banc.z} w={banc.l} d={banc.p} h={10} y={-36} className="v-banc" />
    </>
  );
}

// Contenu propre au hall : titre, introduction et plan des salles
function Hall({ salles, zi0, zi1 }) {
  const prof = zi0 - zi1;
  const zc = (zi0 + zi1) / 2;
  return (
    <>
      <Plan w={300} h={260} x={-(L + PORTE_L) / 4} y={-200} z={zi1 + 1} net className="v-texte-mural">
        <small>Musée du</small>
        <span>Passé</span>
      </Plan>
      <Plan w={300} h={260} x={(L + PORTE_L) / 4} y={-200} z={zi1 + 1} net className="v-texte-mural">
        <span>2006</span>
        <small>-</small>
        <span>2019</span>
      </Plan>
      <Plan w={Math.min(440, prof - 80)} h={250} x={-L / 2 + 2} y={-200} z={zc} ry={90} net className="v-panneau">
        <h2>Bienvenue</h2>
        <p>
          Les objets numériques de 2006 à 2019, exposés salle par salle comme des œuvres anciennes : gravure,
          tapisserie, lustre, automate…
        </p>
        <p>Approchez-vous d'une œuvre pour lire son cartel.</p>
      </Plan>
      <Plan w={Math.min(440, prof - 80)} h={250} x={L / 2 - 2} y={-200} z={zc} ry={-90} net className="v-panneau">
        <h2>Plan de la visite</h2>
        <ol>
          {salles.map((s) => (
            <li key={s.id}>
              <b>{s.numero}</b> {s.titre} <i>{s.periode}</i>
            </li>
          ))}
        </ol>
      </Plan>
      <PorteFermee z={zi0} ry={180} titre="Accueil" sousTitre="Sortie" />
    </>
  );
}

export default function Piece({ piece, salles }) {
  const { decor, z0, z1, salle } = piece;
  const zi0 = z0 - EP / 2;
  const zi1 = z1 + EP / 2;
  const prof = zi0 - zi1;
  const zc = (z0 + z1) / 2;
  const theme = {
    "--mur": decor.mur,
    "--lambris": decor.lambris,
    "--texte": decor.texte,
    "--accent": decor.accent,
    "--cartel-fond": decor.cartelFond,
    "--cartel-texte": decor.cartelTexte,
    "--police-titre": decor.policeTitre,
  };
  const suivante = piece.suivante;

  return (
    <div className="v-piece" style={theme} data-piece={piece.id}>
      <Plan w={L} h={P} y={0} z={zc} rx={90} className={`v-sol v-sol-${decor.sol}`} />
      <Plan w={L} h={z0 - z1} y={-H} z={zc} rx={-90} className="v-plafond" />
      <Plan w={prof} h={H} x={-L / 2} y={-H / 2} z={zc} ry={90} className="v-mur" />
      <Plan w={prof} h={H} x={L / 2} y={-H / 2} z={zc} ry={-90} className="v-mur" />

      <MurTraversant z={zi0} ry={180} porte={piece.porteArriere} />
      <MurTraversant z={zi1} ry={0} porte={piece.porteAvant} />
      {piece.porteAvant && <Embrasure z={z1} />}
      {piece.porteAvant && suivante && (
        <Plaque z={zi1 + 1} ry={0} petit={`Salle ${suivante.numero} · ${suivante.periode}`} grand={suivante.titre} />
      )}
      {!piece.porteAvant && !piece.hall && (
        <PorteFermee z={zi1} ry={0} titre="Le Présent" sousTitre="Suite de la visite" />
      )}
      {salle && (
        <Plaque z={zi0 - 1} ry={180} petit={`Salle ${salle.numero} · ${salle.periode}`} grand={salle.titre} />
      )}

      {piece.hall && <Hall salles={salles} zi0={zi0} zi1={zi1} />}
      {piece.murs.map((item) => (
        <OeuvreMurale key={item.oeuvre.id} item={item} />
      ))}
      {piece.centre.map((item, i) => (
        <OeuvreAuCentre key={item.oeuvre?.id ?? i} item={item} />
      ))}
      {piece.bancs.map((banc, i) => (
        <Banc key={i} banc={banc} />
      ))}
    </div>
  );
}
