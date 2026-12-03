// @ts-nocheck
import { getOeuvre, getSalle } from "../pages/PastMuseum/catalogue.js";
import Oeuvre from "../pages/PastMuseum/composants/Oeuvre.jsx";
export default function Apercu() {
  const P = getSalle("salle-6").patine;
  return (<div style={{ display: "flex", gap: 20, background: "#2a2a2a" }}><P />
    {["rgpd", "gpt-2"].map((id) => <div key={id} style={{ width: 600 }}><Oeuvre oeuvre={getOeuvre(id)} /></div>)}
  </div>);
}
