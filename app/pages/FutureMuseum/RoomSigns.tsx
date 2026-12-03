import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import type { NeonThemeMaterials } from "./neonTheme";
import type { InteractableData, RoomSignContent, RoomSignId, RoomSignsState } from "./types";

export const ROOM_SIGN_STORAGE_KEY = "zigottos:future-museum:room-signs:v2";

/**
 * Default text shown on the 3 room doorway signs.
 * Edit these defaults in code or update them live in-app via the sign editor.
 */
export const DEFAULT_ROOM_SIGNS: RoomSignsState = {
  left: {
    title: "FUTUR PROCHE",
    subtitle: "HORIZON 2030 — 2050",
  },
  back: {
    title: "FUTUR LOINTAIN",
    subtitle: "HORIZON 2100+",
  },
  right: {
    title: "FUTUR MOYEN",
    subtitle: "HORIZON 2050 — 2100",
  },
};

export interface RoomSignPlacement {
  id: RoomSignId;
  roomLabel: string;
  position: [number, number, number];
  rotation: [number, number, number];
}

/**
 * World-space mounting positions directly above the doorways to the 3 pedestal rooms:
 * - Left room (Futur proche / West Gallery)
 * - Back room (Futur lointain / Apex Sanctum)
 * - Right room (Futur moyen / East Gallery)
 */
export const ROOM_SIGN_PLACEMENTS: readonly RoomSignPlacement[] = [
  {
    id: "left",
    roomLabel: "Salle gauche — Futur proche",
    position: [-11.08, 7.45, 0],
    rotation: [0, Math.PI / 2, 0],
  },
  {
    id: "back",
    roomLabel: "Salle du fond — Futur lointain",
    position: [0, 7.45, -28.68],
    rotation: [0, 0, 0],
  },
  {
    id: "right",
    roomLabel: "Salle droite — Futur moyen",
    position: [11.08, 7.45, 0],
    rotation: [0, -Math.PI / 2, 0],
  },
] as const;

export function loadRoomSigns(): RoomSignsState {
  if (typeof window === "undefined") return DEFAULT_ROOM_SIGNS;
  try {
    const raw = window.localStorage.getItem(ROOM_SIGN_STORAGE_KEY);
    if (!raw) return DEFAULT_ROOM_SIGNS;
    const parsed = JSON.parse(raw) as Partial<RoomSignsState>;
    return {
      left: {
        title: typeof parsed.left?.title === "string" ? parsed.left.title : DEFAULT_ROOM_SIGNS.left.title,
        subtitle:
          typeof parsed.left?.subtitle === "string" ? parsed.left.subtitle : DEFAULT_ROOM_SIGNS.left.subtitle,
      },
      back: {
        title: typeof parsed.back?.title === "string" ? parsed.back.title : DEFAULT_ROOM_SIGNS.back.title,
        subtitle:
          typeof parsed.back?.subtitle === "string" ? parsed.back.subtitle : DEFAULT_ROOM_SIGNS.back.subtitle,
      },
      right: {
        title:
          typeof parsed.right?.title === "string" ? parsed.right.title : DEFAULT_ROOM_SIGNS.right.title,
        subtitle:
          typeof parsed.right?.subtitle === "string" ? parsed.right.subtitle : DEFAULT_ROOM_SIGNS.right.subtitle,
      },
    };
  } catch {
    return DEFAULT_ROOM_SIGNS;
  }
}

export function saveRoomSigns(signs: RoomSignsState): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(ROOM_SIGN_STORAGE_KEY, JSON.stringify(signs));
  } catch {
    // Ignore storage quota / private mode failures gracefully
  }
}

const SIGN_WIDTH = 5.2;
const SIGN_HEIGHT = 1.45;
const SIGN_DEPTH = 0.24;
const CANVAS_W = 1024;
const CANVAS_H = 286;

function wrapLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number
): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];

  const lines: string[] = [];
  let current = words[0];

  for (let i = 1; i < words.length; i++) {
    const candidate = `${current} ${words[i]}`;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      lines.push(current);
      current = words[i];
      if (lines.length === maxLines - 1) {
        // Append remaining words on the last line and let maxWidth squeeze if needed
        const rest = words.slice(i).join(" ");
        current = rest;
        break;
      }
    }
  }
  lines.push(current);
  return lines.slice(0, maxLines);
}

/**
 * Renders crisp white-on-transparent signage typography into a THREE.CanvasTexture.
 * The material color is modulated in real time by the cycling neon theme so text
 * stays color-locked to the museum's neon edges and triggers subtle Bloom.
 */
