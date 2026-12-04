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
    /** Giant wheel floating above the kiosk, tilted towards the player */
    wheel: { position: [-5, 5.2, -6.5] as Vec3, radius: 3.2, tilt: 0.75 },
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
