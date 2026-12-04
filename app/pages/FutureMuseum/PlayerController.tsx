import { useEffect, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { PointerLockControls } from "@react-three/drei";
import type { PointerLockControls as PointerLockControlsImpl } from "three-stdlib";
import * as THREE from "three";
import { RAYCAST } from "./constants";
import type { AABB, InteractableData, PlayerApi } from "./types";
import type { RideState } from "./station/rideState";

interface PlayerControllerProps {
  spawnPoint: [number, number, number];
  colliders: AABB[];
  onLockChange: (locked: boolean) => void;
  onHoverChange: (target: InteractableData | null) => void;
  onInteract?: (target: InteractableData, object: THREE.Object3D) => void;
  onRegisterLockTrigger: (trigger: (() => void) | null) => void;
  onRegisterPlayerApi?: (api: PlayerApi | null) => void;
  /** Train ride: while riding, the train moves the camera and walking is suspended */
  ride?: RideState;
}

const STAND_EYE_HEIGHT = 1.7;
const CROUCH_EYE_HEIGHT = 1.12;
const PLAYER_HEIGHT = 1.85;
const PLAYER_RADIUS = 0.45;

const WALK_SPEED = 8.2;
const SPRINT_SPEED = 14.2;
const CROUCH_SPEED = 4.4;

const GROUND_ACCEL = 18.0;
const GROUND_FRICTION = 14.0;
const AIR_ACCEL = 5.5;
const AIR_DRAG = 1.2;

const JUMP_VELOCITY = 8.2;
const GRAVITY = 23.0;
const COYOTE_TIME = 0.12;
const JUMP_BUFFER_TIME = 0.12;

const BASE_FOV = 72;
const SPRINT_FOV = 79;
const MAX_SUBSTEP_DIST = 0.25;
const INTERACT_DISTANCE = 14.0;

const WORLD_UP = new THREE.Vector3(0, 1, 0);

/**
 * Collects the solid meshes the interaction ray may hit. Lines (neon edges, floor grid),
 * points (dust) and subtrees flagged `userData.skipRaycast` (high-poly GLB models, which
 * provide a cheap box hitbox instead) are left out, so each ray test stays cheap.
 */
function collectRaycastTargets(root: THREE.Object3D, out: THREE.Object3D[]): void {
  out.length = 0;
  const visit = (obj: THREE.Object3D) => {
    if (obj.userData?.skipRaycast) return;
    if ((obj as THREE.Mesh).isMesh) out.push(obj);
    for (const child of obj.children) visit(child);
  };
  visit(root);
}
const SCREEN_CENTER = new THREE.Vector2(0, 0);

function findInteractable(
  object: THREE.Object3D | null
): { data: InteractableData; object: THREE.Object3D } | null {
  let current: THREE.Object3D | null = object;
  while (current) {
    const candidate = current.userData?.interactable as InteractableData | undefined;
    if (candidate && typeof candidate.id === "string") {
      return { data: candidate, object: current };
    }
    current = current.parent;
  }
  return null;
}

function overlapsAABB(
  x: number,
  feetY: number,
  z: number,
  box: AABB
): boolean {
  return (
    x + PLAYER_RADIUS > box.minX &&
    x - PLAYER_RADIUS < box.maxX &&
    feetY + PLAYER_HEIGHT > box.minY &&
    feetY < box.maxY &&
    z + PLAYER_RADIUS > box.minZ &&
    z - PLAYER_RADIUS < box.maxZ
  );
}

function isTypingTarget(target: EventTarget | null): boolean {
  const el = target as HTMLElement | null;
  if (!el) return false;
  const tag = el.tagName;
  return tag === "INPUT" || tag === "TEXTAREA" || el.isContentEditable;
}

export function PlayerController({
  spawnPoint,
  colliders,
  onLockChange,
  onHoverChange,
  onInteract,
  onRegisterLockTrigger,
  onRegisterPlayerApi,
  ride,
}: PlayerControllerProps) {
  const { camera, scene } = useThree();
  const controlsRef = useRef<PointerLockControlsImpl | null>(null);

  const isLockedRef = useRef(false);
  const pressedKeysRef = useRef<Set<string>>(new Set());
  const pressedCodesRef = useRef<Set<string>>(new Set());

  // True physical position (feet at Y = 0) kept separate from camera headbob/crouch
  const playerPosRef = useRef(new THREE.Vector3(spawnPoint[0], 0, spawnPoint[2]));
  const velocityRef = useRef(new THREE.Vector3());
  const isGroundedRef = useRef(true);
  const timeSinceGroundedRef = useRef(0);
  const jumpBufferRef = useRef(0);

  // Fluid camera feel state
  const currentEyeHeightRef = useRef(STAND_EYE_HEIGHT);
  const bobPhaseRef = useRef(0);
  const bobOffsetYRef = useRef(0);
  const landingDipRef = useRef(0);

  // Reusable scratch vectors to avoid per-frame GC allocations
  const forwardRef = useRef(new THREE.Vector3());
  const rightRef = useRef(new THREE.Vector3());
  const wishDirRef = useRef(new THREE.Vector3());

  // Raycaster interaction state
  const raycasterRef = useRef(new THREE.Raycaster(undefined, undefined, 0.1, INTERACT_DISTANCE));
  const hoveredRef = useRef<{ data: InteractableData; object: THREE.Object3D } | null>(null);
  const raycastTargetsRef = useRef<THREE.Object3D[]>([]);
  const raycastHitsRef = useRef<THREE.Intersection[]>([]);
  const targetsAgeRef = useRef(Infinity);
  const raycastAgeRef = useRef(Infinity);

  // Set initial spawn position & look directly at the museum entrance
  useEffect(() => {
    playerPosRef.current.set(spawnPoint[0], 0, spawnPoint[2]);
    camera.position.set(spawnPoint[0], STAND_EYE_HEIGHT, spawnPoint[2]);
    camera.lookAt(0, 4.2, 0);
    velocityRef.current.set(0, 0, 0);
    isGroundedRef.current = true;
    timeSinceGroundedRef.current = 0;
    jumpBufferRef.current = 0;
    currentEyeHeightRef.current = STAND_EYE_HEIGHT;
    bobOffsetYRef.current = 0;
    landingDipRef.current = 0;
  }, [camera, spawnPoint]);

  // Expose teleport / look-at controls to the page (portals, game kiosks)
  useEffect(() => {
    if (!onRegisterPlayerApi) return;
    onRegisterPlayerApi({
      teleport: (x, z, yaw) => {
        playerPosRef.current.set(x, 0, z);
        velocityRef.current.set(0, 0, 0);
        camera.position.set(x, currentEyeHeightRef.current, z);
        camera.rotation.set(0, yaw, 0, "YXZ");
      },
      faceTowards: (x, y, z) => {
        camera.lookAt(x, y, z);
      },
    });
    return () => onRegisterPlayerApi(null);
  }, [camera, onRegisterPlayerApi]);

  // Expose pointer-lock trigger to the HUD overlay & clean up PointerLock on unmount
  useEffect(() => {
    onRegisterLockTrigger(() => {
      controlsRef.current?.lock();
    });

    return () => {
      onRegisterLockTrigger(null);
      if (typeof document !== "undefined" && document.pointerLockElement) {
        document.exitPointerLock();
      }
    };
  }, [onRegisterLockTrigger]);

  // Keyboard & left-click listeners (WASD, ZQSD, Arrows, Shift sprint, C crouch, Space jump, E interact)
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (isTypingTarget(event.target)) return;

      const key = event.key.toLowerCase();
      pressedKeysRef.current.add(key);
      pressedCodesRef.current.add(event.code);

      if (!isLockedRef.current) return;

      if (event.code === "Space") {
        event.preventDefault();
        if (!event.repeat) {
          jumpBufferRef.current = JUMP_BUFFER_TIME;
        }
      } else if (event.code === "KeyE" && !event.repeat) {
        // Boarding / alighting takes priority (handled by the train on the next frame)
        if (ride?.available) {
          ride.requested = true;
          return;
        }
        if (ride && ride.trainIndex >= 0) return;
        const hovered = hoveredRef.current;
        if (hovered) {
          hovered.data.onInteract?.(hovered.object);
          onInteract?.(hovered.data, hovered.object);
        }
      }
    };

    const handleKeyUp = (event: KeyboardEvent) => {
      pressedKeysRef.current.delete(event.key.toLowerCase());
      pressedCodesRef.current.delete(event.code);
    };

    const handleMouseDown = (event: MouseEvent) => {
      if (!isLockedRef.current || event.button !== 0) return;
      const hovered = hoveredRef.current;
      if (hovered) {
        hovered.data.onInteract?.(hovered.object);
        onInteract?.(hovered.data, hovered.object);
      }
    };

    const handleBlur = () => {
      pressedKeysRef.current.clear();
      pressedCodesRef.current.clear();
    };

    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("keyup", handleKeyUp);
    window.addEventListener("mousedown", handleMouseDown);
    window.addEventListener("blur", handleBlur);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("keyup", handleKeyUp);
      window.removeEventListener("mousedown", handleMouseDown);
      window.removeEventListener("blur", handleBlur);
    };
  }, [onInteract, ride]);

  useFrame((_, rawDelta) => {
    // Clamp delta to prevent large physics jumps after tab switching
    const delta = Math.min(rawDelta, 0.05);
    const vel = velocityRef.current;
    const pos = playerPosRef.current;

    // 0. Train ride: just got off → feet on the platform; riding → the train drives the camera
    if (ride?.alight) {
      pos.set(ride.alight.x, 0, ride.alight.z);
      vel.set(0, 0, 0);
      isGroundedRef.current = true;
      camera.position.set(pos.x, currentEyeHeightRef.current, pos.z);
      ride.alight = null;
    } else if (ride && ride.trainIndex >= 0) {
      vel.set(0, 0, 0);
      if (hoveredRef.current) {
        hoveredRef.current = null;
        onHoverChange(null);
      }
      return;
    }

    const keys = pressedKeysRef.current;
    const codes = pressedCodesRef.current;
    const wishDir = wishDirRef.current;
    wishDir.set(0, 0, 0);

    const isCrouching = isLockedRef.current && codes.has("KeyC");
    const wantsSprint =
      isLockedRef.current &&
      (codes.has("ShiftLeft") || codes.has("ShiftRight")) &&
      !isCrouching;

    // 1. Horizontal input (WASD + ZQSD + Arrow keys)
    if (isLockedRef.current) {
      const moveForward =
        (keys.has("w") || keys.has("z") || keys.has("arrowup") ? 1 : 0) -
        (keys.has("s") || keys.has("arrowdown") ? 1 : 0);
      const moveRight =
        (keys.has("d") || keys.has("arrowright") ? 1 : 0) -
        (keys.has("a") || keys.has("q") || keys.has("arrowleft") ? 1 : 0);

      if (moveForward !== 0 || moveRight !== 0) {
        const forward = forwardRef.current;
        const right = rightRef.current;

        camera.getWorldDirection(forward);
        forward.y = 0;
        if (forward.lengthSq() > 1e-6) {
          forward.normalize();
        } else {
          forward.set(0, 0, -1);
        }

        right.crossVectors(forward, WORLD_UP).normalize();

        wishDir.addScaledVector(forward, moveForward);
        wishDir.addScaledVector(right, moveRight);
        if (wishDir.lengthSq() > 1e-6) {
          wishDir.normalize();
        }
      }
    }

    const hasInput = wishDir.lengthSq() > 0;
    const targetSpeed = isCrouching
      ? CROUCH_SPEED
      : wantsSprint
        ? SPRINT_SPEED
        : WALK_SPEED;

    // 2. Ground vs. Air fluid velocity integration
    if (isGroundedRef.current) {
      const targetVx = wishDir.x * targetSpeed;
      const targetVz = wishDir.z * targetSpeed;
      const rate = hasInput ? GROUND_ACCEL : GROUND_FRICTION;
      const blend = 1 - Math.exp(-rate * delta);
      vel.x = THREE.MathUtils.lerp(vel.x, targetVx, blend);
      vel.z = THREE.MathUtils.lerp(vel.z, targetVz, blend);
      if (!hasInput && vel.x * vel.x + vel.z * vel.z < 1e-4) {
        vel.x = 0;
        vel.z = 0;
      }
    } else {
      // Preserve air momentum while allowing responsive mid-air steering
      if (hasInput) {
        const airBlend = 1 - Math.exp(-AIR_ACCEL * delta);
        const currentHorizSpeed = Math.hypot(vel.x, vel.z);
        const airTargetSpeed = Math.max(targetSpeed, currentHorizSpeed);
        vel.x = THREE.MathUtils.lerp(vel.x, wishDir.x * airTargetSpeed, airBlend);
        vel.z = THREE.MathUtils.lerp(vel.z, wishDir.z * airTargetSpeed, airBlend);
      } else {
        const drag = Math.exp(-AIR_DRAG * delta);
        vel.x *= drag;
        vel.z *= drag;
      }
    }

    // 3. Coyote time & buffered jumping
    if (isGroundedRef.current) {
      timeSinceGroundedRef.current = 0;
    } else {
      timeSinceGroundedRef.current += delta;
    }

    if (jumpBufferRef.current > 0) {
      jumpBufferRef.current = Math.max(0, jumpBufferRef.current - delta);
      if (timeSinceGroundedRef.current <= COYOTE_TIME) {
        vel.y = JUMP_VELOCITY;
        isGroundedRef.current = false;
        timeSinceGroundedRef.current = COYOTE_TIME + 1;
        jumpBufferRef.current = 0;
      }
    }

    // 4. Gravity
    vel.y -= GRAVITY * delta;

    // 5. Sub-stepped axis-separated AABB collision resolution (smooth wall sliding even while sprinting)
    const totalDx = vel.x * delta;
    const totalDz = vel.z * delta;
    const horizDist = Math.hypot(totalDx, totalDz);
    const steps = Math.max(1, Math.ceil(horizDist / MAX_SUBSTEP_DIST));
    const stepDx = totalDx / steps;
    const stepDz = totalDz / steps;

    for (let s = 0; s < steps; s++) {
      // Resolve X axis
      const nextX = pos.x + stepDx;
      let blockedX = false;
      for (let i = 0; i < colliders.length; i++) {
        if (overlapsAABB(nextX, pos.y, pos.z, colliders[i])) {
          blockedX = true;
          break;
        }
      }
      if (!blockedX) {
        pos.x = nextX;
      } else {
        vel.x = 0;
      }

      // Resolve Z axis
      const nextZ = pos.z + stepDz;
      let blockedZ = false;
      for (let i = 0; i < colliders.length; i++) {
        if (overlapsAABB(pos.x, pos.y, nextZ, colliders[i])) {
          blockedZ = true;
          break;
        }
      }
      if (!blockedZ) {
        pos.z = nextZ;
      } else {
        vel.z = 0;
      }
    }

    // Resolve Y axis (ground floor at Y = 0) + landing compression spring
    const wasGrounded = isGroundedRef.current;
    const prevVy = vel.y;
    pos.y += vel.y * delta;

    if (pos.y <= 0) {
      pos.y = 0;
      vel.y = 0;
      isGroundedRef.current = true;
      if (!wasGrounded && prevVy < -2.5) {
        landingDipRef.current = -Math.min(0.18, Math.abs(prevVy) * 0.015);
      }
    } else {
      isGroundedRef.current = false;
    }

    // 6. Smooth crouch eye height, subtle speed-scaled headbob & landing spring recovery
    const targetEyeHeight = isCrouching ? CROUCH_EYE_HEIGHT : STAND_EYE_HEIGHT;
    currentEyeHeightRef.current = THREE.MathUtils.lerp(
      currentEyeHeightRef.current,
      targetEyeHeight,
      1 - Math.exp(-12 * delta)
    );

    const horizSpeed = Math.hypot(vel.x, vel.z);
    const isActivelySprinting = wantsSprint && horizSpeed > WALK_SPEED + 1.0;

    if (isGroundedRef.current && horizSpeed > 0.35) {
      const bobFreq = isActivelySprinting ? 12.2 : isCrouching ? 6.4 : 9.0;
      bobPhaseRef.current += delta * bobFreq;
      const speedFactor = Math.min(1, horizSpeed / SPRINT_SPEED);
      const bobAmp = (isActivelySprinting ? 0.052 : 0.032) * speedFactor;
      const targetBob = Math.sin(bobPhaseRef.current) * bobAmp;
      bobOffsetYRef.current = THREE.MathUtils.lerp(
        bobOffsetYRef.current,
        targetBob,
        1 - Math.exp(-16 * delta)
      );
    } else {
      bobOffsetYRef.current = THREE.MathUtils.lerp(
        bobOffsetYRef.current,
        0,
        1 - Math.exp(-10 * delta)
      );
    }

    landingDipRef.current = THREE.MathUtils.lerp(
      landingDipRef.current,
      0,
      1 - Math.exp(-14 * delta)
    );

    camera.position.set(
      pos.x,
      pos.y + currentEyeHeightRef.current + bobOffsetYRef.current + landingDipRef.current,
      pos.z
    );

    // 7. Dynamic sprint FOV kick
    if ((camera as THREE.PerspectiveCamera).isPerspectiveCamera) {
      const persp = camera as THREE.PerspectiveCamera;
      const sprintBlend = isActivelySprinting
        ? Math.min(1, (horizSpeed - WALK_SPEED) / (SPRINT_SPEED - WALK_SPEED))
        : 0;
      const targetFov = BASE_FOV + (SPRINT_FOV - BASE_FOV) * sprintBlend;
      const nextFov = THREE.MathUtils.lerp(persp.fov, targetFov, 1 - Math.exp(-8 * delta));
      if (Math.abs(nextFov - persp.fov) > 0.01) {
        persp.fov = nextFov;
        persp.updateProjectionMatrix();
      }
    }

    // 8. Center-screen Raycaster for doorway signs & future interactive exhibits
    // Throttled (~10 Hz) and limited to cached solid meshes: testing every neon line
    // and high-poly model each frame was a major CPU cost.
    targetsAgeRef.current += delta;
    raycastAgeRef.current += delta;
    if (isLockedRef.current && raycastAgeRef.current >= RAYCAST.intervalS) {
      raycastAgeRef.current = 0;
      if (targetsAgeRef.current >= RAYCAST.targetsRefreshS) {
        targetsAgeRef.current = 0;
        collectRaycastTargets(scene, raycastTargetsRef.current);
      }

      const raycaster = raycasterRef.current;
      raycaster.setFromCamera(SCREEN_CENTER, camera);
      const hits = raycastHitsRef.current;
      hits.length = 0;
      raycaster.intersectObjects(raycastTargetsRef.current, false, hits);

      // The first hit is the closest solid surface, so you can't interact through walls
      const nextHovered = hits.length > 0 ? findInteractable(hits[0].object) : null;

      const prevId = hoveredRef.current?.data.id ?? null;
      const nextId = nextHovered?.data.id ?? null;
      if (prevId !== nextId) {
        hoveredRef.current = nextHovered;
        onHoverChange(nextHovered ? nextHovered.data : null);
      }
    } else if (!isLockedRef.current && hoveredRef.current !== null) {
      // Only clear the target when exploration is paused: between throttled raycasts
      // the last result must stay valid, otherwise E finds nothing and the prompt flickers
      hoveredRef.current = null;
      raycastAgeRef.current = Infinity;
      onHoverChange(null);
    }
  });

  return (
    <PointerLockControls
      ref={controlsRef}
      makeDefault
      // By default drei locks the pointer on ANY click in the document, which hid the HTML
      // panels (casino, info cards) as soon as one of their buttons was clicked. Locking is
      // only triggered explicitly through the registered lock trigger (start/pause overlay).
      selector="[data-pointer-lock-target]"
      onLock={() => {
        isLockedRef.current = true;
        onLockChange(true);
      }}
      onUnlock={() => {
        isLockedRef.current = false;
        pressedKeysRef.current.clear();
        pressedCodesRef.current.clear();
        onLockChange(false);
      }}
    />
  );
}
