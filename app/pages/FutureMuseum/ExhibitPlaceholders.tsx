import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import type { ExhibitMetadata } from "./exhibitsData";
import { MUSEUM_EXHIBITS } from "./exhibitsData";
import type { NeonThemeMaterials } from "./neonTheme";
import { PrimitiveExhibit } from "./PrimitiveExhibits";
import type { InteractableData, PedestalId } from "./types";

const CUBE_SIZE = 1.08;
const BASE_HOVER_Y = 1.05;
const HOVER_AMPLITUDE = 0.14;
const HOVER_SPEED = 1.55;
const ROTATION_SPEED = 0.52;

const MODEL_TARGET_MAX_DIM = 1.65;
const MODEL_CLEARANCE_Y = 0.32;
const MODEL_HOVER_AMPLITUDE = 0.08;
const MODEL_ROTATION_SPEED = 0.36;

const GLB_MAGIC = 0x46546c67; // "glTF" in little-endian
const TEXT_CANVAS_SIZE = 512;

function wrapCanvasText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number
): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];

  const lines: string[] = [];
  let current = words[0];

  for (let i = 1; i < words.length; i++) {
    const candidate = `${current} ${words[i]}`;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      lines.push(current);
      current = words[i];
      if (lines.length === maxLines - 1) {
        current = words.slice(i).join(" ");
        break;
      }
    }
  }
  lines.push(current);
  return lines.slice(0, maxLines);
}

/**
 * Renders the exhibit title onto a transparent square canvas so it floats inside
 * the hollow wireframe cube and syncs live with the cycling neon theme.
 */
function createExhibitLabelTexture(title: string): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = TEXT_CANVAS_SIZE;
  canvas.height = TEXT_CANVAS_SIZE;

  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.clearRect(0, 0, TEXT_CANVAS_SIZE, TEXT_CANVAS_SIZE);

    const maxWidth = TEXT_CANVAS_SIZE - 72;
    const fontStack = '"Inter", system-ui, -apple-system, "Segoe UI", sans-serif';

    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#ffffff";
    ctx.shadowColor = "rgba(255, 255, 255, 0.55)";
    ctx.shadowBlur = 14;

    let fontSize = 52;
    ctx.font = `600 ${fontSize}px ${fontStack}`;
    let lines = wrapCanvasText(ctx, title, maxWidth, 3);

    while (
      fontSize > 28 &&
      lines.some((line) => ctx.measureText(line).width > maxWidth)
    ) {
      fontSize -= 4;
      ctx.font = `600 ${fontSize}px ${fontStack}`;
      lines = wrapCanvasText(ctx, title, maxWidth, 3);
    }

    const lineHeight = fontSize * 1.24;
    const startY = TEXT_CANVAS_SIZE * 0.5 - ((lines.length - 1) * lineHeight) * 0.5;

    for (let i = 0; i < lines.length; i++) {
      ctx.fillText(lines[i], TEXT_CANVAS_SIZE * 0.5, startY + i * lineHeight, maxWidth);
    }

    const ruleY = startY + (lines.length - 1) * lineHeight + fontSize * 0.85;
    if (ruleY < TEXT_CANVAS_SIZE - 40) {
      ctx.shadowBlur = 0;
      ctx.strokeStyle = "rgba(255, 255, 255, 0.45)";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(TEXT_CANVAS_SIZE * 0.5 - 64, ruleY);
      ctx.lineTo(TEXT_CANVAS_SIZE * 0.5 + 64, ruleY);
      ctx.stroke();
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  texture.needsUpdate = true;
  return texture;
}

/**
 * Recursively disposes geometries, materials, and textures of a loaded GLTF scene
 * to guarantee zero WebGL leaks when unmounting the Future Museum route.
 */
function disposeObject3D(root: THREE.Object3D): void {
  const textureKeys = [
    "map",
    "normalMap",
    "roughnessMap",
    "metalnessMap",
    "emissiveMap",
    "aoMap",
    "alphaMap",
    "bumpMap",
    "lightMap",
    "envMap",
  ] as const;

  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (mesh.geometry) {
      mesh.geometry.dispose();
    }
    const materials = Array.isArray(mesh.material)
      ? mesh.material
      : mesh.material
        ? [mesh.material]
        : [];
    for (const mat of materials) {
      const record = mat as unknown as Record<string, unknown>;
      for (const key of textureKeys) {
        const tex = record[key];
        if (tex && typeof (tex as THREE.Texture).dispose === "function") {
          (tex as THREE.Texture).dispose();
        }
      }
      mat.dispose();
    }
  });
}

