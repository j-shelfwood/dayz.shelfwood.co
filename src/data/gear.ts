/**
 * The S.T.A.G. gear, from deerisle/data/gear.json and baseline.json (written by deerisle/tools/gear/extract.ts), with
 * where each item comes from and which vanilla item it improves on. GearTable.astro lays it out.
 */
import { readdirSync } from "node:fs";
import baseline from "../../deerisle/data/baseline.json";
import extracted from "../../deerisle/data/gear.json";

type Armor = Partial<Record<"Projectile" | "Melee" | "Infected", { health?: number }>>;
type Spawn = {
  nominal?: number;
  usage?: string[];
  /** Loot presets that hold the item, and the infected that carry them. */
  presets?: { presetChance?: number; itemChance?: number; usedBy?: string[] }[];
  containers?: { source: string; container: string; chance: number }[];
};
export type Gear = {
  class: string;
  displayName: string;
  descriptionShort?: string;
  category: string;
  vanillaParent?: string;
  /** Grams. */
  weight?: number;
  cargoSlots?: number | null;
  heatIsolation?: number | null;
  durability?: number | null;
  armor?: Armor | null;
  weapon?: { magazines?: string[]; modes?: { mode: string }[]; ammo?: { class: string; damage?: { health?: number }; initSpeed?: number } };
  magazine?: { count?: number | null; ammoItems?: string[] };
  optic?: { discreteFov?: string[]; discreteDistance?: number[] };
  spawn?: Spawn;
};
export const gear = extracted.items as unknown as Gear[];
const vanilla = new Map((baseline.items as unknown as Gear[]).map((item) => [item.class, item]));

const pictures = new Set(readdirSync("public/assets/items").map((file) => file.replace(/\.webp$/, "")));
export const pictureOf = ({ class: id }: Gear) => (pictures.has(id) ? `/assets/items/${id}.webp` : null);

export const percent = (share?: number) => (share == null ? "" : `${Math.round(share * 100)} %`);
export const number = (value?: number | null) => (value == null ? "" : String(Number(value.toFixed(2))));
export const kilograms = (grams?: number) => (grams == null ? "" : (grams / 1000).toFixed(grams < 1000 ? 2 : 1));

/** A place an item can come from; name is linked when there is a page about it. */
export type Source = { name: string; href?: string; note?: string };

function carriedBy(infected: string): string {
  if (infected.includes("Temp")) return "temple soldiers";
  if (infected.startsWith("InfectedSoldierHardJMC")) return "S.T.A.G. soldiers";
  return infected.replace(/ \(.*/, "");
}
/** Small chances keep two decimals, others one at most. */
const chance = (share: number) => `${share >= 0.01 ? Math.round(share * 1000) / 10 : (share * 100).toFixed(2)} %`;

function containerSource({ source, container, chance: share }: NonNullable<Spawn["containers"]>[number]): Source {
  if (container === "ScientificBriefcase") {
    return { name: "briefcase", href: "/deerisle/quests/scientific-briefcase/", note: `${Math.round(share * 100)} %` };
  }
  if (container === "STAG_FirstAidKit") return { name: "S.T.A.G. first aid kit" };
  if (source.startsWith("Carrier")) {
    return { name: "carrier room", href: "/deerisle/quests/carrier/", note: container === "guaranteed_loot" ? "(always)" : undefined };
  }
  if (source.startsWith("Diving")) {
    return { name: "sunken cargo", href: "/deerisle/quests/sunken-cargo/", note: container.includes("Elite") ? "(elite)" : undefined };
  }
  if (source.startsWith("Endgame rewards"))
    return { name: `${container.split(".")[0]} reward`, href: "/deerisle/quests/endgame/#leaving-and-rewards" };
  if (source.startsWith("Endgame gate")) return { name: "reactor gate" };
  if (source.startsWith("Endgame soldier")) return { name: "endgame soldiers" };
  if (source === "Airdrop") return { name: "airdrops" };
  if (source === "db/events.xml") return { name: `vehicle event ${container}` };
  return { name: source };
}

/** Every place an item can come from, each once: the world, infected, containers and scripts. */
export function sources({ spawn = {} }: Gear): Source[] {
  const { nominal = 0, usage = [], presets = [], containers = [] } = spawn;
  const all: Source[] = [];
  if (nominal > 0) all.push({ name: `world loot (limit ${nominal}${usage.length ? `, ${usage.join("/")}` : ""})` });
  for (const { presetChance = 1, itemChance = 1, usedBy = [] } of presets) {
    for (const infected of new Set(usedBy.map(carriedBy))) all.push({ name: `${infected} ${chance(presetChance * itemChance)}` });
  }
  all.push(...containers.map(containerSource));
  return [...new Map(all.map((s) => [`${s.name} ${s.note ?? ""}`, s])).values()];
}

/** The vanilla item a piece is built on, with the same stats, so the gain is visible. */
export function basedOn(item: Gear): { name: string; stats: string[] } | null {
  const base = item.vanillaParent && vanilla.get(item.vanillaParent);
  if (!base || base.class === item.class || !base.displayName) return null;
  const bullet = base.armor?.Projectile?.health;
  const stats = [
    bullet != null && `${percent(bullet)} bullet`,
    base.durability != null && `${base.durability} HP`,
    base.heatIsolation != null && `ins ${number(base.heatIsolation)}`,
    base.cargoSlots && `${base.cargoSlots} slots`,
  ];
  return { name: base.displayName, stats: stats.filter((s): s is string => Boolean(s)) };
}
