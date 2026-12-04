// <Present3D /> : le Présent en vue à la première personne. On arrive par la
// porte du musée du Passé et l'on remonte une avenue de nuit, de 2020 à
// aujourd'hui : chaque chapitre de la frise (app/routes/data.ts) y est un
// objet exposé sur un socle (objets.jsx), avec son cartel et son chiffre clé ;
// E ouvre le chapitre complet, graphiques compris. Une boule de neige
// roule devant le visiteur et grossit à mesure qu'il avance : l'effet boule
// de neige. Octet, la mascotte du musée, est venu avec lui.
//
// Même moteur que le musée du Passé (PastMuseum/composants/visite/Visite3D.jsx),
// mais un tout autre monde : lumière froide, verre, grille au sol.
import { useRef, useState } from "react";
import { sections } from "../../routes/data";
import { Compteur, Plan as Chapitre } from "../../routes/Chapitre";
import "../../routes/frise.css";
import Visite3D from "../PastMuseum/composants/visite/Visite3D.jsx";
import { Plan } from "../PastMuseum/composants/visite/Piece.jsx";
import { ACCUEIL, construirePlan, DIM, EXPO, PARTITION_PRESENT } from "./planPresent.js";
import { OBJETS, Groupe, Pave, Socle, SOCLE } from "./objets.jsx";
import "./present3d.css";

const PLAN = construirePlan(sections);
const { L, P } = DIM;

// Flocons qui tombent dans une zone : positions tirées une fois pour toutes
// (chaque flocon animé est un calque à part : on en garde peu par zone)
const FLOCONS = Array.from({ length: 10 }, (_, i) => ({
  x: ((i * 397) % L) - L / 2,
  dz: ((i * 613) % P) - P / 2,
  y: -260 - ((i * 131) % 380),
  retard: -((i * 1.37) % 9),
  duree: 7 + ((i * 7) % 5),
}));

// Typographie française : espaces insécables devant : ; ? ! » et après «,
// pour qu'aucun signe ne se retrouve seul en début de ligne
const fr = (t) => t?.replace(/ ([:;?!»])/g, "\u00a0$1").replace(/« /g, "«\u00a0");

// Hauteur du cartel selon ce qu'il a à dire (rien ne doit être coupé)
function hauteurCartel(s) {
  const lignes = (t, parLigne) => Math.ceil((t?.length ?? 0) / parLigne);
  return (
    24 +
    lignes(s.titre, 24) * 6 +
    lignes(s.resume, 48) * 4.4 +
    (s.chiffre ? 6 + Math.max(10, lignes(s.chiffre.legende, 34) * 3.4) : 0) +
    (s.pistes ? s.pistes.slice(0, 2).reduce((h, p) => h + lignes(p, 56) * 3.6 + 1, 2) : 0)
  );
}

// Le cartel sur pied, à côté du socle : ce qu'il faut savoir du chapitre,
// en un coup d'œil (date, titre, résumé, chiffre clé, détails et source)
function Cartel({ s, actif }) {
  return (
    <div className={`p3-cartel${s.genre === "alerte" ? " faille" : ""}`}>
      <header>
        <span>{s.theme}</span>
        <time>{s.annee}</time>
      </header>
      <h3>{fr(s.titre)}</h3>
      {s.resume && <p className="p3-cartel-resume">{fr(s.resume)}</p>}
      {s.chiffre && <Compteur chiffre={{ ...s.chiffre, legende: fr(s.chiffre.legende) }} actif={actif} />}
      {s.pistes && (
        <ul>
          {s.pistes.slice(0, 2).map((p) => (
            <li key={p}>{fr(p)}</li>
          ))}
        </ul>
      )}
      <footer>
        {s.source && <span>Source : {s.source.nom}</span>}
        <kbd>E</kbd> lire le chapitre
      </footer>
    </div>
  );
}

