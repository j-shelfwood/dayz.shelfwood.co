#!/usr/bin/env bun
// Arctic mask = 256 m cells holding >= 5 snow/winter/frozen objects, dilated by one cell.
// Prints long-stick plant counts inside the mask by class, and writes arctic-longsticks.tsv.
const C = 256,
  N = 64;
const snow = new Uint32Array(N * N);
for (const l of (await Bun.file("objects.tsv").text()).split("\n").slice(1)) {
  if (!l) continue;
  const [, m, x, , z] = l.split("\t");
  if (!/plants_sakhal|snow|winter|frozen|iceland/i.test(m)) continue;
  const cx = Math.floor(+x / C),
    cz = Math.floor(+z / C);
  if (cx >= 0 && cx < N && cz >= 0 && cz < N) snow[cz * N + cx]++;
}
const core = (cx: number, cz: number) => cx >= 0 && cx < N && cz >= 0 && cz < N && snow[cz * N + cx] >= 5;
const mask = new Uint8Array(N * N);
for (let cz = 0; cz < N; cz++)
  for (let cx = 0; cx < N; cx++)
    for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) if (core(cx + dx, cz + dz)) mask[cz * N + cx] = 1;
// keep only the NE component (drop the small south-west snow patches)
for (let i = 0; i < N * N; i++) if (mask[i] && ((i % N) * C < 8000 || Math.floor(i / N) * C < 11000)) mask[i] = 0;
await Bun.write("arctic-mask.json", JSON.stringify({ cell: C, n: N, mask: [...mask] }));
const rows = (await Bun.file("longsticks.tsv").text()).trim().split("\n");
const out = [rows[0]];
const by = new Map<string, number>();
for (const l of rows.slice(1)) {
  const c = l.split("\t");
  const cx = Math.floor(+c[2] / C),
    cz = Math.floor(+c[3] / C);
  if (cx < 0 || cx >= N || cz < 0 || cz >= N || !mask[cz * N + cx]) continue;
  out.push(l);
  by.set(c[0], (by.get(c[0]) ?? 0) + 1);
}
await Bun.write("arctic-longsticks.tsv", out.join("\n") + "\n");
console.log(
  "mask cells",
  mask.reduce((a, b) => a + b, 0),
  "long-stick plants in arctic",
  out.length - 1,
);
for (const [k, n] of [...by].sort((a, b) => b[1] - a[1])) console.log(n + "\t" + k);
