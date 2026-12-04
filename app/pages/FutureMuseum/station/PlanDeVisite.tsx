import { useEffect, useMemo } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import type { NeonThemeMaterials } from "../neonTheme";
import { MUSEUM_EXHIBITS } from "../exhibitsData";
import { STATION } from "./stationConstants";

/**
 * L'introduction du musée du Futur, comme le hall du musée du Passé : un grand
 * panneau à la sortie de la gare, à droite du chemin, avec un mot de
 * bienvenue et le plan de la visite (les trois salles et leurs œuvres, lus
 * dans exhibitsData). Texte blanc teinté par les néons du monde.
 */

const FONT = '"Inter", system-ui, -apple-system, "Segoe UI", sans-serif';
const PANNEAU = { l: 4.2, h: 3, y: 2.3, pied: 0.07 };
// À droite du chemin, en face du panneau « musée du futur », tourné vers le visiteur qui arrive
const POSITION: [number, number, number] = [4.2, 0, 60.5];
const ROTATION_Y = -0.38;

// Les salles dans l'ordre de la visite, avec leurs œuvres
function salles() {
  const ordre: string[] = [];
  const parSalle = new Map<string, { horizon: string; oeuvres: string[] }>();
  for (const e of MUSEUM_EXHIBITS) {
    if (!parSalle.has(e.roomName)) {
      ordre.push(e.roomName);
      parSalle.set(e.roomName, { horizon: e.horizon, oeuvres: [] });
    }
    parSalle.get(e.roomName)!.oeuvres.push(e.title);
  }
  return ordre.map((nom) => ({ nom, ...parSalle.get(nom)! }));
}

function texturePlan(): THREE.CanvasTexture {
  const w = 1400;
  const h = 1000;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.fillStyle = "#ffffff";
    ctx.strokeStyle = "#ffffff";
    ctx.textBaseline = "alphabetic";

    // Bienvenue
    ctx.textAlign = "center";
    ctx.font = `300 44px ${FONT}`;
    ctx.fillText("S E C T I O N   I I I", w / 2, 92);
    ctx.font = `600 104px ${FONT}`;
    ctx.fillText("Bienvenue dans le Futur", w / 2, 205);
    ctx.font = `400 38px ${FONT}`;
    ctx.globalAlpha = 0.85;
    ctx.fillText("Des objets qui n'existent pas encore, de 2030 à bien plus tard.", w / 2, 270);
    ctx.fillText("Approchez-vous d'une œuvre et appuyez sur E pour lire son cartel.", w / 2, 318);
    ctx.globalAlpha = 1;

    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(90, 372);
    ctx.lineTo(w - 90, 372);
    ctx.stroke();

    // Plan de la visite : une colonne par salle
    ctx.font = `600 50px ${FONT}`;
    ctx.fillText("Plan de la visite", w / 2, 448);
    const liste = salles();
    const col = (w - 180) / liste.length;
    liste.forEach((s, i) => {
      const x = 90 + col * i + 24;
      ctx.textAlign = "left";
      ctx.font = `700 54px ${FONT}`;
      ctx.fillText(String(i + 1), x, 548);
      ctx.font = `600 44px ${FONT}`;
      ctx.fillText(s.nom, x + 48, 548, col - 90);
      ctx.font = `400 32px ${FONT}`;
      ctx.globalAlpha = 0.7;
      ctx.fillText(s.horizon, x + 48, 592, col - 90);
      ctx.globalAlpha = 1;
      s.oeuvres.forEach((titre, j) => {
        const y = 672 + j * 64;
        ctx.beginPath();
        ctx.arc(x + 58, y - 12, 7, 0, Math.PI * 2);
        ctx.fill();
        ctx.font = `400 38px ${FONT}`;
        ctx.fillText(titre, x + 80, y, col - 110);
      });
    });

    ctx.textAlign = "center";
    ctx.font = `400 32px ${FONT}`;
    ctx.globalAlpha = 0.7;
    ctx.fillText("Suivez le chemin lumineux jusqu'au musée", w / 2, h - 60);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

export function PlanDeVisite({ theme }: { theme: NeonThemeMaterials }) {
  const built = useMemo(() => {
    const board = new THREE.BoxGeometry(PANNEAU.l, PANNEAU.h, 0.12);
    board.translate(0, PANNEAU.y, 0);
    const boardEdges = new THREE.EdgesGeometry(board);
    const piedH = PANNEAU.y - PANNEAU.h / 2;
    const pole = new THREE.CylinderGeometry(PANNEAU.pied, PANNEAU.pied, piedH, 6);
    pole.translate(0, piedH / 2, 0);
    const face = new THREE.PlaneGeometry(PANNEAU.l - 0.16, PANNEAU.h - 0.12);
    const texture = texturePlan();
    const faceMaterial = new THREE.MeshBasicMaterial({ map: texture, transparent: true, depthWrite: false, toneMapped: false });
    const material = new THREE.MeshBasicMaterial({ color: STATION.platform.color });
    return { board, boardEdges, pole, face, texture, faceMaterial, material };
  }, []);
  useEffect(() => () => Object.values(built).forEach((item) => item.dispose()), [built]);
  useFrame(() => {
    // Même teinte que les autres panneaux : la couleur des néons, juste au-dessus du seuil du Bloom
    built.faceMaterial.color.copy(theme.currentColor).multiplyScalar(1.42);
  });
  return (
    <group position={POSITION} rotation={[0, ROTATION_Y, 0]}>
      {[-1, 1].map((c) => (
        <mesh key={c} geometry={built.pole} material={built.material} position={[c * (PANNEAU.l / 2 - 0.4), 0, 0]} />
      ))}
      <mesh geometry={built.board} material={built.material} />
      <lineSegments geometry={built.boardEdges} material={theme.primaryEdge} />
      <mesh geometry={built.face} material={built.faceMaterial} position={[0, PANNEAU.y, 0.07]} />
    </group>
  );
}

// Le panneau bloque le passage : deux poteaux, assez fins pour qu'on le contourne
export const PLAN_DE_VISITE_COLLIDER = (() => {
  const [x, , z] = POSITION;
  const r = PANNEAU.l / 2;
  return {
    minX: x - r * Math.cos(ROTATION_Y),
    maxX: x + r * Math.cos(ROTATION_Y),
    minY: 0,
    maxY: 3.8,
    minZ: z - 0.4,
    maxZ: z + 0.4,
  };
})();
