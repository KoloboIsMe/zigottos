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
 * Guideway route: a closed loop around the museum (which spans x ±31, z -46.5..21), seen from
 * above as a rectangle with rounded corners. It starts at the middle of the platform, heads east
 * (+X), turns north up the east side, west along the north side, south down the west side and
 * back. Level with the ground along the station, it climbs onto a viaduct elsewhere so the
 * visitor can walk underneath instead of being fenced in by the loop.
 */
export const ROUTE = {
  minX: -44,
  maxX: 44,
  minZ: -70,
  /** The station side (the platform edge is at z = 73) */
  maxZ: 75,
  cornerRadius: 14,
  /** Viaduct height (top of the pillars) */
  elevation: 7,
  /** Arc length on each side of the platform center where the track stays on the ground */
  flatHalfLength: 30,
  /** Length of the slope between the ground and the viaduct */
  rampLength: 50,
  pillarSpacing: 16,
  pillarWidth: 0.7,
  /** Corridor half-width blocked for the player where the track is low (train is 2.8 m wide) */
  colliderHalfWidth: 2,
  colliderStep: 4,
} as const;

export const GUIDEWAY = { width: 1.6, height: 0.5, color: "#0d0d18", sampleStep: 1 } as const;

export const TRAIN = {
  /** Trains running on the loop, evenly spaced on a shared timetable */
  count: 3,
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
  /** Stop at the station (seconds). With the speeds below, a train leaves the platform well
   * before the next one brakes into it (checked: never closer than ~20 m) */
  dwellS: 8,
  acceleration: 2.5,
  /** Slow enough to enjoy the view of the museum from the train (36 km/h, ~1 min per lap) */
  cruiseSpeed: 10,
  /** View while riding, from above: camera local to the lead car (behind its center, high up),
   * looking forward and down over the front of the train and the track ahead */
  rideView: { position: [-20, 10, 0] as Vec3, pitchDeg: -28 },
} as const;
