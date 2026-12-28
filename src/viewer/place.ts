/**
 * One scene, built: ground, objects, plants, water and light. World axes are x east, y up, z south (the data is
 * mirrored when it is packed), with the origin in the south-west corner of the scene's box.
 */
import * as THREE from "three";
import type { Spot } from "../data/quest";
import { Batch, sidePlanes, type Item, type Sight } from "./batch";
import { plantShadow, solidShadow } from "./materials/shadows";
import { surface } from "./materials/surface";
import { water } from "./materials/water";
import { hash } from "./numbers";
import { isPlant, plantColour, plantShapes, plantSize } from "./plants";
import type { Island, PlantKind, SceneFiles } from "./scene-files";
import { Shapes } from "./shapes";
import { SUN, sky } from "./sky";
import { farGround, nearGround } from "./terrain";

/** Scenes that play mostly below the ground get a softer, greyer light. */
const UNDERGROUND = new Set(["temple", "kmuc", "crypt"]);
/** Water level where it is not the sea's; the temple's halls lie below sea level and are dry. */
const WATER_LEVEL: Record<string, number> = { temple: -1e4, lake: 206.7 };
/** The lake bed near the crates is sand up to here; elsewhere the beach ends at 1.5 m. */
const LAKE_SAND = 207.4;
const BEACH = 1.5;
const SEA_OPACITY: Record<string, number> = { temple: 0.8, kmuc: 0.55, crypt: 0.55 };
const SOLID: THREE.MeshStandardMaterialParameters = { vertexColors: true, side: THREE.DoubleSide, alphaToCoverage: true };
const UP = new THREE.Vector3(0, 1, 0);

type SolidItem = Item<number> & { cold: boolean };
type Objects = Record<"rock" | "road" | "solid" | "water", SolidItem[]> & { plants: Item<PlantKind>[] };

export class Place {
  readonly scene = new THREE.Scene();
  readonly id: string;
  readonly waterLevel: number;
  private readonly sun = new THREE.DirectionalLight(0xffe6bd, 3.4);
  private readonly shapes: Shapes;
  private readonly batches: Batch<number>[] = [];
  private readonly plants?: Batch<PlantKind>;

  constructor(
    readonly files: SceneFiles,
    island: Island,
    shadowSize: number,
  ) {
    this.id = files.id;
    this.shapes = new Shapes(files);
    this.waterLevel = WATER_LEVEL[files.id] ?? 0;
    this.scene.fog = new THREE.Fog(0xb9c9c8, 10, 1000);
    this.scene.add(sky);
    this.addLight(shadowSize);

    const objects = this.readObjects();
    this.addSolids(objects);
    if (objects.plants.length) {
      const material = surface({ vertexColors: true, side: THREE.DoubleSide }, { plant: true, grain: 0.5 });
      this.plants = new Batch(objects.plants, material, (kind) => plantShapes[kind], { near: 0.3, middle: 0.06, shadow: plantShadow() });
      this.scene.add(this.plants.group);
    }
    this.addRoadsAndWater(objects);
    this.addGround(island);
  }

  /** Position in the scene of a world position. */
  locate = ([x, y, z]: Spot | number[]) => new THREE.Vector3(x - this.files.box[0], y, -(z - this.files.box[2]));
  /** World x and z of a position in the scene, as the map shows them. */
  mapPosition = (p: THREE.Vector3) => [p.x + this.files.box[0], this.files.box[2] - p.z];

  private addLight(shadowSize: number) {
    const { sun, scene } = this;
    scene.add(
      UNDERGROUND.has(this.id) ? new THREE.HemisphereLight(0xdcdfda, 0x938d80, 2.7) : new THREE.HemisphereLight(0xcfe2f2, 0x8a7c62, 2.7),
    );
    sun.castShadow = true;
    sun.shadow.autoUpdate = false;
    sun.shadow.mapSize.set(shadowSize, shadowSize);
    sun.shadow.bias = -0.0004;
    sun.shadow.normalBias = 0.12;
    scene.add(sun, sun.target);
  }

  /** Sorts every placed object by how it is drawn. */
  private readObjects(): Objects {
    const objects: Objects = { rock: [], road: [], solid: [], water: [], plants: [] };
    for (const { m, n, o } of this.files.inst) {
      const model = this.files.models[m];
      const records = new Float32Array(this.files.coarse, o, n * 12);
      for (let i = 0; i < n; i++) {
        const [x, y, z, ax, ay, az, ux, uy, uz, fx, fy, fz] = records.subarray(i * 12, i * 12 + 12);
        const scale = Math.hypot(ax, ay, az);
        if (isPlant(model.k)) {
          const { height, width } = plantSize(model, scale);
          const matrix = new THREE.Matrix4().compose(
            new THREE.Vector3(x, y + model.h[0] * scale, z),
            new THREE.Quaternion().setFromAxisAngle(UP, hash(x) * 6.28),
            new THREE.Vector3(width, height, width),
          );
          objects.plants.push({ key: model.k, matrix, radius: height * 0.6, colour: plantColour(model.k, x + z) });
        } else {
          const matrix = new THREE.Matrix4().set(ax, ux, fx, x, ay, uy, fy, y, az, uz, fz, z, 0, 0, 0, 1);
          objects[model.k].push({ key: m, cold: Boolean(model.cold), matrix, radius: model.r * scale, colour: [1, 1, 1] });
        }
      }
    }
    return objects;
  }

