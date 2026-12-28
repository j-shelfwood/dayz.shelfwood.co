/** Small numeric helpers of the 3D view. */
import * as THREE from "three";

/** Repeatable pseudo-random number from 0 to 1. */
export function hash(seed: number): number {
  const s = Math.sin(seed * 12.9898) * 43758.5453;
  return s - Math.floor(s);
}

/** Gaussian blur along a list; the ends repeat. Width is in list items. */
export function smooth(values: THREE.Vector3[], width: number): THREE.Vector3[] {
  const reach = Math.ceil(width * 2.5);
  const weights = Array.from({ length: 2 * reach + 1 }, (_, i) => Math.exp(-((i - reach) ** 2) / (2 * width * width)));
  return values.map((_, i) => {
    const sum = new THREE.Vector3();
    let total = 0;
    for (let j = -reach; j <= reach; j++) {
      const weight = weights[j + reach];
      sum.addScaledVector(values[Math.min(values.length - 1, Math.max(0, i + j))], weight);
      total += weight;
    }
    return sum.divideScalar(total);
  });
}
export const smoothNumbers = (values: number[], width: number) =>
  smooth(
    values.map((x) => new THREE.Vector3(x, 0, 0)),
    width,
  ).map((v) => v.x);

/** Turns an angle towards another over the shorter side, by at most a step. */
export const turnTowards = (from: number, to: number, most: number, ease = 1) =>
  from + THREE.MathUtils.clamp(Math.atan2(Math.sin(to - from), Math.cos(to - from)) * ease, -most, most);

/** Share of the way to a target covered in dt seconds at a given eagerness. */
export const approach = (dt: number, rate: number) => 1 - Math.exp(-dt * rate);
