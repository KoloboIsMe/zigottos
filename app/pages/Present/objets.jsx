// Les objets exposés dans le Présent : un objet par chapitre de la frise,
// construit en pavés CSS 3D et posé sur un socle (ou tenu par un support :
// rien ne flotte sans raison). Chaque objet garde visible ce qui le rend
// reconnaissable, et sa plaque de socle porte son nom et sa date.
//
// Repère local : l'origine est au centre du dessus du socle, y vers le bas
// (donc les hauteurs sont négatives), et la face avant regarde vers +z.
import { Plan } from "../PastMuseum/composants/visite/Piece.jsx";

const NETTETE = 2;

// Un pavé : y est le bas, et chaque face peut recevoir un contenu HTML.
// « fond » colore toutes les faces, « fonds » une face en particulier.
export function Pave({ x = 0, y = 0, z = 0, w, h, d, nettete = NETTETE, fond, fonds = {}, avant, arriere, dessus, gauche, droite, className = "" }) {
  const cy = y - h / 2;
  const face = (nom, contenu) => ({
    net: !!contenu,
    nettete,
    zoom: true,
    className: `o-face o-${nom} ${className}`,
    style: { background: fonds[nom] ?? fond },
    children: contenu,
  });
  return (
    <>
      <Plan w={w} h={h} x={x} y={cy} z={z + d / 2} {...face("avant", avant)} />
      <Plan w={w} h={h} x={x} y={cy} z={z - d / 2} ry={180} {...face("arriere", arriere)} />
      <Plan w={d} h={h} x={x - w / 2} y={cy} z={z} ry={-90} {...face("cote", gauche)} />
      <Plan w={d} h={h} x={x + w / 2} y={cy} z={z} ry={90} {...face("cote", droite)} />
      <Plan w={w} h={d} x={x} y={y - h} z={z} rx={90} {...face("dessus", dessus)} />
      {/* Posé sur quelque chose (y = 0) : le dessous ne se voit jamais */}
      {y !== 0 && <Plan w={w} h={d} x={x} y={y} z={z} rx={-90} {...face("dessous")} />}
    </>
  );
}

// Un groupe d'éléments déplacé et tourné d'un bloc
export function Groupe({ x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, echelle = 1, origine, children, className = "" }) {
  return (
    <div
      className={`p3-groupe ${className}`}
      style={{
        transform: `translate3d(${x}px, ${y}px, ${z}px) rotateY(${ry}deg) rotateX(${rx}deg) rotateZ(${rz}deg) scale3d(${echelle}, ${echelle}, ${echelle})`,
        transformOrigin: origine,
      }}
    >
      {children}
    </div>
  );
}

// Le socle blanc du musée, et sa plaque : nom de l'objet et date
export const SOCLE = { l: 120, p: 120, h: 95 };
export function Socle({ nom, date }) {
  return (
    <Pave
      y={0}
      w={SOCLE.l}
      h={SOCLE.h}
      d={SOCLE.p}
      fond="linear-gradient(#f4f6fb, #d9dee9)"
      className="o-socle"
      avant={
        <span className="o-plaque">
          <strong>{nom}</strong>
          {date}
        </span>
      }
      dessus={<span className="o-socle-dessus" />}
    />
  );
}

// - Briques communes -

// Un écran plat sur pied, de face ; « contenu » s'affiche sur la dalle
function EcranSurPied({ contenu, largeur = 96, hauteur = 60 }) {
  const noir = "linear-gradient(#2a2d36, #15171d)";
  return (
    <>
      <Pave y={0} w={34} h={2} d={22} fond="linear-gradient(#cfd3dc, #9da3b0)" />
      <Pave y={-2} z={-4} w={7} h={30} d={4} fond="linear-gradient(90deg, #b8bdc8, #e6e9ef, #a3a9b5)" />
      <Pave y={-26} z={-1} w={largeur} h={hauteur} d={4} fond={noir} avant={<div className="o-dalle">{contenu}</div>} />
    </>
  );
}

