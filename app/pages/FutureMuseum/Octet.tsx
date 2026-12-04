import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { NEON_INTENSITY } from "./constants";
import type { NeonThemeMaterials } from "./neonTheme";

/**
 * Octet, la mascotte du musée (la même tête de moniteur que dans le Passé et
 * le Présent), venue dans le Futur. Ici elle est faite comme le reste du
 * monde : un boîtier noir mat cerné de néon. Ses arêtes, son visage et sa
 * diode prennent la couleur des néons du sol et des murs, et changent avec
 * eux (theme.currentColor, qui tourne : cyan, bleu, violet, magenta).
 *
 * Elle flotte à droite du visiteur, un peu devant lui, le rattrape avec un
 * léger retard quand il marche et se tourne vers lui. Elle ignore les clics
 * et la visée (userData.skipRaycast).
 */

// Taille de la tête (m), et sa place par rapport à la caméra
const TETE = { l: 0.46, h: 0.36, p: 0.33 };
const PLACE = { cote: 0.62, avant: 1.35, bas: -0.22 };
const SOUPLESSE = 3.2; // plus c'est grand, plus elle suit vite
const FLOTTE = { amplitude: 0.035, periode: 2.6 };

interface Props {
  theme: NeonThemeMaterials;
}

export function Octet({ theme }: Props) {
  const camera = useThree((s) => s.camera);
  const groupe = useRef<THREE.Group>(null);
  const yeux = useRef<THREE.Group>(null);
  const place = useRef<THREE.Vector3 | null>(null);

  // Matériaux propres à Octet : néon (sans tone mapping, pour le Bloom) et écran
  const mat = useMemo(
    () => ({
      boitier: new THREE.MeshLambertMaterial({ color: "#07070b" }),
      ecran: new THREE.MeshBasicMaterial({ color: "#020208" }),
      arete: new THREE.LineBasicMaterial({ toneMapped: false }),
      visage: new THREE.MeshBasicMaterial({ toneMapped: false }),
      diode: new THREE.MeshBasicMaterial({ toneMapped: false }),
      antenne: new THREE.MeshLambertMaterial({ color: "#2a2a33" }),
    }),
    []
  );
  const geo = useMemo(
    () => ({
      boitier: new THREE.BoxGeometry(TETE.l, TETE.h, TETE.p),
      aretes: new THREE.EdgesGeometry(new THREE.BoxGeometry(TETE.l, TETE.h, TETE.p)),
      cadre: new THREE.EdgesGeometry(new THREE.PlaneGeometry(TETE.l * 0.8, TETE.h * 0.72)),
    }),
    []
  );
  // V cache ou montre Octet, comme dans le Passé et le Présent
  useEffect(() => {
    const touche = (e: KeyboardEvent) => {
      if (e.code !== "KeyV" || e.repeat || e.altKey || e.ctrlKey || e.metaKey) return;
      if (groupe.current) groupe.current.visible = !groupe.current.visible;
    };
    window.addEventListener("keydown", touche);
    return () => window.removeEventListener("keydown", touche);
  }, []);

  useEffect(
    () => () => {
      Object.values(mat).forEach((m) => m.dispose());
      Object.values(geo).forEach((g) => g.dispose());
    },
    [mat, geo]
  );

  const tmp = useMemo(
    () => ({ avant: new THREE.Vector3(), droite: new THREE.Vector3(), but: new THREE.Vector3(), couleur: new THREE.Color() }),
    []
  );

  useFrame(({ clock }, dt) => {
    const g = groupe.current;
    if (!g) return;
    const t = clock.getElapsedTime();

    // La couleur des néons du monde, à cet instant
    const c = tmp.couleur.copy(theme.currentColor);
    mat.arete.color.copy(c).multiplyScalar(NEON_INTENSITY);
    mat.visage.color.copy(c).multiplyScalar(NEON_INTENSITY * 0.9);
    // La diode clignote doucement, dans la même couleur
    const battement = 0.55 + 0.45 * (Math.sin(t * 2.4) > 0 ? 1 : 0.2);
    mat.diode.color.copy(c).multiplyScalar(NEON_INTENSITY * 1.4 * battement);

    // Sa place : à droite du visiteur et un peu devant (à l'horizontale)
    camera.getWorldDirection(tmp.avant);
    tmp.avant.y = 0;
    if (tmp.avant.lengthSq() < 1e-6) tmp.avant.set(0, 0, -1);
    tmp.avant.normalize();
    tmp.droite.set(-tmp.avant.z, 0, tmp.avant.x);
    tmp.but
      .copy(camera.position)
      .addScaledVector(tmp.avant, PLACE.avant)
      .addScaledVector(tmp.droite, PLACE.cote);
    tmp.but.y += PLACE.bas + Math.sin((t * Math.PI * 2) / FLOTTE.periode) * FLOTTE.amplitude;

    if (!place.current || place.current.distanceTo(tmp.but) > 12) {
      // Premier affichage ou téléportation (gare, casino) : elle y est tout de suite
      place.current = tmp.but.clone();
    } else {
      place.current.lerp(tmp.but, 1 - Math.exp(-SOUPLESSE * dt));
    }
    g.position.copy(place.current);

    // Elle se tourne vers le visiteur, en dodelinant un peu
    const versCamera = Math.atan2(camera.position.x - g.position.x, camera.position.z - g.position.z);
    g.rotation.set(Math.sin(t * 0.9) * 0.05, versCamera, Math.sin(t * 0.7) * 0.06, "YXZ");

    // Clignement des yeux, de temps en temps
    if (yeux.current) yeux.current.scale.y = t % 4 < 0.12 ? 0.15 : 1;
  });

  const ex = TETE.p / 2 + 0.002; // la face avant, juste devant le boîtier
  return (
    <group ref={groupe} userData={{ skipRaycast: true }}>
      {/* Le boîtier noir mat et ses arêtes de néon */}
      <mesh geometry={geo.boitier} material={mat.boitier} />
      <lineSegments geometry={geo.aretes} material={mat.arete} />

      {/* L'écran, son cadre de néon, et le visage */}
      <mesh position={[0, 0.01, ex]} material={mat.ecran}>
        <planeGeometry args={[TETE.l * 0.8, TETE.h * 0.72]} />
      </mesh>
      <lineSegments geometry={geo.cadre} material={mat.arete} position={[0, 0.01, ex + 0.001]} />
      <group ref={yeux} position={[0, 0.045, ex + 0.003]}>
        <mesh position={[-0.075, 0, 0]} material={mat.visage}>
          <planeGeometry args={[0.045, 0.06]} />
        </mesh>
        <mesh position={[0.075, 0, 0]} material={mat.visage}>
          <planeGeometry args={[0.045, 0.06]} />
        </mesh>
      </group>
      {/* La bouche : un sourire en trois traits */}
      <group position={[0, -0.055, ex + 0.003]}>
        <mesh material={mat.visage}>
          <planeGeometry args={[0.12, 0.016]} />
        </mesh>
        <mesh position={[-0.052, 0.018, 0]} material={mat.visage}>
          <planeGeometry args={[0.016, 0.04]} />
        </mesh>
        <mesh position={[0.052, 0.018, 0]} material={mat.visage}>
          <planeGeometry args={[0.016, 0.04]} />
        </mesh>
      </group>

      {/* L'antenne réseau et sa diode */}
      <mesh position={[0.13, TETE.h / 2 + 0.09, 0]} material={mat.antenne}>
        <boxGeometry args={[0.02, 0.18, 0.02]} />
      </mesh>
      <mesh position={[0.13, TETE.h / 2 + 0.2, 0]} material={mat.diode}>
        <boxGeometry args={[0.05, 0.05, 0.05]} />
      </mesh>
    </group>
  );
}
