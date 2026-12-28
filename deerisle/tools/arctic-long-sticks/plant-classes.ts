#!/usr/bin/env bun
// Prints TSV of CfgNonAIVehicles plant classes: class, parent, primaryOutput, primaryDropsAmount, isCuttable, source.
// Resolves properties through parents across all given config.cpp files (later files override).
// Usage: bun plant-classes.ts <config.cpp>...
const cls = new Map<string, { parent?: string; props: Record<string, string>; src: string }>();
for (const path of Bun.argv.slice(2)) {
  const txt = await Bun.file(path).text();
  const i = txt.indexOf("class CfgNonAIVehicles");
  if (i < 0) continue;
  let depth = 0,
    j = txt.indexOf("{", i),
    cur: string | null = null;
  const lines = txt.slice(j + 1).split("\n");
  for (const l of lines) {
    const t = l.trim();
    if (depth === 0) {
      const m = t.match(/^class (\w+)\s*(?::\s*(\w+))?\s*(;)?$/);
      if (m) {
        if (!m[3]) cur = m[1];
        else if (!cls.has(m[1])) cls.set(m[1], { props: {}, src: path });
        if (!m[3]) cls.set(m[1], { parent: m[2], props: { ...(cls.get(m[1])?.props ?? {}) }, src: path });
      }
    }
    if (t.startsWith("{")) depth++;
    if (t.startsWith("};")) {
      if (depth === 0) break;
      depth--;
      if (depth === 0) cur = null;
      continue;
    }
    if (depth === 1 && cur) {
      const m = t.match(/^(\w+)\s*=\s*"?([^";]*)"?;/);
      if (m) cls.get(cur)!.props[m[1]] = m[2];
    }
  }
}
const get = (n: string, k: string, seen = 0): string | undefined => {
  const c = cls.get(n);
  if (!c || seen > 20) return;
  return c.props[k] ?? (c.parent ? get(c.parent, k, seen + 1) : undefined);
};
console.log("class\tparent\tprimaryOutput\tprimaryDropsAmount\tisCuttable\tsrc");
for (const [n, c] of cls)
  console.log(
    [
      n,
      c.parent ?? "",
      get(n, "primaryOutput") ?? "",
      get(n, "primaryDropsAmount") ?? "",
      get(n, "isCuttable") ?? "",
      c.src.split("/unpacked/")[1],
    ].join("\t"),
  );
