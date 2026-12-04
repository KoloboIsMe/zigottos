/**
 * Cyberpunk decor layout: fixed magenta / cyan / amber palette (the existing building edges
 * keep their slow color cycle), interior walls of every room, holographic screens, abstract
 * neon signs (no text) and a few exterior touches.
 *
 * Heights avoid the doorway room signs (y 6.7-8.2), the casino portal on the Apex Sanctum
 * north wall (x 4.3-6.5, up to ~5.5 m) and the exhibits in the middle of the rooms.
 */
import type { WallAxis } from "./wallMath";

export const CYBER = {
  magenta: "#ff2bd6",
  cyan: "#00f0ff",
  amber: "#ffb000",
  /** Neon tubes use the project-wide neon multiplier; conduits glow a little less */
  conduitGlow: 1.6,
  /** Decor plates and pipes */
  metal: "#0c0c14",
} as const;

export interface Opening {
  u: readonly [number, number];
  top: number;
}

/** Inner face of a room wall; `normal` points into the room */
export interface InteriorWall {
  axis: WallAxis;
  plane: number;
  normal: 1 | -1;
  u: readonly [number, number];
  height: number;
  openings?: Opening[];
  pipeY: number;
  /** Second band of tech panels high on tall walls */
  upperBand?: boolean;
}

const ATRIUM = { height: 16, pipeY: 9.4 };
const GALLERY = { height: 9.5, pipeY: 7.4 };
const NORTH_HALL = { height: 11, pipeY: 9 };
const APEX = { height: 13, pipeY: 7.6 };

export const INTERIOR_WALLS: InteriorWall[] = [
  // Central atrium
  { axis: "z", plane: 11.2, normal: -1, u: [-11.2, 11.2], ...ATRIUM, openings: [{ u: [-4.5, 4.5], top: 9 }], upperBand: true },
  { axis: "z", plane: -11.2, normal: 1, u: [-11.2, 11.2], ...ATRIUM, openings: [{ u: [-3, 3], top: 7 }] },
  { axis: "x", plane: -11.2, normal: 1, u: [-11.2, 11.2], ...ATRIUM, openings: [{ u: [-2.8, 2.8], top: 6.5 }], upperBand: true },
  { axis: "x", plane: 11.2, normal: -1, u: [-11.2, 11.2], ...ATRIUM, openings: [{ u: [-2.8, 2.8], top: 6.5 }], upperBand: true },
  // West gallery
  { axis: "z", plane: -8.2, normal: 1, u: [-28.8, -12.8], ...GALLERY },
  { axis: "z", plane: 8.2, normal: -1, u: [-28.8, -12.8], ...GALLERY },
  { axis: "x", plane: -28.8, normal: 1, u: [-8.2, 8.2], ...GALLERY },
  { axis: "x", plane: -12.8, normal: -1, u: [-8.2, 8.2], ...GALLERY, openings: [{ u: [-2.8, 2.8], top: 6.5 }] },
  // East gallery
  { axis: "z", plane: -8.2, normal: 1, u: [12.8, 28.8], ...GALLERY },
  { axis: "z", plane: 8.2, normal: -1, u: [12.8, 28.8], ...GALLERY },
  { axis: "x", plane: 28.8, normal: -1, u: [-8.2, 8.2], ...GALLERY },
  { axis: "x", plane: 12.8, normal: 1, u: [-8.2, 8.2], ...GALLERY, openings: [{ u: [-2.8, 2.8], top: 6.5 }] },
  // North hall
  { axis: "x", plane: -10, normal: 1, u: [-28.8, -12.8], ...NORTH_HALL },
  { axis: "x", plane: 10, normal: -1, u: [-28.8, -12.8], ...NORTH_HALL },
  { axis: "z", plane: -28.8, normal: 1, u: [-10, 10], ...NORTH_HALL, openings: [{ u: [-2.8, 2.8], top: 8.4 }] },
  { axis: "z", plane: -12.8, normal: -1, u: [-10, 10], ...NORTH_HALL, openings: [{ u: [-3, 3], top: 7 }] },
  // Apex Sanctum (the casino portal is kept clear like a doorway)
  { axis: "x", plane: -8.5, normal: 1, u: [-44.4, -30.4], ...APEX, upperBand: true },
  { axis: "x", plane: 8.5, normal: -1, u: [-44.4, -30.4], ...APEX, upperBand: true },
  { axis: "z", plane: -44.4, normal: 1, u: [-8.5, 8.5], ...APEX, openings: [{ u: [3.6, 7.2], top: 5.8 }], upperBand: true },
  { axis: "z", plane: -30.4, normal: -1, u: [-8.5, 8.5], ...APEX, openings: [{ u: [-2.8, 2.8], top: 6.5 }] },
];

/** Walkable room floors for the circuit traces (pedestals are avoided) */
export interface RoomFloor {
  x: readonly [number, number];
  z: readonly [number, number];
  traces: number;
}

export const ROOM_FLOORS: RoomFloor[] = [
  { x: [-10.6, 10.6], z: [-10.6, 10.6], traces: 18 },
  { x: [-28.2, -13.4], z: [-7.6, 7.6], traces: 11 },
  { x: [13.4, 28.2], z: [-7.6, 7.6], traces: 11 },
  { x: [-9.4, 9.4], z: [-28.2, -13.4], traces: 11 },
  { x: [-7.9, 7.9], z: [-43.8, -31], traces: 9 },
];

export const PEDESTAL_KEEPOUT = 1.9;

export const CIRCUIT = {
  seed: 2026,
  width: 0.07,
  y: 0.025,
  segment: [1.2, 3] as const,
  steps: [5, 11] as const,
  padSize: 0.16,
  /** Light pulses travelling along the traces (slow, no flashing) */
  pulseSpacing: 9,
  pulseSpeed: 2.2,
  pulseWidth: 0.9,
} as const;

