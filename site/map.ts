/**
 * Embedded map blocks for wiki pages. A markdown page writes
 *
 *   <!-- map deerisle
 *   view: 13400, 9800, 900          (centre x, z and the radius in metres to show; optional, else fit the marks)
 *   pin: 13353, 9628 | Bunker | 1   (x, z | label | optional short badge)
 *   area: 12500, 9000, 14200, 10300 | Area 42   (x0, z0, x1, z1 | label)
 *   route: 3880,9838; 366,779 | Temple teleport  (points separated by ; | label)
 *   height: 460
 *   -->
 *
 * and gets an interactive Leaflet map on that world's own satellite tiles (public/tiles/<world>/, cut by
 * tools/make-tiles.py). Coordinates are world x, z in metres, as in the guides' text. The client is
 * public/assets/embed-map.js; this module only turns the block into the element and data it reads.
 */
export const WORLDS: Record<string, { size: number; title: string }> = {
  deerisle: { size: 16384, title: "Deer Isle" },
};

const BLOCK = /^<!-- map ([a-z]+)\n([\s\S]*?)-->$/gm;

type Mark = { kind: "pin" | "area" | "route"; pts: number[][]; label: string; badge?: string };

function parse(world: string, body: string) {
  const marks: Mark[] = [];
  let view: number[] | undefined;
  let height = 440;
  for (const raw of body.split("\n")) {
    const line = raw.trim();
    if (!line) continue;
    const i = line.indexOf(":");
    const key = line.slice(0, i).trim();
    const [geo, label = "", badge] = line.slice(i + 1).split("|").map((s) => s.trim());
    const nums = (s: string) => s.split(",").map((n) => Number(n.trim()));
    if (key === "view") view = nums(geo);
    else if (key === "height") height = Number(geo);
    else if (key === "pin") marks.push({ kind: "pin", pts: [nums(geo)], label, badge });
    else if (key === "area") { const [x0, z0, x1, z1] = nums(geo); marks.push({ kind: "area", pts: [[x0, z0], [x1, z1]], label }); }
    else if (key === "route") marks.push({ kind: "route", pts: geo.split(";").map(nums), label });
    else throw new Error(`map ${world}: unknown line "${line}"`);
  }
  for (const m of marks) for (const p of m.pts) if (p.length !== 2 || p.some((n) => !Number.isFinite(n))) throw new Error(`map ${world}: bad coordinates in "${m.label}"`);
  return { world, size: WORLDS[world].size, view, height, marks };
}

/** Replaces every map block in the markdown with its embed element. */
export function expandMaps(md: string): { md: string; used: boolean } {
  let used = false;
  const out = md.replace(BLOCK, (_, world: string, body: string) => {
    if (!WORLDS[world]) throw new Error(`unknown map world "${world}"`);
    used = true;
    const data = parse(world, body);
    const json = JSON.stringify(data).replace(/</g, "\\u003c").replace(/'/g, "&#39;");
    return `<figure class="embed-map" style="height:${data.height}px" data-map='${json}'><noscript>Map needs JavaScript.</noscript></figure>`;
  });
  return { md: out, used };
}
