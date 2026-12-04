// Registre de toutes les œuvres du musée, rangées par salle.
// Chaque salle a son dossier (oeuvres/salle-N/) et son propre registre.
// Pour ouvrir une nouvelle salle : créer son dossier et l'importer ici.
import salle2 from "./salle-2/index.js";
import salle3 from "./salle-3/index.js";
import salle4 from "./salle-4/index.js";
import salle5 from "./salle-5/index.js";
import salle6 from "./salle-6/index.js";

export const OEUVRES = [...salle2, ...salle3, ...salle4, ...salle5, ...salle6];
