import * as THREE from "three";
import type { Card } from "./blackjackLogic";
import { POCKET_COUNT, WHEEL_ORDER, pocketColor } from "./rouletteLogic";

const FONT_SANS = '"Inter", system-ui, -apple-system, "Segoe UI", sans-serif';

const POCKET_FILL = { green: "#0b7a43", red: "#b3122e", black: "#111118" } as const;

function toTexture(canvas: HTMLCanvasElement): THREE.CanvasTexture {
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

/**
 * Angle (radians, counter-clockwise in the wheel's local XY plane) of the center of
 * the pocket at index `i` in `WHEEL_ORDER`. Shared by the face texture and the ball.
 */
export function pocketAngle(i: number): number {
  return ((i + 0.5) / POCKET_COUNT) * Math.PI * 2;
}

/** Top face of the roulette wheel: colored pockets with their numbers, read outwards */
export function createWheelFaceTexture(size = 1024): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    const c = size / 2;
    const outer = c * 0.98;
    const inner = c * 0.62;
    const step = (Math.PI * 2) / POCKET_COUNT;

    ctx.fillStyle = "#0c0c14";
    ctx.beginPath();
    ctx.arc(c, c, c, 0, Math.PI * 2);
    ctx.fill();

    // Canvas Y points down: a counter-clockwise angle `a` in local XY maps to canvas angle `-a`
    WHEEL_ORDER.forEach((n, i) => {
      const a0 = i * step;
      const a1 = a0 + step;
      ctx.beginPath();
      ctx.arc(c, c, outer, -a0, -a1, true);
      ctx.arc(c, c, inner, -a1, -a0, false);
      ctx.closePath();
      ctx.fillStyle = POCKET_FILL[pocketColor(n)];
      ctx.fill();
      ctx.strokeStyle = "#c9b27a";
      ctx.lineWidth = 3;
      ctx.stroke();

      const a = pocketAngle(i);
      const r = (outer + inner) / 2 + c * 0.06;
      ctx.save();
      ctx.translate(c + Math.cos(a) * r, c - Math.sin(a) * r);
      ctx.rotate(Math.PI / 2 - a);
      ctx.fillStyle = "#f2efe6";
      ctx.font = `700 ${Math.round(size * 0.04)}px ${FONT_SANS}`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(String(n), 0, 0);
      ctx.restore();
    });

    // Inner cone area
    ctx.fillStyle = "#1a1626";
    ctx.beginPath();
    ctx.arc(c, c, inner * 0.92, 0, Math.PI * 2);
    ctx.fill();
  }
  return toTexture(canvas);
}

const SUIT_SYMBOL = { spades: "♠", hearts: "♥", diamonds: "♦", clubs: "♣" } as const;

const cardCache = new Map<string, THREE.CanvasTexture>();

/** Card face (rank + suit), cached per card */
export function getCardTexture(card: Card): THREE.CanvasTexture {
  const key = `${card.rank}-${card.suit}`;
  const cached = cardCache.get(key);
  if (cached) return cached;

  const w = 256;
  const h = 360;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.fillStyle = "#f4f1ea";
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = "#9a9384";
    ctx.lineWidth = 6;
    ctx.strokeRect(6, 6, w - 12, h - 12);
    const red = card.suit === "hearts" || card.suit === "diamonds";
    ctx.fillStyle = red ? "#b3122e" : "#16161c";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = `700 64px ${FONT_SANS}`;
    ctx.fillText(card.rank, 52, 56);
    ctx.font = `48px ${FONT_SANS}`;
    ctx.fillText(SUIT_SYMBOL[card.suit], 52, 112);
    ctx.font = `150px ${FONT_SANS}`;
    ctx.fillText(SUIT_SYMBOL[card.suit], w / 2, h / 2 + 20);
  }
  const texture = toTexture(canvas);
  cardCache.set(key, texture);
  return texture;
}

let cardBack: THREE.CanvasTexture | null = null;

/** Shared card back (neon diamond pattern) */
export function getCardBackTexture(): THREE.CanvasTexture {
  if (cardBack) return cardBack;
  const w = 256;
  const h = 360;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.fillStyle = "#1b1140";
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = "#8b5cf6";
    ctx.lineWidth = 4;
    for (let i = -h; i < w + h; i += 28) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i + h, h);
      ctx.moveTo(i + h, 0);
      ctx.lineTo(i, h);
      ctx.stroke();
    }
    ctx.strokeStyle = "#e8ecf4";
    ctx.lineWidth = 8;
    ctx.strokeRect(10, 10, w - 20, h - 20);
  }
  cardBack = toTexture(canvas);
  return cardBack;
}

/** Simple centered sign text (title + optional subtitle) on a transparent canvas */
export function createLabelTexture(title: string, subtitle?: string, width = 1024, height = 256): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#ffffff";
    ctx.font = `700 ${Math.round(height * 0.42)}px ${FONT_SANS}`;
    ctx.fillText(title, width / 2, subtitle ? height * 0.38 : height / 2, width * 0.94);
    if (subtitle) {
      ctx.font = `500 ${Math.round(height * 0.16)}px ${FONT_SANS}`;
      ctx.fillText(subtitle, width / 2, height * 0.78, width * 0.94);
    }
  }
  return toTexture(canvas);
}
