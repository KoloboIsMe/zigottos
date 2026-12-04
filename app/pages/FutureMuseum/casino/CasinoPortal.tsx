import { useEffect, useMemo } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { BREATHING_PERIOD_S } from "../constants";
import type { NeonThemeMaterials } from "../neonTheme";
import type { InteractableData } from "../types";
import { createLabelTexture } from "./canvasTextures";

const FRAME_DEPTH = 0.3;
const FRAME_BAR = 0.18;
const LABEL_HEIGHT = 0.7;
const LABEL_GAP = 0.35;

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
varying vec2 vUv;
void main() {
  vec2 p = vUv - 0.5;
  p.x *= 0.62;
  float r = length(p);
  float a = atan(p.y, p.x);
  float swirl = 0.5 + 0.5 * sin(a * 3.0 + r * 18.0 - uTime * 0.9);
  float glow = smoothstep(0.55, 0.0, r);
  vec3 col = mix(vec3(0.02, 0.01, 0.05), uColor * 0.75, glow * (0.35 + 0.45 * swirl));
  gl_FragColor = vec4(col, 1.0);
}`;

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
}: CasinoPortalProps) {
  const built = useMemo(() => {
    const frame = new THREE.BoxGeometry(width + FRAME_BAR * 2, height + FRAME_BAR, FRAME_DEPTH);
    frame.translate(0, (height + FRAME_BAR) / 2, 0);
    const frameEdges = new THREE.EdgesGeometry(frame);
    const surface = new THREE.PlaneGeometry(width, height);
    surface.translate(0, height / 2, FRAME_DEPTH / 2 + 0.01);
    const surfaceMaterial = new THREE.ShaderMaterial({
      vertexShader: PORTAL_VERTEX,
      fragmentShader: PORTAL_FRAGMENT,
      uniforms: { uTime: { value: 0 }, uColor: { value: new THREE.Color() } },
    });
    const labelTexture = createLabelTexture(label, subtitle);
    const labelGeometry = new THREE.PlaneGeometry(LABEL_HEIGHT * 4, LABEL_HEIGHT);
    const labelMaterial = new THREE.MeshBasicMaterial({
      map: labelTexture,
      transparent: true,
      depthWrite: false,
      toneMapped: false,
    });
    return { frame, frameEdges, surface, surfaceMaterial, labelTexture, labelGeometry, labelMaterial };
  }, [width, height, label, subtitle]);

  useEffect(() => {
    return () => {
      built.frame.dispose();
      built.frameEdges.dispose();
      built.surface.dispose();
      built.surfaceMaterial.dispose();
      built.labelTexture.dispose();
      built.labelGeometry.dispose();
      built.labelMaterial.dispose();
    };
  }, [built]);

  useFrame(({ clock }) => {
    built.surfaceMaterial.uniforms.uTime.value = clock.getElapsedTime();
    (built.surfaceMaterial.uniforms.uColor.value as THREE.Color).copy(theme.currentColor);
    // Same breathing as the neons; label slightly above the bloom threshold like room signs
    const pulse = 1 + Math.sin((clock.getElapsedTime() * Math.PI * 2) / BREATHING_PERIOD_S) * 0.05;
    built.labelMaterial.color.copy(theme.currentColor).multiplyScalar(1.4 * pulse);
  });

  const interactable: InteractableData = useMemo(
    () => ({ id: `portal-${id}`, label, actionHint: hint, onInteract: onEnter }),
    [id, label, hint, onEnter]
  );

  return (
    <group position={[...position]} rotation={[0, rotationY, 0]}>
      <lineSegments geometry={built.frameEdges} material={theme.primaryEdge} />
      <mesh geometry={built.surface} material={built.surfaceMaterial} userData={{ interactable }} />
      <mesh
        geometry={built.labelGeometry}
        material={built.labelMaterial}
        position={[0, height + FRAME_BAR + LABEL_GAP + LABEL_HEIGHT / 2, FRAME_DEPTH / 2 + 0.02]}
      />
    </group>
  );
}
