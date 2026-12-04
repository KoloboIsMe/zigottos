import { useEffect, useMemo, useRef, useState } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { BACKGROUND_COLOR } from "./constants";

export const SKYBOX_TEXTURE_URL = "/textures/future-museum/milky-way.webp";

const SKY_RADIUS = 195;
const SKY_DRIFT_SPEED = 0.0035;

/**
 * Skybox dome that automatically loads `public/textures/future-museum/milky-way.webp`
 * when present, smoothly fading into pitch black at the horizon so it blends
 * seamlessly with the exponential black fog and infinite floor.
 */
export function Skybox() {
  const meshRef = useRef<THREE.Mesh>(null);
  const [texture, setTexture] = useState<THREE.Texture | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    let disposed = false;
    let loadedTexture: THREE.Texture | null = null;
    let objectUrl: string | null = null;

    async function loadSkyboxTexture() {
      try {
        const res = await fetch(SKYBOX_TEXTURE_URL, { signal: controller.signal });
        if (!res.ok) return;

        const contentType = res.headers.get("content-type") ?? "";
        if (!contentType.startsWith("image/")) return;

        const blob = await res.blob();
        if (disposed) return;

        objectUrl = URL.createObjectURL(blob);
        const img = await new Promise<HTMLImageElement>((resolve, reject) => {
          const el = new Image();
          el.onload = () => resolve(el);
          el.onerror = reject;
          el.src = objectUrl!;
        });

        URL.revokeObjectURL(objectUrl);
        objectUrl = null;

        if (disposed) return;

        const tex = new THREE.Texture(img);
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.wrapS = THREE.RepeatWrapping;
        tex.wrapT = THREE.ClampToEdgeWrapping;
        tex.minFilter = THREE.LinearMipmapLinearFilter;
        tex.magFilter = THREE.LinearFilter;
        tex.generateMipmaps = true;
        tex.needsUpdate = true;

        loadedTexture = tex;
        setTexture(tex);
      } catch {
        // Texture not placed yet or aborted — keep the pitch-black void cleanly
      }
    }

    void loadSkyboxTexture();

    return () => {
      disposed = true;
      controller.abort();
      if (objectUrl) {
        URL.revokeObjectURL(objectUrl);
      }
      if (loadedTexture) {
        loadedTexture.dispose();
      }
    };
  }, []);

  const geometry = useMemo(() => new THREE.SphereGeometry(SKY_RADIUS, 48, 32), []);

  const material = useMemo(() => {
    if (!texture) return null;
    return new THREE.ShaderMaterial({
      uniforms: {
        uMap: { value: texture },
        uHorizonColor: { value: new THREE.Color(BACKGROUND_COLOR) },
        uBrightness: { value: 0.72 },
      },
      vertexShader: /* glsl */ `
        varying vec2 vUv;
        varying vec3 vLocalDir;

        void main() {
          vUv = uv;
          vLocalDir = normalize(position);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform sampler2D uMap;
        uniform vec3 uHorizonColor;
        uniform float uBrightness;

        varying vec2 vUv;
        varying vec3 vLocalDir;

        void main() {
          // Flip U for interior BackSide sphere projection
          vec2 sampleUv = vec2(1.0 - vUv.x, vUv.y);
          vec3 skyColor = min(texture2D(uMap, sampleUv).rgb * uBrightness, vec3(0.84));

          // Smoothly blend into BACKGROUND_COLOR toward and below the horizon so the
          // fogged infinite floor meets the Milky Way sky with zero visible seam
          float horizonFade = smoothstep(0.01, 0.24, vLocalDir.y);
          vec3 finalColor = mix(uHorizonColor, skyColor, horizonFade);

          gl_FragColor = vec4(finalColor, 1.0);
        }
      `,
      side: THREE.BackSide,
      depthWrite: false,
      depthTest: true,
      fog: false,
    });
  }, [texture]);

  useEffect(() => {
    return () => {
      geometry.dispose();
    };
  }, [geometry]);

  useEffect(() => {
    return () => {
      material?.dispose();
    };
  }, [material]);

  // Keep the sky dome centered on the player so the cosmos stays infinitely distant
  useFrame(({ camera }, rawDelta) => {
    const mesh = meshRef.current;
    if (!mesh) return;
    mesh.position.copy(camera.position);
    mesh.rotation.y += Math.min(rawDelta, 0.05) * SKY_DRIFT_SPEED;
  });

  if (!material) return null;

  return (
    <mesh
      ref={meshRef}
      name="future-museum-skybox"
      geometry={geometry}
      material={material}
      renderOrder={-10}
      frustumCulled={false}
      raycast={() => null}
    />
  );
}
