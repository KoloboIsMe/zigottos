// Le plan du Présent en 3D : une longue avenue de nuit, une zone par chapitre
// de la frise (app/routes/data.ts), de 2020 jusqu'à aujourd'hui. Il a la même
// forme que celui du musée du Passé, pour le même moteur (Visite3D).
//
// Repère (en centimètres, 1 cm = 1 px CSS) : x vers la droite, y vers le bas
// (le sol est à y = 0), z vers le visiteur ; on avance vers les z négatifs.
//
// Dans chaque zone :
//   - les chapitres et les alertes ont un objet exposé sur un socle, avec son
//     cartel sur pied, d'un côté de l'avenue puis de l'autre, tourné vers le milieu ;
//   - l'introduction, la rupture et la fin ont une arche de texte au-dessus de
//     l'avenue, sous laquelle on passe.
// On entre par la porte du Passé (derrière soi au départ) et on sort au bout
// par la porte du Futur.

export const DIM = {
  L: 1400, // largeur de l'avenue
  P: 650, // profondeur d'une zone
  OEIL: 165,
  RAYON: 42, // distance minimale entre le visiteur et un obstacle
};

export const EXPO = {
  x: 330, // écart avec le milieu de l'avenue
  angle: 24, // degrés : l'objet se tourne vers le milieu
  echelle: 1.3, // les objets sont agrandis, pour être lisibles depuis l'allée
  rayon: 170, // emprise au sol du socle et de son cartel
};

// Les deux panneaux d'accueil (zone d'introduction) : écart au milieu, angle,
// taille de la mise en page, et réduction (pour les voir en entier en entrant)
export const ACCUEIL = { x: 370, angle: 40, l: 440, h: 330, echelle: 0.55 };

const AVEC_OBJET = new Set(["chapitre", "alerte"]);

