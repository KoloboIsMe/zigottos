// Musique de fond des visites, synthétisée avec Web Audio (aucun fichier son).
// Par défaut, un petit air à l'ancienne joué comme sur une console 8 bits :
// une mélodie en onde carrée, une basse en onde triangle, des arpèges discrets.
// Une autre partition peut être passée (voir PARTITION_PASSE pour sa forme).
//
//   const musique = creerMusique(partition);
//   musique.demarrer();   // après un clic ou une touche (règle des navigateurs)
//   musique.arreter();
//   musique.fermer();     // en quittant la page

const VOLUME = 0.06;

// Chaque mesure : un accord et huit croches de mélodie
// ("-" prolonge la note précédente, "." est un silence).
const MESURES_PASSE = [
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
const ACCORDS_PASSE = {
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

export const PARTITION_PASSE = {
  tempo: 112, // noires par minute
  mesures: MESURES_PASSE,
  accords: ACCORDS_PASSE, // pour chaque accord : la basse, puis trois notes d'arpège
  voix: {
    melodie: { onde: "square", gain: 0.5 },
    basse: { onde: "triangle", gain: 0.9 },
    arpege: { onde: "square", gain: 0.12 },
  },
};

// Options d'une partition, toutes facultatives (l'air du Passé n'en a pas) :
//   voix.x.filtre      fréquence de coupure d'un filtre passe-bas, en Hz
//   voix.x.desaccord   en cents : double la note d'un oscillateur désaccordé
//   voix.x.relache     en secondes : la note s'éteint doucement
//   voix.x.echo        true : la voix passe dans l'écho de la partition
//   basseParMesure     nombre de notes de basse par mesure (4 par défaut)
//   batterie           { grosse, caisse, charley } : huit pas par mesure, "x" frappe
//   echo               { temps, retour } : un écho (delay), en secondes et de 0 à 1

// La partition, à plat : { debut (en croches), duree (en croches), note, voix }
function aPlat({ mesures, accords, basseParMesure = 4, batterie }) {
  const notes = [];
  mesures.forEach(([accord, melodie], m) => {
    const t0 = m * 8;
    const pas = melodie.split(" ");
    pas.forEach((p, i) => {
      if (p === "-" || p === ".") return;
      let duree = 1;
      while (pas[i + duree] === "-") duree++;
      notes.push({ debut: t0 + i, duree, note: p, voix: "melodie" });
    });
    const [basse, ...arpege] = accords[accord];
    const pasBasse = 8 / basseParMesure;
    for (let i = 0; i < 8; i += pasBasse) notes.push({ debut: t0 + i, duree: pasBasse * 0.8, note: basse, voix: "basse" });
    for (const [frappe, motif] of Object.entries(batterie ?? {}))
      [...motif].forEach((c, i) => c === "x" && notes.push({ debut: t0 + i, duree: 1, frappe }));
    for (let i = 0; i < 8; i++) notes.push({ debut: t0 + i, duree: 0.5, note: arpege[i % 3], voix: "arpege" });
  });
  notes.sort((a, b) => a.debut - b.debut);
  return { notes, longueur: mesures.length * 8 };
}

export function creerMusique(partition = PARTITION_PASSE) {
  const { notes, longueur } = aPlat(partition);
  const CROCHE = 60 / partition.tempo / 2;
  const VOIX = partition.voix;
  let ctx = null;
  let sortie = null;
  let echo = null; // entrée de l'écho, branchée sur la sortie
  let bruit = null; // une seconde de bruit blanc, pour la batterie
  let minuterie = null;
  let origine = 0; // instant (ctx) du début de la boucle en cours
  let prochaine = 0; // index de la prochaine note à programmer

  // La sortie générale, et l'écho s'il y en a un
  function brancher() {
    sortie = ctx.createGain();
    sortie.gain.value = VOLUME;
    sortie.connect(ctx.destination);
    echo = null;
    if (partition.echo) {
      echo = ctx.createDelay(2);
      echo.delayTime.value = partition.echo.temps;
      const retour = ctx.createGain();
      retour.gain.value = partition.echo.retour;
      echo.connect(retour).connect(echo);
      retour.connect(sortie);
    }
  }

  function jouer(n, quand) {
    if (n.frappe) return frapper(n.frappe, quand);
    const v = VOIX[n.voix];
    const env = ctx.createGain();
    const fin = quand + n.duree * CROCHE;
    const relache = v.relache ?? 0.02;
    env.gain.setValueAtTime(0, quand);
    env.gain.linearRampToValueAtTime(v.gain, quand + 0.01);
    env.gain.setTargetAtTime(v.gain * 0.6, quand + 0.02, 0.08);
    env.gain.setTargetAtTime(0, fin - 0.03, relache);
    let vers = env;
    if (v.filtre) {
      const filtre = ctx.createBiquadFilter();
      filtre.type = "lowpass";
      filtre.frequency.value = v.filtre;
      filtre.Q.value = 4;
      env.connect(filtre);
      vers = filtre;
    }
    vers.connect(sortie);
    if (v.echo && echo) vers.connect(echo);
    for (const cents of v.desaccord ? [-v.desaccord, v.desaccord] : [0]) {
      const osc = ctx.createOscillator();
      osc.type = v.onde;
      osc.frequency.value = frequence(n.note);
      osc.detune.value = cents;
      osc.connect(env);
      osc.start(quand);
      osc.stop(fin + relache * 6 + 0.1);
    }
  }

  // La batterie : grosse caisse (sinus qui plonge), caisse claire et charleston (bruit filtré)
  function frapper(frappe, quand) {
    const env = ctx.createGain();
    env.connect(sortie);
    if (frappe === "grosse") {
      const osc = ctx.createOscillator();
      osc.frequency.setValueAtTime(140, quand);
      osc.frequency.exponentialRampToValueAtTime(40, quand + 0.15);
      env.gain.setValueAtTime(1.4, quand);
      env.gain.exponentialRampToValueAtTime(0.001, quand + 0.3);
      osc.connect(env);
      osc.start(quand);
      osc.stop(quand + 0.32);
      return;
    }
    if (!bruit) {
      bruit = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      const d = bruit.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    const src = ctx.createBufferSource();
    src.buffer = bruit;
    const filtre = ctx.createBiquadFilter();
    const caisse = frappe === "caisse";
    filtre.type = caisse ? "bandpass" : "highpass";
    filtre.frequency.value = caisse ? 1800 : 8000;
    const duree = caisse ? 0.18 : 0.05;
    env.gain.setValueAtTime(caisse ? 0.5 : 0.18, quand);
    env.gain.exponentialRampToValueAtTime(0.001, quand + duree);
    src.connect(filtre).connect(env);
    src.start(quand);
    src.stop(quand + duree + 0.02);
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
        brancher();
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
        brancher();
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