/**
 * Normalizes a loaded GLB scene: uniformly scales its largest dimension to fit
 * cleanly above a museum pedestal and centers its X/Z footprint with its bottom at Y = 0.
 */
/**
 * Replaces MeshPhysicalMaterial (clearcoat, specular, sheen...) with a plain
 * MeshStandardMaterial keeping the same maps and colors. Physical shaders are
 * several times more expensive per pixel and barely visible in this dark museum.
 */
function simplifyMaterials(root: THREE.Object3D): void {
  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (!mesh.isMesh) return;
    const convert = (mat: THREE.Material): THREE.Material => {
      const physical = mat as THREE.MeshPhysicalMaterial;
      if (!physical.isMeshPhysicalMaterial) return mat;
      const standard = new THREE.MeshStandardMaterial();
      THREE.MeshStandardMaterial.prototype.copy.call(standard, physical);
      standard.defines = { STANDARD: "" };
      physical.dispose();
      return standard;
    };
    mesh.material = Array.isArray(mesh.material)
      ? mesh.material.map(convert)
      : convert(mesh.material);
  });
}

function normalizeLoadedModel(
  scene: THREE.Group,
  scaleMultiplier = 1
): { wrapper: THREE.Group; height: number } {
  simplifyMaterials(scene);
  scene.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(scene);
  const size = new THREE.Vector3();
  const center = new THREE.Vector3();
  box.getSize(size);
  box.getCenter(center);

  const maxDim = Math.max(size.x, size.y, size.z);
  const scale = maxDim > 1e-5 ? (MODEL_TARGET_MAX_DIM * scaleMultiplier) / maxDim : 1;

  const wrapper = new THREE.Group();
  scene.scale.setScalar(scale);
  scene.position.set(
    -center.x * scale,
    -box.min.y * scale,
    -center.z * scale
  );
  wrapper.add(scene);
  wrapper.updateMatrixWorld(true);

  return { wrapper, height: size.y * scale };
}

interface LoadedExhibitModelProps {
  model: THREE.Group;
  modelHeight: number;
  phaseOffset: number;
  theme: NeonThemeMaterials;
  interactable: InteractableData;
}

function LoadedExhibitModel({
  model,
  modelHeight,
  phaseOffset,
  theme,
  interactable,
}: LoadedExhibitModelProps) {
  const spinGroupRef = useRef<THREE.Group>(null);

  // Cheap box hitbox for the interaction ray: the model itself is skipped (it can be high-poly)
  const hitbox = useMemo(() => {
    const box = new THREE.Box3().setFromObject(model);
    const size = box.getSize(new THREE.Vector3());
    const center = box.getCenter(new THREE.Vector3());
    const mesh = new THREE.Mesh(
      new THREE.BoxGeometry(size.x, size.y, size.z),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    mesh.position.copy(center);
    return mesh;
  }, [model]);

  useEffect(() => {
    model.userData.skipRaycast = true;
    return () => {
      hitbox.geometry.dispose();
      (hitbox.material as THREE.Material).dispose();
    };
  }, [model, hitbox]);

  useFrame(({ clock }, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);
    const t = clock.getElapsedTime();

    const group = spinGroupRef.current;
    if (group) {
      group.position.y =
        MODEL_CLEARANCE_Y + Math.sin(t * HOVER_SPEED + phaseOffset) * MODEL_HOVER_AMPLITUDE;
      group.rotation.y += delta * MODEL_ROTATION_SPEED;
    }
  });

  const lightY = Math.max(2.1, MODEL_CLEARANCE_Y + modelHeight + 0.9);

  return (
    <group userData={{ interactable }}>
      {/* Single showcase key light: every extra dynamic light is paid by every lit pixel of the scene */}
      <pointLight
        position={[0.7, lightY, 1.3]}
        intensity={11}
        distance={6.5}
        decay={2}
        color="#f5f8ff"
      />

      <group ref={spinGroupRef} position={[0, MODEL_CLEARANCE_Y, 0]}>
        <primitive object={model} />
        <primitive object={hitbox} />
      </group>
    </group>
  );
}

