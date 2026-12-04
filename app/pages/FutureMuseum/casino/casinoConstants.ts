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
  platform: { halfSize: 13, thickness: 1.2, color: "#07070d" },
  /** Where the player appears when entering, looking towards -Z (yaw 0) */
  spawn: { x: 0, z: 9.5, yaw: 0 },
  /** Return portal behind the spawn point, facing the platform */
  returnPortal: { position: [0, 0, 12.4] as Vec3, rotationY: Math.PI },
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
    /** When the bet panel opens, the camera aims right of the wheel so the panel does not cover it */
    panelLookOffsetX: 12,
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
    radius: 18.6,
    depth: 24,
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
    inset: 11.5,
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

/** Portal in the Apex Sanctum (Mars room): far wall, right of the Mars pedestal */
export const MUSEUM_CASINO_PORTAL = {
  position: [5.4, 0, -44.38] as Vec3,
  rotationY: 0,
  width: 2.2,
  height: 3.6,
} as const;

export const BALANCE_STORAGE_KEY = "zigottos:future-museum:casino-balance:v1";
