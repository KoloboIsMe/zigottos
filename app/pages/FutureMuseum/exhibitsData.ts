import type { PrimitiveShapeId } from "./PrimitiveExhibits";
import type { PedestalId, RoomSignId } from "./types";

export interface ExhibitMetadata {
  id: string;
  pedestalId: PedestalId;
  roomSignId: RoomSignId;
  roomName: string;
  horizon: string;
  title: string;
  category: string;
  /** Public URL of the optional .glb model (placed in `public/models/future-museum/<id>.glb`) */
  modelUrl: string;
  /** Optional scale multiplier applied after auto-fitting the model above the pedestal (default 1.0) */
  modelScale?: number;
  /** Primitive stand-in rendered while no .glb model is available (falls back to the neon cube otherwise) */
  primitive?: PrimitiveShapeId;
  /** Short intro sentence displayed at the top of the popup */
  tagline: string;
  /** Placeholder paragraphs — replace with your final curatorial texts later */
  description: string[];
  /** Key-value placeholder specs displayed at the bottom of the popup */
  specs: Array<{ label: string; value: string }>;
}

const MODEL_BASE_PATH = "/models/future-museum";

/**
 * Central catalog of all 6 museum exhibits mapped to their pedestal anchors.
 * Drop a `.glb` file matching `public/models/future-museum/<id>.glb` to replace
 * any placeholder cube automatically.
 */