// Un chapitre exposé, sur un podium : l'objet sur son socle, côté mur, et son
// cartel sur pied, côté allée, tourné vers le visiteur qui arrive
const PODIUM = { l: 280, p: 180, h: 6 };
function Exposition({ s, expo, actif }) {
  const { Objet, nom, date } = OBJETS[s.id] ?? {};
  const { cote } = expo;
  const hc = hauteurCartel(s);
  return (
    <Groupe x={expo.x} z={expo.z} ry={expo.ry} echelle={EXPO.echelle} className={`p3-expo${s.genre === "alerte" ? " faille" : ""}`}>
      <Pave
        y={0}
        w={PODIUM.l}
        h={PODIUM.h}
        d={PODIUM.p}
        fond="linear-gradient(#262c47, #141830)"
        fonds={{ dessus: "linear-gradient(160deg, #1d2240, #11142a)" }}
        className="p3-podium"
      />
      <Groupe y={-PODIUM.h}>
        {/* L'objet, sur son socle, éclairé par un projecteur */}
        <Groupe x={cote * 50}>
          <Plan w={220} h={220} y={-0.5} rx={90} className="p3-halo" />
          <Plan w={150} h={420} y={-SOCLE.h - 210 + 40} className="p3-faisceau" />
          <Plan w={150} h={420} y={-SOCLE.h - 210 + 40} ry={90} className="p3-faisceau" />
          <Socle nom={nom} date={date} />
          {Objet && (
            <Groupe y={-SOCLE.h}>
              <Objet />
            </Groupe>
          )}
        </Groupe>
        {/* Le cartel, côté allée, un peu devant le socle */}
        <Groupe x={-cote * 85} z={45} ry={-cote * 22}>
          <Pave y={0} w={26} h={2} d={20} fond="#9da3b0" />
          <Pave y={-2} w={4} h={66} d={4} fond="linear-gradient(90deg, #8d93a1, #d3d7df, #7a808e)" />
          {/* La plaque, droite et épaisse, au bout du pied */}
          <Pave
            y={-66}
            w={84}
            h={hc}
            d={4}
            fond="linear-gradient(90deg, #c9ced8, #eef1f6, #b9bfcb)"
            fonds={{ avant: "linear-gradient(160deg, #ffffff, #eef1f7)" }}
            nettete={3}
            className="p3-plan-cartel"
            avant={<Cartel s={s} actif={actif} />}
          />
        </Groupe>
      </Groupe>
    </Groupe>
  );
}

// Une porte lumineuse : vers le Passé (au départ, derrière soi) ou le Futur
// (au bout, plus grande : un portail ouvert sur le ciel étoilé du Futur)
function Porte({ z, ry, petit, grand, futur }) {
  const w = futur ? 380 : 300;
  const h = futur ? 460 : 340;
  return (
    <>
      <Plan w={w} h={h} y={-h / 2} z={z} ry={ry} className={`p3-porte${futur ? " p3-porte-futur" : ""}`} />
      <Plan w={420} h={90} y={-h - 60} z={z} ry={ry} net className="p3-porte-titre p3-holo">
        <small>{petit}</small>
        <span>{grand}</span>
      </Plan>
      {futur && (
        // Un chemin de lumière mène à la porte
        <Plan w={140} h={DIM.P * 0.8} y={-0.5} z={z + (DIM.P * 0.8) / 2} rx={90} className="p3-chemin-futur" />
      )}
    </>
  );
}

