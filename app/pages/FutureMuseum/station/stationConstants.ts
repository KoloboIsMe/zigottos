/**
 * Arrival station south of the museum: platform, maglev guideway, path and sign.
 * The museum's outer arch is at z ≈ 19.5 and its entrance at z ≈ 12.8 (see MuseumStructure).
 */

type Vec3 = readonly [number, number, number];

/** Where the visitor appears: front edge of the shelter (roof out of view), facing the museum (-Z) */
export const STATION_SPAWN_POINT: [number, number, number] = [0, 1.7, 67.2];

export const STATION = {
  platform: {
    minX: -24,
    maxX: 24,
    minZ: 66,
    maxZ: 73,
    /** Slab top; high enough to avoid z-fighting with the floor plane at a distance */
    height: 0.08,
    color: "#0b0b14",
    /** Distance of the dashed safety line from the track-side edge */
    safetyInset: 0.6,
  },
  shelter: {
    center: [0, 0, 69.5] as Vec3,
    length: 16,
    depth: 5,
    pillarHeight: 3.4,
    pillarInset: 1.2,
    pillarBase: 0.32,
    pillarTop: 0.16,
    roofHeight: 0.9,
    bench: { size: [4, 0.45, 0.6] as Vec3, offsetZ: -1.6 },
  },
  path: {
    /** From the platform edge to the museum entrance */
    startZ: 65.6,
    endZ: 13.2,
    halfWidth: 2,
    lineY: 0.03,
    chevronSpacing: 3,
    chevronSize: [1.2, 0.8] as const,
    /** A slow brightness wave flows towards the museum (seconds per cycle, no flashing) */
    wavePeriodS: 4,
    waveLength: 18,
  },
  sign: {
    position: [-3.4, 0, 63.6] as Vec3,
    boardSize: [3.4, 1.3] as const,
    boardY: 2.5,
    poleRadius: 0.07,
  },
} as const;

/**
 * Guideway route (XZ, y = 0): from the far west, along the platform, curving north past the
 * east gallery (which ends at x ≈ 30.6), then away to the east. Both ends lie deep in the fog.
 */
export const ROUTE = {
  trackZ: 75,
  northX: 44,
  start: [-160, 0, 75] as Vec3,
  firstCornerIn: [30, 0, 75] as Vec3,
  firstCornerOut: [44, 0, 61] as Vec3,
  secondCornerIn: [44, 0, -70] as Vec3,
  secondCornerOut: [58, 0, -84] as Vec3,
  end: [180, 0, -84] as Vec3,
  /** Corridor half-width blocked for the player (train is 2.8 m wide) */
  colliderHalfWidth: 2,
  colliderStep: 4,
} as const;

export const GUIDEWAY = { width: 1.6, height: 0.5, color: "#0d0d18", sampleStep: 1 } as const;

export const TRAIN = {
  carCount: 3,
  carLength: 13.6,
  carGap: 0.6,
  width: 2.8,
  bodyHeight: 2.2,
  /** Magnetic levitation gap above the guideway */
  hover: 0.35,
  noseLength: 4,
  bodyColor: "#101018",
  /** Window band brightness (x theme color): slightly above the bloom threshold, soft glow */
  windowGlow: 1.5,
  windowHeight: 0.45,
  /** Departure: accelerates from the platform up to cruise speed */
  acceleration: 1.6,
  cruiseSpeed: 20,
  /** Regular passes through the station (constant speed) */
  passSpeed: 16,
  /** Pause between two passes (seconds) */
  passIntervalS: 30,
} as const;
