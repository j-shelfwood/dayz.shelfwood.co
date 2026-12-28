/**
 * Resolves each gear.json item's look through config inheritance: model p3d, hiddenSelections and
 * hiddenSelectionsTextures (plus hiddenSelectionsMaterials for reference). Writes work/looks.json in
 * the renderer's workdir.
 * QUEST adds the quest items, which are not gear and so not in gear.json.
 * Usage: bun deerisle/tools/items/resolve.ts
 */
import { readFileSync, writeFileSync } from "node:fs";
import { ConfigDb } from "../../../tools/dayz-config.ts";
import * as workdirs from "../workdirs.ts";

const GEAR = new URL("../../data/gear.json", import.meta.url);
const db = new ConfigDb([
  { dir: `${workdirs.GEAR}/vanilla`, group: "vanilla" },
  { dir: `${workdirs.GEAR}/mod`, group: "mod" },
  { dir: workdirs.QUEST, group: "quest" },
]);
const QUEST = [
  "Jmc_Keycard",
  "Jmc_Keycard2",
  "SRP_Staff_Skull_Basic",
  "jmc_mjolnir",
  "jmc_mjolnir_head",
  "jmc_mjolnir_handle",
  "JMC_Key_Blue",
  "JMC_Key_Orange",
  "JMC_Key_Yellow",
  "JMC_Key_Red",
  "ScientificBriefcase",
  "ScientificBriefcaseKeys",
  ...["smokey", "z", "s", "y", "w", "b", "t", "l"].map((k) => `jmc_grenade_${k}`),
].map((c) => ({ class: c, section: "CfgVehicles", category: "quest" }));
const items = JSON.parse(readFileSync(GEAR, "utf8")).items as { class: string; section: string; category: string }[];
const norm = (s: unknown) => (typeof s === "string" ? s.replace(/^\\+/, "").replace(/\\/g, "/").toLowerCase() : null);
const looks = [...items, ...QUEST].map((it) => {
  const v = db.path(db.root, `${it.section}/${it.class}`);
  const p = (k: string) => db.prop(v, k).v;
  const arr = (k: string) => ((p(k) as unknown[]) ?? []).map((x) => (typeof x === "string" ? x : String(x)));
  return {
    class: it.class,
    category: it.category,
    found: !!v,
    model: norm(p("model")),
    hiddenSelections: arr("hiddenSelections"),
    hiddenSelectionsTextures: arr("hiddenSelectionsTextures").map((t) => norm(t) ?? ""),
    hiddenSelectionsMaterials: arr("hiddenSelectionsMaterials").map((t) => norm(t) ?? ""),
  };
});
writeFileSync(`${workdirs.ITEMS}/work/looks.json`, JSON.stringify(looks, null, 1));
console.log(`${looks.length} items, ${looks.filter((l) => l.model).length} with model`);
