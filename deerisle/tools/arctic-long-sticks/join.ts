#!/usr/bin/env bun
// Joins objects.tsv to plant-classes.tsv by model basename == class name minus its Bush/Tree prefix.
// Prints per-model counts with output, and writes longsticks.tsv (all LongWoodenStick plants).
const cls = new Map<string, string[]>();
for (const l of (await Bun.file("plant-classes.tsv").text()).trim().split("\n").slice(1)) {
  const c = l.split("\t");
  const m = c[0].match(/^(?:BushHard|BushSoft|TreeHard|TreeSoft)_(.+)$/);
  if (m) cls.set(m[1].toLowerCase(), c);
}
const per = new Map<string, number>();
const out: string[] = ["class\tdrops\tx\tz\talt\tmodel"];
for (const l of (await Bun.file("objects.tsv").text()).split("\n").slice(1)) {
  if (!l) continue;
  const [, model, x, y, z] = l.split("\t");
  const base = model
    .split("\\")
    .pop()!
    .replace(/\.p3d$/, "")
    .toLowerCase();
  const c = cls.get(base);
  if (!c) continue;
  const k = `${c[0]}\t${c[2]}\t${model}`;
  per.set(k, (per.get(k) ?? 0) + 1);
  if (c[2] === "LongWoodenStick") out.push(`${c[0]}\t${c[3]}\t${x}\t${z}\t${y}\t${model}`);
}
await Bun.write("longsticks.tsv", out.join("\n") + "\n");
for (const [k, n] of [...per].sort((a, b) => b[1] - a[1])) if (k.includes("Bush")) console.log(n + "\t" + k);
