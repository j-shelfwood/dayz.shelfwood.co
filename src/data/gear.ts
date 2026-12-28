/**
 * Renders the S.T.A.G. gear tables for the S.T.A.G. gear page from deerisle/data/gear.json and
 * baseline.json (written by deerisle/tools/gear/extract.ts). Used by
 * GearTable.astro, where part is clothing, weapons or items.
 */
import { readdirSync } from "node:fs";
import baseline from "../../deerisle/data/baseline.json";
import extracted from "../../deerisle/data/gear.json";
const gear = extracted.items as unknown as Rec[];
const vanilla = new Map((baseline.items as unknown as Rec[]).map((r) => [r.class, r]));

type Armor = Record<string, { health?: number; blood?: number; shock?: number }> | null;
type Rec = {
  class: string; displayName: string; descriptionShort?: string; category: string; vanillaParent?: string;
  weight?: number; cargoSlots?: number | null; heatIsolation?: number | null; durability?: number | null; armor?: Armor;
  weapon?: any; magazine?: any; optic?: any; spawn?: any;
};

const esc = (s: string) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/\|/g, "&#124;");
const kg = (g?: number) => (g == null ? "" : (g / 1000).toFixed(g < 1000 ? 2 : 1));
const pct = (v?: number) => (v == null ? "" : `${Math.round(v * 100)} %`);
const num = (v?: number | null) => (v == null ? "" : String(+v.toFixed(2)));
const images = new Set(readdirSync("public/assets/items").map((f) => f.replace(/\.webp$/, "")));
const thumb = (c: string) => images.has(c) ? `<img class="item-thumb" src="/assets/items/${c}.webp" alt="" width="64" height="64" loading="lazy">` : "";
const name = (r: Rec) => `<div class="item-name">${thumb(r.class)}<div><b>${esc(r.displayName || r.class)}</b><br><code>${r.class}</code></div></div>`;

