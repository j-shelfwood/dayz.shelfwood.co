/**
 * DayZ config.cpp model: tokenizer and parser that keep line numbers, CfgPatches load ordering, and class views that resolve
 * properties and nested classes through inheritance, patch merging and `+=` arrays.
 */
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, relative } from "node:path";

export type Val = string | number | Val[];
export type Prop = { op: "=" | "+="; v: Val; line: number };
export type Cls = { name: string; parent: string | null; props: Map<string, Prop>; classes: Map<string, Cls>; ext: boolean; line: number };
export type Def = { c: Cls; file: string };
export type Hit = { v: Val | undefined; file?: string; line?: number };

type Tok = { t: string; line: number };

/** derap.ts writes latin1-decoded bytes as UTF-8; undo that where the bytes were UTF-8. */
function fixText(s: string): string {
  if (!/[\u0080-ÿ]/.test(s)) return s;
  const u = Buffer.from(s, "latin1").toString("utf8");
  return u.includes("�") ? s : u;
}

function tokenize(src: string): Tok[] {
  const t: Tok[] = [];
  let i = 0;
  let line = 1;
  const n = src.length;
  while (i < n) {
    const c = src[i];
    if (c === "\n") {
      line++;
      i++;
      continue;
    }
    if (c === "/" && src[i + 1] === "/") {
      while (i < n && src[i] !== "\n") i++;
      continue;
    }
    if (c === "/" && src[i + 1] === "*") {
      const e = src.indexOf("*/", i + 2);
      const end = e < 0 ? n : e + 2;
      line += (src.slice(i, end).match(/\n/g) ?? []).length;
      i = end;
      continue;
    }
    if (c === "#") {
      const ls = i === 0 ? 0 : src.lastIndexOf("\n", i - 1) + 1;
      if (src.slice(ls, i).trim() === "") {
        while (i < n && src[i] !== "\n") i++;
        continue;
      }
    }
    if (/\s/.test(c)) {
      i++;
      continue;
    }
    if (c === '"') {
      let s = "";
      const l0 = line;
      i++;
      while (i < n) {
        if (src[i] === '"') {
          if (src[i + 1] === '"') {
            s += '"';
            i += 2;
            continue;
          }
          i++;
          break;
        }
        if (src[i] === "\n") line++;
        s += src[i++];
      }
      t.push({ t: "\u0001" + fixText(s), line: l0 });
      continue;
    }
    if (c === "+" && src[i + 1] === "=") {
      t.push({ t: "+=", line });
      i += 2;
      continue;
    }
    if ("{}[];:=,".includes(c)) {
      t.push({ t: c, line });
      i++;
      continue;
    }
    let s = "";
    while (i < n && !/[\s{}\[\];:=,"]/.test(src[i])) s += src[i++];
    t.push({ t: s, line });
  }
  return t;
}

function parse(tokens: Tok[]): Cls {
  let p = 0;
  const top: Cls = { name: "", parent: null, props: new Map(), classes: new Map(), ext: false, line: 0 };
  const tk = (k = 0) => tokens[p + k]?.t;
  function value(): Val {
    if (tk() === "{") {
      p++;
      const a: Val[] = [];
      while (tk() !== "}") {
        if (tk() === ",") {
          p++;
          continue;
        }
        a.push(value());
      }
      p++;
      return a;
    }
    const x = tokens[p++].t;
    if (x.startsWith("\u0001")) return x.slice(1);
    const num = Number(x);
    return Number.isNaN(num) ? x : num;
  }
  function body(c: Cls) {
    while (p < tokens.length && tk() !== "}") {
      const x = tk();
      if (x === ";") {
        p++;
        continue;
      }
      if (x === "class") {
        const line = tokens[p].line;
        const name = tk(1)!;
        p += 2;
        if (tk() === ";") {
          p++;
          if (!c.classes.has(name.toLowerCase()))
            c.classes.set(name.toLowerCase(), { name, parent: null, props: new Map(), classes: new Map(), ext: true, line });
          continue;
        }
        let parent: string | null = null;
        if (tk() === ":") {
          parent = tk(1)!;
          p += 2;
        }
        if (tk() !== "{") throw new Error(`expected { after class ${name} got ${tk()} at line ${tokens[p]?.line}`);
        p++;
        const k: Cls = { name, parent, props: new Map(), classes: new Map(), ext: false, line };
        body(k);
        p++;
        c.classes.set(name.toLowerCase(), k);
        continue;
      }
      if (x === "delete") {
        p += 2;
        continue;
      }
      const line = tokens[p].line;
      const name = tokens[p++].t;
      let arr = false;
      if (tk() === "[") {
        arr = true;
        p += 2;
      }
      const op = tokens[p++].t as "=" | "+=";
      if (op !== "=" && op !== "+=") throw new Error(`bad op ${op} after ${name} at line ${line}`);
      let v: Val;
      if (arr || tk() === "{") v = value();
      else {
        const parts: string[] = [];
        while (tk() !== ";" && tk() !== "}") parts.push(tokens[p++].t);
        const s = parts.length === 1 ? parts[0] : parts.join(" ");
        v = s.startsWith("\u0001") ? s.slice(1) : Number.isNaN(Number(s)) ? s : Number(s);
      }
      c.props.set(name.toLowerCase(), { op, v, line });
    }
  }
  body(top);
  return top;
}

export type FileInfo = { file: string; rel: string; group: string; pbo: string; patches: string[]; req: string[]; tree: Cls };

/** One class as seen by the engine: every patch body in load order plus the resolved base and enclosing scope. */
export class View {
  constructor(
    public name: string,
    public key: string,
    public defs: Def[],
    public parent: View | null,
    public outer: View | null,
  ) {}
}

export class ConfigDb {
  files: FileInfo[] = [];
  root!: View;
  failures: string[] = [];
  private subMemo = new Map<string, View | null>();
  private propMemo = new Map<string, Hit>();

  /** Parses every config.cpp under each root; `groups` order is the base load order before requiredAddons sorting. */
  constructor(roots: { dir: string; group: string }[]) {
    const infos: FileInfo[] = [];
    for (const r of roots) {
      const list: string[] = [];
      walk(r.dir, list, "config.cpp");
      for (const f of list) {
        const rel = relative(r.dir, f);
        const pbo = rel.split("/")[0];
        let tree: Cls;
        try {
          tree = parse(tokenize(readFileSync(f, "utf8")));
        } catch (e) {
          this.failures.push(`${r.group}/${rel}: ${String(e)}`);
          continue;
        }
        const cp = tree.classes.get("cfgpatches");
        const patches = cp ? [...cp.classes.values()].map((c) => c.name) : [];
        const req = cp
          ? [...cp.classes.values()].flatMap((c) => (c.props.get("requiredaddons")?.v as Val[] | undefined) ?? []).map(String)
          : [];
        infos.push({ file: f, rel: `${r.group}/${rel}`, group: r.group, pbo, patches, req, tree });
      }
    }
    const rank = new Map(roots.map((r, i) => [r.group, i]));
    infos.sort((a, b) => rank.get(a.group)! - rank.get(b.group)! || a.rel.localeCompare(b.rel));
    const byPatch = new Map<string, FileInfo>();
    for (const fi of infos) for (const p of fi.patches) byPatch.set(p.toLowerCase(), fi);
    const state = new Map<FileInfo, number>();
    const visit = (fi: FileInfo) => {
      if (state.has(fi)) return;
      state.set(fi, 1);
      for (const r of fi.req) {
        const d = byPatch.get(r.toLowerCase());
        if (d && d !== fi) visit(d);
      }
      state.set(fi, 2);
      this.files.push(fi);
    };
    for (const fi of infos) visit(fi);
    this.root = new View(
      "",
      "",
      this.files.map((fi) => ({ c: fi.tree, file: fi.rel })),
      null,
      null,
    );
  }

  /** Nested class `name` of `view`: own patch bodies first, else inherited from the base class. */
  sub(view: View | null, name: string): View | null {
    if (!view) return null;
    const l = name.toLowerCase();
    const mk = view.key + "/" + l;
    if (this.subMemo.has(mk)) return this.subMemo.get(mk)!;
    this.subMemo.set(mk, null);
    let out: View | null = null;
    const own: Def[] = [];
    for (const d of view.defs) {
      const c = d.c.classes.get(l);
      if (c && !c.ext) own.push({ c, file: d.file });
    }
    if (own.length) {
      const v = new View(own[own.length - 1].c.name, mk, own, null, view);
      this.subMemo.set(mk, v);
      let base: string | null = null;
      for (const d of own) if (d.c.parent) base = d.c.parent;
      v.parent = base ? this.lookup(view, base, l) : null;
      out = v;
    } else if (view.parent) out = this.sub(view.parent, name);
    this.subMemo.set(mk, out);
    return out;
  }

  /** Resolves a base-class name from inside `scope`, skipping the class being defined. */
  private lookup(scope: View, base: string, self: string): View | null {
    const b = base.toLowerCase();
    if (
      b !== self &&
      scope.defs.some((d) => {
        const c = d.c.classes.get(b);
        return c && !c.ext;
      })
    )
      return this.sub(scope, base);
    if (scope.parent) {
      const r = this.sub(scope.parent, base);
      if (r) return r;
    }
    return scope.outer ? this.lookup(scope.outer, base, scope.name.toLowerCase()) : null;
  }

  path(view: View | null, p: string): View | null {
    let v = view;
    for (const part of p.split("/").filter(Boolean)) v = this.sub(v, part);
    return v;
  }

  prop(view: View | null, name: string): Hit {
    if (!view) return { v: undefined };
    const l = name.toLowerCase();
    const mk = view.key + "|" + l;
    if (this.propMemo.has(mk)) return this.propMemo.get(mk)!;
    let hit: Hit | null = null;
    const appends: Val[][] = [];
    for (const d of view.defs) {
      const pr = d.c.props.get(l);
      if (!pr) continue;
      if (pr.op === "=") {
        hit = { v: pr.v, file: d.file, line: pr.line };
        appends.length = 0;
      } else appends.push(pr.v as Val[]);
    }
    if (!hit) hit = view.parent ? this.prop(view.parent, name) : { v: undefined };
    if (appends.length) hit = { ...hit, v: [...((hit.v as Val[]) ?? []), ...appends.flat()] };
    this.propMemo.set(mk, hit);
    return hit;
  }

  /** Ancestor chain names, nearest first. */
  chain(view: View | null): View[] {
    const out: View[] = [];
    for (let v = view?.parent ?? null; v && out.length < 60; v = v.parent) out.push(v);
    return out;
  }
}

export function walk(d: string, out: string[], fileName: string) {
  for (const e of readdirSync(d)) {
    const f = join(d, e);
    if (statSync(f).isDirectory()) walk(f, out, fileName);
    else if (e.toLowerCase() === fileName) out.push(f);
  }
}

/** Loads every stringtable.csv below the roots; first definition of a key wins. */
export function loadStrings(dirs: string[]): Map<string, string> {
  const str = new Map<string, string>();
  for (const d of dirs) {
    const csvs: string[] = [];
    walk(d, csvs, "stringtable.csv");
    for (const f of csvs) {
      const rows = csvRows(readFileSync(f, "utf8"));
      const hdr = rows[0].map((h) => h.trim().toLowerCase());
      const ei = hdr.indexOf("english");
      const oi = hdr.indexOf("original");
      for (const r of rows.slice(1))
        if (r[0]) {
          const v = r[ei] || r[oi];
          if (v && !str.has(r[0].toLowerCase())) str.set(r[0].toLowerCase(), v);
        }
    }
  }
  return str;
}

function csvRows(t: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let f = "";
  let q = false;
  for (let i = 0; i < t.length; i++) {
    const c = t[i];
    if (q) {
      if (c === '"') {
        if (t[i + 1] === '"') {
          f += '"';
          i++;
        } else q = false;
      } else f += c;
      continue;
    }
    if (c === '"') q = true;
    else if (c === ",") {
      row.push(f);
      f = "";
    } else if (c === "\n" || c === "\r") {
      if (c === "\r" && t[i + 1] === "\n") i++;
      row.push(f);
      rows.push(row);
      row = [];
      f = "";
    } else f += c;
  }
  if (f || row.length) {
    row.push(f);
    rows.push(row);
  }
  return rows;
}