// L'accueil, comme le hall du musée du Passé : bienvenue à gauche, plan de
// la visite à droite (chaque zone, son numéro et sa date)
function Accueil({ z }) {
  const panneau = (cote, contenu) => (
    <>
      {/* Mis en page en grand, puis réduit : le panneau entier tient dans la vue */}
      <Groupe x={cote * ACCUEIL.x} z={z} ry={-cote * ACCUEIL.angle} echelle={ACCUEIL.echelle}>
        <Plan w={ACCUEIL.l} h={ACCUEIL.h} y={-30 / ACCUEIL.echelle - ACCUEIL.h / 2} net zoom className="p3-accueil p3-holo">
          {contenu}
        </Plan>
      </Groupe>
      <Pave
        x={cote * ACCUEIL.x}
        z={z}
        y={0}
        w={ACCUEIL.l * ACCUEIL.echelle * 0.5}
        h={8}
        d={30}
        fond="linear-gradient(#2a3150, #10142a)"
        dessus={<div className="p3-emetteur" />}
      />
    </>
  );
  return (
    <>
      {panneau(
        -1,
        <>
          <small>Section II · 2020 → 2026</small>
          <h2>Bienvenue dans le Présent</h2>
          <p>
            De la pandémie aux algorithmes, six années où le numérique s'est emballé, comme une boule de neige qui
            grossit en roulant.
          </p>
          <p>
            Remontez l'avenue : chaque chapitre est un objet exposé. Approchez-vous et appuyez sur <kbd>E</kbd> pour
            le lire en entier.
          </p>
          <p className="p3-accueil-fin">Au bout de l'avenue, une porte mène au Futur.</p>
        </>,
      )}
      {panneau(
        1,
        <>
          <small>Plan de la visite</small>
          <ol className="p3-accueil-plan">
            {PLAN.pieces.slice(1).map((p, i) => (
              <li key={p.id} className={p.section.genre === "alerte" || p.section.genre === "rupture" ? "faille" : ""}>
                <b>{i + 1}</b>
                <span>{p.section.titre}</span>
                <i>{p.section.annee ?? ""}</i>
              </li>
            ))}
          </ol>
        </>,
      )}
    </>
  );
}

function Zone({ piece, actif }) {
  const { section: s, z0, z1 } = piece;
  const zc = (z0 + z1) / 2;
  const premiere = z0 === 0;
  const derniere = piece === PLAN.pieces.at(-1);
  return (
    <div className={`p3-zone p3-${s.genre}`}>
      {/* Sol : grille lumineuse, allée centrale et bords de l'avenue */}
      <Plan w={L} h={P} y={0} z={zc} rx={90} className="p3-sol" />
      <Plan w={6} h={P} x={-L / 2 + 30} y={-1} z={zc} rx={90} className="p3-bord" />
      <Plan w={6} h={P} x={L / 2 - 30} y={-1} z={zc} rx={90} className="p3-bord" />
      {s.genre === "rupture" && <Plan w={L} h={P} y={-1} z={zc} rx={90} className="p3-fissures" />}

      {/* Colonnes de lumière à l'entrée de la zone */}
      {[-1, 1].map((c) =>
        [0, 90].map((ry) => (
          <Plan key={`${c}${ry}`} w={26} h={640} x={c * (L / 2 - 60)} y={-320} z={z0 - 20} ry={ry} className="p3-colonne" />
        )),
      )}

      {/* Flocons */}
      {FLOCONS.map((f, i) => (
        <Plan
          key={i}
          w={8}
          h={8}
          x={f.x}
          y={f.y}
          z={zc + f.dz}
          className="p3-flocon"
          style={{ animationDelay: `${f.retard}s`, animationDuration: `${f.duree}s` }}
        />
      ))}

      {piece.expo && <Exposition s={s} expo={piece.expo} actif={actif} />}
      {piece.accueil && <Accueil z={piece.accueil.z} />}

      {piece.arche && (
        <>
          {/* Le titre flotte : c'est un hologramme, projeté depuis une borne au sol */}
          <Pave y={0} z={piece.arche.z} w={460} h={8} d={36} fond="linear-gradient(#2a3150, #10142a)" dessus={<div className="p3-emetteur" />} />
        </>
      )}
      {piece.arche && (
        <Plan w={L - 160} h={300} y={-330} z={piece.arche.z} net zoom className={`p3-arche p3-holo ${s.genre}`}>
          {s.genre === "intro" && <small>2020 → 2026</small>}
          <h2>{s.titre}</h2>
          {s.resume && <p>{s.resume}</p>}
        </Plan>
      )}

      {premiere && <Porte z={-2} ry={180} petit="Sortie" grand="Le Passé" />}
      {derniere && <Porte z={z1 + 2} ry={0} petit="Suite de la visite" grand="Le Futur" futur />}
    </div>
  );
}

