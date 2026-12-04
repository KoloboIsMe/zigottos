/**
 * Shared art-direction constants for the Future Museum.
 * Colors, dimensions and timings live here so components never hard-code them.
 */

/** Blue-black void behind and around the museum */
export const BACKGROUND_COLOR = "#0a0a12";

/** Light exponential fog blended into the background color */
export const FOG_DENSITY = 0.0155;

/**
 * HDR multiplier applied to neon colors. Combined with `toneMapped: false`,
 * it pushes neon luminance above the bloom threshold while lit surfaces stay below it.
 */
export const NEON_INTENSITY = 2.5;

/** Bloom only picks up pixels brighter than this luminance (i.e. the neons) */
export const BLOOM = {
  luminanceThreshold: 0.9,
  luminanceSmoothing: 0.2,
  intensity: 0.85,
} as const;

/** Slow breathing period (seconds) shared by neon pulses and floating exhibits */
export const BREATHING_PERIOD_S = 4;

/** Decade neon palette for the chronological corridor (art direction) */
export const DECADE_NEON_COLORS = {
  "2006-2016": "#00f0ff",
  "2016-2026": "#ff2fd1",
  "2026-2036": "#39ff14",
  "2036-2046": "#8b5cf6",
} as const;

/** Floating dust particles filling the museum interior */
export const DUST = {
  count: 1400,
  color: "#c8d2ff",
  size: 0.045,
  opacity: 0.55,
  /** World-space volume covering every room: [minX, minY, minZ] → [maxX, maxY, maxZ] */
  bounds: {
    min: [-29, 0.2, -45] as const,
    max: [29, 9, 12] as const,
  },
  /** Resolution of the generated soft round sprite used for each mote */
  spriteSize: 32,
  /** Vertical drift speed in meters per second (very slow) */
  driftSpeed: 0.035,
  /** Horizontal sway amplitude in meters */
  swayAmplitude: 0.25,
} as const;

/** Surface and lighting of primitive exhibits */
export const PRIMITIVE_EXHIBIT = {
  surfaceColor: "#151824",
  surfaceRoughness: 0.55,
  surfaceMetalness: 0.35,
  hoverAmplitude: 0.06,
  rotationSpeed: 0.25,
  /** Edge detection angle (degrees) used to derive neon contours from geometry */
  edgeThresholdDeg: 28,
  spotlight: {
    color: "#f2f5ff",
    intensity: 14,
    distance: 7,
    angle: Math.PI / 7,
    penumbra: 0.6,
    height: 3.6,
  },
} as const;

/** Interaction ray: tested at ~10 Hz against a cached list of solid meshes */
export const RAYCAST = {
  intervalS: 0.1,
  targetsRefreshS: 1,
} as const;

/** Rendering budget: pixel ratio adapts between these bounds based on measured FPS */
export const RENDER = {
  dprMin: 1,
  dprMax: 1.5,
  /** MSAA samples of the post-processing composer (neon lines need a little anti-aliasing) */
  multisampling: 2,
} as const;
