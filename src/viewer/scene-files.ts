/**
 * The files in public/scenes, written by tools/build-scenes.ts in deerisle-3d: per scene a header, a coarse pack that
 * draws everything and a fine pack with the near detail. Offsets in a header are byte offsets into the unpacked pack.
 */
import type { Spot } from "../data/quest";

export type PlantKind = "conifer" | "leaf" | "bush" | "reed" | "snow" | "bare";
export type ModelKind = PlantKind | "rock" | "water" | "road" | "solid";

/** One detail level: offsets of positions, normals, colours and indices, with the vertex and index counts. */
export type Level = { p: number; n: number; c: number; i: number; nv: number; ni: number; fine?: 1 };
export type Model = {
  k: ModelKind;
  /** Metres at the end of the quantised position range. */
  sc: number;
  /** Bounding radius, lowest and highest point, and half the width. */
  r: number;
  h: [low: number, high: number];
  w: number;
  /** Stands in the snow or in a cold interior, where no moss grows. */
  cold?: boolean;
  lv: Level[];
};

export type SceneHeader = {
  id: string;
  /** World x from, x to, z from, z to. */
  box: [number, number, number, number];
  /** Crate spots inside the box. */
  spots: Spot[];
  models: Model[];
  /** Placements per model: n records of 12 floats (position, then the aside, up and forward axes). */
  inst: { m: number; n: number; o: number }[];
  /** Ground heights and colours on a 4 m grid. */
  terr: { o: number; c: number; w: number; h: number };
};
export type SceneFiles = SceneHeader & { coarse: ArrayBuffer; fine: ArrayBuffer | null };

/** World x, height, z, then what the move is (Move), eye height, free height, and how many points ahead one can see. */
export type RoutePoint = [x: number, y: number, z: number, move: number, eye: number, room: number, ahead: number];
type Index = { far: { n: number; o: number; c: number }; routes: Record<string, RoutePoint[]> };

/** The coarse ground of the whole island, drawn around every scene. */
export type Island = { n: number; heights: Int16Array; colours: Uint8Array };

async function request(name: string): Promise<Response> {
  const response = await fetch(`/scenes/${name}`);
  if (!response.ok) throw new Error(`${name}: ${response.status}`);
  return response;
}

/** Reads one packed file; progress gets the share that has arrived. */
async function unpack(name: string, progress?: (share: number) => void): Promise<ArrayBuffer> {
  const response = await request(name);
  const all = Number(response.headers.get("content-length"));
  let got = 0;
  const count = new TransformStream<Uint8Array<ArrayBuffer>, Uint8Array<ArrayBuffer>>({
    transform(chunk, out) {
      got += chunk.length;
      if (all) progress?.(got / all);
      out.enqueue(chunk);
    },
  });
  return new Response(response.body!.pipeThrough(count).pipeThrough(new DecompressionStream("gzip"))).arrayBuffer();
}

/** What every scene shares: the computed routes and the ground of the island. */
export async function fetchWorld(): Promise<{ routes: Index["routes"]; island: Island }> {
  const [index, ground] = await Promise.all([request("index.json").then((r) => r.json() as Promise<Index>), unpack("island.bin")]);
  const { n, o, c } = index.far;
  return { routes: index.routes, island: { n, heights: new Int16Array(ground, o, n * n), colours: new Uint8Array(ground, c, n * n * 3) } };
}

/** A scene with its coarse shapes; the near detail (fetchFine) follows once the scene can be seen. */
export async function fetchScene(id: string, progress: (share: number) => void): Promise<SceneFiles> {
  const [header, coarse] = await Promise.all([
    request(`${id}.json`).then((r) => r.json() as Promise<SceneHeader>),
    unpack(`${id}.coarse.bin`, progress),
  ]);
  return { ...header, coarse, fine: null };
}
export const fetchFine = (id: string) => unpack(`${id}.fine.bin`);
