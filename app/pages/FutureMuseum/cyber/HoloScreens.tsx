import { useEffect, useMemo } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { CYBER, type HoloScreenSpec, type ScreenKind } from "./cyberLayout";
import { wallPoint, wallRotationY } from "./wallMath";

const KIND_INDEX: Record<ScreenKind, number> = { bars: 0, wave: 1, radar: 2 };

const VERTEX = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;

/** Abstract animated readouts (no text). Every motion is slow and continuous: no flashing */
const FRAGMENT = /* glsl */ `
uniform float uTime;
uniform vec3 uColor;
uniform float uKind;
uniform float uAspect;
varying vec2 vUv;

float line(float d, float w) { return 1.0 - smoothstep(0.0, w, abs(d)); }

void main() {
  vec2 uv = vUv;
  float v = 0.06; // translucent glass
  // Frame and corner brackets
  vec2 e = min(uv, 1.0 - uv);
  v += 0.9 * (1.0 - smoothstep(0.0, 0.012, min(e.x / uAspect, e.y)));
  // Faint scanlines
  v += 0.05 * step(0.5, fract(uv.y * 60.0));

  if (uKind < 0.5) {
    // Bars smoothly rising and falling
    float n = 12.0;
    float i = floor(uv.x * n);
    float inBar = step(0.18, fract(uv.x * n)) * step(fract(uv.x * n), 0.82);
    float h = 0.15 + 0.65 * (0.5 + 0.5 * sin(uTime * 0.6 + i * 1.7));
    float area = step(0.1, uv.y) * step(uv.y, 0.1 + h * 0.8);
    v += 0.55 * inBar * area;
    v += 0.6 * inBar * line(uv.y - (0.1 + h * 0.8), 0.012);
  } else if (uKind < 1.5) {
    // Three drifting sine waves over a grid
    v += 0.12 * (line(fract(uv.x * 8.0) - 0.5, 0.01) + line(fract(uv.y * 4.0) - 0.5, 0.02));
    for (int k = 0; k < 3; k++) {
      float fk = float(k);
      float y = 0.5 + (0.28 - fk * 0.07) * sin(uv.x * (7.0 + fk * 3.0) + uTime * (0.7 + fk * 0.2) + fk * 2.0);
      v += (0.9 - fk * 0.2) * line(uv.y - y, 0.012);
    }
  } else {
    // Radar: rings, cross-hair and a slowly rotating sweep with a fading trail
    vec2 p = (uv - 0.5) * vec2(uAspect, 1.0);
    float r = length(p);
    float a = atan(p.y, p.x);
    v += 0.45 * (line(fract(r * 6.0) - 0.5, 0.04) * step(r, 0.48));
    v += 0.3 * (line(p.x, 0.003) + line(p.y, 0.003)) * step(r, 0.48);
    float sweep = mod(a - uTime * 0.5, 6.2831853);
    v += 0.7 * exp(-sweep * 2.5) * step(r, 0.48);
    // A few steady blips
    v += 0.8 * line(length(p - vec2(0.18, 0.12)), 0.02) + 0.8 * line(length(p - vec2(-0.22, -0.16)), 0.02);
  }
  gl_FragColor = vec4(uColor * v, 1.0);
}`;

/** Translucent holographic wall screens (additive), slightly in front of the wall */
export function HoloScreens({ screens }: { screens: readonly HoloScreenSpec[] }) {
  const built = useMemo(() => {
    const geometry = new THREE.PlaneGeometry(1, 1);
    const materials = screens.map(
      (s) =>
        new THREE.ShaderMaterial({
          vertexShader: VERTEX,
          fragmentShader: FRAGMENT,
          transparent: true,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
          side: THREE.DoubleSide,
          toneMapped: false,
          uniforms: {
            uTime: { value: 0 },
            uColor: { value: new THREE.Color(CYBER[s.color]).multiplyScalar(0.9) },
            uKind: { value: KIND_INDEX[s.kind] },
            uAspect: { value: s.width / s.height },
          },
        })
    );
    return { geometry, materials };
  }, [screens]);

  useEffect(
    () => () => {
      built.geometry.dispose();
      built.materials.forEach((m) => m.dispose());
    },
    [built]
  );

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    built.materials.forEach((m, i) => {
      m.uniforms.uTime.value = t + i * 3.1;
    });
  });

  return (
    <group>
      {screens.map((s, i) => (
        <mesh
          key={i}
          geometry={built.geometry}
          material={built.materials[i]}
          position={wallPoint(s, s.u, s.y, 0.12)}
          rotation={[0, wallRotationY(s), 0]}
          scale={[s.width, s.height, 1]}
        />
      ))}
    </group>
  );
}
