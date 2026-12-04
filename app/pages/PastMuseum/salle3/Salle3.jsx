// <Salle3 onComplete /> : la salle 3 du musée du passé.
// Toute la salle est une visite guidée de l'iPad, Instagram et Siri.
// onComplete est appelé quand la visite se termine, ce qui déverrouille la suite.
import IpadTour from "./IpadTour.tsx";

export default function Salle3({ onComplete }) {
  return (
    <div style={{ width: "100%", height: "100vh", overflow: "hidden" }}>
      <IpadTour onComplete={onComplete} />
    </div>
  );
}
