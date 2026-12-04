import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { BREATHING_PERIOD_S, NEON_INTENSITY } from "../constants";
import type { NeonThemeMaterials } from "../neonTheme";
import type { InteractableData } from "../types";
import { createLabelTexture } from "./canvasTextures";
import { PORTAL_GLITCH } from "./casinoConstants";

const FRAME_DEPTH = 0.3;
const FRAME_BAR = 0.18;
const LABEL_HEIGHT = 0.7;
const LABEL_GAP = 0.35;
const hsl = { h: 0, s: 0, l: 0 };

/** Slowly swirling portal surface; stays below the bloom threshold (only the frame glows) */
const PORTAL_VERTEX = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;

const PORTAL_FRAGMENT = /* glsl */ `
uniform float uTime;
uniform vec3 uColor;
uniform float uGlitch;  // 0 = clean, 1 = full glitch
uniform float uReveal;  // 1 = fully visible, 0 = fully dissolved
uniform float uStep;    // changes a few times per second while glitching
uniform float uBandShift;
uniform float uRgbSplit;
varying vec2 vUv;

float hash(float n) { return fract(sin(n) * 43758.5453); }
float hash2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }

vec3 swirlColor(vec2 uv) {
  vec2 p = uv - 0.5;
  p.x *= 0.62;
  float r = length(p);
  float a = atan(p.y, p.x);
  float swirl = 0.5 + 0.5 * sin(a * 3.0 + r * 18.0 - uTime * 0.9);
  float glow = smoothstep(0.55, 0.0, r);
  return mix(vec3(0.02, 0.01, 0.05), uColor * 0.75, glow * (0.35 + 0.45 * swirl));
}

void main() {
  // Dissolve by blocks; each block has a fixed threshold so it disappears once (no flicker)
  vec2 cell = floor(vec2(vUv.x * 14.0, vUv.y * 24.0));
  if (hash2(cell) > uReveal) discard;

  // Some horizontal bands slide sideways
  vec2 uv = vUv;
  float band = floor(uv.y * 28.0);
  float bandOn = step(0.55, hash(band * 1.7 + uStep));
  uv.x = clamp(uv.x + (hash(band + uStep * 13.0) - 0.5) * uBandShift * uGlitch * bandOn, 0.0, 1.0);

  // Chromatic split
  float split = uRgbSplit * uGlitch;
  vec3 col = vec3(
    swirlColor(uv + vec2(split, 0.0)).r,
    swirlColor(uv).g,
    swirlColor(uv - vec2(split, 0.0)).b
  );
  // Faint scanlines
  col *= 1.0 - 0.18 * uGlitch * step(0.5, fract(vUv.y * 90.0));
  gl_FragColor = vec4(col, 1.0);
}`;

type GlitchPhase = "stable" | "out" | "hidden" | "in";

const randomIn = ([min, max]: readonly [number, number]) => min + Math.random() * (max - min);

