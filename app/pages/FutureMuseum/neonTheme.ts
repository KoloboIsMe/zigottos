import * as THREE from "three";
import { BREATHING_PERIOD_S, NEON_INTENSITY } from "./constants";

/**
 * Keyframe palette for the dynamic neon edge cycle:
 * Cyan -> Electric Blue -> Violet -> Magenta -> (loops back to Cyan)
 */
const NEON_PALETTE = [
  new THREE.Color("#00f6ff"), // Cyan
  new THREE.Color("#2979ff"), // Electric Blue
  new THREE.Color("#8b2cff"), // Violet
  new THREE.Color("#ff00d4"), // Magenta
];

/** Seconds for one complete color cycle through all stops */
export const NEON_CYCLE_DURATION = 26;

export interface NeonThemeMaterials {
  /** Deep matte-black surface material for architecture and ground */
  matteBlack: THREE.MeshLambertMaterial;
  /** Primary bright neon edge material (triggers Bloom via HDR multiplier) */
  primaryEdge: THREE.LineBasicMaterial;
  /** Secondary dimmer neon edge material for the infinite floor grid and subtle ribs */
  gridEdge: THREE.LineBasicMaterial;
  /** Current base (unboosted) neon color, mutated each frame */
  currentColor: THREE.Color;
  /** Advance the neon color cycle (call once per frame in Scene) */
  update: (elapsedTime: number) => void;
  /** Dispose all shared GPU materials on unmount */
  dispose: () => void;
}

/**
 * Creates a self-contained set of shared materials for a Canvas instance.
 * Sharing these materials lets the entire world & museum update color in O(1)
 * without triggering React re-renders, and guarantees clean disposal on unmount.
 */
export function createNeonThemeMaterials(): NeonThemeMaterials {
  const currentColor = NEON_PALETTE[0].clone();
  const tempColor = new THREE.Color();

  // Lambert instead of PBR: visually identical on a near-black matte surface,
  // but far cheaper per pixel on the floor and walls that cover most of the screen
  const matteBlack = new THREE.MeshLambertMaterial({
    color: new THREE.Color("#040406"),
    side: THREE.DoubleSide,
    polygonOffset: true,
    polygonOffsetFactor: 1,
    polygonOffsetUnits: 1,
  });

  // toneMapped: false allows RGB > 1.0 so selective Bloom picks up only the neon edges
  const primaryEdge = new THREE.LineBasicMaterial({
    color: currentColor.clone().multiplyScalar(NEON_INTENSITY),
    toneMapped: false,
    fog: true,
  });

  const gridEdge = new THREE.LineBasicMaterial({
    color: currentColor.clone().multiplyScalar(1.05),
    toneMapped: false,
    transparent: true,
    opacity: 0.72,
    fog: true,
  });

  const update = (elapsedTime: number) => {
    const t = ((elapsedTime % NEON_CYCLE_DURATION) + NEON_CYCLE_DURATION) % NEON_CYCLE_DURATION;
    const scaled = (t / NEON_CYCLE_DURATION) * NEON_PALETTE.length;
    const idx = Math.floor(scaled) % NEON_PALETTE.length;
    const nextIdx = (idx + 1) % NEON_PALETTE.length;
    const frac = scaled - Math.floor(scaled);
    // Smoothstep easing between palette stops
    const smooth = frac * frac * (3 - 2 * frac);

    currentColor.lerpColors(NEON_PALETTE[idx], NEON_PALETTE[nextIdx], smooth);

    // Slow breathing pulse (0.94 -> 1.06), well under the 3 flashes/s WCAG limit
    const pulse = 1.0 + Math.sin((elapsedTime * Math.PI * 2) / BREATHING_PERIOD_S) * 0.06;

    tempColor.copy(currentColor).multiplyScalar(NEON_INTENSITY * pulse);
    primaryEdge.color.copy(tempColor);

    tempColor.copy(currentColor).multiplyScalar(1.05 * pulse);
    gridEdge.color.copy(tempColor);
  };

  const dispose = () => {
    matteBlack.dispose();
    primaryEdge.dispose();
    gridEdge.dispose();
  };

  return {
    matteBlack,
    primaryEdge,
    gridEdge,
    currentColor,
    update,
    dispose,
  };
}