// - Les objets, un par chapitre -

// 2020 : le portable du confinement, en pleine réunion à neuf
function Portable() {
  const visages = ["#f4a261", "#2a9d8f", "#e76f51", "#8ab17d", "#e9c46a", "#7b6cf6", "#ef8fb4", "#5fa8d3", "#c08457"];
  const initiales = ["AM", "LB", "JD", "SK", "TR", "NO", "EL", "PC", "MF"];
  return (
    <>
      <Pave
        y={0}
        w={72}
        h={3}
        d={50}
        fond="linear-gradient(#d6dae2, #aeb4c0)"
        dessus={
          <div className="o-clavier">
            <i />
            <b />
          </div>
        }
      />
      {/* L'écran, ouvert et légèrement penché en arrière */}
      <Groupe z={-24} y={-3} rx={14} origine="0 0 0">
        <Pave
          y={0}
          z={1}
          w={72}
          h={48}
          d={2}
          fond="linear-gradient(#c9ced8, #9ea5b2)"
          avant={
            <div className="o-visio">
              <div className="o-visio-grille">
                {visages.map((c, i) => (
                  <span key={i} style={{ "--c": c }}>
                    {initiales[i]}
                    {i % 3 === 1 && <em />}
                  </span>
                ))}
              </div>
              <p>Vous êtes en sourdine</p>
            </div>
          }
        />
      </Groupe>
    </>
  );
}

// 30 novembre 2022 : l'écran où ChatGPT répond pour la première fois
function EcranChatGPT() {
  return (
    <EcranSurPied
      contenu={
        <div className="o-chat">
          <header>ChatGPT · 30 novembre 2022</header>
          <p className="o-bulle o-moi">Explique-moi l'effet boule de neige</p>
          <p className="o-bulle o-ia">
            Une petite cause en entraîne une plus grande, puis une plus grande encore<i />
          </p>
        </div>
      }
    />
  );
}

// 2022 → 2025 : la baie de serveurs, sur laquelle grossit une boule de neige
function BaieServeurs() {
  return (
    <>
      <Pave
        y={0}
        w={60}
        h={150}
        d={56}
        fond="linear-gradient(90deg, #1c2030, #2b3146 50%, #1c2030)"
        avant={
          <div className="o-baie">
            {Array.from({ length: 9 }, (_, i) => (
              <div key={i} className="o-serveur">
                <span>srv-{String(i + 1).padStart(2, "0")}</span>
                {Array.from({ length: 5 }, (_, j) => (
                  <i key={j} className={(i * 5 + j) % 4 === 0 ? "eteinte" : ""} />
                ))}
              </div>
            ))}
          </div>
        }
        dessus={<div className="o-grille-aeration" />}
      />
      {/* La boule de neige, posée sur la baie */}
      <Plan w={46} h={46} y={-150 - 23} z={4} net nettete={3} className="o-boule" deuxFaces />
    </>
  );
}

// 2024 : le texte de l'AI Act, relié, posé debout contre son pupitre
function LivreAIAct() {
  return (
    <>
      <Pave y={0} z={-14} w={50} h={10} d={20} fond="linear-gradient(#5a3b22, #3c2615)" />
      <Groupe z={4} rx={12} origine="0 0 0">
        <Pave
          y={0}
          w={58}
          h={80}
          d={11}
          fond="#1d3b8f"
          fonds={{ droite: "repeating-linear-gradient(#f3ecd8 0 1.5px, #d9d0b8 1.5px 3px)", dessus: "repeating-linear-gradient(90deg, #f3ecd8 0 1.5px, #d9d0b8 1.5px 3px)" }}
          avant={
            <div className="o-livre">
              <div className="o-etoiles">
                {Array.from({ length: 12 }, (_, i) => (
                  <i key={i} style={{ "--a": `${i * 30}deg` }}>★</i>
                ))}
              </div>
              <h4>Règlement sur l'intelligence artificielle</h4>
              <p>(UE) 2024/1689</p>
              <small>Journal officiel de l'Union européenne</small>
            </div>
          }
          gauche={<div className="o-tranche">AI ACT · 2024</div>}
        />
      </Groupe>
    </>
  );
}