/** One short line per place the item can come from: loot presets on infected, containers, scripts. */
function sources(r: Rec): string {
  const s = r.spawn ?? {};
  const out = new Set<string>();
  if (s.nominal > 0) out.add(`world loot (limit ${s.nominal}${s.usage?.length ? `, ${s.usage.join("/")}` : ""})`);
  const who = (u: string) => (u.includes("Temp") ? "temple soldiers" : u.startsWith("InfectedSoldierHardJMC") ? "S.T.A.G. soldiers" : u.replace(/ \(.*/, ""));
  for (const p of s.presets ?? []) {
    const c = (p.presetChance ?? 1) * (p.itemChance ?? 1);
    for (const u of new Set<string>((p.usedBy ?? []).map(who))) out.add(`${u} ${c >= 0.01 ? Math.round(c * 1000) / 10 : (c * 100).toFixed(2)} %`);
  }
  for (const c of s.containers ?? []) {
    const src: string = c.source;
    if (c.container === "ScientificBriefcase") out.add(`<a href="/deerisle/quests/scientific-briefcase/">briefcase</a> ${Math.round(c.chance * 100)} %`);
    else if (c.container === "STAG_FirstAidKit") out.add("S.T.A.G. first aid kit");
    else if (src.startsWith("Carrier")) out.add(`<a href="/deerisle/quests/carrier/">carrier room</a>${c.container === "guaranteed_loot" ? " (always)" : ""}`);
    else if (src.startsWith("Diving")) out.add(`<a href="/deerisle/quests/sunken-cargo/">sunken cargo</a>${c.container.includes("Elite") ? " (elite)" : ""}`);
    else if (src.startsWith("Endgame rewards")) out.add(`<a href="/deerisle/quests/endgame/#leaving-and-rewards">${c.container.split(".")[0]} reward</a>`);
    else if (src.startsWith("Endgame gate")) out.add("reactor gate");
    else if (src.startsWith("Endgame soldier")) out.add("endgame soldiers");
    else if (src === "Airdrop") out.add("airdrops");
    else if (src === "db/events.xml") out.add(`vehicle event ${c.container}`);
    else out.add(src);
  }
  return [...out].join(", ") || "<span class=\"meta\">no loot source</span>";
}

/** Vanilla item each S.T.A.G. piece is built on, with the same stats, so the gain is visible. */
function versus(r: Rec): string {
  const v = r.vanillaParent && vanilla.get(r.vanillaParent);
  if (!v || v.class === r.class || !v.displayName) return "";
  const p = v.armor?.Projectile?.health;
  const bits = [p != null ? `${pct(p)} bullet` : "", v.durability != null ? `${v.durability} HP` : "", v.heatIsolation != null ? `ins ${num(v.heatIsolation)}` : "", v.cargoSlots ? `${v.cargoSlots} slots` : ""].filter(Boolean);
  return `${esc(v.displayName || v.class)}${bits.length ? `<br><span class="meta">${bits.join(" · ")}</span>` : ""}`;
}

const table = (head: string[], rows: string[][], numeric: number[] = []) =>
  `<div class="table-scroll"><table><thead><tr>${head.map((h, i) => `<th${numeric.includes(i) ? ' class="n"' : ""}>${h}</th>`).join("")}</tr></thead><tbody>${rows
    .map((r) => `<tr>${r.map((c, i) => `<td${numeric.includes(i) ? ' class="n"' : ""}>${c}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;

const SLOTS: [string, string][] = [["Headgear", "Helmets and hats"], ["Mask", "Masks"], ["Body", "Jackets"], ["Vest", "Vests and plate carriers"], ["Gloves", "Gloves"], ["Legs", "Pants"], ["Feet", "Boots"], ["Back", "Backpacks"], ["Armband", "Armbands"]];

function clothing(): string {
  return SLOTS.map(([slot, title]) => {
    const rows = gear.filter((r) => r.category === `clothing:${slot}`).sort((a, b) => (a.armor?.Projectile?.health ?? 9) - (b.armor?.Projectile?.health ?? 9) || (b.cargoSlots ?? 0) - (a.cargoSlots ?? 0));
    if (!rows.length) return "";
    return `<h3 id="${title.toLowerCase().replace(/[^a-z]+/g, "-")}">${title}</h3>` + table(
      ["Item", "Bullet", "Melee", "Infected", "HP", "Insulation", "Slots", "kg", "Based on (vanilla)", "Where from"],
      rows.map((r) => [name(r), pct(r.armor?.Projectile?.health), pct(r.armor?.Melee?.health), pct(r.armor?.Infected?.health), num(r.durability), num(r.heatIsolation), r.cargoSlots ? String(r.cargoSlots) : "", kg(r.weight), versus(r), sources(r)]),
      [1, 2, 3, 4, 5, 6, 7],
    );
  }).join("");
}

function weapons(): string {
  const w = gear.filter((r) => r.category === "weapon");
  const mags = gear.filter((r) => r.category === "mag");
  const optics = gear.filter((r) => r.category === "optic");
  const ammoLine = (a: any) => (a ? `${esc(a.class)}: ${a.damage?.health ?? ""} damage, ${a.initSpeed ?? ""} m/s` : "");
  return `<h3>Weapons</h3>` + table(
    ["Weapon", "Magazines", "Modes", "Ammo", "kg", "Where from"],
    w.map((r) => [name(r) + (r.descriptionShort ? `<br><span class="meta">${esc(r.descriptionShort)}</span>` : ""), esc((r.weapon?.magazines ?? []).join(", ")), esc((r.weapon?.modes ?? []).map((m: any) => m.mode).join(", ")), ammoLine(r.weapon?.ammo), kg(r.weight), sources(r)]),
    [4],
  ) + `<h3>Magazines</h3>` + table(
    ["Magazine", "Rounds", "Ammo", "kg", "Where from"],
    mags.map((r) => [name(r), r.magazine?.count != null ? String(r.magazine.count) : "", esc(r.magazine?.ammoItems?.join(", ") ?? ""), kg(r.weight), sources(r)]),
    [1, 3],
  ) + `<h3>Optics</h3>` + table(
    ["Optic", "Zoom", "Range marks", "kg", "Where from"],
    optics.map((r) => [name(r), esc((r.optic?.discreteFov ?? []).map((f: string) => f.split("/")[1] + "x").join(" / ")), r.optic?.discreteDistance?.length ? `${r.optic.discreteDistance[0]} to ${r.optic.discreteDistance.at(-1)} m` : "", kg(r.weight), sources(r)]),
    [3],
  );
}

function items(): string {
  const groups: [string, (r: Rec) => boolean][] = [
    ["Tools, medical and other items", (r) => r.category === "item" || r.category === "ammo" || r.category === "projectile"],
    ["Attachments", (r) => r.category.startsWith("attachment")],
    ["Food and drink", (r) => r.category === "food"],
    ["Vehicles", (r) => r.category === "vehicle"],
  ];
  return groups.map(([title, f]) => {
    const rows = gear.filter(f);
    return rows.length ? `<h3 id="${title.toLowerCase().replace(/[^a-z]+/g, "-")}">${title}</h3>` + table(["Item", "Description", "kg", "Where from"], rows.map((r) => [name(r), esc(r.descriptionShort ?? ""), kg(r.weight), sources(r)]), [2]) : "";
  }).join("");
}

export default function (part = "clothing"): string {
  return ({ clothing, weapons, items } as Record<string, () => string>)[part]();
}
