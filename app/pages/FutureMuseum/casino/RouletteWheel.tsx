import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import type { NeonThemeMaterials } from "../neonTheme";
import { CASINO, casinoPos } from "./casinoConstants";
import { createWheelFaceTexture, pocketAngle } from "./canvasTextures";

const TWO_PI = Math.PI * 2;
/** Radii as fractions of the wheel radius (they match the face texture layout) */
const BALL_TRACK = 1.04;
const BALL_POCKET = 0.7;
const IDLE_SPEED = 0.08;

export interface RouletteSpin {
  id: number;
  pocketIndex: number;
}

interface RouletteWheelProps {
  theme: NeonThemeMaterials;
  spin: RouletteSpin | null;
  onSpinComplete: (id: number) => void;
}

interface SpinAnimation {
  id: number;
  startS: number;
  wheelFrom: number;
  wheelTo: number;
  ballFrom: number;
  ballTo: number;
  done: boolean;
}

const easeOutCubic = (t: number) => 1 - Math.pow(1 - t, 3);

function circleGeometry(radius: number, segments = 128): THREE.BufferGeometry {
  const points: THREE.Vector3[] = [];
  for (let i = 0; i < segments; i++) {
    const a = (i / segments) * TWO_PI;
    points.push(new THREE.Vector3(Math.cos(a) * radius, Math.sin(a) * radius, 0));
  }
  return new THREE.BufferGeometry().setFromPoints(points);
}

/**
 * Giant floating European roulette wheel. The wheel spins counter-clockwise and the
 * ball the other way; both ease out over `spinDurationS` and the ball lands exactly
 * in the pocket chosen by the game logic.
 */
