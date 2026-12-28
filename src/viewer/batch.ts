/** Objects that share a material. Every shape and detail level is one instanced draw, refilled with what is in view. */
import * as THREE from "three";
import { hash } from "./numbers";

export type Item<Key> = { key: Key; matrix: THREE.Matrix4; radius: number; colour: number[] };
type Options = {
  cast?: boolean;
  shadow?: THREE.Material;
  /** Size on screen from which the nearest and the middle level are used. */
  near?: number;
  middle?: number;
};

/** What the camera and the shadow map see this frame. */
export type Sight = {
  eye: THREE.Vector3;
  /** Side planes of the picture as x, y, z, constant. */
  planes: number[][];
  focus: THREE.Vector3;
  /** Half the width of the shadow map around the focus. */
  span: number;
  distance: number;
  detail: number;
  /** Closed doors the runner walks through, which are not drawn. */
  hidden: THREE.Vector3[];
};

const frustum = new THREE.Frustum();
export function sidePlanes(camera: THREE.Camera): number[][] {
  camera.updateMatrixWorld();
  frustum.setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
  return frustum.planes.slice(0, 4).map(({ normal, constant }) => [normal.x, normal.y, normal.z, constant]);
}

/** Smaller than this on screen is not drawn. */
const TINY = 0.003;

export class Batch<Key> {
  readonly group = new THREE.Group();
  /** The instanced meshes per shape, near to far. */
  readonly shapes = new Map<Key, THREE.InstancedMesh[]>();
  /** Per item: centre and radius, matrix, colour, and the meshes it can go in. */
  private readonly spheres: Float32Array;
  private readonly matrices: Float32Array;
  private readonly colours: Float32Array;
  private readonly levels: THREE.InstancedMesh[][];
  private readonly near: number;
  private readonly middle: number;

  constructor(items: Item<Key>[], material: THREE.Material, levelsOf: (key: Key) => THREE.BufferGeometry[], options: Options = {}) {
    this.near = options.near ?? 0.13;
    this.middle = options.middle ?? 0.022;
    this.spheres = new Float32Array(items.length * 4);
    this.matrices = new Float32Array(items.length * 16);
    this.colours = new Float32Array(items.length * 3);

    const counts = new Map<Key, number>();
    for (const { key } of items) counts.set(key, (counts.get(key) ?? 0) + 1);
    const colour = new THREE.Color();
    for (const [key, count] of counts) {
      const meshes = levelsOf(key).map((shape) => {
        const mesh = new THREE.InstancedMesh(shape, material, count);
        mesh.setColorAt(0, colour);
        mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
        mesh.instanceColor!.setUsage(THREE.DynamicDrawUsage);
        mesh.frustumCulled = false;
        mesh.castShadow = options.cast ?? true;
        mesh.receiveShadow = true;
        if (options.shadow) mesh.customDepthMaterial = options.shadow;
        mesh.count = 0;
        this.group.add(mesh);
        return mesh;
      });
      this.shapes.set(key, meshes);
    }

    this.levels = items.map(({ key, matrix, radius, colour: [r, g, b] }, i) => {
      matrix.toArray(this.matrices, 16 * i);
      this.spheres.set([matrix.elements[12], matrix.elements[13], matrix.elements[14], radius], 4 * i);
      colour
        .setRGB(r, g, b, THREE.SRGBColorSpace)
        .multiplyScalar(0.9 + 0.2 * hash(i))
        .toArray(this.colours, 3 * i);
      return this.shapes.get(key)!;
    });
  }

  /** Chooses what to draw: detail by size on screen, nothing beyond the render distance, and only what is seen or casts a shadow in view. */
  fill({ eye, planes, focus, span, distance, detail, hidden }: Sight) {
    if (!this.group.visible) return;
    const { spheres, matrices, colours, levels } = this;
    for (const meshes of this.shapes.values()) for (const mesh of meshes) mesh.count = 0;

    for (let i = 0; i < levels.length; i++) {
      const x = spheres[4 * i];
      const y = spheres[4 * i + 1];
      const z = spheres[4 * i + 2];
      const radius = spheres[4 * i + 3];
      const away = Math.hypot(x - eye.x, y - eye.y, z - eye.z);
      const size = (radius / Math.max(1, away - radius)) * detail;
      if (away - radius > distance || size < TINY) continue;
      if (hidden.some((door) => Math.abs(door.x - x) + Math.abs(door.y - y) + Math.abs(door.z - z) < 0.5)) continue;
      const shadowed = Math.abs(x - focus.x) <= span + radius && Math.abs(z - focus.z) <= span + radius;
      const margin = radius + 3 + away * 0.06;
      if (!shadowed && planes.some((p) => p[0] * x + p[1] * y + p[2] * z + p[3] < -margin)) continue;

      const meshes = levels[i];
      const level = size > this.near ? 0 : size > this.middle ? 1 : 2;
      const mesh = meshes[Math.min(level, meshes.length - 1)];
      const at = mesh.count++;
      const matrix = mesh.instanceMatrix.array;
      const colour = mesh.instanceColor!.array;
      for (let k = 0; k < 16; k++) matrix[16 * at + k] = matrices[16 * i + k];
      for (let k = 0; k < 3; k++) colour[3 * at + k] = colours[3 * i + k];
    }

    for (const meshes of this.shapes.values()) {
      for (const mesh of meshes) {
        mesh.visible = mesh.count > 0;
        if (!mesh.visible) continue;
        for (const [attribute, width] of [
          [mesh.instanceMatrix, 16],
          [mesh.instanceColor!, 3],
        ] as const) {
          attribute.clearUpdateRanges();
          attribute.addUpdateRange(0, mesh.count * width);
          attribute.needsUpdate = true;
        }
      }
    }
  }
}
