import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import type { NeonThemeMaterials } from "../neonTheme";
import { GUIDEWAY, TRAIN } from "./stationConstants";
import { ROUTE_CURVE, ROUTE_LENGTH, arcLengthAtTrackX } from "./trainRoute";

/** Low box beam following the route, built as one strip (top + both sides) */
function buildGuideway() {
  const samples = Math.ceil(ROUTE_LENGTH / GUIDEWAY.sampleStep);
  const half = GUIDEWAY.width / 2;
  const top = GUIDEWAY.height;
  const p = new THREE.Vector3();
  const t = new THREE.Vector3();
  const left: THREE.Vector3[] = [];
  const right: THREE.Vector3[] = [];
  for (let i = 0; i <= samples; i++) {
    const u = i / samples;
    ROUTE_CURVE.getPointAt(u, p);
    ROUTE_CURVE.getTangentAt(u, t);
    // Horizontal normal of the tangent
    const nx = -t.z;
    const nz = t.x;
    left.push(new THREE.Vector3(p.x + nx * half, 0, p.z + nz * half));
    right.push(new THREE.Vector3(p.x - nx * half, 0, p.z - nz * half));
  }

  const positions: number[] = [];
  const quad = (a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3, d: THREE.Vector3) => {
    positions.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z, a.x, a.y, a.z, c.x, c.y, c.z, d.x, d.y, d.z);
  };
  const up = (q: THREE.Vector3) => new THREE.Vector3(q.x, top, q.z);
  for (let i = 0; i < samples; i++) {
    quad(up(left[i]), up(right[i]), up(right[i + 1]), up(left[i + 1])); // top
    quad(left[i], up(left[i]), up(left[i + 1]), left[i + 1]); // left side
    quad(up(right[i]), right[i], right[i + 1], up(right[i + 1])); // right side
  }
  const beam = new THREE.BufferGeometry();
  beam.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  beam.computeBoundingSphere();

  // Neon rails along both top edges
  const railPoints: number[] = [];
  for (const side of [left, right]) {
    for (let i = 0; i < samples; i++) {
      railPoints.push(side[i].x, top, side[i].z, side[i + 1].x, top, side[i + 1].z);
    }
  }
  const rails = new THREE.BufferGeometry();
  rails.setAttribute("position", new THREE.Float32BufferAttribute(railPoints, 3));
  rails.computeBoundingSphere();
  return { beam, rails };
}

/** One car, length along local +X. Lead and tail cars get a faceted nose */
function buildCarGeometries() {
  const { carLength, width, bodyHeight, noseLength, windowHeight } = TRAIN;
  const body = new THREE.BoxGeometry(carLength, bodyHeight, width);
  const bodyEdges = new THREE.EdgesGeometry(body);
  // Four-sided wedge nose, tip pointing +X, flattened so it reads as aerodynamic
  const nose = new THREE.ConeGeometry(width * 0.62, noseLength, 4, 1);
  nose.rotateY(Math.PI / 4);
  nose.rotateZ(-Math.PI / 2);
  nose.scale(1, bodyHeight / (width * 0.88), 1);
  nose.translate(carLength / 2 + noseLength / 2, -bodyHeight * 0.08, 0);
  const noseEdges = new THREE.EdgesGeometry(nose);
  const windows = new THREE.PlaneGeometry(carLength - 1.6, windowHeight);
  return { body, bodyEdges, nose, noseEdges, windows };
}

type TrainPhase = "waiting" | "departing" | "idle" | "passing";

interface MaglevTrainProps {
  theme: NeonThemeMaterials;
  /** Becomes true when the visitor starts exploring: the arrival train leaves the station */
  departed: boolean;
}

/**
 * Maglev guideway and train. The arrival train waits at the platform, leaves when the visitor
 * starts exploring, then trains pass through the station regularly.
 */
