// <Piece piece={...} /> : une salle (ou le hall) en trois dimensions,
// faite de plans HTML placés avec des transformations CSS 3D :
// sol, plafond, murs, portes, œuvres, socles et bancs.
// Les couleurs viennent du décor de la salle (donnees/salles.js).
import { useEffect, useRef, useState } from "react";
import Oeuvre from "../Oeuvre.jsx";
import { DIM, SOCLE, OEUVRE_MUR, OEUVRE_SOCLE, OEUVRE_PLAFOND } from "./plan3d.js";

const { L, P, H, EP, PORTE_L, PORTE_H } = DIM;
const RAPPORT = 330 / 240; // proportions des dessins (viewBox 240 × 330)
// Les copies qui forment l'épaisseur d'un objet coûtent cher (chacune est un
// dessin complet) : on en met au plus TRANCHES_MAX, espacées d'au moins PAS_TRANCHE.
const PAS_TRANCHE = 8; // cm
const TRANCHES_MAX = 6;
const EPAISSEUR = 40; // cm, épaisseur par défaut des objets posés ou suspendus

// Le navigateur dessine un plan 3D à sa taille d'origine puis l'agrandit quand
// on s'approche : le texte et les dessins deviennent flous. Les plans « nets »
// sont donc dessinés NETTETE fois plus grands, puis réduits en 3D.
const NETTETE = 2; // chaque cran coûte cher au GPU (pixels × NETTETE²)

// Un plan de w × h, centré en (x, y, z), tourné de ry (autour de la verticale)
// puis de rx. Sans rotation, sa face visible regarde vers +z.
// Avec « vectoriel », le contenu (un dessin SVG) est directement mis en page à la
// grande taille au lieu d'être agrandi par CSS : ses filtres (patine, grain)
// sont alors calculés en pleine résolution, sinon ils restent pixellisés.
// « deuxFaces » : le plan reste visible de dos (sinon seule sa face avant l'est).
// « nettete » remplace NETTETE pour un plan qu'on voit de très près, et
// « zoom » agrandit son contenu HTML avec la propriété CSS zoom au lieu d'un
// transform : le navigateur le met en page en grand et le dessine vraiment
// en haute résolution (bords arrondis, dégradés et ombres compris).
export function Plan({ w, h, x = 0, y = 0, z = 0, ry = 0, rx = 0, net = false, nettete = NETTETE, zoom = false, vectoriel = false, deuxFaces = false, className = "", style, children }) {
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
  const k = nettete;
  return (
    <div
      className="v-plan"
      style={{
        width: w * k,
        height: h * k,
        transform: `translate3d(${x - (w * k) / 2}px, ${y - (h * k) / 2}px, ${z}px) ${rotation} scale(${1 / k})`,
        ...(deuxFaces && { backfaceVisibility: "visible", WebkitBackfaceVisibility: "visible" }),
      }}
    >
      <div
        className={`v-plan-contenu ${className}`}
        style={
          vectoriel
            ? { width: w * k, height: h * k, ...style }
            : zoom
              ? { width: w, height: h, zoom: k, ...style }
              : { width: w, height: h, transform: `scale(${k})`, ...style }
        }
      >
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
      <Plan w={w} h={h} x={x - 4 * cote} y={OEUVRE_MUR.y} z={z} ry={ry} net vectoriel className="v-oeuvre">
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
            {item.interactive ? (
              <>
                <small>Expérience interactive</small>
                <span>Approchez-vous et appuyez sur E pour entrer.</span>
              </>
            ) : (
              <>
                <small>Salle en préparation</small>
                <span>De nouvelles œuvres arrivent bientôt.</span>
              </>
            )}
          </Plan>
        ))}
      </>
    );
  }

  if (type === "plafond") {
    const w = OEUVRE_PLAFOND.l;
    const h = w * RAPPORT;
    return (
      <ObjetEpais
        oeuvre={oeuvre}
        w={w}
        h={h}
        x={x}
        y={-H + h / 2}
        z={z}
        e={oeuvre.presentation?.epaisseur ?? EPAISSEUR}
        className="v-oeuvre v-oeuvre-posee v-oeuvre-suspendue"
      />
    );
  }

  return <OeuvreSurSocle oeuvre={oeuvre} x={x} z={z} />;
}

