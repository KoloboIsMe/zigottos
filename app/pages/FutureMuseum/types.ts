import type * as THREE from "three";

/**
 * Axis-Aligned Bounding Box in world coordinates.
 * Used for lightweight, deterministic player-vs-architecture collision detection.
 */
export interface AABB {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  minZ: number;
  maxZ: number;
}

/**
 * Metadata for an interactive exhibit or object detected by the FPS Raycaster.
 * Future milestones can attach this to any Three.js Object3D via `object.userData.interactable`.
 */
export interface InteractableData {
  id: string;
  label: string;
  actionHint?: string;
  onInteract?: (object: THREE.Object3D) => void;
}

/**
 * Spatial metadata for each empty interior room, reserved for future exhibit placement.
 */
export interface MuseumRoomBounds {
  id: string;
  name: string;
  center: [number, number, number];
  size: [number, number, number];
}

/**
 * Stable identifiers for the 6 museum exhibit pedestals (2 per room).
 */
export type PedestalId =
  | "pedestal-left-1"
  | "pedestal-left-2"
  | "pedestal-back-1"
  | "pedestal-back-2"
  | "pedestal-right-1"
  | "pedestal-right-2";

/**
 * Persistent spatial metadata for a pedestal so 3D exhibits can be placed on it later.
 */
export interface PedestalAnchor {
  id: PedestalId;
  roomId: "west-gallery" | "apex-sanctum" | "east-gallery";
  slot: 1 | 2;
  label: string;
  /** World-space base position on the floor [x, 0, z] */
  position: [number, number, number];
  /** Exact world-space top surface center [x, topY, z] where a 3D object rests */
  mountPoint: [number, number, number];
  /** Elevated center point [x, y, z] for floating/rotating exhibits */
  hoverAnchor: [number, number, number];
  /** Usable top surface radius for scaling future 3D objects */
  topRadius: number;
  /** Y-axis rotation (radians) facing the room's entrance doorway */
  facingAngle: number;
}

/**
 * Stable identifiers for the 3 doorway signs announcing each exhibit room.
 */
export type RoomSignId = "left" | "back" | "right";

export interface RoomSignContent {
  title: string;
  subtitle: string;
}

export type RoomSignsState = Record<RoomSignId, RoomSignContent>;

/**
 * Imperative player controls exposed by the PlayerController (portals, game kiosks).
 */
export interface PlayerApi {
  /** Moves the player's feet to (x, 0, z) and sets the look direction (yaw in radians, 0 = -Z) */
  teleport: (x: number, z: number, yaw: number) => void;
  /** Turns the camera towards a world point (used to frame the roulette wheel) */
  faceTowards: (x: number, y: number, z: number) => void;
}