// 19 juillet 2024 : l'écran bleu qui a fait le tour du monde
function EcranBleu() {
  return (
    <EcranSurPied
      contenu={
        <div className="o-bsod">
          <b>:(</b>
          <p>Votre PC a rencontré un problème et doit redémarrer.</p>
          <small>19 juillet 2024 · 8,5 millions de machines</small>
          <small>0 % effectué</small>
        </div>
      }
    />
  );
}

// 18 novembre 2025 : un panneau émaillé, « Erreur 500 », sur son poteau
function PanneauErreur() {
  return (
    <>
      <Pave y={0} w={30} h={4} d={30} fond="linear-gradient(#5d6270, #3b3f4a)" />
      <Pave y={-4} w={6} h={120} d={6} fond="linear-gradient(90deg, #8d93a1, #d3d7df, #7a808e)" />
      <Pave
        y={-80}
        z={4}
        w={92}
        h={62}
        d={3}
        fond="#c9ccd3"
        avant={
          <div className="o-email">
            <svg viewBox="0 0 40 24" aria-hidden="true">
              <path d="M10 20 a7 7 0 0 1 1-13.9 a9 9 0 0 1 17 2.4 a6 6 0 0 1 2 11.5 Z" fill="none" stroke="#c22d2d" strokeWidth="2" />
              <path d="M17 6 l4 6 -4 2 4 7" fill="none" stroke="#c22d2d" strokeWidth="1.6" />
            </svg>
            <strong>Erreur 500</strong>
            <span>Service temporairement indisponible</span>
            <small>Fermé de 11 h 20 à 17 h 06 (UTC)</small>
          </div>
        }
      />
    </>
  );
}

// 21 octobre 2026 : un cadenas resté ouvert, gravé de son score de gravité
function Cadenas() {
  const acier = "linear-gradient(90deg, #8a909c, #e3e6ec 45%, #7c828f)";
  return (
    <>
      <Pave
        y={0}
        w={54}
        h={46}
        d={22}
        fond="linear-gradient(#c9a45a, #8f6b2c)"
        avant={
          <div className="o-cadenas">
            <span>PHP</span>
            <i />
            <strong>CVSS 9,2/10</strong>
          </div>
        }
      />
      {/* L'anse : une jambe dans le corps, l'autre sortie, l'arc en haut */}
      <Pave x={-18} y={-46} w={8} h={40} d={8} fond={acier} />
      <Pave x={18} y={-62} w={8} h={24} d={8} fond={acier} />
      <Pave y={-86} w={44} h={8} d={8} fond={acier} />
    </>
  );
}

// Automne 2026 : une carte graphique enfermée dans une bulle de savon
function CarteGraphiqueBulle() {
  return (
    <>
      <Pave y={0} w={40} h={6} d={26} fond="linear-gradient(#2d313c, #181a20)" avant={<div className="o-cours">239 $ → 126 $</div>} />
      <Pave
        y={-6}
        w={96}
        h={36}
        d={12}
        fond="linear-gradient(#30343f, #1b1e25)"
        avant={
          <div className="o-gpu">
            <i />
            <i />
          </div>
        }
        fonds={{ dessous: "linear-gradient(90deg, #c9a45a 0 70%, transparent 70%)" }}
      />
      {/* La bulle, posée sur le socle, autour de la carte */}
      <Plan w={130} h={130} y={-62} z={20} net nettete={2} className="o-bulle-savon" deuxFaces />
    </>
  );
}

// 2024 → 2026 : un aimant en fer à cheval et des blocs de minerai
function AimantMinerai() {
  const rouge = "linear-gradient(90deg, #a3161c, #e2373d 50%, #9a1218)";
  const metal = "linear-gradient(90deg, #9aa0ab, #eef0f4 50%, #8d939f)";
  return (
    <>
      <Groupe x={-20}>
        <Pave x={-15} y={0} w={14} h={12} d={14} fond={metal} />
        <Pave x={15} y={0} w={14} h={12} d={14} fond={metal} />
        <Pave x={-15} y={-12} w={14} h={42} d={14} fond={rouge} />
        <Pave x={15} y={-12} w={14} h={42} d={14} fond={rouge} />
        <Pave y={-54} w={44} h={14} d={14} fond={rouge} avant={<div className="o-aimant">91 % raffiné en Chine</div>} />
      </Groupe>
      <Groupe x={32} z={10} ry={20}>
        <Pave y={0} w={26} h={18} d={22} fond="linear-gradient(135deg, #4b4f58, #8a8f99 40%, #3a3d44)" className="o-minerai" />
        <Pave x={6} y={-18} w={16} h={12} d={14} fond="linear-gradient(135deg, #6b6f78, #b4b8c0 40%, #4a4d55)" className="o-minerai" />
      </Groupe>
    </>
  );
}

// Aujourd'hui : un téléphone tenu par les fils d'une marionnette
function TelephoneMarionnette() {
  const bois = "linear-gradient(90deg, #7a4f2a, #b07a45 50%, #6e4523)";
  return (
    <>
      {/* Le support : un pied à l'arrière et un bras qui tient la croix */}
      <Pave y={0} z={-40} w={10} h={180} d={10} fond="linear-gradient(90deg, #3c404b, #6c7280, #33363f)" />
      <Pave y={-170} z={-15} w={8} h={8} d={60} fond="linear-gradient(#6c7280, #3c404b)" />
      {/* La croix du marionnettiste */}
      <Pave y={-150} z={10} w={70} h={6} d={6} fond={bois} />
      <Pave y={-150} z={10} w={6} h={6} d={50} fond={bois} />
      {/* Les fils, du bout de la croix jusqu'au téléphone */}
      {[-32, 32].map((x) => (
        <Plan key={x} w={1} h={70} x={x * 0.6} y={-115} z={10} className="o-fil" deuxFaces />
      ))}
      <Plan w={1} h={70} y={-115} z={-12} className="o-fil" deuxFaces />
      {/* Le téléphone, debout sur son pied */}
      <Pave y={0} z={10} w={22} h={4} d={16} fond="linear-gradient(#2d313c, #181a20)" />
      <Pave
        y={-4}
        z={10}
        w={36}
        h={74}
        d={4}
        fond="linear-gradient(#24272f, #111318)"
        avant={
          <div className="o-telephone">
            <header>Pour vous</header>
            <div className="o-fil-actu">
              <span />
              <span />
              <span />
            </div>
            <footer>♥ 87 M</footer>
          </div>
        }
      />
    </>
  );
}

// Pour chaque chapitre : l'objet, son nom et sa date sur la plaque du socle
export const OBJETS = {
  covid: { Objet: Portable, nom: "Portable du confinement", date: "2020" },
  chatgpt: { Objet: EcranChatGPT, nom: "Première conversation", date: "30 nov. 2022" },
  boule: { Objet: BaieServeurs, nom: "Baie de serveurs", date: "2022 → 2025" },
  aiact: { Objet: LivreAIAct, nom: "Le texte de l'AI Act", date: "2024" },
  crowdstrike: { Objet: EcranBleu, nom: "L'écran bleu mondial", date: "19 juillet 2024" },
  cloudflare: { Objet: PanneauErreur, nom: "Panneau d'erreur 500", date: "18 nov. 2025" },
  php2shell: { Objet: Cadenas, nom: "Cadenas resté ouvert", date: "21 oct. 2026" },
  bulle: { Objet: CarteGraphiqueBulle, nom: "Carte graphique sous bulle", date: "Automne 2026" },
  terres: { Objet: AimantMinerai, nom: "Aimant et terres rares", date: "2024 → 2026" },
  pouvoir: { Objet: TelephoneMarionnette, nom: "Le fil d'actualité", date: "Aujourd'hui" },
};
