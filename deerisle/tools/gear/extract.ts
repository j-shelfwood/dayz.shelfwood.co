#!/usr/bin/env bun
/**
 * Writes deerisle/data/gear.json (every scope=2 STAG_ / jmc_ class from the S.T.A.G. and JMC weapon PBOs)
 * and deerisle/data/baseline.json (vanilla comparison classes plus each record's nearest vanilla ancestor),
 * all values resolved through CfgPatches load order and class inheritance.
 * usage: bun deerisle/tools/gear/extract.ts [mission dir]
 */
import { writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { ConfigDb, loadStrings, type Hit, type Val, type View } from "../../../tools/dayz-config.ts";
import { loadEvents, loadPresets, loadScriptLoot, loadTypes, type ContainerRef } from "./spawn.ts";
import * as workdirs from "../workdirs.ts";

const DATA = resolve(import.meta.dir, "../../data");
const MISSION = process.argv[2] ?? workdirs.MISSION;

/** PBOs whose STAG_/jmc_ classes become gear.json records; STAG_ classes from any other mod PBO are records too. */
const RECORD_PBOS = [
  "STAG_Industries.pbo",
  "Weapons.pbo",
  "Survivalists_Weapons_JMC.pbo",
  "stagsupplycrates.pbo",
  "DeerIsleHotfixPack.pbo",
];
const SECTIONS = ["CfgVehicles", "CfgWeapons", "CfgMagazines", "CfgAmmo"] as const;
const CLOTHING_SLOTS = ["Headgear", "Mask", "Eyewear", "Body", "Vest", "Legs", "Feet", "Gloves", "Back", "Hips", "Armband"];
const ARMOR_TYPES = ["Projectile", "Melee", "Infected", "FragGrenade"];
const BASELINE = [
  "PlateCarrierVest",
  "BallisticHelmet_Black",
  "BallisticHelmet_Green",
  "BallisticHelmet_UN",
  "BallisticHelmet_Woodland",
  "BallisticHelmet_Desert",
  "BallisticHelmet_BDU",
  "BallisticHelmet_Winter",
  "GorkaEJacket_Summer",
  "GorkaEJacket_Autumn",
  "GorkaEJacket_Flat",
  "GorkaEJacket_PautRev",
  "GorkaEJacket_Winter",
  "M65Jacket_Black",
  "M65Jacket_Khaki",
  "M65Jacket_Olive",
  "M65Jacket_Tan",
  "MilitaryBoots_Black",
  "MilitaryBoots_Beige",
  "MilitaryBoots_Bluerock",
  "MilitaryBoots_Brown",
  "MilitaryBoots_Redpunk",
  "TacticalGloves_Black",
  "TacticalGloves_Beige",
  "TacticalGloves_Green",
  "BalaclavaMask_Black",
  "BalaclavaMask_Beige",
  "BalaclavaMask_Blue",
  "BalaclavaMask_Green",
  "BalaclavaMask_Pink",
  "BalaclavaMask_White",
  "BalaclavaMask_Blackskull",
  "BalaclavaMask_BDU",
  "AssaultBag_Black",
  "AssaultBag_Green",
  "AssaultBag_Ttsko",
  "AssaultBag_Winter",
  "AliceBag_Black",
  "AliceBag_Green",
  "AliceBag_Camo",
  "Canteen",
  "PetrolLighter",
  "CombatKnife",
  "M4A1",
  "SVD",
];
const SCRIPT_LOOT = [
  { label: "Carrier S.T.A.G. Invictus loot room", file: "mod/JMC_EG.pbo/Scripts/4_World/Deerisle-Security-System/Config/SecurityConfig.c" },
  {
    label: "Carrier loot room (hotfix defaults for legacy SecurityDoorConfig.json)",
    file: "mod/DeerIsleHotfixPack.pbo/Scripts/4_World/Deerisle_Security_System/SecurityConfig_carrier_loot_migration.c",
  },
  { label: "Endgame rewards", file: "mod/JMC_EG.pbo/Scripts/4_World/EGEvent/jmc_eg_rewardconfig.c" },
  { label: "Airdrop", file: "mod/JMC_EG.pbo/Scripts/4_World/Airdrop/Airdrop.c" },
  { label: "Diving loot", file: "mod/DeerIsle_FinderOuter.pbo/scripts/4_world/DivingLootConfig.c" },
  { label: "Endgame soldier (InfectedSoldierHardJMC2) loadout", file: "mod/JMC_EG.pbo/Scripts/4_World/AI/InfectedSoldierHardJMC2.c" },
  { label: "Endgame gate (ActionOpenEGGate)", file: "mod/JMC_EG.pbo/Scripts/4_World/Actions/ActionOpenEGGate.c" },
];

const db = new ConfigDb([
  { dir: join(workdirs.GEAR, "vanilla"), group: "vanilla" },
  { dir: join(workdirs.GEAR, "mod"), group: "mod" },
]);
const strings = loadStrings([join(workdirs.GEAR, "mod"), join(workdirs.GEAR, "vanilla")]);
const sections = Object.fromEntries(SECTIONS.map((s) => [s, db.sub(db.root, s)!])) as Record<(typeof SECTIONS)[number], View>;
const unresolved: string[] = [];

const types = loadTypes(join(MISSION, "db/types.xml"));
const { presets, containers } = loadPresets(join(MISSION, "cfgrandompresets.xml"), join(MISSION, "cfgspawnabletypes.xml"));
const events = loadEvents(join(MISSION, "db/events.xml"));
const scriptLoot = loadScriptLoot(workdirs.GEAR, SCRIPT_LOOT);

const val = (h: Hit) => h.v;
const num = (v: Val | undefined) => (typeof v === "number" ? v : v === undefined ? null : Number.isNaN(Number(v)) ? null : Number(v));
const str = (v: Val | undefined) => (v === undefined ? null : String(v));
const arr = (v: Val | undefined) => (Array.isArray(v) ? v : v === undefined ? null : [v]);
const flatStr = (v: Val | undefined) => (Array.isArray(v) ? v.flat(5).map(String) : v === undefined ? [] : [String(v)]);
const ref = (h: Hit) => (h.file ? `${h.file}:${h.line}` : null);

/** Resolves `$STR_x` / `#STR_x` through the stringtables; unresolved keys are kept and listed. */
function text(v: Val | undefined, cls: string): string | null {
  if (v === undefined) return null;
  const s = String(v);
  const m = s.match(/^[$#](STR_\S+)$/i);
  if (!m) return s;
  const t = strings.get(m[1].toLowerCase());
  if (t === undefined) {
    unresolved.push(`${cls}: stringtable key ${m[1]} not found`);
    return s;
  }
  return t;
}

function sectionOf(view: View): (typeof SECTIONS)[number] {
  return SECTIONS.find((s) => view.key.startsWith(sections[s].key + "/"))!;
}

/** Declared base of the deepest resolved ancestor when that base is not in the parsed configs. */
function missingBase(view: View): string | null {
  const last = [view, ...db.chain(view)].pop()!;
  if (last.parent) return null;
  return (
    last.defs
      .map((d) => d.c.parent)
      .filter(Boolean)
      .pop() ?? null
  );
}

function isKindOf(view: View, name: string): boolean {
  const l = name.toLowerCase();
  return [view, ...db.chain(view)].some((v) => v.name.toLowerCase() === l) || missingBase(view)?.toLowerCase() === l;
}

function category(view: View): string {
  const sec = sectionOf(view);
  if (sec === "CfgWeapons") return "weapon";
  if (sec === "CfgAmmo") return "projectile";
  if (sec === "CfgMagazines") return isKindOf(view, "Ammunition_Base") ? "ammo" : "mag";
  if (isKindOf(view, "ItemOptics") || isKindOf(view, "ItemOptics_Base")) return "optic";
  if (isKindOf(view, "Inventory_Base") || isKindOf(view, "ItemBase")) {
    const slots = flatStr(val(db.prop(view, "inventorySlot"))).filter(Boolean);
    const cs = CLOTHING_SLOTS.find((s) => slots.some((x) => x.toLowerCase() === s.toLowerCase()));
    if (cs && (isKindOf(view, "Clothing") || isKindOf(view, "Clothing_Base"))) return `clothing:${cs}`;
    if (isKindOf(view, "Edible_Base")) return "food";
    if (cs) return `clothing:${cs}`;
    if (slots.length) return `attachment:${slots[0]}`;
    return "item";
  }
  if (isKindOf(view, "CarScript") || isKindOf(view, "BoatScript") || isKindOf(view, "Transport")) return "vehicle";
  return "other";
}

function armor(view: View) {
  const out: Record<string, Record<string, number | null>> = {};
  const src: Record<string, string | null> = {};
  for (const t of ARMOR_TYPES) {
    const tv = db.path(view, `DamageSystem/GlobalArmor/${t}`);
    if (!tv) continue;
    out[t] = {};
    for (const k of ["Health", "Blood", "Shock"]) {
      const h = db.prop(db.sub(tv, k), "damage");
      out[t][k.toLowerCase()] = num(h.v);
      src[`${t}.${k.toLowerCase()}`] = ref(h);
    }
  }
  return Object.keys(out).length ? { values: out, src } : null;
}

function ammoStats(name: string | null) {
  if (!name) return null;
  const v = db.sub(sections.CfgAmmo, name);
  if (!v) {
    unresolved.push(`CfgAmmo ${name} not found`);
    return { class: name, resolved: false };
  }
  const da = db.sub(v, "DamageApplied");
  const d = (k: string, p = "damage") => num(db.prop(db.sub(da, k), p).v);
  return {
    class: v.name,
    hit: num(db.prop(v, "hit").v),
    initSpeed: num(db.prop(v, "initSpeed").v),
    typicalSpeed: num(db.prop(v, "typicalSpeed").v),
    caliber: num(db.prop(v, "caliber").v),
    damage: da
      ? {
          type: str(db.prop(da, "type").v),
          health: d("Health"),
          armorDamage: d("Health", "armorDamage"),
          blood: d("Blood"),
          shock: d("Shock"),
        }
      : null,
  };
}

function optics(view: View) {
  const o = db.sub(view, "OpticsInfo");
  if (!o) return null;
  const g = (k: string) => val(db.prop(o, k));
  const out = {
    opticsZoomMin: num(g("opticsZoomMin")),
    opticsZoomMax: num(g("opticsZoomMax")),
    opticsZoomInit: num(g("opticsZoomInit")),
    distanceZoomMin: num(g("distanceZoomMin")),
    distanceZoomMax: num(g("distanceZoomMax")),
    discreteDistance: arr(g("discreteDistance")),
    discreteFov: arr(g("discretefov")),
  };
  return Object.values(out).some((x) => x !== null) ? out : null;
}

function weapon(view: View) {
  const g = (k: string) => val(db.prop(view, k));
  const magazines = flatStr(g("magazines"));
  const chamberable = flatStr(g("chamberableFrom"));
  const modes = flatStr(g("modes")).map((m) => {
    const mv = db.sub(view, m);
    const p = (k: string) => val(db.prop(mv, k));
    return {
      mode: m,
      reloadTime: num(p("reloadTime")),
      dispersion: num(p("dispersion")),
      recoil: str(p("recoil")),
      recoilProne: str(p("recoilProne")),
      resolved: !!mv,
    };
  });
  const firstAmmo = magazines[0] ?? chamberable[0];
  const magAmmo = firstAmmo ? str(db.prop(db.sub(sections.CfgMagazines, firstAmmo), "ammo").v) : null;
  return {
    chamberSize: num(g("chamberSize")),
    magazines,
    chamberableFrom: chamberable,
    initSpeedMultiplier: num(g("initSpeedMultiplier")),
    recoilModifier: arr(g("recoilModifier")),
    swayModifier: arr(g("swayModifier")),
    dispersionModifier: num(g("dispersionModifier")),
    barrelArmor: num(g("barrelArmor")),
    modes,
    optic: optics(view),
    ammo: ammoStats(magAmmo),
  };
}

function melee(view: View) {
  const mm = db.sub(view, "MeleeModes");
  if (!mm) return null;
  const out: Record<string, unknown> = {};
  for (const m of ["Default", "Heavy", "Sprint"]) {
    const v = db.sub(mm, m);
    if (!v) continue;
    out[m] = { ammo: ammoStats(str(db.prop(v, "ammo").v)), range: num(db.prop(v, "range").v) };
  }
  return out;
}

function spawn(cls: string) {
  const l = cls.toLowerCase();
  const ce = types.get(l) ?? null;
  const cont: ContainerRef[] = [...(containers.get(l) ?? []), ...(events.get(l) ?? []), ...(scriptLoot.get(l) ?? [])];
  return {
    inTypesXml: !!ce,
    nominal: ce?.nominal ?? null,
    min: ce?.min ?? null,
    category: ce?.category ?? null,
    usage: ce?.usage ?? [],
    tiers: ce?.tiers ?? [],
    tags: ce?.tags ?? [],
    presets: presets.get(l) ?? [],
    containers: cont,
  };
}

/** One resolved record for a class view; `withSpawn` adds the loot sources. */
function record(view: View, withSpawn: boolean) {
  const g = (k: string) => db.prop(view, k);
  const chain = db.chain(view);
  const defs = view.defs;
  const vanillaParent = chain.find((v) => v.defs.some((d) => d.file.startsWith("vanilla/")));
  const cat = category(view);
  const hp = db.prop(db.path(view, "DamageSystem/GlobalHealth/Health"), "hitpoints");
  const ar = armor(view);
  const cargo = arr(val(g("itemsCargoSize"))) as number[] | null;
  const src: Record<string, string | null> = {
    heatIsolation: ref(g("heatIsolation")),
    hitpoints: ref(hp),
    weight: ref(g("weight")),
    ...(ar?.src ?? {}),
  };
  const rec: Record<string, unknown> = {
    class: view.name,
    section: sectionOf(view),
    parent:
      defs
        .map((d) => d.c.parent)
        .filter(Boolean)
        .pop() ?? null,
    vanillaParent: vanillaParent?.name ?? null,
    missingBase: missingBase(view),
    chain: chain.map((v) => v.name),
    definedIn: [...new Set(defs.map((d) => d.file))],
    scope: num(val(g("scope"))),
    displayName: text(val(g("displayName")), view.name),
    descriptionShort: text(val(g("descriptionShort")), view.name),
    category: cat,
    weight: num(val(g("weight"))),
    itemSize: arr(val(g("itemSize"))),
    cargoSize: cargo,
    cargoSlots: cargo && cargo.length === 2 ? cargo[0] * cargo[1] : null,
    inventorySlot: flatStr(val(g("inventorySlot"))).filter(Boolean),
    attachments: flatStr(val(g("attachments"))),
    heatIsolation: num(val(g("heatIsolation"))),
    absorbency: num(val(g("absorbency"))),
    varWetMax: num(val(g("varWetMax"))),
    quickBarBonus: num(val(g("quickBarBonus"))),
    ragQuantity: num(val(g("ragQuantity"))),
    visibilityModifier: num(val(g("visibilityModifier"))),
    varQuantityMax: num(val(g("varQuantityMax"))),
    repairableWithKits: arr(val(g("repairableWithKits"))),
    durability: num(hp.v),
    armor: ar?.values ?? null,
  };
  const sec = sectionOf(view);
  if (sec === "CfgWeapons") rec.weapon = weapon(view);
  if (sec === "CfgMagazines")
    rec.magazine = {
      count: num(val(g("count"))),
      ammo: str(val(g("ammo"))),
      ammoItems: flatStr(val(g("ammoItems"))),
      stats: ammoStats(str(val(g("ammo")))),
    };
  if (sec === "CfgAmmo") rec.projectile = ammoStats(view.name);
  if (cat === "optic") rec.optic = optics(view);
  const me = sec === "CfgVehicles" ? melee(view) : null;
  const fistOnly = me && Object.values(me).every((m) => /^MeleeFist/i.test(String((m as { ammo?: { class?: string } }).ammo?.class ?? "")));
  if (me && Object.keys(me).length && !fistOnly) rec.melee = me;
  rec.sources = src;
  if (withSpawn) rec.spawn = spawn(view.name);
  return rec;
}

/** Every top-level class in the four sections, keyed by lowercase name. */
function allClasses(): View[] {
  const out: View[] = [];
  for (const s of SECTIONS) {
    const names = new Set<string>();
    for (const d of sections[s].defs) for (const [k, c] of d.c.classes) if (!c.ext) names.add(k);
    for (const n of names) out.push(db.sub(sections[s], n)!);
  }
  return out;
}

const all = allClasses();
const isRecordPbo = (v: View) => v.defs.some((d) => RECORD_PBOS.some((p) => d.file.startsWith(`mod/${p}/`)));
const prefixed = (v: View) => /^(stag_|jmc_)/i.test(v.name);
const inScope = (v: View) => isRecordPbo(v) || (/^stag_/i.test(v.name) && v.defs.some((d) => d.file.startsWith("mod/")));
const gear = all.filter((v) => prefixed(v) && inScope(v) && num(db.prop(v, "scope").v) === 2).map((v) => record(v, true));
gear.sort((a, b) => String(a.class).localeCompare(String(b.class)));

const outside = all
  .filter((v) => prefixed(v) && !inScope(v) && num(db.prop(v, "scope").v) === 2)
  .map((v) => `${v.name} (${v.defs[0].file})`);

const baseNames = new Set(BASELINE.map((b) => b.toLowerCase()));
for (const r of gear) if (r.vanillaParent) baseNames.add(String(r.vanillaParent).toLowerCase());
const baseline = [];
for (const n of [...baseNames].sort()) {
  const v = all.find((x) => x.name.toLowerCase() === n);
  if (!v) {
    unresolved.push(`baseline class ${n} not found in vanilla configs`);
    continue;
  }
  baseline.push(record(v, false));
}

for (const r of gear)
  for (const m of (r.weapon as { modes?: { mode: string; resolved: boolean }[] })?.modes ?? [])
    if (!m.resolved) unresolved.push(`${r.class}: fire mode class ${m.mode} not found`);
for (const r of [...gear, ...baseline])
  if (r.missingBase)
    unresolved.push(
      `${r.class}: ancestor ${r.missingBase} not in parsed configs (chain ends at ${(r.chain as string[]).at(-1) ?? r.class})`,
    );

const known = new Set(all.map((v) => v.name.toLowerCase()));
const unknownLootRefs: string[] = [];
for (const [k, refs] of [...presets].map(([k, r]) => [k, r.map((x) => `cfgrandompresets.xml preset ${x.preset}`)] as const))
  if (/^(stag_|jmc_)/.test(k) && !known.has(k)) unknownLootRefs.push(`${k}: ${refs.join(", ")}`);
for (const m of [containers, events, scriptLoot])
  for (const [k, refs] of m)
    if (/^(stag_|jmc_)/.test(k) && !known.has(k)) unknownLootRefs.push(`${k}: ${refs.flatMap((r) => r.refs).join(", ")}`);

const counts: Record<string, number> = {};
for (const r of gear) counts[String(r.category)] = (counts[String(r.category)] ?? 0) + 1;

const meta = {
  generated: new Date().toISOString(),
  mission: MISSION,
  recordPbos: RECORD_PBOS,
  configFiles: db.files.length,
  parseFailures: db.failures,
  count: gear.length,
  byCategory: counts,
  unresolved: [...new Set(unresolved)],
  unknownLootRefs,
  prefixedClassesOutsideRecordPbos: outside,
};
writeFileSync(join(DATA, "gear.json"), JSON.stringify({ meta, items: gear }, null, 1));
writeFileSync(
  join(DATA, "baseline.json"),
  JSON.stringify({ meta: { generated: meta.generated, count: baseline.length }, items: baseline }, null, 1),
);
console.log(
  JSON.stringify({
    count: gear.length,
    byCategory: counts,
    baseline: baseline.length,
    configFiles: db.files.length,
    parseFailures: db.failures.length,
    unresolved: meta.unresolved.length,
    unknownLootRefs: unknownLootRefs.length,
    outside: outside.length,
  }),
);
