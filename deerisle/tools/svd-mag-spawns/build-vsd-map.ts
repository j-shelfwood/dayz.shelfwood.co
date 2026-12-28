#!/usr/bin/env bun
// Writes src/maps/data/svd-mag-spawns.json: where Mag_SVD_10Rnd can spawn on Deer Isle.
// Matching rule: mapgroupproto groups with usage Military whose containers carry category
// "weapons", placed (mapgrouppos) inside an areaflags.map Tier5-9 cell.
// Usage: bun deerisle/tools/svd-mag-spawns/build-vsd-map.ts [missionDir] [out.json]
import { parseArgs } from "node:util";
import { dirname, join } from "node:path";
import { MISSION } from "../workdirs.ts";

const here = dirname(Bun.main);
const { positionals } = parseArgs({ allowPositionals: true, args: Bun.argv.slice(2) });
const dir = positionals[0] ?? MISSION;
const outPath = positionals[1] ?? join(here, "../../../src/maps/data/svd-mag-spawns.json");

const MAP = 16384,
  CELLS = 4096,
  CELL_M = 4,
  TIERS = [5, 6, 7, 8, 9];
const TILE_URL = "https://maps.izurvive.com/maps/DeerIsle-Sat/4.9.0/tiles/{z}/{x}/{y}.webp";

// areaflags.map: 24-byte header (u32 width, u32 height, ...), then two u16 planes of
// width*height cells; the second plane holds one bit per tier, rows run south to north.
const af = new Uint8Array(await Bun.file(join(dir, "areaflags.map")).arrayBuffer());
const dv = new DataView(af.buffer);
if (dv.getUint32(0, true) !== CELLS || dv.getUint32(4, true) !== CELLS) throw new Error("unexpected areaflags size");
const tierPlane = 24 + CELLS * CELLS * 2;
const rawAt = (col: number, row: number) => dv.getUint16(tierPlane + (row * CELLS + col) * 2, true);
const tierOf = (v: number) => (v ? 32 - Math.clz32(v) : 0);
const tierAt = (x: number, z: number) => {
  const c = Math.floor(x / CELL_M),
    r = Math.floor(z / CELL_M);
  return c < 0 || c >= CELLS || r < 0 || r >= CELLS ? -1 : tierOf(rawAt(c, r));
};

// Tier raster for the overlay: highest tier bit per cell, Tier5-9 only, RLE (value byte + LEB128 run).
const runs: number[] = [];
const tierCells = new Map<number, number>();
let multiBit = 0,
  prev = -1,
  len = 0;
const flush = () => {
  if (len === 0) return;
  runs.push(prev);
  let n = len;
  while (n >= 0x80) {
    runs.push((n & 0x7f) | 0x80);
    n >>>= 7;
  }
  runs.push(n);
};
for (let r = 0; r < CELLS; r++)
  for (let c = 0; c < CELLS; c++) {
    const v = rawAt(c, r);
    if (v & (v - 1)) multiBit++;
    const t = tierOf(v),
      keep = TIERS.includes(t) ? t : 0;
    if (keep) tierCells.set(keep, (tierCells.get(keep) ?? 0) + 1);
    if (keep === prev) len++;
    else {
      flush();
      prev = keep;
      len = 1;
    }
  }
flush();
const tierRle = Buffer.from(Uint8Array.from(runs)).toString("base64");