export const MUSEUM_EXHIBITS: readonly ExhibitMetadata[] = [
  // =========================================================================
  // SALLE GAUCHE — FUTUR PROCHE (West Gallery)
  // =========================================================================
  {
    id: "overboard-magnetique",
    pedestalId: "pedestal-left-1",
    roomSignId: "left",
    roomName: "Futur proche",
    horizon: "2030 — 2050",
    title: "Overboard Magnétique",
    category: "Mobilité urbaine",
    modelUrl: `${MODEL_BASE_PATH}/overboard-magnetique.glb`,
    primitive: "overboard",
    tagline: "Mobilité personnelle par lévitation magnétique à haute efficacité.",
    description: [
      "[Placeholder] Description de l'Overboard Magnétique à rédiger ultérieurement. Cet objet présente une vision de la micro-mobilité sans friction reposant sur la supraconductivité et le guidage électromagnétique.",
      "[Placeholder] Ajoutez ici les principes physiques, les matériaux envisagés, les défis énergétiques et l'impact potentiel sur les infrastructures urbaines de demain.",
    ],
    specs: [
      { label: "Salle", value: "Futur proche" },
      { label: "Propulsion", value: "Lévitation magnétique" },
      { label: "Modèle 3D", value: "overboard-magnetique.glb" },
    ],
  },
  {
    id: "ia-taches-menageres",
    pedestalId: "pedestal-left-2",
    roomSignId: "left",
    roomName: "Futur proche",
    horizon: "2030 — 2050",
    title: "IA Tâches ménagères",
    category: "Robotique domestique",
    modelUrl: `${MODEL_BASE_PATH}/ia-taches-menageres.glb`,
    primitive: "household-robot",
    tagline: "Assistant autonome dédié à l'entretien et à l'organisation du foyer.",
    description: [
      "[Placeholder] Description de l'IA Tâches ménagères à rédiger ultérieurement. Cet objet illustre l'intégration d'intelligences artificielles incarnées capables d'assister les tâches quotidiennes domestiques.",
      "[Placeholder] Ajoutez ici les usages concrets, les enjeux d'autonomie, de vie privée et d'évolution de la vie quotidienne au foyer.",
    ],
    specs: [
      { label: "Salle", value: "Futur proche" },
      { label: "Domaine", value: "IA & Robotique" },
      { label: "Modèle 3D", value: "ia-taches-menageres.glb" },
    ],
  },

  // =========================================================================
  // SALLE DROITE — FUTUR MOYEN (East Gallery)
  // =========================================================================
  {
    id: "transhumanisme",
    pedestalId: "pedestal-right-1",
    roomSignId: "right",
    roomName: "Futur moyen",
    horizon: "2050 — 2100",
    title: "Transhumanisme",
    category: "Bio-ingénierie & Interfaces",
    modelUrl: `${MODEL_BASE_PATH}/transhumanisme.glb`,
    tagline: "Augmentation cognitive, sensorielle et biologique de l'être humain.",
    description: [
      "[Placeholder] Description du Transhumanisme à rédiger ultérieurement. Cet objet explore l'hybridation entre le vivant et la technologie : implants neuronaux, prothèses avancées et réparation cellulaire.",
      "[Placeholder] Ajoutez ici les perspectives médicales, les questions éthiques, sociétales et philosophiques liées à l'humain augmenté.",
    ],
    specs: [
      { label: "Salle", value: "Futur moyen" },
      { label: "Domaine", value: "Biotechnologie" },
      { label: "Modèle 3D", value: "transhumanisme.glb" },
    ],
  },
  {
    id: "voitures-a-hydrogene",
    pedestalId: "pedestal-right-2",
    roomSignId: "right",
    roomName: "Futur moyen",
    horizon: "2050 — 2100",
    title: "Voitures à Hydrogène",
    category: "Transport décarboné",
    modelUrl: `${MODEL_BASE_PATH}/voitures-a-hydrogene.glb`,
    tagline: "Véhicules longue autonomie à pile à combustible ne rejetant que de l'eau.",
    description: [
      "[Placeholder] Description des Voitures à Hydrogène à rédiger ultérieurement. Cet objet met en lumière la mobilité propre à hydrogène vert et son rôle dans la transition énergétique mondiale.",
      "[Placeholder] Ajoutez ici le fonctionnement de la pile à combustible, le stockage sécurisé, le réseau de recharge et les bénéfices environnementaux.",
    ],
    specs: [
      { label: "Salle", value: "Futur moyen" },
      { label: "Énergie", value: "Hydrogène vert" },
      { label: "Modèle 3D", value: "voitures-a-hydrogene.glb" },
    ],
  },

  // =========================================================================
  // SALLE DU FOND — FUTUR LOINTAIN (Apex Sanctum)
  // =========================================================================
  {
    id: "centrale-a-photosynthese",
    pedestalId: "pedestal-back-1",
    roomSignId: "back",
    roomName: "Futur lointain",
    horizon: "2100+",
    title: "Centrale à Photosynthèse",
    category: "Énergie bio-inspirée",
    modelUrl: `${MODEL_BASE_PATH}/centrale-a-photosynthese.glb`,
    tagline: "Production d'énergie propre par photosynthèse artificielle à grande échelle.",
    description: [
      "[Placeholder] Description de la Centrale à Photosynthèse à rédiger ultérieurement. Cet objet imagine des infrastructures énergétiques capables de convertir lumière solaire, eau et CO₂ en carburant propre et oxygène.",
      "[Placeholder] Ajoutez ici le principe biomimétique, le rendement énergétique visé et l'impact sur la régénération atmosphérique.",
    ],
    specs: [
      { label: "Salle", value: "Futur lointain" },
      { label: "Principe", value: "Biomimétisme solaire" },
      { label: "Modèle 3D", value: "centrale-a-photosynthese.glb" },
    ],
  },
  {
    id: "colonie-sur-mars",
    pedestalId: "pedestal-back-2",
    roomSignId: "back",
    roomName: "Futur lointain",
    horizon: "2100+",
    title: "Colonie sur Mars",
    category: "Exploration spatiale",
    modelUrl: `${MODEL_BASE_PATH}/colonie-sur-mars.glb`,
    tagline: "Habitat autonome et durable établi sur la planète rouge.",
    description: [
      "[Placeholder] Description de la Colonie sur Mars à rédiger ultérieurement. Cet objet représente une base martienne autosuffisante intégrant dômes pressurisés, agriculture en circuit fermé et extraction de ressources locales.",
      "[Placeholder] Ajoutez ici les défis de survie, la protection contre les radiations, l'architecture martienne et le futur multi-planétaire de l'humanité.",
    ],
    specs: [
      { label: "Salle", value: "Futur lointain" },
      { label: "Destination", value: "Mars (225 M km)" },
      { label: "Modèle 3D", value: "colonie-sur-mars.glb" },
    ],
  },
] as const;
