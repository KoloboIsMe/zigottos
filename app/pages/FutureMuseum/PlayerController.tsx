import { useEffect, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { PointerLockControls } from "@react-three/drei";
import type { PointerLockControls as PointerLockControlsImpl } from "three-stdlib";
import * as THREE from "three";
import type { AABB, InteractableData } from "./types";

interface PlayerControllerProps {
  spawnPoint: [number, number, number];
  colliders: AABB[];
  onLockChange: (locked: boolean) => void;
  onHoverChange: (target: InteractableData | null) => void;
  onInteract?: (target: InteractableData, object: THREE.Object3D) => void;
  onRegisterLockTrigger: (trigger: (() => void) | null) => void;
}

const EYE_HEIGHT = 1.7;
const PLAYER_HEIGHT = 1.85;
const PLAYER_RADIUS = 0.45;
const MOVE_SPEED = 9.0;
const ACCEL = 16.0;
const DAMPING = 12.0;
const JUMP_VELOCITY = 8.0;
const GRAVITY = 22.0;
const INTERACT_DISTANCE = 5.5;

const WORLD_UP = new THREE.Vector3(0, 1, 0);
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

export function PlayerController({
  spawnPoint,
  colliders,
  onLockChange,
  onHoverChange,
  onInteract,
  onRegisterLockTrigger,
}: PlayerControllerProps) {
  const { camera, scene } = useThree();
  const controlsRef = useRef<PointerLockControlsImpl | null>(null);

  const isLockedRef = useRef(false);
  const pressedKeysRef = useRef<Set<string>>(new Set());
  const velocityRef = useRef(new THREE.Vector3());
  const isGroundedRef = useRef(true);

  // Reusable scratch vectors to avoid per-frame GC allocations
  const forwardRef = useRef(new THREE.Vector3());
  const rightRef = useRef(new THREE.Vector3());
  const wishDirRef = useRef(new THREE.Vector3());

  // Raycaster interaction state
  const raycasterRef = useRef(new THREE.Raycaster(undefined, undefined, 0.1, INTERACT_DISTANCE));
  const hoveredRef = useRef<{ data: InteractableData; object: THREE.Object3D } | null>(null);

  // Set initial spawn position & look directly at the museum entrance
  useEffect(() => {
    camera.position.set(spawnPoint[0], spawnPoint[1], spawnPoint[2]);
    camera.lookAt(0, 4.2, 0);
    velocityRef.current.set(0, 0, 0);
    isGroundedRef.current = true;
  }, [camera, spawnPoint]);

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

  // Keyboard & left-click listeners (WASD, ZQSD, Arrows, Space, E, Left Click)
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      const key = event.key.toLowerCase();
      pressedKeysRef.current.add(key);

      if (!isLockedRef.current) return;

      if (event.code === "Space") {
        event.preventDefault();
        if (isGroundedRef.current) {
          velocityRef.current.y = JUMP_VELOCITY;
          isGroundedRef.current = false;
        }
      } else if (event.code === "KeyE") {
        const hovered = hoveredRef.current;
        if (hovered) {
          hovered.data.onInteract?.(hovered.object);
          onInteract?.(hovered.data, hovered.object);
        }
      }
    };

    const handleKeyUp = (event: KeyboardEvent) => {
      pressedKeysRef.current.delete(event.key.toLowerCase());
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
  }, [onInteract]);

  useFrame((_, rawDelta) => {
    // Clamp delta to prevent large physics jumps after tab switching
    const delta = Math.min(rawDelta, 0.05);
    const vel = velocityRef.current;

    // 1. Horizontal input (WASD + ZQSD + Arrow keys)
    const keys = pressedKeysRef.current;
    const wishDir = wishDirRef.current;
    wishDir.set(0, 0, 0);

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

    const targetVx = wishDir.x * MOVE_SPEED;
    const targetVz = wishDir.z * MOVE_SPEED;
    const blend = 1 - Math.exp(-(wishDir.lengthSq() > 0 ? ACCEL : DAMPING) * delta);

    vel.x = THREE.MathUtils.lerp(vel.x, targetVx, blend);
    vel.z = THREE.MathUtils.lerp(vel.z, targetVz, blend);

    // 2. Gravity
    vel.y -= GRAVITY * delta;

    // 3. Axis-separated AABB collision resolution (smooth wall sliding)
    let x = camera.position.x;
    let feetY = camera.position.y - EYE_HEIGHT;
    let z = camera.position.z;

    // Resolve X axis
    const nextX = x + vel.x * delta;
    let blockedX = false;
    for (let i = 0; i < colliders.length; i++) {
      if (overlapsAABB(nextX, feetY, z, colliders[i])) {
        blockedX = true;
        break;
      }
    }
    if (!blockedX) {
      x = nextX;
    } else {
      vel.x = 0;
    }

    // Resolve Z axis
    const nextZ = z + vel.z * delta;
    let blockedZ = false;
    for (let i = 0; i < colliders.length; i++) {
      if (overlapsAABB(x, feetY, nextZ, colliders[i])) {
        blockedZ = true;
        break;
      }
    }
    if (!blockedZ) {
      z = nextZ;
    } else {
      vel.z = 0;
    }

    // Resolve Y axis (ground floor at Y = 0)
    feetY += vel.y * delta;
    if (feetY <= 0) {
      feetY = 0;
      vel.y = 0;
      isGroundedRef.current = true;
    } else {
      isGroundedRef.current = false;
    }

    camera.position.set(x, feetY + EYE_HEIGHT, z);

    // 4. Center-screen Raycaster for future interactive exhibits
    if (isLockedRef.current) {
      const raycaster = raycasterRef.current;
      raycaster.setFromCamera(SCREEN_CENTER, camera);
      const hits = raycaster.intersectObjects(scene.children, true);

      let nextHovered: { data: InteractableData; object: THREE.Object3D } | null = null;
      for (let i = 0; i < hits.length; i++) {
        const hit = hits[i];
        // Skip non-mesh line segments so edges don't block exhibit raycasts
        if (hit.object.type === "LineSegments" || hit.object.type === "Line") {
          continue;
        }
        const found = findInteractable(hit.object);
        if (found) {
          nextHovered = found;
        }
        // Stop at the first solid surface so you can't interact through walls
        break;
      }

      const prevId = hoveredRef.current?.data.id ?? null;
      const nextId = nextHovered?.data.id ?? null;
      if (prevId !== nextId) {
        hoveredRef.current = nextHovered;
        onHoverChange(nextHovered ? nextHovered.data : null);
      }
    } else if (hoveredRef.current !== null) {
      hoveredRef.current = null;
      onHoverChange(null);
    }
  });

  return (
    <PointerLockControls
      ref={controlsRef}
      makeDefault
      onLock={() => {
        isLockedRef.current = true;
        onLockChange(true);
      }}
      onUnlock={() => {
        isLockedRef.current = false;
        pressedKeysRef.current.clear();
        onLockChange(false);
      }}
    />
  );
}
