/**
 * Resolves each gear.json item's look through config inheritance: model p3d, hiddenSelections and
 * hiddenSelectionsTextures (plus hiddenSelectionsMaterials for reference). Writes work/looks.json.
 * Usage: bun tools/resolve.ts
 */
import { readFileSync, writeFileSync } from "node:fs";
import { ConfigDb } from "./config.ts";

const GEAR = "/Users/shelfwood/Projects/dayz.shelfwood.co/deerisle/data/gear.json";
const UNPACKED = "/Users/shelfwood/Projects/dayz/deerisle-gear/unpacked";
const db = new ConfigDb([{ dir: `${UNPACKED}/vanilla`, group: "vanilla" }, { dir: `${UNPACKED}/mod`, group: "mod" }]);
const items = JSON.parse(readFileSync(GEAR, "utf8")).items as { class: string; section: string; category: string }[];
const norm = (s: unknown) => (typeof s === "string" ? s.replace(/^\\+/, "").replace(/\\/g, "/").toLowerCase() : null);
const looks = items.map((it) => {
  const v = db.path(db.root, `${it.section}/${it.class}`);
  const p = (k: string) => db.prop(v, k).v;
  const arr = (k: string) => ((p(k) as unknown[]) ?? []).map((x) => (typeof x === "string" ? x : String(x)));
  return {
    class: it.class, category: it.category, found: !!v,
    model: norm(p("model")),
    hiddenSelections: arr("hiddenSelections"),
    hiddenSelectionsTextures: arr("hiddenSelectionsTextures").map((t) => norm(t) ?? ""),
    hiddenSelectionsMaterials: arr("hiddenSelectionsMaterials").map((t) => norm(t) ?? ""),
  };
});
writeFileSync(new URL("../work/looks.json", import.meta.url), JSON.stringify(looks, null, 1));
console.log(`${looks.length} items, ${looks.filter((l) => l.model).length} with model`);
