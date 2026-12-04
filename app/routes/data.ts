export type Entree = "bas" | "droite" | "gauche" | "neant" | "chute" | "bascule";

export type Point = { label: string; valeur: number; texte?: string };

export type Viz =
  | { type: "barres"; unite: string; points: Point[]; max?: number }
  | { type: "courbe"; unite: string; points: Point[] }
  | { type: "jalons"; points: { date: string; texte: string }[] }
  | { type: "camembert"; titre: string; points: { label: string; valeur: number; couleur: string }[] };

export type Section = {
  id: string;
  genre: "intro" | "chapitre" | "alerte" | "rupture" | "final";
  theme: string;
  entree: Entree;
  annee?: string;
  titre: string;
  resume?: string;
  chiffre?: { valeur: number; decimales?: number; prefixe?: string; suffixe?: string; legende: string };
  pistes?: string[];
  viz?: Viz;
  source?: { nom: string; url?: string };
};

export const sections: Section[] = [
  {
    id: "intro", genre: "intro", theme: "Début", entree: "neant",
    titre: "L'effet boule de neige",
    resume: "2020 → 2026 : comment le numérique s'est emballé.",
  },
  {
    id: "covid", genre: "chapitre", theme: "Cloud", entree: "bas", annee: "2020",
    titre: "Le monde se confine, le cloud explose",
    resume: "Travail, école, vie sociale : tout passe en ligne en quelques semaines.",
    chiffre: { valeur: 1.6, decimales: 1, suffixe: " Md", legende: "d'élèves et d'étudiants touchés par les fermetures (UNESCO, avril 2020)" },
    viz: { type: "barres", unite: "M de participants/jour aux réunions Zoom", points: [
      { label: "Déc. 2019", valeur: 10 }, { label: "Avr. 2020", valeur: 300 },
    ] },
    source: { nom: "UNESCO et Zoom, 2020" },
  },
  {
    id: "chatgpt", genre: "chapitre", theme: "IA", entree: "neant", annee: "30 nov. 2022",
    titre: "ChatGPT sort du laboratoire",
    resume: "Basé sur GPT-3.5, il met les LLM entre toutes les mains et change notre façon de chercher.",
    viz: { type: "courbe", unite: "M d'utilisateurs hebdomadaires (annonces d'OpenAI)", points: [
      { label: "Nov. 23", valeur: 100 }, { label: "Août 24", valeur: 200 }, { label: "Déc. 24", valeur: 300 },
      { label: "Fév. 25", valeur: 400 }, { label: "Oct. 25", valeur: 800 }, { label: "Fév. 26", valeur: 900 },
      { label: "Août 26", valeur: 1000 },
    ] },
    source: { nom: "Chronologie des annonces", url: "https://www.usecarly.com/blog/chatgpt-statistics/" },
  },
  {
    id: "boule", genre: "chapitre", theme: "Cloud", entree: "droite", annee: "2022 → 2025",
    titre: "La boule de neige grossit",
    resume: "L'IA réclame du calcul, le calcul réclame du cloud.",
    chiffre: { valeur: 419, suffixe: " Md$", legende: "de dépenses mondiales en infrastructure cloud en 2025" },
    viz: { type: "barres", unite: "Md$ par an", points: [
      { label: "2022", valeur: 228 }, { label: "2023", valeur: 270 }, { label: "2024", valeur: 330 }, { label: "2025", valeur: 419 },
    ] },
    source: { nom: "Synergy Research Group", url: "https://www.srgresearch.com/articles/cloud-market-jumped-to-330-billion-in-2024-genai-is-now-driving-half-of-the-growth" },
  },
  {
    id: "aiact", genre: "chapitre", theme: "Régulation", entree: "gauche", annee: "2024",
    titre: "AI Act : l'Europe pose des limites",
    resume: "Un cadre fondé sur le niveau de risque, face à une technologie qui court plus vite que la loi.",
    viz: { type: "jalons", points: [
      { date: "Août 2024", texte: "Entrée en vigueur" },
      { date: "Fév. 2025", texte: "Pratiques inacceptables interdites" },
      { date: "Août 2025", texte: "Règles pour les modèles à usage général" },
      { date: "Août 2026", texte: "Obligations de transparence" },
      { date: "Déc. 2027", texte: "Haut risque (reporté par l'« omnibus »)" },
      { date: "Août 2028", texte: "Haut risque intégré à des produits" },
    ] },
    source: { nom: "FPF, calendrier après l'omnibus", url: "https://fpf.org/blog/the-ai-act-implementation-timeline-what-changes-under-the-ai-omnibus/" },
  },
  {
    id: "rupture", genre: "rupture", theme: "Failles", entree: "chute",
    titre: "Puis tout a tremblé.",
    resume: "Plus nous dépendons des mêmes briques, plus leur chute fait mal.",
  },
  {
    id: "crowdstrike", genre: "alerte", theme: "Failles", entree: "chute", annee: "19 juillet 2024",
    titre: "CrowdStrike : l'écran bleu mondial",
    resume: "Une mise à jour défectueuse (pas une attaque) paralyse des aéroports, des hôpitaux et des banques.",
    chiffre: { valeur: 8.5, decimales: 1, suffixe: " M", legende: "de machines Windows plantées" },
    pistes: ["5,4 Md$ de pertes directes estimées pour le Fortune 500", "Plus de 3 000 vols annulés aux États-Unis en un jour"],
    source: { nom: "TechTarget", url: "https://techtarget.com/WhatIs/feature/Explaining-the-largest-IT-outage-in-history-and-whats-next" },
  },
  {
    id: "cloudflare", genre: "alerte", theme: "Failles", entree: "droite", annee: "18 novembre 2025",
    titre: "Cloudflare : le web renvoie des erreurs",
    resume: "Un fichier de configuration anti-bots défaillant fait tomber une partie du trafic mondial.",
    chiffre: { valeur: 346, suffixe: " min", legende: "entre le début des pannes (11:20 UTC) et le retour à la normale (17:06)" },
    pistes: ["X et ChatGPT parmi les services touchés", "Une panne interne, sans attaque"],
    source: { nom: "Blog Cloudflare", url: "https://blog.cloudflare.com/18-november-2025-outage/" },
  },
  {
    id: "php2shell", genre: "alerte", theme: "Failles", entree: "bascule", annee: "21 octobre 2026",
    titre: "PHP2Shell : les serveurs grands ouverts",
    resume: "Deux failles dans PHP permettent d'exécuter du code à distance, sans aucun compte.",
    chiffre: { valeur: 9.2, decimales: 1, suffixe: "/10", legende: "score de gravité CVSS des deux failles" },
    pistes: ["Des sites mis hors ligne pour patcher en urgence", "Exploitation active reconnue par la CISA le 26 octobre"],
    source: { nom: "CISA", url: "https://www.cisa.gov/news-events/alerts/2026/10/21/critical-vulnerabilities-php-require-immediate-patching" },
  },
  {
    id: "bulle", genre: "chapitre", theme: "Pouvoir", entree: "bas", annee: "Automne 2026",
    titre: "Bulle IA : le vertige Nvidia",
    resume: "Doutes sur la rentabilité de la course à l'IA et crise à la tête de l'entreprise : le titre décroche, puis rebondit en partie.",
    viz: { type: "barres", unite: "cours de l'action en $", points: [
      { label: "6 oct. (record)", valeur: 239 }, { label: "20 nov.", valeur: 126 }, { label: "3 déc.", valeur: 152 },
    ] },
    source: { nom: "24/7 Wall St. et BigGo Finance", url: "https://finance.biggo.com/news/84878bb8-6a44-46ca-aa17-e1cfadefaad1" },
  },
  {
    id: "terres", genre: "chapitre", theme: "Pouvoir", entree: "gauche", annee: "2024 → 2026",
    titre: "Terres rares : le nerf de la guerre",
    resume: "Contrôles à l'export et tensions diplomatiques : la matière devient une arme.",
    viz: { type: "barres", unite: "% mondial détenu par la Chine (terres rares pour aimants, 2024)", max: 100, points: [
      { label: "Extraction", valeur: 60 }, { label: "Raffinage", valeur: 91 }, { label: "Aimants", valeur: 94 },
    ] },
    source: { nom: "Agence internationale de l'énergie", url: "https://www.iea.org/reports/rare-earth-elements/executive-summary" },
  },
  {
    id: "pouvoir", genre: "chapitre", theme: "Pouvoir", entree: "neant", annee: "Aujourd'hui",
    titre: "Qui tient les algorithmes ?",
    resume: "Manipulation politique, concentration du pouvoir : certains parlent de « technofascisme ». La souveraineté numérique devient un combat.",
    chiffre: { valeur: 87, suffixe: " M", legende: "de comptes Facebook potentiellement concernés par Cambridge Analytica (révélé en 2018)" },
    pistes: ["Environ 2/3 du cloud mondial chez Amazon, Microsoft et Google", "Qui choisit ce que vous voyez ?", "Qui peut couper le service ?"],
    viz: { type: "camembert", titre: "Parts du marché mondial du cloud (≈ fin 2025)", points: [
      { label: "Amazon (AWS)", valeur: 29, couleur: "#ff9f43" },
      { label: "Microsoft (Azure)", valeur: 20, couleur: "#4dabff" },
      { label: "Google Cloud", valeur: 13, couleur: "#3ddc97" },
      { label: "Tous les autres", valeur: 38, couleur: "#5b6280" },
    ] },
    source: { nom: "TechTarget / Synergy (parts du cloud)", url: "https://www.techtarget.com/news/GenAI-drives-119B-cloud-revenue-in-Q4/857294/" },
  },
  {
    id: "fin", genre: "final", theme: "Suite", entree: "neant",
    titre: "La boule de neige roule encore.",
    resume: "Qui décidera de sa trajectoire ?",
  },
];
