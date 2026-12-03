// Registre de toutes les œuvres du musée.
// Pour ajouter une œuvre : créer son dossier (index.js + Dessin.jsx),
// puis l'importer ici. Le catalogue la range dans sa salle automatiquement.
import htcDream from "./htc-dream/index.js";
import blockchain from "./blockchain/index.js";
import minecraft from "./minecraft/index.js";
import raspberryPi from "./raspberry-pi/index.js";
import react from "./react/index.js";
import docker from "./docker/index.js";
import alexa from "./alexa/index.js";
import appleWatch from "./apple-watch/index.js";
import airpods from "./airpods/index.js";

export const OEUVRES = [htcDream, blockchain, minecraft, raspberryPi, react, docker, alexa, appleWatch, airpods];