  private add(items: Item<number>[], material: THREE.Material, options: { shadow?: THREE.Material; cast?: boolean }) {
    if (!items.length) return;
    const batch = new Batch(items, material, (m) => this.files.models[m].lv.map((_, level) => this.shapes.get(m, level)), options);
    this.batches.push(batch);
    this.scene.add(batch.group);
  }

  /** Rock and buildings; what stands in the cold grows no moss. */
  private addSolids({ rock, solid }: Objects) {
    const shadow = solidShadow();
    const temple = this.id === "temple";
    const warm = (items: SolidItem[]) => items.filter((e) => !e.cold);
    const cold = (items: SolidItem[]) => items.filter((e) => e.cold);
    this.add(warm(rock), surface(SOLID, { cap: true, grain: 0.55, moss: temple || this.id === "lake" ? 0.85 : 0 }), { shadow });
    this.add(cold(rock), surface(SOLID, { cap: true, grain: 0.55 }), { shadow });
    this.add(warm(solid), surface(SOLID, { seeThrough: true, grain: 0.3, moss: temple ? 0.45 : 0 }), { shadow });
    this.add(cold(solid), surface(SOLID, { seeThrough: true, grain: 0.3 }), { shadow });
  }

  private addRoadsAndWater({ road, water: ponds }: Objects) {
    const onTop = { polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -60 };
    this.add(road, surface({ ...SOLID, ...onTop }, { grain: 0.3 }), { cast: false });
    this.add(ponds, this.id === "lake" ? water(0.5, 0.6) : water(0.62), { cast: false });
  }

  private addGround(island: Island) {
    const { terr, coarse, box, spots } = this.files;
    const [x0, x1, z0, z1] = box;
    const crates = spots.map(this.locate);
    const shore = (x: number, z: number) =>
      this.id === "lake" && crates.some((c) => Math.hypot(c.x - x, c.z - z) < 160) ? LAKE_SAND : BEACH;
    const near = {
      width: terr.w,
      height: terr.h,
      heights: new Int16Array(coarse, terr.o, terr.w * terr.h),
      colours: new Uint8Array(coarse, terr.c, terr.w * terr.h * 3),
      cell: 4,
      x: 0,
      z: 0,
    };
    const far = { width: island.n, height: island.n, heights: island.heights, colours: island.colours, cell: 32, x: -x0, z: -z0 };
    const sea = new THREE.Mesh(new THREE.PlaneGeometry(40000, 40000), water(SEA_OPACITY[this.id] ?? 0.3));
    sea.rotation.x = -Math.PI / 2;
    sea.position.set((x1 - x0) / 2, 0, -(z1 - z0) / 2);
    this.scene.add(nearGround(near, shore), farGround(far, shore, [x1 - x0, z1 - z0]), sea);
  }

  /** Swaps in the near detail level of every model once its pack has arrived. */
  refine(fine: ArrayBuffer) {
    this.files.fine = fine;
    for (const batch of this.batches) {
      for (const [m, meshes] of batch.shapes) if (this.files.models[m].lv[0].fine) meshes[0].geometry = this.shapes.get(m, 0);
    }
  }

  showPlants(visible: boolean) {
    if (this.plants) this.plants.group.visible = visible;
  }

  resizeShadows(size: number) {
    const { shadow } = this.sun;
    shadow.mapSize.set(size, size);
    shadow.map?.dispose();
    shadow.map = null;
  }

  /** Centres the shadow map on the focus, in steps of eight texels so that shadow edges do not crawl. */
  aimSun(focus: THREE.Vector3, span: number) {
    const { sun } = this;
    const step = ((2 * span) / sun.shadow.mapSize.x) * 8;
    sun.target.position.copy(focus).divideScalar(step).round().multiplyScalar(step);
    sun.position.copy(sun.target.position).addScaledVector(SUN, 600);
    const lens = sun.shadow.camera;
    if (lens.right === span) return;
    lens.left = lens.bottom = -span;
    lens.right = lens.top = span;
    lens.near = 10;
    lens.far = 1100;
    lens.updateProjectionMatrix();
  }
  refreshShadows() {
    this.sun.shadow.needsUpdate = true;
  }

  /** Chooses which objects are drawn, and how detailed. */
  fill(camera: THREE.Camera, sight: Omit<Sight, "eye" | "planes">) {
    const seen: Sight = { ...sight, eye: camera.position, planes: sidePlanes(camera) };
    for (const batch of this.batches) batch.fill(seen);
    this.plants?.fill(seen);
  }

  dispose() {
    this.scene.traverse((o) => {
      if (o === sky) return;
      if (o instanceof THREE.InstancedMesh || o instanceof THREE.Light) o.dispose();
      if (o instanceof THREE.Mesh) {
        o.geometry.dispose();
        o.material.dispose();
        o.customDepthMaterial?.dispose();
      }
    });
  }
}
