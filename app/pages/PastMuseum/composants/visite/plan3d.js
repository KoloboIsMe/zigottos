// Le plan en trois dimensions du musée, calculé à partir des données :
// un hall d'entrée, puis les salles en enfilade, reliées par des portes.
// Chaque œuvre est placée selon sa fiche (presentation.accroche) :
//   "mur"     → accrochée aux murs latéraux, en alternant gauche / droite
//   "socle"   → posée sur un socle, au milieu de la salle
//   "plafond" → suspendue au plafond, au milieu de la salle
//
// Repère (en centimètres, 1 cm = 1 px CSS) :
//   x vers la droite, y vers le bas (le sol est à y = 0), z vers le visiteur.
//   On avance dans le musée vers les z négatifs.

export const DIM = {
  L: 900, // largeur d'une salle
  P: 900, // profondeur d'une salle
  H: 400, // hauteur sous plafond
  EP: 30, // épaisseur des murs entre deux salles
  PORTE_L: 260,
  PORTE_H: 290,
  OEIL: 165, // hauteur des yeux du visiteur
  HALL_P: 560, // profondeur du hall d'entrée
  RAYON: 42, // distance minimale entre le visiteur et un obstacle
};

export const SOCLE = { l: 180, p: 120, h: 95 };
export const OEUVRE_MUR = { l: 190, y: -185 };
export const OEUVRE_SOCLE = { l: 170 };
export const OEUVRE_PLAFOND = { l: 165 };
const BANC = { l: 56, p: 200 };
const CHEVALET = { l: 210, p: 60 };

const DECOR_HALL = {
  mur: "#1E2420",
  lambris: "#161A17",
  sol: "marbre",
  texte: "#F4F1EA",
  accent: "#C9A35B",
  cartelFond: "#F4EEDC",
  cartelTexte: "#2C2C2A",
  policeTitre: "'IM Fell English', Georgia, 'Times New Roman', serif",
  elements: [],
};

// Répartit n positions régulièrement entre deux bornes (sans les bornes)
const repartir = (n, debut, fin) => Array.from({ length: n }, (_, i) => debut + ((i + 1) * (fin - debut)) / (n + 1));

