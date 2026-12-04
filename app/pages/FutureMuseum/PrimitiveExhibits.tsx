import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { BREATHING_PERIOD_S, PRIMITIVE_EXHIBIT } from "./constants";
import type { NeonThemeMaterials } from "./neonTheme";
import type { InteractableData } from "./types";

/** Identifiers of the exhibits that have a hand-built primitive stand-in model */
export type PrimitiveShapeId = "overboard" | "household-robot";

interface SolidPart {
  geometry: THREE.BufferGeometry;
  position?: [number, number, number];
  rotation?: [number, number, number];
}

interface RingPart {
  radius: number;
  position: [number, number, number];
}

interface PrimitiveShape {
  /** Solid parts: dark lit surface + neon contour derived from their edges */
  solids: SolidPart[];
  /** Neon-only circles (e.g. magnetic field rings) lying in the XZ plane */
  rings: RingPart[];
  /** Height above the pedestal deck at which the shape floats (keeps it below eye level) */
  hoverY: number;
}

const RING_SEGMENTS = 48;

/** Rounded rectangle outline centered on the origin, in the XY plane */
function createRoundedRectShape(width: number, depth: number, radius: number): THREE.Shape {
  const x = -width / 2;
  const y = -depth / 2;
  const shape = new THREE.Shape();
  shape.moveTo(x + radius, y);
  shape.lineTo(x + width - radius, y);
  shape.quadraticCurveTo(x + width, y, x + width, y + radius);
  shape.lineTo(x + width, y + depth - radius);
  shape.quadraticCurveTo(x + width, y + depth, x + width - radius, y + depth);
  shape.lineTo(x + radius, y + depth);
  shape.quadraticCurveTo(x, y + depth, x, y + depth - radius);
  shape.lineTo(x, y + radius);
  shape.quadraticCurveTo(x, y, x + radius, y);
  return shape;
}

/** Magnetic levitation board: flat rounded deck, two pads and floating field rings */
function buildOverboard(): PrimitiveShape {
  const DECK = { width: 1.5, depth: 0.42, radius: 0.18, thickness: 0.06 };
  const PAD = { radius: 0.13, height: 0.05, offsetX: 0.45 };
  const RING_RADII = [0.2, 0.26];

  const deck = new THREE.ExtrudeGeometry(
    createRoundedRectShape(DECK.width, DECK.depth, DECK.radius),
    { depth: DECK.thickness, bevelEnabled: false, curveSegments: 8 }
  );
  // Lay the extruded deck flat (extrusion axis Z → Y) and center it vertically
  deck.rotateX(-Math.PI / 2);
  deck.translate(0, -DECK.thickness / 2, 0);

  const padY = -DECK.thickness / 2 - PAD.height / 2;
  const solids: SolidPart[] = [{ geometry: deck }];
  const rings: RingPart[] = [];

  for (const side of [-1, 1]) {
    const x = side * PAD.offsetX;
    solids.push({
      geometry: new THREE.CylinderGeometry(PAD.radius, PAD.radius, PAD.height, 24),
      position: [x, padY, 0],
    });
    RING_RADII.forEach((radius, i) => {
      rings.push({ radius, position: [x, padY - 0.09 - i * 0.08, 0] });
    });
  }

  return { solids, rings, hoverY: 0.32 };
}

/** Domestic helper robot: wheeled base, tapered body, dome head with visor, two arms */
function buildHouseholdRobot(): PrimitiveShape {
  const BASE = { top: 0.34, bottom: 0.38, height: 0.12 };
  const BODY = { top: 0.28, bottom: 0.33, height: 0.55 };
  const HEAD_RADIUS = 0.24;
  const ARM = { radius: 0.045, length: 0.36, offsetX: 0.36, tilt: 0.18 };

  const bodyY = BASE.height + BODY.height / 2;
  const headY = BASE.height + BODY.height;

  return {
    solids: [
      {
        geometry: new THREE.CylinderGeometry(BASE.top, BASE.bottom, BASE.height, 32),
        position: [0, BASE.height / 2, 0],
      },
      {
        geometry: new THREE.CylinderGeometry(BODY.top, BODY.bottom, BODY.height, 32),
        position: [0, bodyY, 0],
      },
      {
        // Upper hemisphere only
        geometry: new THREE.SphereGeometry(HEAD_RADIUS, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2),
        position: [0, headY, 0],
      },
      {
        geometry: new THREE.BoxGeometry(0.3, 0.06, 0.05),
        position: [0, headY + 0.1, HEAD_RADIUS * 0.85],
      },
      ...[-1, 1].map<SolidPart>((side) => ({
        geometry: new THREE.CylinderGeometry(ARM.radius, ARM.radius, ARM.length, 16),
        position: [side * ARM.offsetX, bodyY, 0],
        rotation: [0, 0, side * ARM.tilt],
      })),
    ],
    rings: [],
    hoverY: 0.12,
  };
}