function createSignTextTexture(content: RoomSignContent): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = CANVAS_W;
  canvas.height = CANVAS_H;

  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);

    // Subtle geometric inner corner brackets
    const pad = 26;
    const arm = 28;
    ctx.strokeStyle = "rgba(255, 255, 255, 0.55)";
    ctx.lineWidth = 3;
    ctx.beginPath();
    // Top-left
    ctx.moveTo(pad, pad + arm);
    ctx.lineTo(pad, pad);
    ctx.lineTo(pad + arm, pad);
    // Top-right
    ctx.moveTo(CANVAS_W - pad - arm, pad);
    ctx.lineTo(CANVAS_W - pad, pad);
    ctx.lineTo(CANVAS_W - pad, pad + arm);
    // Bottom-left
    ctx.moveTo(pad, CANVAS_H - pad - arm);
    ctx.lineTo(pad, CANVAS_H - pad);
    ctx.lineTo(pad + arm, CANVAS_H - pad);
    // Bottom-right
    ctx.moveTo(CANVAS_W - pad - arm, CANVAS_H - pad);
    ctx.lineTo(CANVAS_W - pad, CANVAS_H - pad);
    ctx.lineTo(CANVAS_W - pad, CANVAS_H - pad - arm);
    ctx.stroke();

    const title = content.title.trim() || "UNTITLED";
    const subtitle = content.subtitle.trim();
    const maxTextWidth = CANVAS_W - 116;

    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#ffffff";
    ctx.shadowColor = "rgba(255, 255, 255, 0.45)";
    ctx.shadowBlur = 12;

    // Fit title font size gracefully to any text length
    let titleSize = subtitle ? 64 : 78;
    const fontStack = '"Inter", system-ui, -apple-system, "Segoe UI", sans-serif';
    ctx.font = `600 ${titleSize}px ${fontStack}`;
    while (titleSize > 30 && ctx.measureText(title).width > maxTextWidth) {
      titleSize -= 4;
      ctx.font = `600 ${titleSize}px ${fontStack}`;
    }

    const titleY = subtitle ? 104 : CANVAS_H * 0.5;
    ctx.fillText(title, CANVAS_W * 0.5, titleY, maxTextWidth);

    if (subtitle) {
      // Subtle center divider line
      ctx.shadowBlur = 0;
      ctx.strokeStyle = "rgba(255, 255, 255, 0.35)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(CANVAS_W * 0.5 - 150, 154);
      ctx.lineTo(CANVAS_W * 0.5 + 150, 154);
      ctx.stroke();

      ctx.fillStyle = "rgba(255, 255, 255, 0.85)";
      ctx.font = `400 28px ${fontStack}`;
      const lines = wrapLines(ctx, subtitle, maxTextWidth, 2);
      if (lines.length === 1) {
        ctx.fillText(lines[0], CANVAS_W * 0.5, 200, maxTextWidth);
      } else {
        ctx.fillText(lines[0], CANVAS_W * 0.5, 188, maxTextWidth);
        ctx.fillText(lines[1], CANVAS_W * 0.5, 224, maxTextWidth);
      }
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  texture.needsUpdate = true;
  return texture;
}

interface SingleRoomSignProps {
  placement: RoomSignPlacement;
  content: RoomSignContent;
  theme: NeonThemeMaterials;
  panelGeometry: THREE.BufferGeometry;
  panelEdgesGeometry: THREE.BufferGeometry;
  textPlaneGeometry: THREE.BufferGeometry;
  onEditSign: (signId: RoomSignId) => void;
}

function SingleRoomSign({
  placement,
  content,
  theme,
  panelGeometry,
  panelEdgesGeometry,
  textPlaneGeometry,
  onEditSign,
}: SingleRoomSignProps) {
  const textMatRef = useRef<THREE.MeshBasicMaterial | null>(null);

  const texture = useMemo(
    () => createSignTextTexture(content),
    [content.title, content.subtitle]
  );

  useEffect(() => {
    return () => {
      texture.dispose();
    };
  }, [texture]);

  useFrame(() => {
    const mat = textMatRef.current;
    if (!mat) return;
    mat.color.copy(theme.currentColor).multiplyScalar(1.42);
  });

  const interactable: InteractableData = useMemo(
    () => ({
      id: `room-sign-${placement.id}`,
      label: placement.roomLabel,
      actionHint: `Edit Sign (${content.title.trim() || placement.roomLabel})`,
      onInteract: () => onEditSign(placement.id),
    }),
    [placement.id, placement.roomLabel, content.title, onEditSign]
  );

  return (
    <group
      name={`room-sign-${placement.id}`}
      position={placement.position}
      rotation={placement.rotation}
      userData={{ interactable }}
    >
      {/* Matte-black brutalist signboard body */}
      <mesh geometry={panelGeometry} material={theme.matteBlack} />
      {/* Glowing neon perimeter outline */}
      <lineSegments geometry={panelEdgesGeometry} material={theme.primaryEdge} />
      {/* Live dynamic neon text plane */}
      <mesh geometry={textPlaneGeometry} position={[0, 0, SIGN_DEPTH * 0.5 + 0.012]}>
        <meshBasicMaterial
          ref={textMatRef}
          map={texture}
          transparent
          depthWrite={false}
          toneMapped={false}
          fog
        />
      </mesh>
    </group>
  );
}

interface RoomSignsProps {
  theme: NeonThemeMaterials;
  signs: RoomSignsState;
  onEditSign: (signId: RoomSignId) => void;
}

export function RoomSigns({ theme, signs, onEditSign }: RoomSignsProps) {
  const { panelGeometry, panelEdgesGeometry, textPlaneGeometry } = useMemo(() => {
    const panel = new THREE.BoxGeometry(SIGN_WIDTH, SIGN_HEIGHT, SIGN_DEPTH);
    const panelEdges = new THREE.EdgesGeometry(panel, 18);
    const textPlane = new THREE.PlaneGeometry(SIGN_WIDTH - 0.14, SIGN_HEIGHT - 0.12);
    return {
      panelGeometry: panel,
      panelEdgesGeometry: panelEdges,
      textPlaneGeometry: textPlane,
    };
  }, []);

  useEffect(() => {
    return () => {
      panelGeometry.dispose();
      panelEdgesGeometry.dispose();
      textPlaneGeometry.dispose();
    };
  }, [panelGeometry, panelEdgesGeometry, textPlaneGeometry]);

  return (
    <group name="future-museum-room-signs">
      {ROOM_SIGN_PLACEMENTS.map((placement) => (
        <SingleRoomSign
          key={placement.id}
          placement={placement}
          content={signs[placement.id]}
          theme={theme}
          panelGeometry={panelGeometry}
          panelEdgesGeometry={panelEdgesGeometry}
          textPlaneGeometry={textPlaneGeometry}
          onEditSign={onEditSign}
        />
      ))}
    </group>
  );
}
