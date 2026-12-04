// Musique de fond de la visite : un petit air à l'ancienne, joué comme sur une
// console 8 bits. Tout est synthétisé avec Web Audio (aucun fichier son) :
// une mélodie en onde carrée, une basse en onde triangle, des arpèges discrets.
//
//   const musique = creerMusique();
//   musique.demarrer();   // après un clic ou une touche (règle des navigateurs)
//   musique.arreter();
//   musique.fermer();     // en quittant la page

const TEMPO = 112; // noires par minute
const CROCHE = 60 / TEMPO / 2;
const VOLUME = 0.06;

// Chaque mesure : un accord et huit croches de mélodie
// ("-" prolonge la note précédente, "." est un silence).
const MESURES = [
  ["Am", "A4 - C5 E5 A5 - G5 E5"],
  ["F", "F5 - E5 D5 C5 - A4 -"],
  ["C", "G4 C5 E5 G5 - E5 C5 E5"],
  ["G", "D5 - B4 G4 B4 D5 G5 -"],
  ["Am", "A5 - G5 E5 C5 - E5 A5"],
  ["F", "G5 F5 E5 D5 C5 D5 E5 -"],
  ["C", "E5 - D5 C5 G4 - C5 E5"],
  ["G", "D5 - - - B4 - . ."],
  ["Dm", "D5 F5 A5 - F5 D5 F5 A5"],
  ["Am", "C6 - B5 A5 E5 - A5 -"],
  ["E", "G#5 - E5 B4 G#4 B4 E5 G#5"],
  ["Am", "A5 - E5 C5 A4 - . ."],
];
const ACCORDS = {
  Am: ["A2", "A3", "C4", "E4"],
  F: ["F2", "F3", "A3", "C4"],
  C: ["C3", "C3", "E3", "G3"],
  G: ["G2", "G3", "B3", "D4"],
  Dm: ["D3", "D3", "F3", "A3"],
  E: ["E2", "E3", "G#3", "B3"],
};

const DEMI_TONS = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
function frequence(nom) {
  const [, lettre, diese, octave] = nom.match(/^([A-G])(#?)(\d)$/);
  const midi = 12 * (Number(octave) + 1) + DEMI_TONS[lettre] + (diese ? 1 : 0);
  return 440 * 2 ** ((midi - 69) / 12);
}

// La partition, à plat : { debut (en croches), duree (en croches), note, voix }
function partition() {
  const notes = [];
  MESURES.forEach(([accord, melodie], m) => {
    const t0 = m * 8;
    const pas = melodie.split(" ");
    pas.forEach((p, i) => {
      if (p === "-" || p === ".") return;
      let duree = 1;
      while (pas[i + duree] === "-") duree++;
      notes.push({ debut: t0 + i, duree, note: p, voix: "melodie" });
    });
    const [basse, ...arpege] = ACCORDS[accord];
    for (let i = 0; i < 8; i += 2) notes.push({ debut: t0 + i, duree: 1.6, note: basse, voix: "basse" });
    for (let i = 0; i < 8; i++) notes.push({ debut: t0 + i, duree: 0.5, note: arpege[i % 3], voix: "arpege" });
  });
  return { notes, longueur: MESURES.length * 8 };
}

const VOIX = {
  melodie: { onde: "square", gain: 0.5 },
  basse: { onde: "triangle", gain: 0.9 },
  arpege: { onde: "square", gain: 0.12 },
};

export function creerMusique() {
  const { notes, longueur } = partition();
  let ctx = null;
  let sortie = null;
  let minuterie = null;
  let origine = 0; // instant (ctx) du début de la boucle en cours
  let prochaine = 0; // index de la prochaine note à programmer

  function jouer(n, quand) {
    const v = VOIX[n.voix];
    const osc = ctx.createOscillator();
    const env = ctx.createGain();
    osc.type = v.onde;
    osc.frequency.value = frequence(n.note);
    const fin = quand + n.duree * CROCHE;
    env.gain.setValueAtTime(0, quand);
    env.gain.linearRampToValueAtTime(v.gain, quand + 0.01);
    env.gain.setTargetAtTime(v.gain * 0.6, quand + 0.02, 0.08);
    env.gain.setTargetAtTime(0, fin - 0.03, 0.02);
    osc.connect(env).connect(sortie);
    osc.start(quand);
    osc.stop(fin + 0.1);
  }

  // Programme les notes des 0,3 prochaines secondes, toutes les 100 ms
  function programmer() {
    const horizon = ctx.currentTime + 0.3;
    for (;;) {
      if (prochaine >= notes.length) {
        prochaine = 0;
        origine += longueur * CROCHE;
      }
      const n = notes[prochaine];
      const quand = origine + n.debut * CROCHE;
      if (quand > horizon) break;
      if (quand >= ctx.currentTime - 0.01) jouer(n, quand);
      prochaine++;
    }
  }

  return {
    demarrer() {
      if (minuterie) return;
      const Contexte = window.AudioContext || window.webkitAudioContext;
      if (!Contexte) return;
      if (!ctx) {
        ctx = new Contexte();
        sortie = ctx.createGain();
        sortie.gain.value = VOLUME;
        sortie.connect(ctx.destination);
      }
      ctx.resume?.();
      origine = ctx.currentTime + 0.1;
      prochaine = 0;
      programmer();
      minuterie = setInterval(programmer, 100);
    },
    arreter() {
      clearInterval(minuterie);
      minuterie = null;
      if (ctx) {
        // Coupe net les notes déjà programmées : on repartira d'un nouveau gain
        sortie.disconnect();
        sortie = ctx.createGain();
        sortie.gain.value = VOLUME;
        sortie.connect(ctx.destination);
      }
    },
    fermer() {
      this.arreter();
      ctx?.close?.();
      ctx = null;
    },
    get joue() {
      return !!minuterie;
    },
  };
}
