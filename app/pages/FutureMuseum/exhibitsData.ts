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
    horizon: "2030 — 2035",
    title: "Overboard Magnétique",
    category: "Mobilité urbaine",
    modelUrl: `${MODEL_BASE_PATH}/overboard-magnetique.glb`,
    primitive: "overboard",
    tagline: "Mobilité personnelle par lévitation magnétique à haute efficacité.",
    description: [
      "Cet objet présente une vision de la micro-mobilité sans friction reposant sur la supraconductivité et le guidage électromagnétique. Ce dispositif n'est cependant disponible que dans un milieu très urbain, dû à la nécessité d'avoir un sol complet pour le repousser.",
      "Matériaux utilisés: Neodyme-fer-bore, Fer doux, Cuivre, Fibres de carbones, Lithium-ion, Aluminium, Silicium.",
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
    horizon: "2030 — 2035",
    title: "IA Tâches ménagères",
    category: "Robotique domestique",
    modelUrl: `${MODEL_BASE_PATH}/ia-taches-menageres.glb`,
    primitive: "household-robot",
    tagline: "Assistant autonome dédié à l'entretien et à l'organisation du foyer.",
    description: [
      "Cet objet illustre l'intégration d'intelligences artificielles incarnées capables d'assister les tâches quotidiennes domestiques. Vous pouvez également lui apprendre à cuisiner vos plats, il peut prévoir les futures courses à faire, ou encore plier le linge comme vous l'entendez.",
      "Matériaux utilisés: Aluminium, Acier inoxydable, Polymère ABS, Silicone, Cuivre, Silicium, Lithium-ion.",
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
    roomName: "Futur à moyen terme",
    horizon: "2036 — 2042",
    title: "Transhumanisme",
    category: "Bio-ingénierie & Interfaces",
    modelUrl: `${MODEL_BASE_PATH}/transhumanisme.glb`,
    tagline: "Augmentation cognitive, sensorielle et biologique de l'être humain.",
    description: [
      "Cet objet explore l'hybridation entre le vivant et la technologie : implants neuronaux, prothèses avancées et réparation cellulaire. Le but va être de remplacer un membre amputé, afin de faciliter la vie de la personne souffrante.",
      "Matériaux utilisés: Titane, Fibre de carbone, Acier inoxydable, Cuivre, Silicone, Silicium, Platine.",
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
    roomName: "Futur à moyen terme",
    horizon: "2036 - 2042",
    title: "Voitures à Hydrogène",
    category: "Transport décarboné",
    modelUrl: `${MODEL_BASE_PATH}/voitures-a-hydrogene.glb`,
    tagline: "Véhicules longue autonomie à pile à combustible ne rejetant que de l'eau.",
    description: [
      "Cet objet met en lumière la mobilité propre à hydrogène vert et son rôle dans la transition énergétique mondiale. Ce moyen de transport, qui nous paraissait absurde lors de sa création, fonctionne suffisament bien pour très peu polluer, et avoir pour seul déchet, de l'eau.",
      "Matériaux utilisés: Fibre de carbone, Aluminium, Acier à haute resistance, Platine, Naphion, Graphite, Lithium-ion.",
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
    horizon: "2042 et plus",
    title: "Centrale à Photosynthèse",
    category: "Énergie bio-inspirée",
    modelUrl: `${MODEL_BASE_PATH}/centrale-a-photosynthese.glb`,
    tagline: "Production d'énergie propre par photosynthèse artificielle à grande échelle.",
    description: [
      "Cet objet présente des infrastructures énergétiques capables de convertir lumière solaire, eau et CO₂ en carburant propre et oxygène. Il se baserait sur le même principe que les plante: la photosynthèse, afin de créer du dioxygène dans un monde où les arbres se font rares",
      "Matériaux utilisés: Verre borosilicaté, Dioxyde de titane, Silicium, Nickel, Cobalt, Acier inoxydable, Polymères fluorés.",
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
    horizon: "2042 et plus",
    title: "Colonie sur Mars",
    category: "Exploration spatiale",
    modelUrl: `${MODEL_BASE_PATH}/colonie-sur-mars.glb`,
    tagline: "Habitat autonome et durable établi sur la planète rouge.",
    description: [
      "Cet objet représente une base martienne autosuffisante intégrant dômes pressurisés, agriculture en circuit fermé et extraction de ressources locales. Une colonie, telle que Elon Musk l'avait imaginé, auto-suffisante, et qui commence à s'étendre",
      "Matériaux utilisés: Alliage d'aluminium, Fibre de Carbone, Titane, Polyéthilène, Verre borosilicaté, Régolithe martien fritté, Acier inoxydable.",
    ],
    specs: [
      { label: "Salle", value: "Futur lointain" },
      { label: "Destination", value: "Mars (225 M km)" },
      { label: "Modèle 3D", value: "colonie-sur-mars.glb" },
    ],
  },
] as const;
