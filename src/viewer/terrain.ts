/** The ground as a mesh over a height grid, coloured from the satellite image. */
import * as THREE from "three";
import { solidShadow } from "./materials/shadows";
import { surface } from "./materials/surface";

type Grid = {
  width: number;
  height: number;
  /** Fortieths of a metre. */
  heights: Int16Array;
  colours: Uint8Array;
  /** Metres between grid points, and where the grid starts. */
  cell: number;
  x: number;
  z: number;
};

const SAND = new THREE.Color(0.2, 0.19, 0.13);
/** The satellite image is dark for ground in daylight. */
const BRIGHTEN = 1.7;

/** Shape of the grid; shore gives the height below which ground is sand, hole leaves out a rectangle from the origin. */
function shape(
  { width, height, heights, colours, cell, x: x0, z: z0 }: Grid,
  shore: (x: number, z: number) => number,
  hole?: [number, number],
) {
  const position = new Float32Array(width * height * 3);
  const color = new Float32Array(width * height * 3);
  const index = new Uint32Array((width - 1) * (height - 1) * 6);
  const mixed = new THREE.Color();
  for (let k = 0; k < height; k++) {
    for (let i = 0; i < width; i++) {
      const a = k * width + i;
      const x = x0 + i * cell;
      const y = heights[a] / 40;
      const z = -(z0 + k * cell);
      position.set([x, y, z], 3 * a);
      mixed.setRGB(colours[3 * a] / 255, colours[3 * a + 1] / 255, colours[3 * a + 2] / 255, THREE.SRGBColorSpace).multiplyScalar(BRIGHTEN);
      const sand = shore(x, z);
      if (y < sand) mixed.lerp(SAND, Math.min(1, (sand - y) / 3));
      mixed.toArray(color, 3 * a);
    }
  }
  let used = 0;
  for (let k = 0; k < height - 1; k++) {
    for (let i = 0; i < width - 1; i++) {
      const x = x0 + i * cell;
      const z = z0 + k * cell;
      if (hole && x >= 0 && x + cell <= hole[0] && z >= 0 && z + cell <= hole[1]) continue;
      const a = k * width + i;
      index.set([a, a + 1, a + width, a + 1, a + width + 1, a + width], used);
      used += 6;
    }
  }
  const made = new THREE.BufferGeometry();
  made.setAttribute("position", new THREE.BufferAttribute(position, 3));
  made.setAttribute("color", new THREE.BufferAttribute(color, 3));
  made.setIndex(new THREE.BufferAttribute(index.slice(0, used), 1));
  made.computeVertexNormals();
  return made;
}

/** The ground of the scene itself: the cutaway digs into it and it casts shadows. */
export function nearGround(grid: Grid, shore: (x: number, z: number) => number) {
  const ground = shape(grid, shore);
  // the shadow material reads the vertex alpha, so the ground carries one too
  const rgb = ground.attributes.color.array;
  const rgba = Float32Array.from({ length: (rgb.length / 3) * 4 }, (_, i) => (i % 4 === 3 ? 1 : rgb[(i >> 2) * 3 + (i % 4)]));
  ground.setAttribute("color", new THREE.BufferAttribute(rgba, 4));
  const mesh = new THREE.Mesh(ground, surface({ vertexColors: true, side: THREE.DoubleSide }, { cap: true, grain: 0.45, pit: true }));
  mesh.receiveShadow = true;
  mesh.castShadow = true;
  mesh.customDepthMaterial = solidShadow();
  return mesh;
}

/** The rest of the island, with a hole where the scene lies. */
export function farGround(grid: Grid, shore: (x: number, z: number) => number, hole: [number, number]) {
  const mesh = new THREE.Mesh(shape(grid, shore, hole), surface({ vertexColors: true, side: THREE.DoubleSide }, { grain: 0.45 }));
  mesh.receiveShadow = true;
  return mesh;
}
