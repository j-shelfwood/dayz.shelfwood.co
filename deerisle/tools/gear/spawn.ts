/**
 * Spawn sources for an item: Central Economy (types.xml), random presets referenced from
 * cfgspawnabletypes.xml, direct container entries in cfgspawnabletypes.xml, dynamic events,
 * and the script-defined loot tables of the Deer Isle mods (carrier room, endgame rewards,
 * airdrops, diving, endgame soldier drops).
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";

export type PresetRef = { preset: string; kind: string; presetChance: number; itemChance: number; usedBy: string[] };
export type ContainerRef = {
  source: string;
  container: string;
  kind?: string;
  chance?: number;
  itemChance?: number;
  count?: number;
  listEntries?: number;
  code?: string;
  refs: string[];
};
export type CeEntry = {
  nominal: number;
  min: number;
  lifetime: number;
  category: string | null;
  usage: string[];
  tiers: string[];
  tags: string[];
};

const attrs = (s: string) => Object.fromEntries([...s.matchAll(/(\w+)\s*=\s*"([^"]*)"/g)].map((m) => [m[1].toLowerCase(), m[2]]));
const noComments = (s: string) => s.replace(/<!--[\s\S]*?-->/g, (m) => m.replace(/[^\n]/g, " "));
const lineAt = (src: string, idx: number) => src.slice(0, idx).split("\n").length;

export function loadTypes(file: string): Map<string, CeEntry> {
  const src = noComments(readFileSync(file, "utf8"));
  const out = new Map<string, CeEntry>();
  for (const m of src.matchAll(/<type\s+name="([^"]+)"\s*>([\s\S]*?)<\/type>/g)) {
    const b = m[2];
    const num = (t: string) => {
      const x = b.match(new RegExp(`<${t}>\\s*(-?[\\d.]+)\\s*</${t}>`));
      return x ? Number(x[1]) : 0;
    };
    const names = (t: string) => [...b.matchAll(new RegExp(`<${t}\\s+name="([^"]+)"`, "g"))].map((x) => x[1]);
    out.set(m[1].toLowerCase(), {
      nominal: num("nominal"),
      min: num("min"),
      lifetime: num("lifetime"),
      category: names("category")[0] ?? null,
      usage: names("usage"),
      tiers: names("value"),
      tags: names("tag"),
    });
  }
  return out;
}

/** Item -> preset memberships, with the spawnable types that pull each preset in. */
export function loadPresets(
  presetFile: string,
  spawnableFile: string,
): { presets: Map<string, PresetRef[]>; containers: Map<string, ContainerRef[]> } {
  const pre = noComments(readFileSync(presetFile, "utf8"));
  const spw = noComments(readFileSync(spawnableFile, "utf8"));
  const usedBy = new Map<string, string[]>();
  const containers = new Map<string, ContainerRef[]>();
  const add = <T>(m: Map<string, T[]>, k: string, v: T) => {
    const l = k.toLowerCase();
    if (!m.has(l)) m.set(l, []);
    m.get(l)!.push(v);
  };

  for (const t of spw.matchAll(/<type\s+name="([^"]+)"\s*>([\s\S]*?)<\/type>/g)) {
    const typeName = t[1];
    const base = (t.index ?? 0) + t[0].indexOf(t[2]);
    for (const blk of t[2].matchAll(/<(cargo|attachments)\b([^>]*?)(\/>|>([\s\S]*?)<\/\1>)/g)) {
      const a = attrs(blk[2]);
      if (a.preset) {
        add(usedBy, a.preset, `${typeName} (${blk[1]})`);
        continue;
      }
      const chance = a.chance !== undefined ? Number(a.chance) : 1;
      for (const it of (blk[4] ?? "").matchAll(/<item\b([^>]*)\/?>/g)) {
        const ia = attrs(it[1]);
        if (!ia.name) continue;
        add(containers, ia.name, {
          source: "cfgspawnabletypes.xml",
          container: typeName,
          kind: blk[1],
          chance,
          itemChance: ia.chance !== undefined ? Number(ia.chance) : 1,
          refs: [`cfgspawnabletypes.xml:${lineAt(spw, base + (blk.index ?? 0))}`],
        });
      }
    }
  }
  const presets = new Map<string, PresetRef[]>();
  for (const p of pre.matchAll(/<(cargo|attachments)\b([^>]*)>([\s\S]*?)<\/\1>/g)) {
    const a = attrs(p[2]);
    for (const it of p[3].matchAll(/<item\b([^>]*)\/?>/g)) {
      const ia = attrs(it[1]);
      if (!ia.name) continue;
      add(presets, ia.name, {
        preset: a.name,
        kind: p[1],
        presetChance: Number(a.chance ?? 1),
        itemChance: Number(ia.chance ?? 1),
        usedBy: usedBy.get(a.name.toLowerCase()) ?? [],
      });
    }
  }
  return { presets, containers };
}