// Loot groups.
type Group = { name: string; usages: string[]; pts: number; conts: string[] };
const groups = new Map<string, Group>();
{
  let cur: Group | null = null,
    inC = false,
    cCat: string[] = [],
    cPts = 0,
    cName = "";
  for (const l of (await Bun.file(join(dir, "mapgroupproto.xml")).text()).split("\n")) {
    let m: RegExpMatchArray | null;
    if ((m = l.match(/<group name="([^"]+)"/))) {
      cur = { name: m[1], usages: [], pts: 0, conts: [] };
      groups.set(m[1].toLowerCase(), cur);
    } else if (cur && !inC && (m = l.match(/<usage name="([^"]+)"/))) cur.usages.push(m[1]);
    else if ((m = l.match(/<container name="([^"]+)"/))) {
      inC = true;
      cCat = [];
      cPts = 0;
      cName = m[1];
    } else if (inC && (m = l.match(/<category name="([^"]+)"/))) cCat.push(m[1]);
    else if (inC && l.includes("<point ")) cPts++;
    else if (l.includes("</container>")) {
      inC = false;
      if (cur && cCat.includes("weapons")) {
        cur.pts += cPts;
        cur.conts.push(`${cName}:${cPts}`);
      }
    } else if (l.includes("</group>")) cur = null;
  }
}

const pos = await Bun.file(join(dir, "mapgrouppos.xml")).text();
const buildings: [string, number, number, number, number, number][] = []; // class, x, z, y, pts, tier
const landmarks: Record<string, [number, number, number][]> = {};
const LANDMARK = /^(Land_Prison_Main|Land_jmc_ruinecolumn_loot_center)$/;
for (const m of pos.matchAll(/<group name="([^"]+)" pos="([-\d.]+) ([-\d.]+) ([-\d.]+)"/g)) {
  const [x, y, z] = [+m[2], +m[3], +m[4]];
  if (LANDMARK.test(m[1])) (landmarks[m[1]] ??= []).push([Math.round(x), Math.round(z), tierAt(x, z)]);
  const g = groups.get(m[1].toLowerCase());
  if (!g || !g.usages.includes("Military") || g.pts === 0) continue;
  const t = tierAt(x, z);
  if (TIERS.includes(t)) buildings.push([g.name, +x.toFixed(1), +z.toFixed(1), +y.toFixed(1), g.pts, t]);
}

// Heli crashes.
const ev = await Bun.file(join(dir, "cfgeventspawns.xml")).text();
const s = ev.indexOf('<event name="StaticHeliCrash">'),
  e = ev.indexOf("</event>", s);
if (s < 0) throw new Error("StaticHeliCrash event not found");
const heli = [...ev.slice(s, e).matchAll(/x="([-\d.]+)" z="([-\d.]+)"/g)].map((m) => [
  +(+m[1]).toFixed(1),
  +(+m[2]).toFixed(1),
  tierAt(+m[1], +m[2]),
]);

// JMC soldier / winter / temple infected zones.
const zt = await Bun.file(join(dir, "env/zombie_territories.xml")).text();
const zones = [
  ...zt.matchAll(
    /<zone name="(InfectedArmyHardJMC|InfectedArmyHardJMCWinter|InfectedTemple)"[^>]*?dmin="(\d+)" dmax="(\d+)" x="([-\d.]+)" z="([-\d.]+)" r="([\d.]+)"/g,
  ),
].map((m) => [m[1], +m[4], +m[5], +m[6], +m[2], +m[3]]);

// Heat: matching points per 500 m cell.
const HEAT = 500,
  hn = Math.ceil(MAP / HEAT),
  heat = new Map<string, number>();
for (const b of buildings) {
  const k = `${Math.floor(b[1] / HEAT)},${Math.floor(b[2] / HEAT)}`;
  heat.set(k, (heat.get(k) ?? 0) + b[4]);
}
const heatCells = [...heat].map(([k, v]) => [...k.split(",").map(Number), v]);

// Item facts, read from the mission rather than typed in.
const types = await Bun.file(join(dir, "db/types.xml")).text();
const tm = types.match(/<type name="Mag_SVD_10Rnd">([\s\S]*?)<\/type>/);
if (!tm) throw new Error("Mag_SVD_10Rnd not in types.xml");
const num = (tag: string) => +(tm[1].match(new RegExp(`<${tag}>(\\d+)</${tag}>`))?.[1] ?? NaN);
const spawnable = await Bun.file(join(dir, "cfgspawnabletypes.xml")).text();
const svdAtt = spawnable.match(/<type name="SVD">[\s\S]*?<attachments chance="([\d.]+)">\s*<item name="Mag_SVD_10Rnd"/);
const commit = (await Bun.$`git -C ${dir} log -1 --format=%h%x20%s`.text()).trim();

const data = {
  tileUrl: TILE_URL,
  mapSize: MAP,
  cells: CELLS,
  tiers: TIERS,
  tierRle,
  commit,
  item: {
    nominal: num("nominal"),
    min: num("min"),
    quantmin: num("quantmin"),
    quantmax: num("quantmax"),
    lifetime: num("lifetime"),
    restock: num("restock"),
    tiers: [...tm[1].matchAll(/<value name="Tier(\d)"/g)].map((m) => +m[1]).sort(),
    usages: [...tm[1].matchAll(/<usage name="([^"]+)"/g)].map((m) => m[1]),
    svdAttachChance: svdAtt ? +svdAtt[1] : null,
  },
  buildings,
  heli,
  zones,
  heat: heatCells,
  heatSize: HEAT,
  landmarks,
};

await Bun.write(outPath, JSON.stringify(data) + "\n");

const tierPts = new Map<number, number>();
for (const b of buildings) tierPts.set(b[5], (tierPts.get(b[5]) ?? 0) + b[4]);
console.log(
  JSON.stringify(
    {
      out: outPath,
      commit,
      tierCells: Object.fromEntries(tierCells),
      multiBitCells: multiBit,
      rleBytes: runs.length,
      buildings: buildings.length,
      buildingClasses: new Set(buildings.map((b) => b[0])).size,
      points: buildings.reduce((a, b) => a + b[4], 0),
      pointsByTier: Object.fromEntries(tierPts),
      heli: heli.length,
      heliInT59: heli.filter((h) => TIERS.includes(h[2])).length,
      zones: Object.fromEntries(
        ["InfectedArmyHardJMC", "InfectedArmyHardJMCWinter", "InfectedTemple"].map((n) => [n, zones.filter((z) => z[0] === n).length]),
      ),
      heatCells: heatCells.length,
      heatGrid: hn,
      item: data.item,
      landmarks,
    },
    null,
    1,
  ),
);
