/**
 * Local server for the headless renderer: serves the page, three.js and glb/*.glb, receives PNGs into out/
 * and the run summary into work/render-report.json, all in the workdir (~/Projects/dayz/deerisle-items). ONLY (comma-separated classes) narrows the list.
 * Usage: PORT=8765 bun deerisle/tools/items/render/serve.ts  (then point headless Chrome at http://127.0.0.1:8765/)
 */
import { readdirSync } from "node:fs";
import { join } from "node:path";
import { ITEMS } from "../../workdirs.ts";

const only = (process.env.ONLY ?? "").split(",").filter(Boolean);
const list = readdirSync(join(ITEMS, "glb"))
  .filter((f) => f.endsWith(".glb"))
  .map((f) => f.slice(0, -4))
  .filter((n) => !only.length || only.includes(n))
  .sort();

Bun.serve({
  port: Number(process.env.PORT ?? 8765),
  hostname: "127.0.0.1",
  async fetch(req) {
    const p = decodeURIComponent(new URL(req.url).pathname);
    if (p === "/") return new Response(Bun.file(join(import.meta.dir, "page.html")));
    if (p === "/render.js")
      return new Response(Bun.file(join(import.meta.dir, "render.js")), { headers: { "content-type": "text/javascript" } });
    if (p === "/list") return Response.json(list);
    if (p.startsWith("/three/"))
      return new Response(Bun.file(join(import.meta.dir, "../../../../node_modules", p.slice(1))), {
        headers: { "content-type": "text/javascript" },
      });
    if (p.startsWith("/glb/") && !p.includes("..")) return new Response(Bun.file(join(ITEMS, p.slice(1))));
    if (p.startsWith("/out/") && req.method === "POST" && !p.includes("..")) {
      await Bun.write(join(ITEMS, "out", `${p.slice(5)}.png`), await req.arrayBuffer());
      return new Response("ok");
    }
    if (p === "/done" && req.method === "POST") {
      await Bun.write(join(ITEMS, "work", "render-report.json"), await req.text());
      return new Response("ok");
    }
    return new Response("not found", { status: 404 });
  },
});
console.log(`serving ${list.length} items`);
