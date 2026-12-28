/** Everything drawn on top of the world: the route line, the runner, the goal, and the boxes at a place. */
import * as THREE from "three";
import { patch } from "./materials/patch";
import { roofPlane } from "./materials/uniforms";
import { Move, type Route } from "./route";

const AMBER = 0xffb020;
const CYAN = 0x25c8f0;

/** Seen through walls: drawn over everything, faintly. */
const ghostly = (color: number, opacity: number, extra: THREE.MeshBasicMaterialParameters = {}) =>
  new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthTest: false, ...extra });

/** The route line, a little above the floor, or at swimming height. A hole around the camera keeps it from filling the picture. */
export function routeLine(route: Route): { line: THREE.Mesh; ghost: THREE.Mesh } {
  const height = (i: number) => {
    const eyes = route.eyes[i];
    if (eyes < 0.6 && route.moves[i] !== Move.Crawl) return -0.7;
    return eyes > 1.7 ? eyes - 0.2 : 0.2;
  };
  const raised = route.points.map((p, i) => p.clone().setY(p.y + height(i))).filter((_, i, all) => i % 3 === 0 || i === all.length - 1);
  const shape = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(raised), Math.floor(route.points.length / 2), 0.13, 6);
  const material = patch(
    new THREE.MeshBasicMaterial({ color: AMBER, clippingPlanes: [roofPlane] }),
    {},
    { clipping_planes_fragment: "{chunk}\nif (length(vClipPosition) < 1.25) discard;" },
  );
  return { line: new THREE.Mesh(shape, material), ghost: new THREE.Mesh(shape, ghostly(AMBER, 0.16, { clippingPlanes: [roofPlane] })) };
}

export function runnerFigure() {
  const figure = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.32, 1.1, 6, 16),
    new THREE.MeshStandardMaterial({ color: CYAN, emissive: 0x0a90c0, roughness: 0.5 }),
  );
  figure.castShadow = true;
  const halo = new THREE.Mesh(figure.geometry, ghostly(CYAN, 0.45));
  halo.renderOrder = 7;
  figure.add(halo);
  return figure;
}

export function goalMark() {
  const material = new THREE.MeshStandardMaterial({ color: 0xff3055, emissive: 0xc01030, depthTest: false, transparent: true });
  const mark = new THREE.Mesh(new THREE.OctahedronGeometry(0.8), material);
  mark.renderOrder = 8;
  return mark;
}

const BOWL = [
  [0.12, 0],
  [0.16, 0.7],
  [0.55, 0.95],
  [0.6, 1.05],
  [0.5, 1.02],
  [0.1, 0.8],
].map(([x, y]) => new THREE.Vector2(x, y));

/** A burning bowl on a foot. */
export function fireBowl(at: THREE.Vector3) {
  const bowl = new THREE.Mesh(
    new THREE.LatheGeometry(BOWL, 20),
    new THREE.MeshStandardMaterial({ color: 0x4a4540, roughness: 0.8, side: THREE.DoubleSide }),
  );
  bowl.position.copy(at).y -= 0.5;
  bowl.castShadow = true;
  const flame = new THREE.Mesh(
    new THREE.ConeGeometry(0.34, 0.9, 10),
    new THREE.MeshBasicMaterial({ color: 0xff8a2a, transparent: true, opacity: 0.85 }),
  );
  flame.position.copy(bowl.position).y += 1.35;
  return [bowl, flame];
}

/** A crate-sized box with a beam above it at every spot. Radius is the distance the camera keeps; scale makes marks readable from far. */
export function spotMarks(points: THREE.Vector3[], radius: number, scale: number): THREE.Mesh[] {
  const box = new THREE.BoxGeometry(1.8, 1.3, 1.8);
  const pole = new THREE.CylinderGeometry(0.16, 0.16, 1, 6).translate(0, 0.5, 0);
  const small = radius < 100 ? 0.5 : 1;
  return points.flatMap((p) => {
    const crate = new THREE.Mesh(box, new THREE.MeshStandardMaterial({ color: AMBER, emissive: 0xb06000 }));
    crate.castShadow = true;
    const through = new THREE.Mesh(box, ghostly(AMBER, 0.4));
    for (const mesh of [crate, through]) {
      mesh.position.copy(p).y += 0.65;
      mesh.scale.setScalar(small * scale);
    }
    const beam = new THREE.Mesh(pole, ghostly(0xffc860, 0.6));
    beam.position.copy(p);
    beam.scale.set(scale, Math.min(14, radius * 0.12) * scale, scale);
    through.renderOrder = beam.renderOrder = 6;
    return [crate, through, beam];
  });
}

export function disposeMarks(marks: THREE.Object3D) {
  marks.removeFromParent();
  marks.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return;
    o.geometry.dispose();
    o.material.dispose();
  });
}