export function RouletteWheel({ theme, spin, onSpinComplete }: RouletteWheelProps) {
  const { radius, tilt, position } = CASINO.roulette.wheel;
  const spinnerRef = useRef<THREE.Group>(null);
  const ballRef = useRef<THREE.Mesh>(null);
  const wheelAngle = useRef(0);
  const ballAngle = useRef(pocketAngle(0));
  const restingPocket = useRef(0);
  const animation = useRef<SpinAnimation | null>(null);
  const pendingSpin = useRef<RouletteSpin | null>(null);

  const ballRadius = radius * CASINO.roulette.ballSize;

  // The wheel is far away: every material ignores the museum fog, which would grey it out
  const built = useMemo(() => {
    const faceTexture = createWheelFaceTexture(CASINO.roulette.wheelTextureSize);
    // Seen at a grazing angle: anisotropic filtering keeps the numbers sharp
    faceTexture.anisotropy = 8;
    const face = new THREE.CircleGeometry(radius, 128);
    const faceMaterial = new THREE.MeshBasicMaterial({
      map: faceTexture,
      color: new THREE.Color(1, 1, 1).multiplyScalar(CASINO.surfaceBrightness),
      fog: false,
    });
    const rimInner = circleGeometry(radius, 192);
    // Static ball track between the spinning face and the neon ring
    const track = new THREE.RingGeometry(radius, radius * 1.1, 192, 1);
    track.translate(0, 0, -0.02);
    // Thick neon ring: a 1 px line would vanish at this scale
    const rimOuter = new THREE.TorusGeometry(radius * 1.1, radius * 0.012, 6, 192);
    const neonMaterial = new THREE.MeshBasicMaterial({ toneMapped: false, fog: false });
    const lineMaterial = new THREE.LineBasicMaterial({ toneMapped: false, fog: false });
    const hub = new THREE.ConeGeometry(radius * 0.16, radius * 0.28, 8);
    hub.rotateX(Math.PI / 2);
    hub.translate(0, 0, radius * 0.14);
    const hubEdges = new THREE.EdgesGeometry(hub, 30);
    const hubMaterial = new THREE.MeshBasicMaterial({ color: "#1a1626", fog: false });
    const ball = new THREE.SphereGeometry(ballRadius, 24, 16);
    const ballMaterial = new THREE.MeshBasicMaterial({
      color: new THREE.Color("#ececec").multiplyScalar(CASINO.roulette.ballGlow),
      toneMapped: false,
      fog: false,
    });
    return {
      faceTexture, face, faceMaterial, rimInner, track, rimOuter, neonMaterial, lineMaterial,
      hub, hubEdges, hubMaterial, ball, ballMaterial,
    };
  }, [radius, ballRadius]);

  useEffect(() => {
    return () => {
      Object.values(built).forEach((item) => (item as { dispose?: () => void }).dispose?.());
    };
  }, [built]);

  // A new spin request is picked up on the next frame (needs the clock time)
  useEffect(() => {
    if (spin) pendingSpin.current = spin;
  }, [spin]);

  useFrame(({ clock }, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);
    const now = clock.getElapsedTime();
    // Neon follows the shared theme color and breathing
    built.neonMaterial.color.copy(theme.primaryEdge.color);
    built.lineMaterial.color.copy(theme.primaryEdge.color);

    const pending = pendingSpin.current;
    if (pending && animation.current?.id !== pending.id) {
      pendingSpin.current = null;
      const wheelFrom = wheelAngle.current;
      const wheelTo = wheelFrom + CASINO.roulette.wheelTurns * TWO_PI + Math.random() * TWO_PI;
      const ballFrom = ballAngle.current;
      const landing = wheelTo + pocketAngle(pending.pocketIndex);
      // Ball travels clockwise (decreasing angle) at least `ballTurns` full turns
      const turns = Math.ceil((landing - ballFrom) / TWO_PI + CASINO.roulette.ballTurns);
      animation.current = {
        id: pending.id,
        startS: now,
        wheelFrom,
        wheelTo,
        ballFrom,
        ballTo: landing - turns * TWO_PI,
        done: false,
      };
      restingPocket.current = pending.pocketIndex;
    }

    let ballTrack = BALL_POCKET;
    const anim = animation.current;
    if (anim && !anim.done) {
      const t = Math.min(1, (now - anim.startS) / CASINO.roulette.spinDurationS);
      const e = easeOutCubic(t);
      wheelAngle.current = THREE.MathUtils.lerp(anim.wheelFrom, anim.wheelTo, e);
      ballAngle.current = THREE.MathUtils.lerp(anim.ballFrom, anim.ballTo, e);
      // The ball rides the outer track, then drops into the pocket during the last third
      ballTrack = THREE.MathUtils.lerp(BALL_TRACK, BALL_POCKET, THREE.MathUtils.smoothstep(t, 0.65, 0.95));
      if (t >= 1) {
        anim.done = true;
        onSpinComplete(anim.id);
      }
    } else {
      // Idle: slow rotation, the ball stays in its pocket
      wheelAngle.current += delta * IDLE_SPEED;
      ballAngle.current = wheelAngle.current + pocketAngle(restingPocket.current);
    }

    if (spinnerRef.current) spinnerRef.current.rotation.z = wheelAngle.current;
    if (ballRef.current) {
      const r = ballTrack * radius;
      // Resting on the face (the ball sits on the wheel plane, not floating above it)
      ballRef.current.position.set(Math.cos(ballAngle.current) * r, Math.sin(ballAngle.current) * r, ballRadius);
    }
  });

  return (
    <group position={casinoPos(...position)} rotation={[-Math.PI / 2 + tilt, 0, 0]}>
      <group ref={spinnerRef}>
        <mesh geometry={built.face} material={built.faceMaterial} />
        <mesh geometry={built.hub} material={built.hubMaterial} />
        <lineSegments geometry={built.hubEdges} material={built.lineMaterial} />
      </group>
      <mesh geometry={built.track} material={built.hubMaterial} />
      <lineLoop geometry={built.rimInner} material={built.lineMaterial} />
      <mesh geometry={built.rimOuter} material={built.neonMaterial} />
      <mesh ref={ballRef} geometry={built.ball} material={built.ballMaterial} />
    </group>
  );
}
