/** Decodes the packed models of one scene into geometries, each level once. */
import * as THREE from "three";
import type { SceneFiles } from "./scene-files";

/** Linear light per sRGB byte. */
const LINEAR = Array.from({ length: 256 }, (_, i) => new THREE.Color().setRGB(i / 255, 0, 0, THREE.SRGBColorSpace).r);
/** Averaged texture colours read a little dark. */
const BRIGHTEN = 1.15;

export class Shapes {
  private readonly made = new Map<string, THREE.BufferGeometry>();
  constructor(private readonly files: SceneFiles) {}

  /** A level of a model; while the fine pack has not arrived, the next coarser one stands in. */
  get(model: number, level: number): THREE.BufferGeometry {
    const { lv, sc } = this.files.models[model];
    const at = lv[level];
    const pack = at.fine ? this.files.fine : this.files.coarse;
    if (!pack) return this.get(model, level + 1);
    const key = `${model}/${level}`;
    const known = this.made.get(key);
    if (known) return known;

    const position = Float32Array.from(new Int16Array(pack, at.p, at.nv * 3), (v) => (v / 32767) * sc);
    const normal = Float32Array.from(new Int8Array(pack, at.n, at.nv * 3), (v) => v / 126);
    const color = Float32Array.from(new Uint8Array(pack, at.c, at.nv * 4), (v, i) =>
      i % 4 === 3 ? v / 255 : LINEAR[Math.min(255, Math.round(v * BRIGHTEN))],
    );
    const shape = new THREE.BufferGeometry();
    shape.setAttribute("position", new THREE.BufferAttribute(position, 3));
    shape.setAttribute("normal", new THREE.BufferAttribute(normal, 3));
    shape.setAttribute("color", new THREE.BufferAttribute(color, 4));
    shape.setIndex(new THREE.BufferAttribute(new Uint16Array(pack, at.i, at.ni), 1));
    this.made.set(key, shape);
    return shape;
  }
}
