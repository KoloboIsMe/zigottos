import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import type { NeonThemeMaterials } from "../neonTheme";
import type { RideState, TrainPrompt } from "./rideState";
import { GUIDEWAY, ROUTE, STATION, TRAIN } from "./stationConstants";
import { STATION_TEXT } from "./stationText";
import {
  CAR_PITCH,
  PILLAR_ARCS,
  ROUTE_LENGTH,
  routeSample,
  trackHeight,
  trackSlope,
  trainAt,
  trainTau,
} from "./trainRoute";

/** Box beam following the loop (top, sides and underside, seen from below on the viaduct) */
function buildGuideway() {
  const samples = Math.ceil(ROUTE_LENGTH / GUIDEWAY.sampleStep);
  const half = GUIDEWAY.width / 2;
  const p = new THREE.Vector3();
  const t = new THREE.Vector3();
  const left: THREE.Vector3[] = [];
  const right: THREE.Vector3[] = [];
  for (let i = 0; i <= samples; i++) {
    const s = (i / samples) * ROUTE_LENGTH; // the last sample closes the loop
    routeSample(s, p, t);
    const y = trackHeight(s);
    // Horizontal normal of the tangent
    const nx = -t.z;
    const nz = t.x;
    left.push(new THREE.Vector3(p.x + nx * half, y, p.z + nz * half));
    right.push(new THREE.Vector3(p.x - nx * half, y, p.z - nz * half));
  }

  const positions: number[] = [];
  const quad = (a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3, d: THREE.Vector3) => {
    positions.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z, a.x, a.y, a.z, c.x, c.y, c.z, d.x, d.y, d.z);
  };
  const up = (q: THREE.Vector3) => new THREE.Vector3(q.x, q.y + GUIDEWAY.height, q.z);
  for (let i = 0; i < samples; i++) {
    quad(up(left[i]), up(right[i]), up(right[i + 1]), up(left[i + 1])); // top
    quad(left[i], up(left[i]), up(left[i + 1]), left[i + 1]); // left side
    quad(up(right[i]), right[i], right[i + 1], up(right[i + 1])); // right side
    quad(right[i], left[i], left[i + 1], right[i + 1]); // underside
  }
  const beam = new THREE.BufferGeometry();
  beam.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  beam.computeBoundingSphere();

  // Neon rails along both top edges
  const railPoints: number[] = [];
  for (const side of [left, right]) {
    for (let i = 0; i < samples; i++) {
      const a = up(side[i]);
      const b = up(side[i + 1]);
      railPoints.push(a.x, a.y, a.z, b.x, b.y, b.z);
    }
  }
  const rails = new THREE.BufferGeometry();
  rails.setAttribute("position", new THREE.Float32BufferAttribute(railPoints, 3));
  rails.computeBoundingSphere();

  // Viaduct pillars, merged into one mesh (one draw call)
  const boxes = PILLAR_ARCS.map((s) => {
    routeSample(s, p, t);
    const h = trackHeight(s);
    const box = new THREE.BoxGeometry(ROUTE.pillarWidth, h, ROUTE.pillarWidth);
    box.rotateY(Math.atan2(-t.z, t.x));
    box.translate(p.x, h / 2, p.z);
    return box;
  });
  const pillars = boxes.length > 0 ? mergeGeometries(boxes, false) : new THREE.BufferGeometry();
  boxes.forEach((b) => b.dispose());
  const pillarEdges = new THREE.EdgesGeometry(pillars);
  return { beam, rails, pillars, pillarEdges };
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

const WORLD_UP = new THREE.Vector3(0, 1, 0);
const angleDiff = (a: number, b: number) => Math.atan2(Math.sin(a - b), Math.cos(a - b));

interface MaglevTrainProps {
  theme: NeonThemeMaterials;
  /** Becomes true when the visitor starts exploring: the timetable starts running */
  departed: boolean;
  ride: RideState;
  onPromptChange: (prompt: TrainPrompt | null) => void;
}

/**
 * Maglev loop around the museum and its trains. All trains share one timetable, shifted in
 * time: each stops at the station, then does a lap. Before the visitor starts, the clock is
 * frozen with train 0 waiting at the platform (the arrival train).
 * On the platform, E boards a stopped train; the view then rides in its lead car, turning with
 * it, until E is pressed again at the station.
 */
