/** Simple plants that stand in for the game's: unit shapes (height 1, base at 0), and the size and colour each one gets. */
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { hash } from "./numbers";
import type { Model, ModelKind, PlantKind } from "./scene-files";

const LOW = new THREE.Color(0.42, 0.42, 0.42);
const HIGH = new THREE.Color(1.25, 1.25, 1.1);
const BARK = new THREE.Color(0.9, 0.62, 0.45);

/** Vertex colours from the foot to the top; they carry trunk against foliage. */
function paint(shape: THREE.BufferGeometry, foot: THREE.Color, top: THREE.Color) {
  const flat = shape.index ? shape.toNonIndexed() : shape;
  const { position } = flat.attributes;
  const colours = new Float32Array(position.count * 3);
  for (let i = 0; i < position.count; i++)
    foot
      .clone()
      .lerp(top, THREE.MathUtils.clamp(position.getY(i), 0, 1))
      .toArray(colours, 3 * i);
  flat.setAttribute("color", new THREE.BufferAttribute(colours, 3));
  flat.deleteAttribute("uv");
  return flat;
}

/** A dented ball of leaves, lit as if it were round. */
function lump(radius: number, detail: number, seed: number) {
  const shape = new THREE.IcosahedronGeometry(radius, detail);
  const { position, normal } = shape.attributes;
  const v = new THREE.Vector3();
  for (let i = 0; i < position.count; i++) {
    v.fromBufferAttribute(position, i);
    const dent = 1 + 0.2 * Math.sin((v.x * 9) / radius + seed) * Math.sin((v.y * 7) / radius + seed * 2) * Math.cos((v.z * 8) / radius);
    v.multiplyScalar(dent);
    position.setXYZ(i, v.x, v.y, v.z);
    v.fromBufferAttribute(position, i).normalize();
    normal.setXYZ(i, v.x, v.y, v.z);
  }
  return shape;
}

const trunk = (height: number, radius: number) =>
  paint(new THREE.CylinderGeometry(radius * 0.6, radius, height, 5).translate(0, height / 2, 0), BARK, BARK);
const lumps = (balls: number[][], detail: number, seed: number) =>
  balls.map(([x, y, z, r], i) => paint(lump(r, detail, i + seed).translate(x, y, z), LOW, HIGH));

function conifer(detail: number) {
  const tiers = detail ? 5 : 2;
  const cones = Array.from({ length: tiers }, (_, i) =>
    paint(
      new THREE.ConeGeometry(0.2 * (1 - i / (tiers + 0.6)), 1.35 / tiers, detail ? 9 : 5, 1, true).translate(
        0,
        0.2 + (0.8 * (i + 0.45)) / tiers,
        0,
      ),
      LOW,
      HIGH,
    ),
  );
  return mergeGeometries([trunk(0.25, 0.018), ...cones]);
}

const CROWN = [
  [0, 0.68, 0, 0.25],
  [0.15, 0.55, 0.06, 0.17],
  [-0.13, 0.52, -0.1, 0.17],
  [0.03, 0.5, 0.16, 0.15],
  [-0.04, 0.86, 0.03, 0.14],
];
const leaf = (detail: number) => mergeGeometries([trunk(0.5, 0.02), ...lumps(detail ? CROWN : [[0, 0.66, 0, 0.3]], detail, 1)]);

const BUSH = [
  [0, 0.45, 0, 0.45],
  [0.4, 0.32, 0.1, 0.32],
  [-0.3, 0.3, -0.28, 0.3],
];
const bush = (detail: number) => mergeGeometries(lumps(BUSH.slice(0, detail ? 3 : 1), detail, 4));

function reed(detail: number) {
  const stems = Array.from({ length: detail ? 9 : 4 }, (_, i) => {
    const turn = i * 2.4;
    const out = 0.09 * Math.sqrt(i);
    const stem = new THREE.ConeGeometry(0.022, 0.75 + 0.25 * Math.sin(i * 5), 3, 1, true)
      .translate(0, 0.42, 0)
      .rotateX(0.16 * Math.sin(turn))
      .rotateZ(0.16 * Math.cos(turn))
      .translate(out * Math.cos(turn), 0, out * Math.sin(turn));
    return paint(stem, LOW, HIGH);
  });
  return mergeGeometries(stems);
}

const MAKE: Record<PlantKind, (detail: number) => THREE.BufferGeometry> = {
  conifer,
  snow: conifer,
  leaf,
  bush,
  reed,
  bare: () => trunk(1, 0.012),
};

/** Every plant in three detail levels, near to far. */
export const plantShapes = Object.fromEntries(Object.entries(MAKE).map(([kind, make]) => [kind, [make(2), make(1), make(0)]])) as Record<
  PlantKind,
  THREE.BufferGeometry[]
>;
export const isPlant = (kind: ModelKind): kind is PlantKind => kind in MAKE;

/** Width of the unit shape, which the real width is divided by, and the widest stretch that still looks right. */
const WIDTH: Record<Exclude<PlantKind, "bare">, [unit: number, most: number]> = {
  snow: [0.2, 2.4],
  conifer: [0.2, 2.4],
  leaf: [0.33, 1.9],
  bush: [0.7, Infinity],
  reed: [0.3, Infinity],
};

/** Height and width a plant is drawn at. */
export function plantSize(model: Model, scale: number): { height: number; width: number } {
  const height = (model.h[1] - model.h[0]) * scale;
  const kind = model.k as PlantKind;
  if (kind === "bare") return { height, width: height };
  const [unit, most] = WIDTH[kind];
  return { height, width: Math.min(most, (model.w * scale) / (unit * height)) * height };
}

const COLOURS: Record<PlantKind, (vary: number) => number[]> = {
  snow: () => [0.66, 0.72, 0.74],
  bare: () => [0.36, 0.3, 0.26],
  conifer: () => [0.2, 0.29, 0.17],
  reed: () => [0.5, 0.47, 0.27],
  bush: () => [0.31, 0.38, 0.17],
  leaf: (vary) => [0.3 + 0.08 * vary, 0.41, 0.17],
};
/** Greens come from the species; the game's leaf textures average too dark because of their transparent background. */
export function plantColour(kind: PlantKind, seed: number): number[] {
  const vary = hash(seed);
  return COLOURS[kind](vary).map((c) => c * (0.85 + 0.3 * vary));
}
