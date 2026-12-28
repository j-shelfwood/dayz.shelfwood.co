/**
 * What the site consists of: the worlds the switcher lists, the sections of the Deer Isle guide, and the names of the
 * items that have a rendered picture. Every bar, index and card reads from here, so a page is added in one place.
 */
import { existsSync } from "node:fs";

/**
 * The 3D view exists only where its geometry does. The scene files hold decoded game models and stay out of the public
 * repo. WITHOUT_3D builds the site as it goes live on a machine that does have them.
 */
export const HAS_3D = !process.env.WITHOUT_3D && existsSync("public/scenes/index.json");

export type Picture = string;
export type Tab = { href: string; label: string; icon: string };
export type World = { id: string; name: string; href: string; kind: string; line: string; image: Picture; tabs: Tab[] };
/** The tab of a world that shows its map. Switching worlds on one map opens the map of the other. */
export const mapOf = ({ tabs }: World) => tabs.find((t) => t.label === "Map")?.href;

export const REPO_NASDARA = "https://github.com/j-shelfwood/nasdara-bunker-morse";

export const WORLDS: World[] = [
  {
    id: "deerisle",
    name: "Deer Isle",
    href: "/deerisle/",
    kind: HAS_3D ? "Guide, map and 3D" : "Guide and map",
    image: "deerisle",
    line: "The whole endgame quest in pictures, and every lock, key and item.",
    tabs: [
      { href: "/deerisle/quests/", label: "Quests", icon: "lucide:route" },
      ...(HAS_3D ? [{ href: "/deerisle/3d/", label: "3D", icon: "lucide:box" }] : []),
      { href: "/deerisle/map/", label: "Map", icon: "lucide:map" },
      { href: "/deerisle/world/", label: "World", icon: "lucide:mountain" },
      { href: "/deerisle/items/", label: "Items", icon: "lucide:backpack" },
    ],
  },
  {
    id: "moon",
    name: "The Moon",
    href: "/moon/",
    kind: "Interactive map",
    image: "moon",
    tabs: [{ href: "/moon/", label: "Map", icon: "lucide:map" }],
    line: "Keycards, the moonrooms floor plan, portal gates and oxygen on one map.",
  },
  {
    id: "nasdara",
    name: "Nasdara",
    href: "/nasdara/",
    kind: "Windows app",
    image: "nasdara",
    tabs: [],
    line: "Turns the bunker Morse broadcast into lock codes while you play.",
  },
];
export const world = (id: string) => WORLDS.find((w) => w.id === id)!;

/** The three written sections of the Deer Isle guide, in reading order. Each groups pages of the `deerisle` collection. */
export const SECTIONS = {
  quests: {
    title: "Quests",
    href: "/deerisle/quests/",
    lede: "One long quest leads to the reactor. The others stand on their own, and you can do them in any order.",
    groups: ["Main quest", "Side quests"],
  },
  world: {
    title: "World",
    href: "/deerisle/world/",
    lede: "What the server spawns, what is locked, and the places worth the trip.",
    groups: ["Rules of the island", "Places"],
  },
  items: {
    title: "Items and lore",
    href: "/deerisle/items/",
    lede: "What Deer Isle adds to DayZ: gear, spheres, quest items and books.",
    groups: ["Items and lore"],
  },
} as const;
export type SectionId = keyof typeof SECTIONS;

/** Items with a render in public/assets/items, by class name. */
export const ITEMS: Record<string, string> = {
  Jmc_Keycard: "Purple keycard",
  Jmc_Keycard2: "Green keycard",
  SRP_Staff_Skull_Basic: "Skull staff",
  jmc_mjolnir: "Mjolnir",
  jmc_mjolnir_head: "Mjolnir head",
  jmc_mjolnir_handle: "Mjolnir handle",
  JMC_Key_Blue: "Blue key",
  JMC_Key_Orange: "Orange key",
  JMC_Key_Yellow: "Yellow key",
  JMC_Key_Red: "Red key",
  ScientificBriefcase: "Scientific briefcase",
  ScientificBriefcaseKeys: "Briefcase keys",
  STAG_PunchedCard: "Punched card",
  STAG_PunchedCard_Level0: "Easy card",
  STAG_PunchedCard_Level2: "Hard card",
  STAG_PunchedCard_Level3: "Nightmare card",
  STAG_Crossbow: "S.T.A.G. crossbow",
  jmc_SnowOwl: "SnowOwl",
  jmc_Prototype_White: "White Prototype",
  jmc_Prototype_Red: "Red Prototype",
  STAG_Clothing_PlateCarrier_PT: "PT plate carrier",
  STAG_Clothing_BallisticHelmet: "S.T.A.G. helmet",
  STAG_Clothing_M65_Jacket_PT: "PT M65 jacket",
  jmc_Boat_STAG_Black: "S.T.A.G. boat",
  STAG_NBC_Hood_Black: "NBC hood",
};
