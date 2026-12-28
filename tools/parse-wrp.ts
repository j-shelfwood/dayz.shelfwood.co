#!/usr/bin/env bun
/**
 * Writes every object of a terrain (.wrp, OPRW v32) as a line: id, model, position, rotation axes, heading.
 *
 * The file has a model table (u32 count, then that many model paths as C strings) and, further on, object records of
 * 64 bytes: u32 2, u32 0, u32 id, u32 model, float[9] axes, float[3] x, height, z. Where they start differs per build
 * of a terrain, so the table is the first list whose count fits, and the records are found by their shape.
 *
 * Columns: ax az and dx dz are the x and z parts of the aside and forward axes (scale included), ux uz those of the up
 * axis, ay uy dy the y parts of all three (an object tipped on its side has a vertical forward axis). yaw is the
 * heading in degrees, clockwise from north.
 *
 * usage: bun tools/parse-wrp.ts <terrain.wrp> <map size in metres> <out.tsv>
 */
const RECORD = 64;
/** Offsets of ax az dx dz ux uz ay uy dy in the axes of a record. */
const AXES = [0, 8, 24, 32, 12, 20, 4, 16, 28];

const [wrp, size, out] = Bun.argv.slice(2);
if (!out) throw new Error("usage: bun tools/parse-wrp.ts <terrain.wrp> <map size in metres> <out.tsv>");
const bytes = new Uint8Array(await Bun.file(wrp).arrayBuffer());
const view = new DataView(bytes.buffer);
const u32 = (at: number) => view.getUint32(at, true);
const f32 = (at: number) => view.getFloat32(at, true);

const latin = new TextDecoder("latin1");
/** Reads a list of model paths with its count in front; null when something else stands there. */
function readModels(at: number): { models: string[]; end: number } | null {
  const count = u32(at);
  if (count < 100 || count > 100_000) return null;
  const models: string[] = [];
  let end = at + 4;
  while (models.length < count) {
    const zero = bytes.indexOf(0, end);
    if (zero < 0 || zero - end > 260) return null;
    const path = latin.decode(bytes.subarray(end, zero));
    if (path && !path.toLowerCase().endsWith(".p3d")) return null;
    models.push(path);
    end = zero + 1;
  }
  return { models, end };
}
function findModels() {
  const file = Buffer.from(bytes.buffer);
  for (let hit = file.indexOf(".p3d\0"); hit >= 0; hit = file.indexOf(".p3d\0", hit + 1)) {
    const table = readModels(bytes.lastIndexOf(0, hit) - 3);
    if (table) return table;
  }
  throw new Error(`no model table in ${wrp}`);
}
const { models, end } = findModels();

/** Whether a record starts here: known head, three axes of about equal length, a position on the map. */
function isRecord(at: number): boolean {
  if (u32(at) !== 2 || u32(at + 4) !== 0 || u32(at + 12) >= models.length) return false;
  const [aside, up, forward] = [16, 28, 40].map((o) => f32(at + o) ** 2 + f32(at + o + 4) ** 2 + f32(at + o + 8) ** 2);
  if (!(aside > 0.0025 && aside < 400)) return false;
  if (Math.abs(aside - up) > 0.05 * aside || Math.abs(up - forward) > 0.05 * aside) return false;
  const onMap = (v: number) => v > -100 && v < Number(size) + 116;
  return onMap(f32(at + 52)) && onMap(f32(at + 60));
}

const lines = ["id\tmodel\tx\ty\tz\tax\taz\tdx\tdz\tux\tuz\tay\tuy\tdy\tyaw"];
let skipped = 0;
for (let at = end; at < bytes.length - RECORD;) {
  if (!isRecord(at)) {
    at++;
    skipped++;
    continue;
  }
  const axes = at + 16;
  const position = [52, 56, 60].map((o) => f32(at + o).toFixed(2));
  const yaw = (Math.atan2(f32(axes + 24), f32(axes + 32)) * 180) / Math.PI;
  lines.push([u32(at + 8), models[u32(at + 12)], ...position, ...AXES.map((o) => f32(axes + o).toFixed(4)), yaw.toFixed(1)].join("\t"));
  at += RECORD;
}
await Bun.write(out, `${lines.join("\n")}\n`);
console.error(`${models.length} models, ${lines.length - 1} objects, ${skipped} bytes skipped`);