// La boule de neige : toujours face au visiteur, elle roule devant lui et
// grossit avec le chemin parcouru, puis s'arrête dans la dernière zone
function BouleDeNeige({ refBoule }) {
  return (
    <div ref={refBoule} className="p3-boule-porteur">
      <div className="p3-boule">
        <i />
      </div>
    </div>
  );
}
const BOULE = { avance: 2100, rMin: 40, rMax: 260, arretX: -420 };
const zArret = (PLAN.pieces.at(-1).z0 + PLAN.pieces.at(-1).z1) / 2;
function placerBoule(el, c) {
  if (!el) return;
  const progres = Math.max(0, Math.min(1, -c.z / PLAN.longueur));
  const r = BOULE.rMin + progres * (BOULE.rMax - BOULE.rMin);
  const z = Math.max(c.z - BOULE.avance, zArret);
  const arrivee = Math.max(0, Math.min(1, (zArret + BOULE.avance - c.z) / 600));
  const x = arrivee * BOULE.arretX;
  el.style.transform = `translate3d(${x}px, ${-r}px, ${z}px) rotateY(${-c.yaw}deg) scale(${r / 260})`;
  el.style.setProperty("--roule", `${(-z / (2 * Math.PI * r)) * 360}deg`);
}

function Loupe(ci) {
  if (ci.type !== "chapitre") return null;
  const s = ci.section;
  return {
    label: s.titre,
    className: "p3-loupe",
    contenu: (
      <div className="frise p3-loupe-frise" data-genre={s.genre}>
        <section className={`plan ${s.genre} actif`}>
          <Chapitre s={s} actif />
        </section>
      </div>
    ),
  };
}

function Bandeau(piece) {
  const s = piece.section;
  if (s.genre !== "chapitre" && s.genre !== "alerte") return null;
  return (
    <>
      <p>
        {s.theme}
        {s.annee && ` · ${s.annee}`}
      </p>
      <h2>{s.titre}</h2>
    </>
  );
}

// Le plan en haut, comme celui du musée du Passé : un bouton par zone. Pas de
// raccourci vers le Passé : pour y revenir, il faut retrouver sa porte.
function PlanDuPresent({ ici, allerA }) {
  return (
    <nav className="p3-plan" aria-label="Plan du Présent">
      <span className="p3-plan-epoque actuelle">Présent</span>
      {PLAN.pieces.map((p, i) => (
        <button
          key={p.id}
          type="button"
          className={p.id === ici ? "on" : p.section.genre === "alerte" || p.section.genre === "rupture" ? "faille" : ""}
          onClick={() => allerA(p.id)}
          aria-current={p.id === ici}
          title={p.titre}
        >
          {i === 0 ? "◆" : i}
        </button>
      ))}
    </nav>
  );
}

// Le menu (au début et à chaque Échap) : le même dans les trois époques
const MENU = {
  theme: "present",
  section: "Section II",
  titre: "Le Présent",
  enPlus: [["0 à 9", "Changer de zone"]],
};

export default function Present3D() {
  const boule = useRef(null);
  const [ici, setIci] = useState(PLAN.pieces[0].id);
  // Demande de déplacement (un nouvel objet à chaque fois, comme au Passé)
  const [demande, setDemande] = useState(null);
  return (
    <div className="p3-page">
      <PlanDuPresent
        ici={ici}
        allerA={(id) => {
          setIci(id);
          setDemande({ id });
        }}
      />
      <Visite3D
        plan={PLAN}
        className="p3"
        focale={0.32} // un peu dézoomé : on voit les objets et leurs cartels en entier
        label="Le Présent en vue à la première personne, avec Octet, la mascotte"
        // Un cartel s'anime (compteur) dès qu'il est en vue : dans la
        // zone du visiteur ou dans les deux suivantes
        rendrePiece={(p, i, _, ici) => <Zone piece={p} actif={i >= ici && i <= ici + 2} />}
        decor={<BouleDeNeige refBoule={boule} />}
        aChaqueImage={(c) => placerBoule(boule.current, c)}
        loupe={Loupe}
        action={(ci) => (ci.type === "chapitre" ? "ouvrir le chapitre" : "y aller")}
        bandeau={Bandeau}
        allerA={demande}
        onSalle={setIci}
        miniplan={false}
        partition={PARTITION_PRESENT}
        cleSon="present-son"
        menu={MENU}
      />
    </div>
  );
}
