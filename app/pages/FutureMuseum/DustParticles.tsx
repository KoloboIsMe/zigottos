import { useEffect, useMemo } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { DUST } from "./constants";

/** Soft round sprite so motes read as specks of dust rather than square pixels */
function createDustSprite(): THREE.CanvasTexture {
  const size = DUST.spriteSize;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    const r = size / 2;
    const gradient = ctx.createRadialGradient(r, r, 0, r, r, r);
    gradient.addColorStop(0, "rgba(255,255,255,1)");
    gradient.addColorStop(0.4, "rgba(255,255,255,0.5)");
    gradient.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, size, size);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/**
 * Slowly drifting dust motes suspended in the museum air.
 * Positions never change on the CPU: the vertex shader makes each mote rise slowly,
 * sway sideways and wrap back to the floor, so there is no per-frame buffer upload.
 */
export function DustParticles() {
  const { geometry, material, sprite, timeUniform } = useMemo(() => {
    const [minX, minY, minZ] = DUST.bounds.min;
    const [maxX, maxY, maxZ] = DUST.bounds.max;

    const positions = new Float32Array(DUST.count * 3);
    const phases = new Float32Array(DUST.count);
    for (let i = 0; i < DUST.count; i++) {
      positions[i * 3] = THREE.MathUtils.randFloat(minX, maxX);
      positions[i * 3 + 1] = THREE.MathUtils.randFloat(minY, maxY);
      positions[i * 3 + 2] = THREE.MathUtils.randFloat(minZ, maxZ);
      phases[i] = Math.random() * Math.PI * 2;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    geo.setAttribute("aPhase", new THREE.BufferAttribute(phases, 1));
    // Static bounds: the shader keeps motes inside the volume
    geo.boundingSphere = new THREE.Sphere().setFromPoints([
      new THREE.Vector3(minX, minY, minZ),
      new THREE.Vector3(maxX, maxY, maxZ),
    ]);

    const spriteTexture = createDustSprite();
    const uTime = { value: 0 };

    // Dim, tone-mapped and below the bloom threshold: dust must never glow like a neon
    const mat = new THREE.PointsMaterial({
      color: DUST.color,
      map: spriteTexture,
      size: DUST.size,
      sizeAttenuation: true,
      transparent: true,
      opacity: DUST.opacity,
      depthWrite: false,
      fog: true,
    });

    mat.onBeforeCompile = (shader) => {
      shader.uniforms.uTime = uTime;
      shader.vertexShader = shader.vertexShader
        .replace(
          "#include <common>",
          `#include <common>
uniform float uTime;
attribute float aPhase;`
        )
        .replace(
          "#include <begin_vertex>",
          `#include <begin_vertex>
transformed.y = ${minY.toFixed(3)} + mod(transformed.y - ${minY.toFixed(3)} + uTime * ${DUST.driftSpeed.toFixed(4)}, ${(maxY - minY).toFixed(3)});
transformed.x += sin(uTime * 0.2 + aPhase) * ${DUST.swayAmplitude.toFixed(3)};
transformed.z += cos(uTime * 0.17 + aPhase) * ${DUST.swayAmplitude.toFixed(3)};`
        );
    };

    return { geometry: geo, material: mat, sprite: spriteTexture, timeUniform: uTime };
  }, []);

  useEffect(() => {
    return () => {
      geometry.dispose();
      material.dispose();
      sprite.dispose();
    };
  }, [geometry, material, sprite]);

  useFrame(({ clock }) => {
    timeUniform.value = clock.getElapsedTime();
  });

  return <points geometry={geometry} material={material} raycast={() => null} />;
}