export function construirePlan(sections) {
  const { L, P, RAYON: r } = DIM;
  const pieces = [];
  const cibles = [];
  const obstacles = []; // les socles, vus du dessus : [x, z]

  cibles.push({ type: "porte", id: "porte-passe", libelle: "Retour au Passé", vers: "/was?depuis=present", x: 0, z: -20 });

  let cote = -1;
  sections.forEach((s, i) => {
    const z0 = -i * P;
    const z1 = z0 - P;
    const zc = (z0 + z1) / 2;
    const piece = { id: s.id, section: s, numero: i < 10 ? i : undefined, titre: s.titre, z0, z1 };

    if (AVEC_OBJET.has(s.genre)) {
      // L'objet se tourne vers le milieu de l'avenue
      const x = cote * EXPO.x;
      piece.expo = { x, z: zc - 110, ry: -cote * EXPO.angle, cote };
      obstacles.push([x, zc - 110]);
      // Visible de loin depuis l'allée : portée et angle de visée plus larges
      cibles.push({ type: "chapitre", section: s, libelle: s.titre, x, z: zc - 110, portee: 950, angle: 42 });
      cote = -cote;
    } else {
      if (s.genre === "intro") {
        // L'accueil, comme le hall du Passé : un panneau de chaque côté
        piece.accueil = { z: zc - 145 };
        for (const c of [-1, 1]) for (const dz of [-70, 70]) obstacles.push([c * ACCUEIL.x, piece.accueil.z + dz]);
      }
      // Le titre de la fin est à l'entrée de la zone, pour laisser voir la porte du Futur
      // celui de l'introduction est loin derrière l'accueil, pour le voir en entier en entrant
      piece.arche = { z: s.genre === "final" ? z0 - 60 : s.genre === "intro" ? zc - 210 : zc - 120 };
    }
    pieces.push(piece);
  });

  const fin = pieces.at(-1).z1;
  cibles.push({ type: "porte", id: "porte-futur", libelle: "Entrer dans le Futur", vers: "/will", x: 0, z: fin + 20 });

  // - Le visiteur peut-il se tenir en (x, z) ? -
  const pieceEn = (zz) => pieces.findIndex((p) => zz <= p.z0 && zz >= p.z1);
  const procheSocle = (x, z) => obstacles.some(([ox, oz]) => Math.hypot(x - ox, z - oz) < EXPO.rayon + r);
  function libre(x, zz) {
    if (Math.abs(x) > L / 2 - r) return false;
    if (zz > -r || zz < fin + r) return false;
    return !procheSocle(x, zz);
  }

  // On arrive au tout début de l'avenue, dos à la porte du Passé, avec du recul
  const depart = (p, initial) => (initial ? { x: 0, z: -r - 4, yaw: 0 } : { x: 0, z: p.z0 - 40, yaw: 0 });

  // - Quelles zones peut-on voir d'ici ? -
  // L'avenue est ouverte : une zone est vue si une partie de son sol (vu de
  // dessus) tombe dans le champ de vision. Celles derrière le visiteur ou hors
  // du champ ne sont pas dessinées. demiChamp : demi-angle du champ, en degrés.
  const DEG = 180 / Math.PI;
  const MARGE = 60; // cm : ce qui dépasse un peu de la zone (colonnes, flocons)
  function visibles(c, demiChamp) {
    return pieces.map((p) => {
      const x0 = -L / 2 - MARGE;
      const x1 = L / 2 + MARGE;
      const za = p.z0 + MARGE;
      const zb = p.z1 - MARGE;
      // Le visiteur est dans la zone (ou tout près)
      if (c.z <= za && c.z >= zb) return true;
      // Angle de chaque coin par rapport au regard, ramené autour de la
      // direction du centre de la zone pour éviter le passage de -180° à 180°
      const angle = (x, z) => Math.atan2(x - c.x, -(z - c.z)) * DEG;
      const centre = angle(0, (za + zb) / 2) - c.yaw;
      const rel = (x, z) => {
        let d = angle(x, z) - c.yaw - centre;
        d = ((d + 540) % 360) - 180;
        return d + centre;
      };
      const coins = [rel(x0, za), rel(x1, za), rel(x0, zb), rel(x1, zb)];
      let min = Math.min(...coins);
      let max = Math.max(...coins);
      // Ramener l'intervalle autour du regard (0)
      const decale = Math.round((min + max) / 2 / 360) * 360;
      min -= decale;
      max -= decale;
      return max >= -demiChamp && min <= demiChamp;
    });
  }

  return { pieces, cibles, libre, pieceEn, visibles, depart, longueur: -fin, largeur: L, OEIL: DIM.OEIL };
}

// La musique du Présent : un air électronique d'aujourd'hui (synthwave), avec
// basse pulsée, nappes désaccordées, écho et batterie, loin de l'air 8 bits du
// Passé (même moteur : composants/visite/musique.js)
export const PARTITION_PRESENT = {
  tempo: 104,
  mesures: [
    ["Am", "E5 - - - A4 - C5 -"],
    ["F", "D5 - C5 - A4 - - -"],
    ["C", "G4 - C5 - E5 - G5 -"],
    ["G", "F5 - E5 - D5 - - -"],
    ["Am", "E5 - - - A5 - G5 -"],
    ["F", "F5 - E5 - C5 - A4 -"],
    ["C", "E5 - D5 - C5 - G4 -"],
    ["E", "G#4 - B4 - E5 - - -"],
  ],
  accords: {
    Am: ["A1", "A3", "C4", "E4"],
    F: ["F1", "F3", "A3", "C4"],
    C: ["C2", "G3", "C4", "E4"],
    G: ["G1", "G3", "B3", "D4"],
    E: ["E1", "E3", "G#3", "B3"],
  },
  basseParMesure: 8,
  batterie: {
    grosse: "x...x...",
    caisse: "..x...x.",
    charley: "xxxxxxxx",
  },
  echo: { temps: 0.43, retour: 0.35 },
  voix: {
    melodie: { onde: "sawtooth", gain: 0.35, filtre: 2600, desaccord: 8, relache: 0.15, echo: true },
    basse: { onde: "sawtooth", gain: 0.7, filtre: 420 },
    arpege: { onde: "square", gain: 0.06, filtre: 1800, echo: true },
  },
};