/** Dynamic event children (vehicles, wrecks) from db/events.xml. */
export function loadEvents(file: string): Map<string, ContainerRef[]> {
  const src = noComments(readFileSync(file, "utf8"));
  const out = new Map<string, ContainerRef[]>();
  for (const e of src.matchAll(/<event\s+name="([^"]+)"\s*>([\s\S]*?)<\/event>/g)) {
    const nominal = Number(e[2].match(/<nominal>\s*(\d+)/)?.[1] ?? 0);
    for (const c of e[2].matchAll(/<child\b([^>]*)\/>/g)) {
      const a = attrs(c[1]);
      if (!a.type) continue;
      const l = a.type.toLowerCase();
      if (!out.has(l)) out.set(l, []);
      out.get(l)!.push({ source: "db/events.xml", container: e[1], count: nominal, refs: [`db/events.xml:${lineAt(src, e.index ?? 0)}`] });
    }
  }
  return out;
}

export type ScriptSource = { label: string; file: string };

/**
 * Reads class names out of Enforce loot tables. A list is the receiver of `.Insert(`/`.Add(`
 * or the name of an `array<string> x = {` literal; string variables (`string ptSet = "..."`)
 * are expanded where a call concatenates them.
 */
export function loadScriptLoot(root: string, sources: ScriptSource[]): Map<string, ContainerRef[]> {
  const out = new Map<string, ContainerRef[]>();
  for (const s of sources) {
    const raw = readFileSync(join(root, s.file), "latin1").replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, " "));
    const lines = raw.split("\n");
    const vars = new Map<string, string>();
    for (const m of raw.matchAll(/\bstring\s+(\w+)\s*=\s*"([^"]*)"\s*;/g)) vars.set(m[1], m[2]);
    const lists = new Map<string, { entries: { cls: string; n: number; line: number }[] }>();
    let literal: string | null = null;
    lines.forEach((full, i) => {
      const ln = full.replace(/\/\/.*$/, "");
      let list: string | null = literal;
      const lit = ln.match(/array\s*<\s*string\s*>\s+(\w+)\s*=\s*\{/);
      if (lit) {
        literal = lit[1];
        list = lit[1];
      }
      const call = ln.match(/([A-Za-z_]\w*(?:\.\w+)*)\s*\.\s*(?:Insert|Add)\s*\(/);
      const fn = ln.match(/\b(TryCreateLoot|CreateInInventory|CreateAttachment|CreateObjectEx)\s*\(/);
      if (!list && call) list = call[1].replace(/^(g_\w+|cfg)\./, "");
      if (!list && fn) list = fn[1];
      if (list) {
        const strs = [...ln.matchAll(/"([^"]*)"/g)].map((m) => m[1]);
        const unq = ln.replace(/"[^"]*"/g, '""');
        for (const [k, v] of vars) if (new RegExp(`\\b${k}\\b`).test(unq)) strs.push(v);
        const entries = strs
          .flatMap((x) => x.split(","))
          .map((x) => x.trim())
          .filter((x) => /^[A-Za-z_]\w*(:\d+)?$/.test(x));
        if (!lists.has(list)) lists.set(list, { entries: [] });
        for (const e of entries) {
          const [cls, n] = e.split(":");
          lists.get(list)!.entries.push({ cls, n: n ? Number(n) : 1, line: i + 1 });
        }
      }
      if (literal && /\}\s*;/.test(ln)) literal = null;
    });
    for (const [list, { entries }] of lists) {
      const agg = new Map<string, ContainerRef>();
      for (const e of entries) {
        const l = e.cls.toLowerCase();
        if (!agg.has(l))
          agg.set(l, {
            source: s.label,
            container: list,
            count: 0,
            listEntries: entries.length,
            code: lines[e.line - 1].trim().slice(0, 300),
            refs: [],
          });
        const r = agg.get(l)!;
        r.count! += e.n;
        r.refs.push(`${s.file}:${e.line}`);
      }
      for (const [l, r] of agg) {
        if (!out.has(l)) out.set(l, []);
        out.get(l)!.push(r);
      }
    }
  }
  return out;
}
