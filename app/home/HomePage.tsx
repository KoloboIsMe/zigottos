import { Bubbles } from "./Bubbles";
import { FishLink } from "./FishLink";
import { museums } from "./museums";
import { OceanBackground } from "./OceanBackground";
import { useDeparture } from "./useDeparture";
import "./home.css";
import "./fish.css";
import "./bubbles.css";

export function HomePage() {
  const { leaving, depart } = useDeparture();

  return (
    <div className={`ocean ${leaving ? "ocean-is-leaving" : ""}`} lang="fr">
      <OceanBackground />
      <main className="ocean-stage">
        <h1 className="ocean-title">Bienvenue... au musée de nos temps</h1>
        <nav className="ocean-school" aria-label="Les trois musées">
          {museums.map((museum, index) => (
            <FishLink key={museum.to} museum={museum} index={index} onDepart={depart} />
          ))}
        </nav>
      </main>
      <footer className="ocean-credits">
        Créé par Nassima Ait Lfakir, Ahmed Yasser Aloumi, Elliot Barthélémy, Lucas Chiappetta, Inès Mazgar,
        Gabriel Rouge et Hugo Saulig.
      </footer>
      <Bubbles />
      <div className="ocean-veil" aria-hidden="true" />
    </div>
  );
}