interface ExhibitSlotProps {
  exhibit: ExhibitMetadata;
  phaseOffset: number;
  theme: NeonThemeMaterials;
  cubeGeometry: THREE.BufferGeometry;
  cubeEdgesGeometry: THREE.BufferGeometry;
  textPlaneGeometry: THREE.BufferGeometry;
  hitboxMaterial: THREE.MeshBasicMaterial;
  onSelectExhibit: (exhibit: ExhibitMetadata) => void;
}

/**
 * Automatically checks if `/models/future-museum/<id>.glb` exists.
 * - If found and valid GLB: renders the normalized 3D model with showcase lighting.
 * - Otherwise: renders the hollow rotating/levitating neon placeholder cube.
 */
function ExhibitSlot({
  exhibit,
  phaseOffset,
  theme,
  cubeGeometry,
  cubeEdgesGeometry,
  textPlaneGeometry,
  hitboxMaterial,
  onSelectExhibit,
}: ExhibitSlotProps) {
  const placeholderGroupRef = useRef<THREE.Group>(null);
  const [loadedModel, setLoadedModel] = useState<{
    wrapper: THREE.Group;
    height: number;
  } | null>(null);

  // Silently attempt to load an optional .glb file from public/models/future-museum/
  useEffect(() => {
    const controller = new AbortController();
    let disposed = false;
    let parsedWrapper: THREE.Group | null = null;

    async function tryLoadGlb() {
      try {
        const res = await fetch(exhibit.modelUrl, { signal: controller.signal });
        if (!res.ok) return;

        const contentType = res.headers.get("content-type") ?? "";
        if (contentType.includes("text/html")) return;

        const buffer = await res.arrayBuffer();
        if (disposed || buffer.byteLength < 12) return;

        // Confirm glTF binary magic header ("glTF") before parsing
        const magic = new DataView(buffer).getUint32(0, true);
        if (magic !== GLB_MAGIC) return;

        const loader = new GLTFLoader();
        const gltf = await new Promise<{ scene: THREE.Group }>((resolve, reject) => {
          loader.parse(buffer, "/models/future-museum/", resolve, reject);
        });

        if (disposed) {
          disposeObject3D(gltf.scene);
          return;
        }

        const normalized = normalizeLoadedModel(gltf.scene, exhibit.modelScale ?? 1);
        parsedWrapper = normalized.wrapper;
        setLoadedModel(normalized);
      } catch {
        // File not present yet or aborted — stay on the placeholder cube cleanly
      }
    }

    void tryLoadGlb();

    return () => {
      disposed = true;
      controller.abort();
      if (parsedWrapper) {
        disposeObject3D(parsedWrapper);
      }
    };
  }, [exhibit.modelUrl, exhibit.modelScale]);

  const { labelTexture, textMaterial } = useMemo(() => {
    const texture = createExhibitLabelTexture(exhibit.title);
    const material = new THREE.MeshBasicMaterial({
      map: texture,
      color: theme.currentColor.clone().multiplyScalar(1.48),
      transparent: true,
      depthWrite: false,
      toneMapped: false,
      fog: true,
    });
    return { labelTexture: texture, textMaterial: material };
  }, [exhibit.title, theme]);

  useEffect(() => {
    return () => {
      textMaterial.dispose();
      labelTexture.dispose();
    };
  }, [textMaterial, labelTexture]);

  useFrame(({ clock }, rawDelta) => {
    if (loadedModel || exhibit.primitive) return;

    const delta = Math.min(rawDelta, 0.05);
    const t = clock.getElapsedTime();

    const group = placeholderGroupRef.current;
    if (group) {
      group.position.y = BASE_HOVER_Y + Math.sin(t * HOVER_SPEED + phaseOffset) * HOVER_AMPLITUDE;
      group.rotation.y += delta * ROTATION_SPEED;
      group.rotation.x = Math.sin(t * 0.85 + phaseOffset) * 0.09;
      group.rotation.z = Math.cos(t * 0.72 + phaseOffset) * 0.06;
    }

    textMaterial.color.copy(theme.currentColor).multiplyScalar(1.48);
  });

  const interactable: InteractableData = useMemo(
    () => ({
      id: `exhibit-${exhibit.id}`,
      label: exhibit.title,
      actionHint: `Examiner — ${exhibit.title}`,
      onInteract: () => onSelectExhibit(exhibit),
    }),
    [exhibit, onSelectExhibit]
  );

  if (loadedModel) {
    return (
      <LoadedExhibitModel
        model={loadedModel.wrapper}
        modelHeight={loadedModel.height}
        phaseOffset={phaseOffset}
        theme={theme}
        interactable={interactable}
      />
    );
  }

  if (exhibit.primitive) {
    return (
      <PrimitiveExhibit
        shape={exhibit.primitive}
        theme={theme}
        phaseOffset={phaseOffset}
        interactable={interactable}
      />
    );
  }

  return (
    <group
      ref={placeholderGroupRef}
      name={`placeholder-exhibit-${exhibit.id}`}
      position={[0, BASE_HOVER_Y, 0]}
      userData={{ interactable }}
    >
      {/* Nearly invisible hollow cube body acting as the raycaster hitbox */}
      <mesh geometry={cubeGeometry} material={hitboxMaterial} />

      {/* Hollow cube glowing neon edges */}
      <lineSegments geometry={cubeEdgesGeometry} material={theme.primaryEdge} />

      {/* Inner floating text rendered back-to-back so it stays legible (never mirrored) on full 360° spin */}
      <mesh
        geometry={textPlaneGeometry}
        material={textMaterial}
        position={[0, 0, 0.004]}
      />
      <mesh
        geometry={textPlaneGeometry}
        material={textMaterial}
        position={[0, 0, -0.004]}
        rotation={[0, Math.PI, 0]}
      />
    </group>
  );
}

