// <Mascotte /> : Octet, la mascotte du musée, qui flotte à côté du visiteur.
// Une simple tête de moniteur cathodique : son visage s'affiche en vert sur
// l'écran, et une antenne réseau dont la diode clignote sort du dessus.
// Elle est construite en pavés CSS 3D, comme le reste du musée ; Visite.jsx le déplace et l'oriente à chaque image, et
// l'attribut data-marche le fait pencher quand il se déplace
// (animations dans styles/visite.css).
//
// Repère local : le bas de l'écran est en (0, 0, 0), y vers le bas, et Octet
// regarde vers les z négatifs.
import { forwardRef } from "react";
import { Plan } from "./Piece.jsx";

// Octet flotte tout près du visiteur : ses faces sont dessinées en très haute
// résolution (NETTETE fois leur taille), sinon elles paraissent floues.
const NETTETE = 3; // (8 était très coûteux pour le GPU : 64 fois plus de pixels)

// Un pavé complet. y est le bas du pavé ; « avant » regarde vers -z.
function Pave({ x = 0, y = 0, z = 0, w, h, d, className = "", avant, arriere }) {
  const cy = y - h / 2;
  const net = { net: true, nettete: NETTETE, zoom: true };
  return (
    <>
      <Plan w={w} h={h} x={x} y={cy} z={z - d / 2} ry={180} {...net} className={`${className} m-face m-avant`}>
        {avant}
      </Plan>
      <Plan w={w} h={h} x={x} y={cy} z={z + d / 2} {...net} className={`${className} m-face m-arriere`}>
        {arriere}
      </Plan>
      <Plan w={d} h={h} x={x - w / 2} y={cy} z={z} ry={-90} {...net} className={`${className} m-face m-cote`} />
      <Plan w={d} h={h} x={x + w / 2} y={cy} z={z} ry={90} {...net} className={`${className} m-face m-cote`} />
      <Plan w={w} h={d} x={x} y={y - h} z={z} rx={90} {...net} className={`${className} m-face m-dessus`} />
      <Plan w={w} h={d} x={x} y={y} z={z} rx={-90} {...net} className={`${className} m-face m-dessous`} />
    </>
  );
}

const Mascotte = forwardRef(function Mascotte(_, ref) {
  return (
    <div ref={ref} className="v-avatar" aria-hidden="true">
      <div className="m-ombre" />
      <div className="m-corps">
        {/* Une tête de moniteur cathodique, rien d'autre : elle flotte */}
        <div className="m-tete" style={{ transformOrigin: "0 -25px 0" }}>
          <Pave
            w={64}
            h={50}
            d={46}
            className="m-ecran"
            avant={
              <span className="m-ecran-avant">
                <span className="m-visage">
                  <span className="m-oeil" />
                  <span className="m-oeil" />
                  <span className="m-bouche" />
                </span>
                <span className="m-curseur" />
              </span>
            }
            arriere={
              <span className="m-ecran-arriere">
                <span className="m-grille" />
                <span className="m-etiquette">MODÈLE OCTET · 1 o</span>
              </span>
            }
          />
          {/* Antenne réseau et sa diode */}
          <Pave x={18} y={-50} w={3} h={24} d={3} className="m-antenne" />
          <Pave x={18} y={-74} w={7} h={7} d={7} className="m-diode" />
        </div>
      </div>
    </div>
  );
});

export default Mascotte;
