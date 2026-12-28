/** Which gear stands in which table of the S.T.A.G. page, and the columns between the item's name and where it is found. */
import { gear, kilograms, number, percent, type Gear } from "./gear";

type Column = { head: string; text: (item: Gear) => string | number | undefined; numeric?: boolean };
export type GearTable = {
  title: string;
  /** Head of the first column, when it is not "Item". */
  singular?: string;
  /** Address of the heading, when the page links to it. */
  id?: string;
  rows: Gear[];
  columns: Column[];
  /** Puts the description under the name. */
  described?: boolean;
  /** Adds the vanilla item it is based on. */
  compared?: boolean;
};

const weight: Column = { head: "kg", text: (r) => kilograms(r.weight), numeric: true };
const slug = (title: string) => title.toLowerCase().replace(/[^a-z]+/g, "-");
const of = (category: string) => gear.filter((r) => r.category === category);

const SLOTS = {
  Headgear: "Helmets and hats",
  Mask: "Masks",
  Body: "Jackets",
  Vest: "Vests and plate carriers",
  Gloves: "Gloves",
  Legs: "Pants",
  Feet: "Boots",
  Back: "Backpacks",
  Armband: "Armbands",
};
const stats: Column[] = [
  { head: "Bullet", text: (r) => percent(r.armor?.Projectile?.health), numeric: true },
  { head: "Melee", text: (r) => percent(r.armor?.Melee?.health), numeric: true },
  { head: "Infected", text: (r) => percent(r.armor?.Infected?.health), numeric: true },
  { head: "HP", text: (r) => number(r.durability), numeric: true },
  { head: "Insulation", text: (r) => number(r.heatIsolation), numeric: true },
  { head: "Slots", text: (r) => r.cargoSlots || "", numeric: true },
  weight,
];
/** Damage let through; without armour an item sorts last. */
const bullet = (r: Gear) => r.armor?.Projectile?.health ?? 9;
const clothing: GearTable[] = Object.entries(SLOTS).map(([slot, title]) => ({
  title,
  id: slug(title),
  rows: of(`clothing:${slot}`).toSorted((a, b) => bullet(a) - bullet(b) || (b.cargoSlots ?? 0) - (a.cargoSlots ?? 0)),
  columns: stats,
  compared: true,
}));

const weapons: GearTable[] = [
  {
    title: "Weapons",
    singular: "Weapon",
    rows: of("weapon"),
    described: true,
    columns: [
      { head: "Magazines", text: (r) => r.weapon?.magazines?.join(", ") },
      { head: "Modes", text: (r) => r.weapon?.modes?.map((m) => m.mode).join(", ") },
      {
        head: "Ammo",
        text: ({ weapon }) =>
          weapon?.ammo && `${weapon.ammo.class}: ${weapon.ammo.damage?.health ?? ""} damage, ${weapon.ammo.initSpeed ?? ""} m/s`,
      },
      weight,
    ],
  },
  {
    title: "Magazines",
    singular: "Magazine",
    rows: of("mag"),
    columns: [
      { head: "Rounds", text: (r) => r.magazine?.count ?? "", numeric: true },
      { head: "Ammo", text: (r) => r.magazine?.ammoItems?.join(", ") },
      weight,
    ],
  },
  {
    title: "Optics",
    singular: "Optic",
    rows: of("optic"),
    columns: [
      { head: "Zoom", text: (r) => r.optic?.discreteFov?.map((view) => `${view.split("/")[1]}x`).join(" / ") },
      {
        head: "Range marks",
        text: ({ optic }) => (optic?.discreteDistance?.length ? `${optic.discreteDistance[0]} to ${optic.discreteDistance.at(-1)} m` : ""),
      },
      weight,
    ],
  },
];

const others: [title: string, belongs: (category: string) => boolean][] = [
  ["Tools, medical and other items", (c) => ["item", "ammo", "projectile"].includes(c)],
  ["Attachments", (c) => c.startsWith("attachment")],
  ["Food and drink", (c) => c === "food"],
  ["Vehicles", (c) => c === "vehicle"],
];
const items: GearTable[] = others.map(([title, belongs]) => ({
  title,
  id: slug(title),
  rows: gear.filter((r) => belongs(r.category)),
  columns: [{ head: "Description", text: (r) => r.descriptionShort }, weight],
}));

export const GEAR_TABLES = { clothing, weapons, items };
