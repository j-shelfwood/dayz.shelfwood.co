/**
 * Builds the site twice, as it goes live (without the 3D scenes) and, where the scenes exist, with them, and follows
 * every internal link, anchor, picture and file. The live build differs from what a developer sees here, so a link to
 * the 3D page would only break in public.
 */
import { afterAll, describe, expect, setDefaultTimeout, test } from "bun:test";
import { existsSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { TOPICS } from "../src/data/map-topics";
import { PLACES, questPlaces } from "../src/data/places";
import { chapters } from "../src/data/quest";

setDefaultTimeout(60_000);
const ORIGIN = "https://dayz.shelfwood.co";
const out = mkdtempSync(join(tmpdir(), "dayz-site-"));
afterAll(() => rmSync(out, { recursive: true }));

async function build(name: string, env: Record<string, string>) {
  const dir = join(out, name);
  const run = Bun.spawn(["bunx", "astro", "build", "--outDir", dir], { env: { ...process.env, ...env }, stdout: "pipe", stderr: "pipe" });
  if (await run.exited) throw new Error(await new Response(run.stderr).text());
  const pages = new Map<string, string>();
  for (const file of new Bun.Glob("**/index.html").scanSync(dir)) {
    pages.set(`/${file.replace(/index\.html$/, "")}`, await Bun.file(join(dir, file)).text());
  }
  return { dir, pages };
}
type Site = Awaited<ReturnType<typeof build>>;

const anchors = (html: string) => new Set([...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]));
/** Addresses on this site a page points at, links and pictures alike. */
const targets = (html: string) =>
  [...html.matchAll(/\s(?:href|src|content|data-clip)="([^"]+)"/g)]
    .map((m) => m[1].replaceAll("&amp;", "&"))
    .map((url) => (url.startsWith(ORIGIN) ? url.slice(ORIGIN.length) || "/" : url))
    .filter((url) => url.startsWith("/") || /^#[a-z]/.test(url));

/** A stop of the 3D view is an anchor its script makes, so it is not in the page. */
const stops = new Set(chapters.flatMap((c) => c.steps.map((s) => s.id)));
function broken({ dir, pages }: Site): string[] {
  const found: string[] = [];
  for (const [page, html] of pages) {
    for (const target of new Set(targets(html))) {
      const [path, anchor] = target.split("#");
      const to = pages.get(path || page);
      const known = !anchor || (to && anchors(to).has(anchor)) || (path === "/deerisle/3d/" && stops.has(anchor));
      if (!(to ? known : existsSync(join(dir, decodeURIComponent(path))))) found.push(`${page} -> ${target}`);
    }
  }
  return found;
}

test("the live build has no 3D page and no broken link", async () => {
  const live = await build("live", { WITHOUT_3D: "1" });
  expect(live.pages.size).toBeGreaterThan(20);
  expect(live.pages.has("/deerisle/3d/")).toBe(false);
  expect(broken(live)).toEqual([]);

  // the pins of the map and its subjects are made by its script, so their addresses are not in any page
  for (const { name, guide } of [...questPlaces, ...Object.values(PLACES).flat()]) {
    const [path, anchor] = guide.split("#");
    expect(live.pages.has(path), `guide page of ${name}`).toBe(true);
    if (anchor) expect(anchors(live.pages.get(path)!).has(anchor), `${guide} of ${name}`).toBe(true);
  }
  for (const { id } of TOPICS) expect(anchors(live.pages.get("/deerisle/map/")!).has(id), `tab of ${id}`).toBe(true);
});

describe.if(existsSync("public/scenes/index.json"))("with the scenes", () => {
  test("no broken link, also from the 3D view to the guide", async () => {
    const full = await build("full", {});
    expect(full.pages.has("/deerisle/3d/")).toBe(true);
    expect(broken(full)).toEqual([]);
    for (const chapter of chapters) {
      for (const step of chapter.steps) {
        const guide = full.pages.get(step.guide ?? chapter.guide!);
        expect(guide, `guide of ${step.id}`).toBeDefined();
        if (step.gets) expect(anchors(guide!).has(step.id), `anchor #${step.id} in its guide`).toBe(true);
      }
    }
  });

  test("every step has its scene, routes and marks", async () => {
    const { routes } = await Bun.file("public/scenes/index.json").json();
    for (const step of chapters.flatMap((c) => c.steps)) {
      expect(existsSync(`public/scenes/${step.scene}.json`), `scene of ${step.id}`).toBe(true);
      for (const name of step.route ?? []) expect(routes[name]?.length, `route ${name} of ${step.id}`).toBeGreaterThan(1);
      if (step.route) expect(step.goal, `goal of ${step.id}`).toBeDefined();
      if (step.names) expect(step.spots?.length, `a spot per name of ${step.id}`).toBe(step.names.length);
    }
  });
});
