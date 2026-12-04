import { useEffect, useMemo } from "react";
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import type { NeonThemeMaterials } from "../neonTheme";
import { CYBER, WALL_DECOR, type InteriorWall } from "./cyberLayout";
import { freeSpans, mergeable, wallMatrix } from "./wallMath";

/** Amber / black diagonal hazard stripes, repeated along the wall */
function createHazardTexture(): THREE.CanvasTexture {
  const w = 128;
  const h = 64;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.fillStyle = "#08080c";
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = CYBER.amber;
    for (let x = -h; x < w + h; x += w / 2) {
      ctx.beginPath();
      ctx.moveTo(x, h);
      ctx.lineTo(x + w / 4, h);
      ctx.lineTo(x + w / 4 + h, 0);
      ctx.lineTo(x + h, 0);
      ctx.closePath();
      ctx.fill();
    }
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.anisotropy = 4;
  return texture;
}

interface BuiltDecor {
  stripes: THREE.BufferGeometry | null;
  panels: THREE.BufferGeometry | null;
  panelEdges: THREE.BufferGeometry | null;
  slats: THREE.BufferGeometry | null;
  pipes: THREE.BufferGeometry | null;
  conduits: THREE.BufferGeometry | null;
}

function merge(list: THREE.BufferGeometry[], keepUv = false): THREE.BufferGeometry | null {
  if (list.length === 0) return null;
  const merged = mergeGeometries(list.map((g) => mergeable(g, keepUv)), false);
  list.forEach((g) => g.dispose());
  return merged;
}

/** Generates every decor piece of the given walls, merged by material */
export function buildWallDecor(walls: readonly InteriorWall[], options: { stripesOnly?: boolean } = {}): BuiltDecor {
  const D = WALL_DECOR;
  const stripes: THREE.BufferGeometry[] = [];
  const panels: THREE.BufferGeometry[] = [];
  const slatPoints: number[] = [];
  const pipes: THREE.BufferGeometry[] = [];
  const conduits: THREE.BufferGeometry[] = [];

  for (const wall of walls) {
    // Hazard stripes along the bottom
    for (const [a, b] of freeSpans(wall.u, wall.openings, 0, 0)) {
      const length = b - a;
      const g = new THREE.PlaneGeometry(length, D.stripe.height);
      const uv = g.getAttribute("uv") as THREE.BufferAttribute;
      for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * (length / D.stripe.period));
      g.applyMatrix4(wallMatrix(wall, (a + b) / 2, D.stripe.height / 2, D.stripe.offset));
      stripes.push(g);
    }
    if (options.stripesOnly) continue;

    // Tech panel bands (low on every wall, high on tall ones), every few panels a vent
    const bands: [number, number][] = [[D.panel.bottom, D.panel.top]];
    if (wall.upperBand) {
      const top = wall.height - D.upperBand.fromTop + D.upperBand.height;
      bands.push([wall.height - D.upperBand.fromTop, top]);
    }
    for (const [y0, y1] of bands) {
      const ph = y1 - y0;
      for (const [a, b] of freeSpans(wall.u, wall.openings, y0, D.openingMargin)) {
        const count = Math.floor((b - a + D.panel.gap) / (D.panel.width + D.panel.gap));
        if (count < 1) continue;
        const used = count * D.panel.width + (count - 1) * D.panel.gap;
        const start = a + (b - a - used) / 2 + D.panel.width / 2;
        for (let i = 0; i < count; i++) {
          const u = start + i * (D.panel.width + D.panel.gap);
          const m = wallMatrix(wall, u, (y0 + y1) / 2, D.panel.depth / 2);
          const g = new THREE.BoxGeometry(D.panel.width, ph, D.panel.depth);
          g.applyMatrix4(m);
          panels.push(g);
          if (i % D.panel.ventEvery === 1) {
            // Horizontal vent slats on the panel face
            const p = new THREE.Vector3();
            const q = new THREE.Vector3();
            for (let y = -ph / 2 + 0.25; y < ph / 2 - 0.2; y += D.panel.slatSpacing) {
              p.set(-D.panel.width / 2 + 0.15, y, D.panel.depth / 2 + 0.005).applyMatrix4(m);
              q.set(D.panel.width / 2 - 0.15, y, D.panel.depth / 2 + 0.005).applyMatrix4(m);
              slatPoints.push(p.x, p.y, p.z, q.x, q.y, q.z);
            }
          }
        }
      }
    }

    // Horizontal pipes with brackets, and a thin glowing conduit
    const pipeTop = wall.pipeY + D.pipes[D.pipes.length - 1].dy;
    for (const [a, b] of freeSpans(wall.u, wall.openings, wall.pipeY + D.conduit.dy - 0.1, D.openingMargin)) {
      if (wall.pipeY <= 0) break;
      const length = b - a;
      for (const pipe of D.pipes) {
        const g = new THREE.CylinderGeometry(pipe.radius, pipe.radius, length, 8);
        g.rotateZ(Math.PI / 2);
        g.applyMatrix4(wallMatrix(wall, (a + b) / 2, wall.pipeY + pipe.dy, pipe.out));
        pipes.push(g);
      }
      const brackets = Math.max(2, Math.floor(length / D.bracket.spacing) + 1);
      for (let i = 0; i < brackets; i++) {
        const u = a + 0.2 + ((length - 0.4) * i) / (brackets - 1);
        const [bw, bh, bd] = D.bracket.size;
        const g = new THREE.BoxGeometry(bw, bh, bd);
        g.applyMatrix4(wallMatrix(wall, u, (wall.pipeY + pipeTop) / 2, bd / 2));
        pipes.push(g);
      }
      const c = new THREE.CylinderGeometry(D.conduit.radius, D.conduit.radius, length, 6);
      c.rotateZ(Math.PI / 2);
      c.applyMatrix4(wallMatrix(wall, (a + b) / 2, wall.pipeY + D.conduit.dy, D.conduit.out));
      conduits.push(c);
    }
  }

  const mergedPanels = merge(panels);
  let slats: THREE.BufferGeometry | null = null;
  if (slatPoints.length) {
    slats = new THREE.BufferGeometry();
    slats.setAttribute("position", new THREE.Float32BufferAttribute(slatPoints, 3));
  }
  return {
    stripes: merge(stripes, true),
    panels: mergedPanels,
    panelEdges: mergedPanels ? new THREE.EdgesGeometry(mergedPanels, 20) : null,
    slats,
    pipes: merge(pipes),
    conduits: merge(conduits),
  };
}