function prefersReducedMotion(): boolean {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

interface CasinoPortalProps {
  id: string;
  position: readonly [number, number, number];
  rotationY: number;
  width: number;
  height: number;
  label: string;
  subtitle?: string;
  hint: string;
  theme: NeonThemeMaterials;
  onEnter: () => void;
  /** Periodically glitches out and disappears for a moment (disabled with reduced motion) */
  glitch?: boolean;
}

/** Neon-framed doorway with a swirling surface; E / click on it triggers `onEnter` */
export function CasinoPortal({
  id,
  position,
  rotationY,
  width,
  height,
  label,
  subtitle,
  hint,
  theme,
  onEnter,
  glitch = false,
}: CasinoPortalProps) {
  const jitterRef = useRef<THREE.Group>(null);
  const ghostRef = useRef<THREE.LineSegments>(null);
  const glitchState = useRef({ phase: "stable" as GlitchPhase, t: 0, duration: randomIn(PORTAL_GLITCH.stableS), stepT: 0, step: 0 });

  const built = useMemo(() => {
    const frame = new THREE.BoxGeometry(width + FRAME_BAR * 2, height + FRAME_BAR, FRAME_DEPTH);
    frame.translate(0, (height + FRAME_BAR) / 2, 0);
    const frameEdges = new THREE.EdgesGeometry(frame);
    const surface = new THREE.PlaneGeometry(width, height);
    surface.translate(0, height / 2, FRAME_DEPTH / 2 + 0.01);
    const surfaceMaterial = new THREE.ShaderMaterial({
      vertexShader: PORTAL_VERTEX,
      fragmentShader: PORTAL_FRAGMENT,
      uniforms: {
        uTime: { value: 0 },
        uColor: { value: new THREE.Color() },
        uGlitch: { value: 0 },
        uReveal: { value: 1 },
        uStep: { value: 0 },
        uBandShift: { value: PORTAL_GLITCH.bandShift },
        uRgbSplit: { value: PORTAL_GLITCH.rgbSplit },
      },
    });
    // Own frame materials so the frame can fade with the surface without touching the shared theme
    const frameMaterial = new THREE.LineBasicMaterial({ transparent: true, toneMapped: false });
    const ghostMaterial = new THREE.LineBasicMaterial({ transparent: true, toneMapped: false, opacity: 0 });
    const labelTexture = createLabelTexture(label, subtitle);
    const labelGeometry = new THREE.PlaneGeometry(LABEL_HEIGHT * 4, LABEL_HEIGHT);
    const labelMaterial = new THREE.MeshBasicMaterial({
      map: labelTexture,
      transparent: true,
      depthWrite: false,
      toneMapped: false,
    });
    return {
      frame, frameEdges, surface, surfaceMaterial, frameMaterial, ghostMaterial,
      labelTexture, labelGeometry, labelMaterial,
    };
  }, [width, height, label, subtitle]);

  useEffect(() => {
    return () => {
      built.frame.dispose();
      built.frameEdges.dispose();
      built.surface.dispose();
      built.surfaceMaterial.dispose();
      built.frameMaterial.dispose();
      built.ghostMaterial.dispose();
      built.labelTexture.dispose();
      built.labelGeometry.dispose();
      built.labelMaterial.dispose();
    };
  }, [built]);

  const reducedMotion = useMemo(prefersReducedMotion, []);
  const ghostColor = useMemo(() => new THREE.Color(), []);

  useFrame(({ clock }, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);
    const uniforms = built.surfaceMaterial.uniforms;
    uniforms.uTime.value = clock.getElapsedTime();
    (uniforms.uColor.value as THREE.Color).copy(theme.currentColor);
    // Same breathing as the neons; label slightly above the bloom threshold like room signs
    const pulse = 1 + Math.sin((clock.getElapsedTime() * Math.PI * 2) / BREATHING_PERIOD_S) * 0.05;
    built.labelMaterial.color.copy(theme.currentColor).multiplyScalar(1.4 * pulse);
    built.frameMaterial.color.copy(theme.primaryEdge.color);

    // --- Glitch cycle: stable -> out -> hidden -> in -> stable ---
    let intensity = 0;
    let reveal = 1;
    if (glitch && !reducedMotion) {
      const g = glitchState.current;
      g.t += delta;
      if (g.t >= g.duration) {
        g.t = 0;
        if (g.phase === "stable") [g.phase, g.duration] = ["out", PORTAL_GLITCH.glitchOutS];
        else if (g.phase === "out") [g.phase, g.duration] = ["hidden", randomIn(PORTAL_GLITCH.hiddenS)];
        else if (g.phase === "hidden") [g.phase, g.duration] = ["in", PORTAL_GLITCH.glitchInS];
        else [g.phase, g.duration] = ["stable", randomIn(PORTAL_GLITCH.stableS)];
      }
      const k = g.t / g.duration;
      if (g.phase === "out") {
        intensity = THREE.MathUtils.smoothstep(k, 0, 0.4);
        reveal = 1 - THREE.MathUtils.smoothstep(k, 0.4, 1);
      } else if (g.phase === "hidden") {
        intensity = 0;
        reveal = 0;
      } else if (g.phase === "in") {
        reveal = THREE.MathUtils.smoothstep(k, 0, 0.6);
        intensity = 1 - THREE.MathUtils.smoothstep(k, 0.5, 1);
      }
      // Glitch offsets only refresh a few times per second
      g.stepT += delta;
      if (g.stepT >= 1 / PORTAL_GLITCH.stepHz) {
        g.stepT = 0;
        g.step = Math.random() * 100;
      }
      uniforms.uStep.value = g.step;
      if (jitterRef.current) {
        jitterRef.current.position.x = (((g.step * 7.3) % 1) - 0.5) * 2 * PORTAL_GLITCH.jitter * intensity;
      }
      if (ghostRef.current) {
        ghostRef.current.position.x = (((g.step * 3.1) % 1) - 0.5) * 4 * PORTAL_GLITCH.jitter * intensity;
      }
    }
    uniforms.uGlitch.value = intensity;
    uniforms.uReveal.value = reveal;
    built.frameMaterial.opacity = reveal;
    built.labelMaterial.opacity = reveal;
    // HSL needs an in-range color: shift the base theme color, then boost it like the neons
    theme.currentColor.getHSL(hsl);
    ghostColor.setHSL((hsl.h + PORTAL_GLITCH.ghostHueShift) % 1, hsl.s, hsl.l).multiplyScalar(NEON_INTENSITY);
    built.ghostMaterial.color.copy(ghostColor);
    built.ghostMaterial.opacity = intensity * 0.7 * Math.max(reveal, 0.3);
  });

  const interactable: InteractableData = useMemo(
    () => ({ id: `portal-${id}`, label, actionHint: hint, onInteract: onEnter }),
    [id, label, hint, onEnter]
  );

  return (
    <group position={[...position]} rotation={[0, rotationY, 0]}>
      <group ref={jitterRef}>
        <lineSegments geometry={built.frameEdges} material={built.frameMaterial} />
        <mesh
          geometry={built.labelGeometry}
          material={built.labelMaterial}
          position={[0, height + FRAME_BAR + LABEL_GAP + LABEL_HEIGHT / 2, FRAME_DEPTH / 2 + 0.02]}
        />
      </group>
      {/* Hue-shifted copy of the frame, only visible while glitching */}
      <lineSegments ref={ghostRef} geometry={built.frameEdges} material={built.ghostMaterial} />
      {/* The surface stays interactable while hidden: nobody gets locked out of the casino */}
      <mesh geometry={built.surface} material={built.surfaceMaterial} userData={{ interactable }} />
    </group>
  );
}
