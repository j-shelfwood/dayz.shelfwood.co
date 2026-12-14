#!/usr/bin/env bun
/**
 * Builds everything under public/ except public/moon/ (built by moon/tools/build-map.ts):
 * the hub page from site/content/index.md, each section's wiki pages from <section>/content/**.md,
 * each section's standalone map pages from <section>/maps/*.html, and the site-wide sitemap.xml.
 *
 * A page is markdown with a small frontmatter block (title, description, group, order). A line
 * `<!-- generate:name -->` is replaced by the HTML that <section>/generate/name.ts returns, which is how
 * data-driven tables (gear stats) stay in sync with their extracted data. A `<!-- map <world> ... -->` block
 * becomes an embedded map (site/map.ts).
 *
 * Usage: bun site/build.ts
 */
import { marked } from "marked";
import { Glob } from "bun";
import { cpSync, existsSync, mkdirSync, readdirSync, rmSync } from "node:fs";
import { dirname, join } from "node:path";
import { ORIGIN, render, type NavLink } from "./layout.ts";
import { expandMaps } from "./map.ts";

type Section = { id: string; title: string };

const SECTIONS: Section[] = [{ id: "deerisle", title: "Deer Isle" }];
const css = await Bun.file("site/style.css").text();
const urls: string[] = ["/", "/moon/"];

type Doc = { file: string; path: string; title: string; description: string; group: string; order: number; md: string };

/** Splits `---\nkey: value\n---\n` frontmatter from the markdown body. */
function parse(file: string, text: string, path: string): Doc {
  const m = text.match(/^---\n([\s\S]*?)\n---\n/);
  const fm: Record<string, string> = {};
  for (const line of (m?.[1] ?? "").split("\n")) {
    const i = line.indexOf(":");
    if (i > 0) fm[line.slice(0, i).trim()] = line.slice(i + 1).trim();
  }
  if (!fm.title || !fm.description) throw new Error(`${file}: frontmatter needs title and description`);
  return { file, path, title: fm.title, description: fm.description, group: fm.group ?? "", order: Number(fm.order ?? 50), md: m ? text.slice(m[0].length) : text };
}

/** Replaces `<!-- generate:name -->` lines with the output of <dir>/generate/name.ts. */
async function expand(md: string, dir: string): Promise<string> {
  const re = /^<!-- generate:([a-z0-9-]+)(?: (.*?))? -->$/gm;
  let out = md;
  for (const [line, name, arg] of [...md.matchAll(re)]) {
    const mod = await import(join(process.cwd(), dir, "generate", `${name}.ts`));
    out = out.replace(line, await mod.default(arg));
  }
  return out;
}

/** Expands generate lines and map blocks; reports whether the page needs the map client. */
async function prepare(md: string, dir: string) {
  return expandMaps(await expand(md, dir));
}

/** Wraps every table in a horizontal scroller so wide stat tables do not break the layout on phones. */
const html = (md: string) => (marked.parse(md, { async: false }) as string).replace(/<table>/g, '<div class="table-scroll"><table>').replace(/<\/table>/g, "</table></div>");

async function write(path: string, body: string) {
  const file = join("public", path, "index.html");
  mkdirSync(dirname(file), { recursive: true });
  await Bun.write(file, body);
}

// Hub
const hub = parse("site/content/index.md", await Bun.file("site/content/index.md").text(), "/");
const hubBody = await prepare(hub.md, "site");
await write("/", render({ path: "/", title: hub.title, description: hub.description, maps: hubBody.used, body: html(hubBody.md) }, css));

// Sections
for (const s of SECTIONS) {
  const out = join("public", s.id);
  for (const d of existsSync(out) ? readdirSync(out) : []) rmSync(join(out, d), { recursive: true });

  const docs: Doc[] = [];
  for (const f of new Glob("**/*.md").scanSync(join(s.id, "content"))) {
    const slug = f.replace(/\.md$/, "").replace(/(^|\/)index$/, "");
    docs.push(parse(f, await Bun.file(join(s.id, "content", f)).text(), `/${s.id}/${slug ? slug + "/" : ""}`));
  }
  const mapsDir = join(s.id, "maps");
  const maps = existsSync(mapsDir) ? readdirSync(mapsDir).filter((f) => f.endsWith(".html")) : [];

  docs.sort((a, b) => a.order - b.order || a.title.localeCompare(b.title));
  const nav: NavLink[] = docs.map((d) => ({ href: d.path, label: d.title, group: d.group }));
  for (const d of docs) {
    const body = await prepare(d.md, s.id);
    await write(d.path, render({ path: d.path, title: d.title, description: d.description, section: `/${s.id}/`, nav, maps: body.used, body: html(body.md) }, css));
    urls.push(d.path);
  }
  for (const f of maps) {
    const path = `/${s.id}/maps/${f.replace(/\.html$/, "")}/`;
    mkdirSync(join("public", path), { recursive: true });
    cpSync(join(mapsDir, f), join("public", path, "index.html"));
    urls.push(path);
  }
  console.log(JSON.stringify({ section: s.id, pages: docs.length, maps: maps.length }));
}

const day = new Date().toISOString().slice(0, 10);
await Bun.write("public/sitemap.xml", `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map((u) => `<url><loc>${ORIGIN}${u}</loc><lastmod>${day}</lastmod></url>`).join("\n")}\n</urlset>\n`);
console.log(JSON.stringify({ urls: urls.length }));