interface WallDecorProps {
  theme: NeonThemeMaterials;
  walls: readonly InteriorWall[];
  stripesOnly?: boolean;
}

/** Hazard stripes, tech panels with vents, pipes and magenta conduits on the given walls */
export function WallDecor({ theme, walls, stripesOnly = false }: WallDecorProps) {
  const built = useMemo(() => buildWallDecor(walls, { stripesOnly }), [walls, stripesOnly]);
  const materials = useMemo(() => {
    const hazardTexture = createHazardTexture();
    return {
      hazardTexture,
      stripe: new THREE.MeshBasicMaterial({ map: hazardTexture, color: new THREE.Color(0.85, 0.85, 0.85) }),
      metal: new THREE.MeshBasicMaterial({ color: CYBER.metal }),
      panelEdge: new THREE.LineBasicMaterial({ color: new THREE.Color(CYBER.cyan).multiplyScalar(0.55) }),
      slat: new THREE.LineBasicMaterial({ color: new THREE.Color(CYBER.cyan).multiplyScalar(0.35) }),
      conduit: new THREE.MeshBasicMaterial({
        color: new THREE.Color(CYBER.magenta).multiplyScalar(CYBER.conduitGlow),
        toneMapped: false,
      }),
    };
  }, []);

  useEffect(
    () => () => {
      Object.values(built).forEach((g) => g?.dispose());
    },
    [built]
  );
  useEffect(() => () => Object.values(materials).forEach((m) => m.dispose()), [materials]);

  return (
    <group>
      {built.stripes && <mesh geometry={built.stripes} material={materials.stripe} />}
      {built.panels && <mesh geometry={built.panels} material={theme.matteBlack} />}
      {built.panelEdges && <lineSegments geometry={built.panelEdges} material={materials.panelEdge} />}
      {built.slats && <lineSegments geometry={built.slats} material={materials.slat} />}
      {built.pipes && <mesh geometry={built.pipes} material={materials.metal} />}
      {built.conduits && <mesh geometry={built.conduits} material={materials.conduit} />}
    </group>
  );
}
