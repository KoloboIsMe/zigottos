import XpToIphone from "./XpToIphone.tsx";

const IPHONE_PLAQUE = {
  id: "iphone-1g",
  name: "iPhone (1re génération)",
  year: 2007,
  inventoryNumber: "N° 2007-01",
  plaque: {
    descriptionHistorique:
      "Présenté par Steve Jobs le 9 janvier 2007, le premier iPhone combinait un téléphone, un iPod et un navigateur Internet dans un seul appareil à écran tactile. Sans clavier physique, il redéfinissait l'interface homme-machine.",
    pourquoiCestImportant:
      "L'iPhone a inauguré l'ère du smartphone moderne et de l'économie des applications. Il a transformé la façon dont des milliards de personnes communiquent, consomment et créent.",
  },
};

export default function Salle1({ onComplete }) {
  return (
    <div style={{ width: "100%", height: "100vh", overflow: "hidden" }}>
      <XpToIphone iphonePlaque={IPHONE_PLAQUE} onComplete={onComplete} />
    </div>
  );
}
