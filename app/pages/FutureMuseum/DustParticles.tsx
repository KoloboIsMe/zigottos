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
 * Positions are updated on the CPU (a few thousand points is cheap) so each mote
 * rises slowly, sways sideways and wraps back to the floor when reaching the ceiling.
 */
export function DustParticles() {
  const { geometry, material, sprite, phases } = useMemo(() => {
    const [minX, minY, minZ] = DUST.bounds.min;
    const [maxX, maxY, maxZ] = DUST.bounds.max;

    const positions = new Float32Array(DUST.count * 3);
    const phaseValues = new Float32Array(DUST.count);
    for (let i = 0; i < DUST.count; i++) {
      positions[i * 3] = THREE.MathUtils.randFloat(minX, maxX);
      positions[i * 3 + 1] = THREE.MathUtils.randFloat(minY, maxY);
      positions[i * 3 + 2] = THREE.MathUtils.randFloat(minZ, maxZ);
      phaseValues[i] = Math.random() * Math.PI * 2;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));

    // Dim, tone-mapped and below the bloom threshold: dust must never glow like a neon
    const spriteTexture = createDustSprite();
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

    return { geometry: geo, material: mat, sprite: spriteTexture, phases: phaseValues };
  }, []);

  useEffect(() => {
    return () => {
      geometry.dispose();
      material.dispose();
      sprite.dispose();
    };
  }, [geometry, material, sprite]);

  useFrame(({ clock }, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);
    const t = clock.getElapsedTime();
    const attr = geometry.getAttribute("position") as THREE.BufferAttribute;
    const arr = attr.array as Float32Array;
    const minY = DUST.bounds.min[1];
    const maxY = DUST.bounds.max[1];
    const swayStep = DUST.swayAmplitude * delta;

    for (let i = 0; i < DUST.count; i++) {
      const phase = phases[i];
      arr[i * 3] += Math.cos(t * 0.2 + phase) * swayStep;
      arr[i * 3 + 2] += Math.sin(t * 0.17 + phase) * swayStep;
      let y = arr[i * 3 + 1] + DUST.driftSpeed * delta;
      if (y > maxY) y = minY;
      arr[i * 3 + 1] = y;
    }
    attr.needsUpdate = true;
  });

  return (
    <points
      geometry={geometry}
      material={material}
      frustumCulled={false}
      raycast={() => null}
    />
  );
}