// Un objet en volume : la face avant et la face arrière du dessin s'écartent de
// « e » cm, et des copies assombries, serrées entre elles, forment la tranche
// qu'on voit de biais. « enrober » met le dessin dans son cadre.
function ObjetEpais({ oeuvre, w, h, x, y, z, e, className, enrober = (d) => d }) {
  const n = Math.min(TRANCHES_MAX, Math.max(0, Math.ceil(e / PAS_TRANCHE) - 1));
  const tranches = Array.from({ length: n }, (_, i) => -e / 2 + ((i + 1) * e) / (n + 1));
  return (
    <>
      {[0, 180].map((ry) => (
        <Plan key={ry} w={w} h={h} x={x} y={y} z={z + (ry ? -e / 2 : e / 2)} ry={ry} net vectoriel className={className}>
          {enrober(<Oeuvre oeuvre={oeuvre} />)}
        </Plan>
      ))}
      {tranches.map((dz) => (
        // Copies sombres vues de biais : inutile de les dessiner en haute résolution
        <Plan key={dz} w={w} h={h} x={x} y={y} z={z + dz} className={`${className} v-oeuvre-tranche v-deux-faces`}>
          {enrober(<Oeuvre oeuvre={oeuvre} />)}
        </Plan>
      ))}
    </>
  );
}

// Le bas réel de l'objet dans son dessin (unités du viewBox), sans compter
// le faisceau du projecteur ni l'ombre floue portée au sol, qui dépassent.
const IGNORES = '[fill="url(#s4-lumiere)"], [filter="url(#s4-flou)"], defs, style, title, desc, metadata';
function basDuDessin(svg) {
  const echelle = svg.clientWidth / 240;
  if (!echelle) return null;
  let bas = 0;
  for (const el of svg.querySelectorAll("path, rect, circle, ellipse, polygon, polyline, line, text, image, use")) {
    if (el.closest(IGNORES)) continue;
    const bb = el.getBBox();
    const m = el.getCTM();
    if (!bb.width && !bb.height) continue;
    if (!m) continue;
    // Les quatre coins de la boîte, ramenés dans le repère du viewBox
    for (const [px, py] of [[bb.x, bb.y], [bb.x + bb.width, bb.y], [bb.x, bb.y + bb.height], [bb.x + bb.width, bb.y + bb.height]]) {
      bas = Math.max(bas, (m.b * px + m.d * py + m.f) / echelle);
    }
  }
  return bas || null;
}

// Socle : l'objet est visible des deux côtés. Les dessins laissent souvent un
// peu de vide sous l'objet (viewBox 240 × 330) : on mesure où il s'arrête
// vraiment pour le poser pile sur le socle, au lieu de le laisser flotter.
function OeuvreSurSocle({ oeuvre, x, z }) {
  const groupe = useRef(null);
  const [bas, setBas] = useState(330);
  useEffect(() => {
    const svg = groupe.current?.parentElement?.querySelector(`svg[data-oeuvre="${oeuvre.id}"]`);
    if (!svg) return;
    const mesurer = () => {
      const b = basDuDessin(svg);
      if (b) setBas(Math.min(330, b));
      return !!b;
    };
    // Une salle lointaine n'est pas affichée : on mesure quand elle apparaît
    if (mesurer()) return;
    const obs = new ResizeObserver(() => mesurer() && obs.disconnect());
    obs.observe(svg);
    return () => obs.disconnect();
  }, [oeuvre.id]);

  const w = OEUVRE_SOCLE.l;
  const h = w * RAPPORT;
  // Le plan s'arrête au bas de l'objet (le vide du dessin en dessous est
  // rogné) : il ne traverse pas le dessus du socle, ce que Chrome trie mal.
  const hv = (h * bas) / 330;
  return (
    <>
      <span ref={groupe} hidden />
      <Plan w={420} h={420} x={x} y={-1} z={z} rx={90} className="v-halo v-halo-sol" />
      <Boite
        x={x}
        z={z}
        w={SOCLE.l}
        d={SOCLE.p}
        h={SOCLE.h}
        className={`v-socle v-socle-${oeuvre.presentation?.socle ?? "marbre"}`}
        face={
          <span className="v-socle-texte">
            <strong>{oeuvre.nom}</strong>
            {oeuvre.date ?? oeuvre.annee}
          </span>
        }
      />
      <ObjetEpais
        oeuvre={oeuvre}
        w={w}
        h={hv}
        x={x}
        y={-SOCLE.h - hv / 2}
        z={z}
        e={oeuvre.presentation?.epaisseur ?? EPAISSEUR}
        className="v-oeuvre v-oeuvre-posee"
        enrober={(dessin) => <div style={{ height: `${(330 / bas) * 100}%` }}>{dessin}</div>}
      />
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