/**
 * Hook returning a ready-to-pass `exhibits` map for `<Pedestals />`, sharing one set
 * of cube/edge/plane geometries across all 6 slots with full GPU disposal.
 */
export function useExhibitPlaceholders(
  theme: NeonThemeMaterials,
  onSelectExhibit: (exhibit: ExhibitMetadata) => void
): Partial<Record<PedestalId, ReactNode>> {
  const shared = useMemo(() => {
    const cubeGeometry = new THREE.BoxGeometry(CUBE_SIZE, CUBE_SIZE, CUBE_SIZE);
    const cubeEdgesGeometry = new THREE.EdgesGeometry(cubeGeometry, 18);
    const textPlaneGeometry = new THREE.PlaneGeometry(CUBE_SIZE * 0.88, CUBE_SIZE * 0.88);
    const hitboxMaterial = new THREE.MeshBasicMaterial({
      color: "#000000",
      transparent: true,
      opacity: 0.04,
      depthWrite: false,
    });
    return { cubeGeometry, cubeEdgesGeometry, textPlaneGeometry, hitboxMaterial };
  }, []);

  useEffect(() => {
    return () => {
      shared.cubeGeometry.dispose();
      shared.cubeEdgesGeometry.dispose();
      shared.textPlaneGeometry.dispose();
      shared.hitboxMaterial.dispose();
    };
  }, [shared]);

  return useMemo(() => {
    const map: Partial<Record<PedestalId, ReactNode>> = {};
    MUSEUM_EXHIBITS.forEach((exhibit, index) => {
      map[exhibit.pedestalId] = (
        <ExhibitSlot
          key={exhibit.id}
          exhibit={exhibit}
          phaseOffset={index * 1.15}
          theme={theme}
          cubeGeometry={shared.cubeGeometry}
          cubeEdgesGeometry={shared.cubeEdgesGeometry}
          textPlaneGeometry={shared.textPlaneGeometry}
          hitboxMaterial={shared.hitboxMaterial}
          onSelectExhibit={onSelectExhibit}
        />
      );
    });
    return map;
  }, [theme, shared, onSelectExhibit]);
}
