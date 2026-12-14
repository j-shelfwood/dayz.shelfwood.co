#!/usr/bin/env bun
// Builds beacon-loot.html: Leaflet map over iZurvive DeerIsle-Sat tiles of
//  - the 68 underwater crate spots the Underwater Beacon Tracker points at (DivingLootConfig.c defaults),
//  - the 21 static air compressors (deerisle.c),
//  - buildings where the tracker item itself (jmc_GPSReceiver) can spawn (types.xml usage+tier, areaflags.map).
// Usage: bun build-beacon-map.ts   (paths below are this machine's datamine copies)
const MOD = `${process.env.HOME}/Projects/dayz/deerisle-weapons/unpacked/1750506510/addons`;
const MISSION = `${process.env.HOME}/Projects/dayz/deerisle-mission/Deerisle-6.0-Experimental/empty.deerisle`;
const TILE_URL = "https://maps.izurvive.com/maps/DeerIsle-Sat/4.9.0/tiles/{z}/{x}/{y}.webp";
const MAP = 16384;

const lootSrc = await Bun.file(`${MOD}/DeerIsle_FinderOuter.pbo/scripts/4_world/DivingLootConfig.c`).text();
const crates = [...lootSrc.matchAll(/^\s*g_DivingLootConfig\.containerSpawnLocations\.Insert\("([-\d.]+) ([-\d.]+) ([-\d.]+)"\)/gm)]
  .map((m) => [Math.round(+m[1]), Math.round(+m[3]), Math.round(+m[2])]);
const maxContainers = +(lootSrc.match(/maxContainers = (\d+)/)?.[1] ?? 0);

const eg = await Bun.file(`${MOD}/JMC_EG.pbo/Scripts/4_World/Deerisle/deerisle.c`).text();
const compressors = [...eg.matchAll(/^\s*SpawnObject\("ADM_Compressor_Static", "([-\d.]+) [-\d.]+ ([-\d.]+)"/gm)].map((m) => [Math.round(+m[1]), Math.round(+m[2])]);

const cfg = await Bun.file(`${MOD}/world.pbo/config.cpp`).text();
const labels: [string, number, number][] = [];
for (const m of cfg.matchAll(/class (\w+)\s*\{((?:[^{}]|\{[^{}]*\})*?)\}/gs)) {
  const name = m[2].match(/name\s*=\s*"([^"]*)"/)?.[1]; const p = m[2].match(/position\[\]\s*=\s*\{\s*([\d.]+)\s*,\s*([\d.]+)/);
  const type = m[2].match(/type\s*=\s*"([^"]*)"/)?.[1] ?? "";
  if (name && p && /NameCity|NameVillage|Strongpoint/.test(type)) labels.push([name, Math.round(+p[1]), Math.round(+p[2])]);
}

// Item spawn buildings: group usage in item usage, cell tier in item tiers, container accepts item category.
const ITEMS: [string, string, string][] = [
  ["ADM_Divingsuit", "Diving suit", "#ab47bc"], ["ADM_Divinghelmet", "Diving helmet", "#ffffff"],
  ["ADM_Divingtank", "Diving tank", "#26c6da"], ["jmc_GPSReceiver", "Beacon tracker", "#c62828"],
  ["ADM_Compressor", "Portable compressor", "#9ccc65"], ["ADM_Flippers", "Flippers", "#ffee58"], ["ADM_Snorkel", "Snorkel", "#bdbdbd"],
];
const types = await Bun.file(`${MISSION}/db/types.xml`).text();
const flags = Buffer.from(await Bun.file(`${MISSION}/areaflags.map`).arrayBuffer());
const W = flags.readUInt32LE(0), S = flags.readUInt32LE(8) / W, L = W * W * 2;
const tierAt = (x: number, z: number) => { const cx = Math.floor(x / S), cz = Math.floor(z / S); return cx < 0 || cz < 0 || cx >= W || cz >= W ? 0 : flags.readUInt16LE(24 + L + (cz * W + cx) * 2); };
const proto = await Bun.file(`${MISSION}/mapgroupproto.xml`).text();
const groups = new Map<string, { use: string[]; cont: { cats: string[]; pts: number }[] }>();
for (const m of proto.matchAll(/<group name="([^"]+)"[^>]*>([\s\S]*?)<\/group>/g)) {
  groups.set(m[1], {
    use: [...m[2].matchAll(/<usage name="([^"]+)"/g)].map((a) => a[1]),
    cont: [...m[2].matchAll(/<container[^>]*>([\s\S]*?)<\/container>/g)].map((c) => ({ cats: [...c[1].matchAll(/<category name="([^"]+)"/g)].map((a) => a[1]), pts: [...c[1].matchAll(/<point /g)].length })),
  });
}
const placed = [...(await Bun.file(`${MISSION}/mapgrouppos.xml`).text()).matchAll(/<group name="([^"]+)" pos="([-\d.]+) [-\d.]+ ([-\d.]+)"/g)].map((m) => ({ g: m[1], x: +m[2], z: +m[3] }));
const items = ITEMS.map(([cls, label, color]) => {
  const b = types.match(new RegExp(`<type name="${cls}">([\\s\\S]*?)</type>`))![1];
  const use = [...b.matchAll(/<usage name="([^"]+)"/g)].map((a) => a[1]);
  const tierNums = [...b.matchAll(/<value name="Tier(\d)"/g)].map((a) => +a[1]);
  const tiers = tierNums.reduce((m, t) => m | (1 << (t - 1)), 0);
  const cat = b.match(/<category name="([^"]+)"/)![1], nominal = +b.match(/<nominal>(\d+)/)![1];
  const bld: [number, number, string, number][] = [];
  for (const p of placed) {
    const g = groups.get(p.g); if (!g || !g.use.some((u) => use.includes(u)) || !(tierAt(p.x, p.z) & tiers)) continue;
    const pts = g.cont.filter((c) => c.cats.length === 0 || c.cats.includes(cat)).reduce((s, c) => s + c.pts, 0);
    if (pts) bld.push([Math.round(p.x), Math.round(p.z), p.g.replace(/^Land_/, ""), pts]);
  }
  return { cls, label, color, nominal, use, tiers: tierNums, bld };
});

const data = { tileUrl: TILE_URL, mapSize: MAP, crates, maxContainers, compressors, labels, items };
const html = (await Bun.file(new URL("./beacon-map.template.html", import.meta.url).pathname).text()).replace("/*__DATA__*/null", JSON.stringify(data));
await Bun.write(new URL("../../maps/diving-beacon-loot.html", import.meta.url).pathname, html);
console.log(JSON.stringify({ crates: crates.length, maxContainers, compressors: compressors.length, items: Object.fromEntries(items.map((i) => [i.cls, i.bld.length])), labels: labels.length, bytes: html.length }));