const SHAPE_BUILDERS: Record<PrimitiveShapeId, () => PrimitiveShape> = {
  overboard: buildOverboard,
  "household-robot": buildHouseholdRobot,
};

function createRingGeometry(radius: number): THREE.BufferGeometry {
  const points: THREE.Vector3[] = [];
  for (let i = 0; i < RING_SEGMENTS; i++) {
    const a = (i / RING_SEGMENTS) * Math.PI * 2;
    points.push(new THREE.Vector3(Math.cos(a) * radius, 0, Math.sin(a) * radius));
  }
  return new THREE.BufferGeometry().setFromPoints(points);
}

interface PrimitiveExhibitProps {
  shape: PrimitiveShapeId;
  theme: NeonThemeMaterials;
  phaseOffset: number;
  interactable: InteractableData;
}

/**
 * Renders a primitive stand-in model on a pedestal: dark matte surfaces lit by a
 * white spotlight, outlined by neon contours that share the museum's neon material
 * (so they bloom while the surfaces do not).
 */
export function PrimitiveExhibit({ shape, theme, phaseOffset, interactable }: PrimitiveExhibitProps) {
  const floatGroupRef = useRef<THREE.Group>(null);

  const built = useMemo(() => {
    const { solids, rings, hoverY } = SHAPE_BUILDERS[shape]();
    const edgeGeometries = solids.map(
      (part) => new THREE.EdgesGeometry(part.geometry, PRIMITIVE_EXHIBIT.edgeThresholdDeg)
    );
    const ringGeometries = rings.map((ring) => createRingGeometry(ring.radius));
    const surface = new THREE.MeshStandardMaterial({
      color: PRIMITIVE_EXHIBIT.surfaceColor,
      roughness: PRIMITIVE_EXHIBIT.surfaceRoughness,
      metalness: PRIMITIVE_EXHIBIT.surfaceMetalness,
      polygonOffset: true,
      polygonOffsetFactor: 1,
      polygonOffsetUnits: 1,
    });
    return { solids, rings, hoverY, edgeGeometries, ringGeometries, surface };
  }, [shape]);

  const hoverY = built.hoverY;

  const spot = useMemo(() => {
    const { color, intensity, distance, angle, penumbra, height } = PRIMITIVE_EXHIBIT.spotlight;
    const light = new THREE.SpotLight(color, intensity, distance, angle, penumbra, 2);
    light.position.set(0, height, 0.6);
    light.target.position.set(0, hoverY, 0);
    return light;
  }, [hoverY]);

  useEffect(() => {
    return () => {
      built.solids.forEach((part) => part.geometry.dispose());
      built.edgeGeometries.forEach((g) => g.dispose());
      built.ringGeometries.forEach((g) => g.dispose());
      built.surface.dispose();
      spot.dispose();
    };
  }, [built, spot]);

  useFrame(({ clock }, rawDelta) => {
    const group = floatGroupRef.current;
    if (!group) return;
    const delta = Math.min(rawDelta, 0.05);
    const t = clock.getElapsedTime();
    group.position.y =
      hoverY +
      Math.sin((t * Math.PI * 2) / BREATHING_PERIOD_S + phaseOffset) * PRIMITIVE_EXHIBIT.hoverAmplitude;
    group.rotation.y += delta * PRIMITIVE_EXHIBIT.rotationSpeed;
  });

  return (
    <group name={`primitive-exhibit-${shape}`} userData={{ interactable }}>
      <primitive object={spot} />
      <primitive object={spot.target} />

      <group ref={floatGroupRef} position={[0, hoverY, 0]}>
        {built.solids.map((part, i) => (
          <group key={`solid-${i}`} position={part.position} rotation={part.rotation}>
            <mesh geometry={part.geometry} material={built.surface} />
            <lineSegments geometry={built.edgeGeometries[i]} material={theme.primaryEdge} />
          </group>
        ))}
        {built.rings.map((ring, i) => (
          <lineLoop
            key={`ring-${i}`}
            geometry={built.ringGeometries[i]}
            material={theme.primaryEdge}
            position={ring.position}
          />
        ))}
      </group>
    </group>
  );
}