export function MaglevTrain({ theme, departed, ride, onPromptChange }: MaglevTrainProps) {
  // carRefs[train][car]
  const carRefs = useRef<(THREE.Group | null)[][]>(Array.from({ length: TRAIN.count }, () => []));
  const seatRefs = useRef<(THREE.Object3D | null)[]>([]);
  const clock = useRef(0);
  const lastPrompt = useRef<string | null>(null);

  const built = useMemo(() => {
    const guideway = buildGuideway();
    const car = buildCarGeometries();
    const beamMaterial = new THREE.MeshBasicMaterial({ color: GUIDEWAY.color });
    const bodyMaterial = new THREE.MeshBasicMaterial({ color: TRAIN.bodyColor });
    const windowMaterial = new THREE.MeshBasicMaterial({ toneMapped: false, side: THREE.DoubleSide });
    return { ...guideway, ...car, beamMaterial, bodyMaterial, windowMaterial };
  }, []);

  useEffect(() => () => Object.values(built).forEach((item) => item.dispose()), [built]);

  const scratch = useMemo(
    () => ({ point: new THREE.Vector3(), tangent: new THREE.Vector3(), seat: new THREE.Vector3(), turn: new THREE.Quaternion() }),
    []
  );

  useFrame(({ camera }, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);
    built.windowMaterial.color.copy(theme.currentColor).multiplyScalar(TRAIN.windowGlow);
    if (departed) clock.current += delta;
    const { point, tangent } = scratch;

    // 1. Place every car of every train on the loop
    let docked = -1;
    let dockedFor = 0;
    for (let k = 0; k < TRAIN.count; k++) {
      const state = trainAt(trainTau(k, clock.current));
      if (state.dockedFor > 0) {
        docked = k;
        dockedFor = state.dockedFor;
      }
      for (let i = 0; i < TRAIN.carCount; i++) {
        const car = carRefs.current[k][i];
        if (!car) continue;
        const center = state.head - TRAIN.noseLength - TRAIN.carLength / 2 - i * CAR_PITCH;
        routeSample(center, point, tangent);
        car.position.set(point.x, trackHeight(center) + GUIDEWAY.height + TRAIN.hover + TRAIN.bodyHeight / 2, point.z);
        // Heading, then nose up/down on the ramps
        car.rotation.set(0, Math.atan2(-tangent.z, tangent.x), Math.atan(trackSlope(center)), "YZX");
      }
    }

    // 2. Boarding and alighting
    const riding = ride.trainIndex >= 0;
    const { minX, maxX, minZ, maxZ } = STATION.platform;
    const onPlatform =
      camera.position.z > minZ + 2 && camera.position.z < maxZ + 0.5 && camera.position.x > minX && camera.position.x < maxX;
    let prompt: TrainPrompt | null = null;
    ride.available = false;
    if (!riding && docked >= 0 && dockedFor > 1.5 && onPlatform) {
      prompt = { text: STATION_TEXT.board, withKey: true };
      ride.available = true;
      if (ride.requested) {
        ride.trainIndex = docked;
        const yaw = carRefs.current[docked][0]?.rotation.y ?? 0;
        ride.previousYaw = yaw;
        // Start looking along the train (car +X is camera -Z turned by yaw - 90°), tilted down
        camera.rotation.set(THREE.MathUtils.degToRad(TRAIN.rideView.pitchDeg), yaw - Math.PI / 2, 0, "YXZ");
      }
    } else if (riding && ride.trainIndex === docked && dockedFor > 0.4) {
      prompt = { text: STATION_TEXT.alight, withKey: true };
      ride.available = true;
      if (ride.requested) {
        // On the platform, beside the lead car, clear of the shelter pillars and the track corridor
        const leadX = carRefs.current[ride.trainIndex][0]?.position.x ?? 0;
        ride.alight = { x: THREE.MathUtils.clamp(leadX, minX + 3, maxX - 3), z: maxZ - 2 };
        // Back on foot: level the view again
        camera.rotation.set(0, camera.rotation.y, 0, "YXZ");
        ride.trainIndex = -1;
      }
    } else if (riding) {
      prompt = { text: STATION_TEXT.riding, withKey: false };
    }
    ride.requested = false;

    // 3. While riding, the view hovers above the train, follows it and turns with it
    if (ride.trainIndex >= 0) {
      const lead = carRefs.current[ride.trainIndex][0];
      const seat = seatRefs.current[ride.trainIndex];
      if (lead && seat) {
        seat.getWorldPosition(scratch.seat);
        camera.position.copy(scratch.seat);
        const yaw = lead.rotation.y;
        camera.quaternion.premultiply(scratch.turn.setFromAxisAngle(WORLD_UP, angleDiff(yaw, ride.previousYaw)));
        ride.previousYaw = yaw;
      }
    }

    const key = prompt ? `${prompt.withKey}${prompt.text}` : null;
    if (key !== lastPrompt.current) {
      lastPrompt.current = key;
      onPromptChange(prompt);
    }
  });

  const windowZ = TRAIN.width / 2 + 0.01;
  const windowY = TRAIN.bodyHeight * 0.18;

  return (
    <group name="maglev">
      <mesh geometry={built.beam} material={built.beamMaterial} />
      <lineSegments geometry={built.rails} material={theme.primaryEdge} />
      <mesh geometry={built.pillars} material={built.beamMaterial} />
      <lineSegments geometry={built.pillarEdges} material={theme.gridEdge} />
      {Array.from({ length: TRAIN.count }, (_, k) =>
        Array.from({ length: TRAIN.carCount }, (_, i) => (
          <group
            key={`${k}-${i}`}
            ref={(g) => {
              carRefs.current[k][i] = g;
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
                {/* The rider's viewpoint, above and behind the lead car */}
                <object3D
                  position={[...TRAIN.rideView.position]}
                  ref={(o) => {
                    seatRefs.current[k] = o;
                  }}
                />
              </>
            )}
            {i === TRAIN.carCount - 1 && (
              <group rotation={[0, Math.PI, 0]}>
                <mesh geometry={built.nose} material={built.bodyMaterial} />
                <lineSegments geometry={built.noseEdges} material={theme.primaryEdge} />
              </group>
            )}
          </group>
        ))
      )}
    </group>
  );
}
