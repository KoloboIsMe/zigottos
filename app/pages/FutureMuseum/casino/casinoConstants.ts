/**
 * Layout and look of the sky casino. The casino is a separate square platform far from
 * the museum (beyond fog range), reached through a portal; the player ground stays at Y = 0.
 */

type Vec3 = readonly [number, number, number];

/** World-space center of the casino platform */
export const CASINO_ORIGIN: Vec3 = [0, 0, -600];

/** Offset from the casino origin to a world position */
export function casinoPos(x: number, y: number, z: number): [number, number, number] {
  return [CASINO_ORIGIN[0] + x, CASINO_ORIGIN[1] + y, CASINO_ORIGIN[2] + z];
}

export const CASINO = {
  /** halfSize must be a multiple of the 4 m museum floor cell (the floor grid fills it exactly) */
  platform: { halfSize: 16, thickness: 1.2, color: "#07070d" },
  /** Where the player appears when entering, looking towards -Z (yaw 0) */
  spawn: { x: 0, z: 11.5, yaw: 0 },
  /** Return portal behind the spawn point, facing the platform */
  returnPortal: { position: [0, 0, 14.4] as Vec3, rotationY: Math.PI },
  invisibleWallHeight: 6,
  roulette: {
    kiosk: { position: [-5, 0, -1.5] as Vec3, size: [0.9, 1.15, 0.5] as Vec3 },
    /**
     * Giant wheel filling the sky behind the platform, tilted towards the player.
     * Its lowest edge stays ~3 m high and ~17 m beyond the platform, so it never hides
     * the table, the croupier or the player; its farthest point (~95 m) stays inside the
     * camera far plane.
     */
    wheel: { position: [0, 26, -55] as Vec3, radius: 34, tilt: 0.75 },
    /** Face texture resolution (numbers must stay readable from the platform) */
    wheelTextureSize: 2048,
    /** Ball diameter as a fraction of the wheel radius */
    ballSize: 0.035,
    /** Ball color above 1 so only a soft bloom halo appears around it */
    ballGlow: 1.25,
    /**
     * When the betting table opens (bottom sheet), the camera looks horizontally towards the
     * wheel at eye height: the wheel then fills the upper half of the screen, above the table.
     */
    panelLookY: 1.7,
    /** Casino chips (value in credits, chip color) */
    chips: [
      { value: 10, color: "#1f5fbf" },
      { value: 25, color: "#1f8a4c" },
      { value: 50, color: "#a85410" },
      { value: 100, color: "#26262e" },
      { value: 500, color: "#6b2fb3" },
    ],
    /** Number of past results shown on the marquee */
    historyLength: 12,
    /** Betting table colors (white text keeps a contrast >= 4.5:1 on each) */
    table: { felt: "#0d3b2a", red: "#b3202c", black: "#15151b", green: "#1f7a4a", winRing: "#ffd166" },
    /** Spin length and turns (slow, eased: no flashing) */
    spinDurationS: 7,
    wheelTurns: 3,
    ballTurns: 5,
  },
  blackjack: {
    table: { position: [5, 0, -2.5] as Vec3, radius: 1.7, height: 0.9 },
    /** Delay between dealer draws, so the dealer's turn reads naturally */
    dealerStepMs: 900,
    card: { width: 0.34, height: 0.48 },
    /**
     * Framing when the game opens: the player is placed in front of the curved edge and the
     * camera aims at the cards, shifted right so the side panel does not cover them.
     */
    seat: { distance: 0.95, lookY: 0.95, lookOffsetX: 0.7 },
    /** Card rows on the felt, from the table center towards the player (dealer, player) */
    cardRowsZ: [0.35, 1.05] as const,
  },
  sky: {
    /** Must stay below the camera far plane (220 m), or the dome's center gets clipped */
    radius: 190,
    topColor: "#1b1140",
    horizonColor: "#3a1f63",
    bottomColor: "#05050c",
    starCount: 600,
  },
  clouds: {
    count: 26,
    color: "#a99bd6",
    opacity: 0.32,
    minRadius: 22,
    maxRadius: 140,
    minDepth: -6,
    maxDepth: -34,
    minSize: 18,
    maxSize: 48,
    /** Radians per second: very slow drift */
    driftSpeed: 0.006,
  },
  /** Floating-island rock under the platform: faceted inverted cone */
  underside: {
    radius: 23.5,
    depth: 28,
    radialSegments: 8,
    heightSegments: 4,
    /** Random vertex offset (m) that breaks the cone into low-poly facets */
    jitter: 1.6,
    seed: 7,
    /** Per-face shades (dark violet) so facets read even without lighting */
    shades: ["#0c0a16", "#120e22", "#17112b", "#0a0812"],
  },
  /** Tapered prismatic obelisks at the four platform corners */
  obelisks: {
    inset: 14.2,
    height: 6.5,
    baseRadius: 0.6,
    topRadius: 0.18,
    /** Floating octahedron above each tip */
    capSize: 0.45,
    capGap: 0.9,
    capSpinSpeed: 0.25,
  },
  /** Polygonal arch framing the return portal */
  arch: { radius: 2.3, tube: 0.16, pillarHeight: 3.1, pillarSize: 0.32 },
  /** Unlit surface brightness cap: keeps cards, felt and screens below the bloom threshold */
  surfaceBrightness: 0.85,
  feltColor: "#0d3b2a",
  startingBalance: 1000,
  minStake: 10,
  /** Fade duration of portal transitions (ms) */
  fadeMs: 700,
} as const;

/**
 * Glitch cycle of the museum portal: stable, glitching out, hidden, glitching back in.
 * Accessibility: the surface dissolves block by block in a fixed order (never toggles on
 * and off), and band offsets change at a low rate, well below 3 per second luminance flashes.
 */
export const PORTAL_GLITCH = {
  stableS: [7, 13] as const,
  glitchOutS: 1.4,
  hiddenS: [1.5, 3] as const,
  glitchInS: 1.2,
  /** Band offsets / jitter refresh rate (Hz) */
  stepHz: 6,
  /** Max horizontal band displacement (fraction of the portal width) */
  bandShift: 0.22,
  /** RGB split distance (fraction of the portal width) */
  rgbSplit: 0.025,
  /** Frame and label lateral jitter (m) */
  jitter: 0.06,
  /** Hue offset of the ghost frame (chromatic aberration look) */
  ghostHueShift: 0.45,
} as const;

/** Portal in the Apex Sanctum (Mars room): far wall, right of the Mars pedestal */
export const MUSEUM_CASINO_PORTAL = {
  position: [5.4, 0, -44.38] as Vec3,
  rotationY: 0,
  width: 2.2,
  height: 3.6,
} as const;

export const BALANCE_STORAGE_KEY = "zigottos:future-museum:casino-balance:v1";