export function MaglevTrain({ theme, departed }: MaglevTrainProps) {
  const carRefs = useRef<(THREE.Group | null)[]>([]);

  const built = useMemo(() => {
    const guideway = buildGuideway();
    const car = buildCarGeometries();
    const beamMaterial = new THREE.MeshBasicMaterial({ color: GUIDEWAY.color });
    const bodyMaterial = new THREE.MeshBasicMaterial({ color: TRAIN.bodyColor });
    const windowMaterial = new THREE.MeshBasicMaterial({ toneMapped: false, side: THREE.DoubleSide });
    return { ...guideway, ...car, beamMaterial, bodyMaterial, windowMaterial };
  }, []);

  useEffect(() => () => Object.values(built).forEach((item) => item.dispose()), [built]);

  const { carLength, carGap, carCount } = TRAIN;
  const carPitch = carLength + carGap;
  const trainLength = carCount * carPitch + TRAIN.noseLength * 2;
  // Head arc length when the train stands centered on the platform
  const stationHead = arcLengthAtTrackX(0) + (carCount * carPitch) / 2;
  const state = useRef({ phase: "waiting" as TrainPhase, head: stationHead, speed: 0, timer: 0 });

  const point = useMemo(() => new THREE.Vector3(), []);
  const tangent = useMemo(() => new THREE.Vector3(), []);

  useFrame((_, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);
    built.windowMaterial.color.copy(theme.currentColor).multiplyScalar(TRAIN.windowGlow);
    const s = state.current;

    if (s.phase === "waiting" && departed) {
      s.phase = "departing";
      s.speed = 0;
    }
    if (s.phase === "departing") {
      s.speed = Math.min(TRAIN.cruiseSpeed, s.speed + TRAIN.acceleration * delta);
      s.head += s.speed * delta;
    } else if (s.phase === "passing") {
      s.head += TRAIN.passSpeed * delta;
    } else if (s.phase === "idle") {
      s.timer += delta;
      if (s.timer >= TRAIN.passIntervalS) {
        s.phase = "passing";
        s.head = 0; // enters from the far (fogged) west end
      }
    }
    // Once the tail has left the route, wait for the next pass
    if ((s.phase === "departing" || s.phase === "passing") && s.head - trainLength > ROUTE_LENGTH) {
      s.phase = "idle";
      s.timer = 0;
    }

    for (let i = 0; i < carCount; i++) {
      const car = carRefs.current[i];
      if (!car) continue;
      const center = s.head - TRAIN.noseLength - carLength / 2 - i * carPitch;
      const onRoute = s.phase !== "idle" && center > 0 && center < ROUTE_LENGTH;
      car.visible = onRoute;
      if (!onRoute) continue;
      const u = center / ROUTE_LENGTH;
      ROUTE_CURVE.getPointAt(u, point);
      ROUTE_CURVE.getTangentAt(u, tangent);
      car.position.set(point.x, GUIDEWAY.height + TRAIN.hover + TRAIN.bodyHeight / 2, point.z);
      car.rotation.set(0, Math.atan2(-tangent.z, tangent.x), 0);
    }
  });

  const windowZ = TRAIN.width / 2 + 0.01;
  const windowY = TRAIN.bodyHeight * 0.18;

  return (
    <group name="maglev">
      <mesh geometry={built.beam} material={built.beamMaterial} />
      <lineSegments geometry={built.rails} material={theme.primaryEdge} />
      {Array.from({ length: carCount }, (_, i) => (
        <group
          key={i}
          ref={(g) => {
            carRefs.current[i] = g;
          }}
        >
          <mesh geometry={built.body} material={built.bodyMaterial} />
          <lineSegments geometry={built.bodyEdges} material={theme.primaryEdge} />
          {/* Glowing window bands on both sides */}
          <mesh geometry={built.windows} material={built.windowMaterial} position={[0, windowY, windowZ]} />
          <mesh geometry={built.windows} material={built.windowMaterial} position={[0, windowY, -windowZ]} />
          {i === 0 && (
            <>
              <mesh geometry={built.nose} material={built.bodyMaterial} />
              <lineSegments geometry={built.noseEdges} material={theme.primaryEdge} />
            </>
          )}
          {i === carCount - 1 && (
            <group rotation={[0, Math.PI, 0]}>
              <mesh geometry={built.nose} material={built.bodyMaterial} />
              <lineSegments geometry={built.noseEdges} material={theme.primaryEdge} />
            </group>
          )}
        </group>
      ))}
    </group>
  );
}
