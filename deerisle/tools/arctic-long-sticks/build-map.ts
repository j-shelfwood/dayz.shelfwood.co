#!/usr/bin/env bun
// Builds longsticks-arctic.html: Leaflet map of every plant whose config primaryOutput is
// LongWoodenStick in the Deer Isle north-east arctic, over iZurvive satellite tiles.
// Inputs (cwd): longsticks.tsv, arctic-mask.json (from tools/arctic.ts). Usage: bun tools/build-map.ts
const MAP = 16384, BOX = { x0: 8000, z0: 11000 };
const TILE_URL = "https://maps.izurvive.com/maps/DeerIsle-Sat/4.9.0/tiles/{z}/{x}/{y}.webp";
const mask = await Bun.file("arctic-mask.json").json();
const inMask = (x: number, z: number) => { const cx = Math.floor(x / mask.cell), cz = Math.floor(z / mask.cell); return cx >= 0 && cx < mask.n && cz >= 0 && cz < mask.n && mask.mask[cz * mask.n + cx] === 1; };
const classes: string[] = []; const ci = new Map<string, number>();
const pts: number[][] = []; // x, z, classIdx, drops, inArctic
for (const l of (await Bun.file("longsticks.tsv").text()).trim().split("\n").slice(1)) {
  const [c, drops, xs, zs] = l.split("\t"); const x = +xs, z = +zs;
  if (x < BOX.x0 || z < BOX.z0) continue;
  if (!ci.has(c)) { ci.set(c, classes.length); classes.push(c); }
  pts.push([Math.round(x), Math.round(z), ci.get(c)!, +drops, inMask(x, z) ? 1 : 0]);
}
const maskCells: number[][] = [];
for (let i = 0; i < mask.mask.length; i++) if (mask.mask[i]) maskCells.push([i % mask.n, Math.floor(i / mask.n)]);
const data = { tileUrl: TILE_URL, mapSize: MAP, classes, pts, maskCells, cell: mask.cell };
const html = (await Bun.file(new URL("./map.template.html", import.meta.url).pathname).text()).replace("/*__DATA__*/null", JSON.stringify(data));
await Bun.write(new URL("../../maps/arctic-long-sticks.html", import.meta.url).pathname, html);
console.log(JSON.stringify({ points: pts.length, inArctic: pts.filter((p) => p[4]).length, classes: classes.length, bytes: html.length }));