// « interactives » : ids des salles qui sont des expériences en plein écran ;
// leur chevalet, au milieu de la salle, permet d'y entrer.
export function construirePlan(salles, oeuvresDeSalle, interactives = []) {
  const { L, P, EP, HALL_P, PORTE_L } = DIM;
  const pieces = [];
  const obstacles = []; // rectangles au sol : { x0, x1, z0, z1 }
  const cibles = []; // ce que le visiteur peut regarder de près

  pieces.push({
    id: "hall",
    hall: true,
    titre: "Hall d'entrée",
    z0: 0,
    z1: -HALL_P,
    decor: DECOR_HALL,
    porteArriere: false,
    porteAvant: salles.length > 0,
    suivante: salles[0],
    murs: [],
    centre: [],
    bancs: [],
  });
  cibles.push({ type: "porte", id: "porte-accueil", libelle: "Retour à l'accueil", vers: "/", x: 0, z: -EP / 2 });

  let z = -HALL_P;
  salles.forEach((salle, k) => {
    const z0 = z;
    const z1 = z - P;
    const zi0 = z0 - EP / 2; // face intérieure du mur d'entrée
    const zi1 = z1 + EP / 2; // face intérieure du mur du fond
    const zc = (z0 + z1) / 2;
    const derniere = k === salles.length - 1;
    const oeuvres = oeuvresDeSalle(salle.id);
    const accroche = (o) => o.presentation?.accroche ?? "mur";

    // Murs : la première œuvre à gauche, la suivante à droite, etc.
    const auMur = oeuvres.filter((o) => accroche(o) !== "socle" && accroche(o) !== "plafond");
    const murs = [];
    for (const cote of [-1, 1]) {
      const liste = auMur.filter((_, i) => (i % 2 === 0) === (cote === -1));
      repartir(liste.length, zi0, zi1).forEach((zo, j) => {
        murs.push({ oeuvre: liste[j], cote, x: cote * (L / 2), z: zo });
      });
    }

    // Milieu de la salle : socles et lustres, alignés dans l'axe des portes
    const centre = [];
    const socles = oeuvres.filter((o) => accroche(o) === "socle");
    let places;
    if (socles.length === 3) {
      // Trois socles : la première œuvre trône au fond, dans l'axe, et les deux
      // autres l'encadrent plus près de l'entrée. Tout se voit en arrivant,
      // et l'allée du milieu mène droit à la pièce maîtresse.
      places = [
        { x: 0, z: zc - 210 },
        { x: -215, z: zc + 30 },
        { x: 215, z: zc + 30 },
      ];
    } else {
      // Sinon, dans l'axe ; à partir de quatre, en quinconce pour que chacun
      // reste visible depuis l'entrée. On garde un espace libre à l'entrée.
      const quinconce = socles.length > 3;
      places = repartir(socles.length, zi0 - 120, zi1).map((zo, j) => ({
        x: quinconce ? (j % 2 === 0 ? -1 : 1) * 165 : 0,
        z: zo,
      }));
    }
    places.forEach(({ x, z: zo }, j) => {
      centre.push({ oeuvre: socles[j], type: "socle", x, z: zo });
      obstacles.push({ x0: x - SOCLE.l / 2, x1: x + SOCLE.l / 2, z0: zo - SOCLE.p / 2, z1: zo + SOCLE.p / 2 });
    });
    const suspendues = oeuvres.filter((o) => accroche(o) === "plafond");
    repartir(suspendues.length, zi0, zi1).forEach((zo, j) => {
      centre.push({ oeuvre: suspendues[j], type: "plafond", x: 0, z: zo });
    });

    // Salle vide : un chevalet annonce qu'elle est en préparation, ou invite
    // à entrer dans l'expérience interactive qui la remplace
    const interactive = interactives.includes(salle.id);
    if (oeuvres.length === 0) {
      centre.push({ type: "chevalet", interactive, x: 0, z: zc });
      if (interactive) {
        cibles.push({ type: "experience", id: salle.id, libelle: `Entrer dans la salle ${salle.numero}`, x: 0, z: zc });
      }
      obstacles.push({ x0: -CHEVALET.l / 2, x1: CHEVALET.l / 2, z0: zc - CHEVALET.p / 2, z1: zc + CHEVALET.p / 2 });
    }

    // Bancs du décor, face au mur de leur côté
    const bancs = (salle.decor.elements ?? [])
      .filter((el) => el.type === "banc")
      .map((el) => {
        const x = (el.position === "droite" ? 1 : -1) * (L / 2 - 200);
        obstacles.push({ x0: x - BANC.l / 2, x1: x + BANC.l / 2, z0: zc - BANC.p / 2, z1: zc + BANC.p / 2 });
        return { x, z: zc, ...BANC };
      });

    for (const m of murs) cibles.push({ type: "oeuvre", oeuvre: m.oeuvre, x: m.x, z: m.z, angle: 90 });
    for (const c of centre) if (c.oeuvre) cibles.push({ type: "oeuvre", oeuvre: c.oeuvre, x: c.x, z: c.z });
    if (derniere) {
      cibles.push({ type: "porte", id: "porte-present", libelle: "Entrer dans le Présent", vers: "/is", x: 0, z: z1 + EP / 2 });
    }

    pieces.push({
      id: salle.id,
      salle,
      numero: salle.numero,
      titre: `Salle ${salle.numero} · ${salle.titre}`,
      z0,
      z1,
      decor: salle.decor,
      porteArriere: true,
      porteAvant: !derniere,
      suivante: salles[k + 1],
      vide: oeuvres.length === 0 && !interactive,
      murs,
      centre,
      bancs,
    });
    z = z1;
  });

  // - Le visiteur peut-il se tenir en (x, z) ? -
  const r = DIM.RAYON;
  const passage = PORTE_L / 2 - r;
  const pieceEn = (zz) => pieces.findIndex((p) => zz <= p.z0 && zz >= p.z1);

  function libre(x, zz) {
    const p = pieces[pieceEn(zz)];
    if (!p) return false;
    if (Math.abs(x) > L / 2 - r) return false;
    if (zz > p.z0 - EP / 2 - r && (!p.porteArriere || Math.abs(x) > passage)) return false;
    if (zz < p.z1 + EP / 2 + r && (!p.porteAvant || Math.abs(x) > passage)) return false;
    return !obstacles.some((o) => x > o.x0 - r && x < o.x1 + r && zz > o.z0 - r && zz < o.z1 + r);
  }

  // Où se tenir en arrivant : au début du hall, ou juste après la porte d'une salle
  const depart = (p, initial) => (initial ? { x: 0, z: -150, yaw: 0 } : { x: 0, z: p.z0 - EP / 2 - 50, yaw: 0 });

  // - Quelles salles peut-on voir d'ici ? -
  // Les salles sont en enfilade : on ne voit une autre salle qu'à travers
  // toutes les portes qui y mènent, et seulement si elles sont dans le champ de
  // vision. On suit les angles (vus de dessus) qui passent par chaque porte,
  // vers le fond puis vers l'entrée. demiChamp : demi-angle du champ, en degrés.
  const DEMI_PORTE = PORTE_L / 2 + EP; // un peu de marge pour l'épaisseur des murs
  const DEG = 180 / Math.PI;
  function visibles(c, demiChamp) {
    const ici = pieceEn(c.z);
    if (ici < 0) return pieces.map(() => true);
    const vus = pieces.map((_, i) => i === ici);
    const a = c.yaw / DEG;
    const fx = Math.sin(a);
    const fz = -Math.cos(a);
    for (const s of [1, -1]) {
      // s = 1 : vers le fond (z négatifs) ; s = -1 : vers l'entrée
      const regard = Math.atan2(s * fx, -s * fz) * DEG;
      let min = Math.max(-90, regard - demiChamp);
      let max = Math.min(90, regard + demiChamp);
      for (let j = ici + s; j >= 0 && j < pieces.length && min < max; j += s) {
        const avant = pieces[s > 0 ? j - 1 : j]; // la salle dont la porte du fond mène à j
        if (!avant.porteAvant) break;
        const d = s * (c.z - avant.z1); // distance jusqu'à la porte, dans l'axe
        if (d > 1) {
          const g = Math.atan2(s * (-DEMI_PORTE - c.x), d) * DEG;
          const dr = Math.atan2(s * (DEMI_PORTE - c.x), d) * DEG;
          min = Math.max(min, Math.min(g, dr));
          max = Math.min(max, Math.max(g, dr));
        }
        if (min < max) vus[j] = true;
      }
    }
    return vus;
  }

  return { pieces, cibles, libre, pieceEn, visibles, depart, longueur: -z, largeur: L, OEIL: DIM.OEIL };
}