export type ScreenKind = "bars" | "wave" | "radar";

export interface WallItem {
  axis: WallAxis;
  plane: number;
  normal: 1 | -1;
  u: number;
  y: number;
}

export interface HoloScreenSpec extends WallItem {
  width: number;
  height: number;
  kind: ScreenKind;
  color: keyof Pick<typeof CYBER, "magenta" | "cyan">;
}

export const HOLO_SCREENS: HoloScreenSpec[] = [
  // Atrium, either side of the entrance
  { axis: "z", plane: 11.2, normal: -1, u: -6.4, y: 4.4, width: 2.6, height: 1.6, kind: "bars", color: "cyan" },
  { axis: "z", plane: 11.2, normal: -1, u: 6.4, y: 4.4, width: 2.6, height: 1.6, kind: "wave", color: "cyan" },
  // Galleries: big screen on the far wall, a smaller one on a side wall
  { axis: "x", plane: -28.8, normal: 1, u: 0, y: 4.5, width: 4.2, height: 2.4, kind: "radar", color: "cyan" },
  { axis: "z", plane: -8.2, normal: 1, u: -17, y: 4.6, width: 3, height: 1.8, kind: "bars", color: "magenta" },
  { axis: "x", plane: 28.8, normal: -1, u: 0, y: 4.5, width: 4.2, height: 2.4, kind: "radar", color: "cyan" },
  { axis: "z", plane: 8.2, normal: -1, u: 17, y: 4.6, width: 3, height: 1.8, kind: "wave", color: "magenta" },
  // North hall and Apex Sanctum
  { axis: "x", plane: -10, normal: 1, u: -20.8, y: 4.6, width: 4, height: 2.2, kind: "wave", color: "cyan" },
  { axis: "x", plane: -8.5, normal: 1, u: -37.4, y: 4.8, width: 3.4, height: 2, kind: "bars", color: "cyan" },
];

export type SignShape = "triangleEye" | "hexagon" | "wave" | "chevrons" | "orbit";

export interface NeonSignSpec extends WallItem {
  size: number;
  shape: SignShape;
  color: keyof Pick<typeof CYBER, "magenta" | "cyan" | "amber">;
}

export const NEON_SIGNS: NeonSignSpec[] = [
  { axis: "z", plane: -11.2, normal: 1, u: 0, y: 11.4, size: 2.4, shape: "triangleEye", color: "magenta" },
  { axis: "z", plane: 8.2, normal: -1, u: -21.2, y: 5.6, size: 1.6, shape: "hexagon", color: "cyan" },
  { axis: "z", plane: -8.2, normal: 1, u: 21.2, y: 5.6, size: 1.6, shape: "wave", color: "magenta" },
  { axis: "x", plane: 10, normal: -1, u: -20.8, y: 5, size: 1.8, shape: "chevrons", color: "magenta" },
  { axis: "x", plane: 8.5, normal: -1, u: -37.4, y: 5, size: 1.8, shape: "orbit", color: "cyan" },
  { axis: "z", plane: -44.4, normal: 1, u: -4.2, y: 4.4, size: 1.4, shape: "triangleEye", color: "amber" },
];

/** Exterior touches: hazard stripes at the base of the entrance facade, screens and cables */
export const EXTERIOR_STRIPE_WALLS: InteriorWall[] = [
  { axis: "z", plane: 12.8, normal: 1, u: [-12.8, -4.5], height: 16, pipeY: 0 },
  { axis: "z", plane: 12.8, normal: 1, u: [4.5, 12.8], height: 16, pipeY: 0 },
];

export const EXTERIOR_SCREENS: HoloScreenSpec[] = [
  { axis: "z", plane: 12.8, normal: 1, u: -8.6, y: 5.5, width: 3.4, height: 2, kind: "wave", color: "magenta" },
  { axis: "z", plane: 12.8, normal: 1, u: 8.6, y: 5.5, width: 3.4, height: 2, kind: "bars", color: "cyan" },
  { axis: "x", plane: -11.6, normal: -1, u: -20.8, y: 6, width: 4, height: 2.2, kind: "radar", color: "cyan" },
  { axis: "x", plane: 11.6, normal: 1, u: -20.8, y: 6, width: 4, height: 2.2, kind: "radar", color: "magenta" },
];

/** Sagging cables from the outer arch lintel to the atrium facade */
export const EXTERIOR_CABLES: { from: readonly [number, number, number]; to: readonly [number, number, number]; sag: number }[] = [
  { from: [-8.2, 11.1, 18.1], to: [-9.4, 13.6, 12.95], sag: 1 },
  { from: [-8.8, 11.6, 18.1], to: [-10.2, 14.6, 12.95], sag: 1.2 },
  { from: [8.2, 11.1, 18.1], to: [9.4, 13.6, 12.95], sag: 1 },
  { from: [8.8, 11.6, 18.1], to: [10.2, 14.6, 12.95], sag: 1.2 },
];

export const WALL_DECOR = {
  stripe: { height: 0.32, period: 0.64, offset: 0.02 },
  panel: { bottom: 0.6, top: 3, width: 1.4, gap: 0.25, depth: 0.06, ventEvery: 3, slatSpacing: 0.18 },
  upperBand: { fromTop: 4.2, height: 2.4 },
  pipes: [
    { dy: 0, radius: 0.11, out: 0.3 },
    { dy: 0.35, radius: 0.07, out: 0.24 },
  ],
  conduit: { dy: -0.25, radius: 0.035, out: 0.2 },
  bracket: { spacing: 2.4, size: [0.12, 0.6, 0.36] as const },
  /** Keep this much clear around doorways */
  openingMargin: 0.3,
} as const;
