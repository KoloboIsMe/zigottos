/**
 * Shared, mutable state of a train ride, read and written every frame by MaglevTrain (which
 * moves the camera while riding) and PlayerController (which hands over the controls).
 * Plain object on purpose: no React re-render per frame.
 */
export interface RideState {
  /** Index of the train the visitor rides, or -1 when on foot */
  trainIndex: number;
  /** Boarding or alighting is possible right now: E is for the train, not for exhibits */
  available: boolean;
  /** E was pressed while `available` (consumed by MaglevTrain on the next frame) */
  requested: boolean;
  /** Lead-car heading at the previous frame, to turn the view with the train */
  previousYaw: number;
  /** Set when alighting: PlayerController puts the visitor's feet there, then clears it */
  alight: { x: number; z: number } | null;
}

export function createRideState(): RideState {
  return { trainIndex: -1, available: false, requested: false, previousYaw: 0, alight: null };
}

/** What the HUD shows about the train: an action (with the E key) or a plain status line */
export interface TrainPrompt {
  text: string;
  withKey: boolean;
}
