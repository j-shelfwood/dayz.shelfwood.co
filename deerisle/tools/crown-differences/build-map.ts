#!/usr/bin/env bun
/**
 * Writes src/maps/data/crown-differences.json: what The Crown #1 adds to or changes on Deer Isle, compared with the
 * stock 6.1 mission (cfgeventspawns.xml) and the mod's own defaults (Airdrop.c, DivingLootConfig.c).
 * A Crown site counts as different when no stock site of the same type lies within SAME metres.
 *
 * Input: crown/web/map.json is the JSON behind Crown's interactive map (window.CROWN_MAP_DATA).
 * Usage: bun deerisle/tools/crown-differences/build-map.ts
 */
import { dirname, join } from "node:path";

import { CROWN, MISSION, QUEST } from "../workdirs.ts";
const SAME = 25;

type Point = { x: number; z: number };
type Site = Point & {
  type: string;
  name: string;
  detail: string;
  status: string;
  requiredKey?: string;
  tier?: number;
  specialTier?: string;
  subtype?: string;
};
type Mark = Point & {
  name: string;
  badge: string;
  color: string;
  note: string;
  facts: [string, string][];
  faded?: boolean;
  square?: boolean;
};
type Layer = { id: string; title: string; blurb: string; on: boolean; marks: Mark[] };

const crown = await Bun.file(`${CROWN}/map.json`).json();
const sites: Site[] = crown.locations;
const of = (type: string) => sites.filter((s) => s.type === type);
const nearest = (p: Point, list: Point[]) => Math.min(...list.map((q) => Math.hypot(p.x - q.x, p.z - q.z)));

const spawns = await Bun.file(`${MISSION}/cfgeventspawns.xml`).text();
const stockEvent = (...names: string[]): Point[] =>
  names.flatMap((n) => {
    const body = spawns.match(new RegExp(`<event name="${n}">([\\s\\S]*?)</event>`))?.[1] ?? "";
    return [...body.matchAll(/<pos\s+x="\s*([-\d.]+)\s*"\s+(?:y="[^"]*"\s+)?z="\s*([-\d.]+)\s*"/g)].map((m) => ({ x: +m[1], z: +m[2] }));
  });
const diving = await Bun.file(`${QUEST}/DeerIsle_FinderOuter.pbo/scripts/4_world/DivingLootConfig.c`).text();
const airdropSource = await Bun.file(`${QUEST}/JMC_EG.pbo/Scripts/4_World/Airdrop/Airdrop.c`).text();
const stockAirdrops = [
  ...airdropSource.matchAll(/^\s*cfg\.DropPoints\.Insert\(JMCAirdropDropPoint\.Create\("([^"]*)",\s*([\d.]+),\s*([\d.]+)\)/gm),
].map((m) => ({ name: m[1], x: +m[2], z: +m[3] }));

/** Event types Crown takes over from the stock mission. The build stops when one of them starts to differ. */
const SHARED: [string, string, Point[]][] = [
  ["helicrash", "heli crashes", stockEvent("StaticHeliCrash")],
  ["plankpile", "plank piles", stockEvent("ItemPlanks")],
  [
    "dive",
    "sunken crates",
    [...diving.matchAll(/^\s*g_DivingLootConfig\.containerSpawnLocations\.Insert\("([-\d.]+) [-\d.]+ ([-\d.]+)"\)/gm)].map((m) => ({
      x: +m[1],
      z: +m[2],
    })),
  ],
  ["supplyvan", "supply vans", stockEvent("StaticVanAmbulance", "StaticVanPinkies")],
  ["submarine", "submarines", stockEvent("StaticBoatSubmarine")],
  ["camp", "camps", stockEvent("StaticSurvivorCamps")],
  ["militaryconvoy", "military convoys", stockEvent("StaticConvoys")],
  ["policeconvoy", "police convoys", stockEvent("StaticPoliceCheckpoints")],
  ["trainwreck", "train wrecks", stockEvent("StaticWreckedTrains")],
  ["scientist", "scientist sites", stockEvent("StaticScientist")],
];
const shared = SHARED.map(([type, label, stock]) => {
  const mine = of(type);
  if (!stock.length || mine.length !== stock.length || mine.some((s) => nearest(s, stock) > SAME))
    throw new Error(`${type}: Crown ${mine.length} vs stock ${stock.length}, no longer the same sites`);
  return `${mine.length} ${label}`;
});

const TIER = ["", "#9e9e9e", "#66bb6a", "#42a5f5", "#ab47bc", "#ffa726"];
const delay = (s: Site) => s.detail.match(/Door opening delay: (\d+) minutes/)?.[1];
const prose = (s: Site) => s.detail.replace(/\s*Door opening delay:.*$/, "");
const room = (s: Site, badge: string, color: string): Mark => ({
  x: s.x,
  z: s.z,
  name: s.name,
  badge,
  color,
  note: prose(s),
  facts: [
    ["Key", s.requiredKey!],
    ["Door opens after", `${delay(s)} min`],
  ],
});

const PRISON = "AREA 42 Prison";
const RIG = "Deepwater Oil Rig";
const special = of("specialkeyroom");
const find = (name: string) =>
  special.find((s) => s.name === name) ??
  (() => {
    throw new Error(`no site ${name}`);
  })();
const alcatraz = of("poi").find((s) => s.name === "Alcatraz")!;

const extraDrops = of("airdrop").filter((s) => nearest(s, stockAirdrops) > SAME);
const missingDrops = stockAirdrops.filter((s) => nearest(s, of("airdrop")) > SAME);

const COLOURS: Record<string, string> = { red: "#ef5350", blue: "#42a5f5", yellow: "#ffee58", orange: "#ffa726" };

const layers: Layer[] = [
  {
    id: "rooms",
    title: "Tier keyrooms",
    on: true,
    blurb: "Locked rooms, each with its own key. The number is the loot tier.",
    marks: of("keyroom")
      .sort((a, b) => a.tier! - b.tier!)
      .map((s) => room(s, String(s.tier), TIER[s.tier!])),
  },
  {
    id: "special",
    title: "Special keyrooms",
    on: true,
    blurb: "Themed rooms behind CROWN access cards, two random weapon caches, and the Crown Key room inside KMUC.",
    marks: [
      ...special
        .filter((s) => s.name !== PRISON)
        .map((s) => {
          const mark = room(s, s.specialTier ? s.specialTier.replace(/^0/, "") : "♛", "#ffd54f");
          if (s.name === RIG) mark.note += " The rig has been a toxic zone since the 13 December wipe, so bring full NBC gear.";
          return mark;
        }),
      {
        x: alcatraz.x,
        z: alcatraz.z,
        name: "Prison keyroom (Alcatraz)",
        badge: "5",
        color: "#ffd54f",
        note: "Moved here from AREA 42 on 13 December, with a bigger loot pool. The marker is Alcatraz itself: Crown has not published which door.",
        facts: [["Key", find(PRISON).requiredKey!]],
      },
      {
        x: find(PRISON).x,
        z: find(PRISON).z,
        name: "Old Prison keyroom (AREA 42)",
        badge: "×",
        color: "#757575",
        faded: true,
        note: "Where the Prison room was until 13 December. Crown's own map still shows it here.",
        facts: [],
      },
    ],
  },
  {
    id: "containers",
    title: "Locked containers",
    on: true,
    blurb: "Three possible sites per colour, one active per colour. Opening destroys the key.",
    marks: of("container").map((s) => ({
      x: s.x,
      z: s.z,
      name: s.name,
      badge: "C",
      color: COLOURS[s.subtype!],
      square: true,
      note: "Possible site. Only one container of this colour is up at a time.",
      facts: [["Key", `${s.requiredKey}, single use`]],
    })),
  },
  {
    id: "mixers",
    title: "Concrete mixers",
    on: true,
    blurb: "Public mixers for base building. Emptied at every restart.",
    marks: crown.ConcreteMixer.PublicMixers.map((m: { Position: number[] }) => ({
      x: m.Position[0],
      z: m.Position[2],
      name: "Concrete mixer",
      badge: "M",
      color: "#ffffff",
      note: "Fit a spark plug and a charged battery. Neither is used up.",
      facts: [
        ["Per batch", "1 cement bag + 8 stones"],
        ["Gives", "2 concrete blocks in 3 min"],
      ],
    })),
  },
  {
    id: "drops",
    title: "Changed airdrop zones",
    on: true,
    blurb: "Drop points Crown moved or added. The other airdrop points match the stock list.",
    marks: extraDrops.map((s) => ({
      x: s.x,
      z: s.z,
      name: `Airdrop: ${s.name}`,
      badge: "↓",
      color: "#80deea",
      note: "Drop point on Crown that the stock list does not have.",
      facts: [["Nearest stock point", `${Math.round(nearest(s, stockAirdrops))} m away`]],
    })),
  },
  {
    id: "gone",
    title: "Stock airdrop zones not used",
    on: false,
    blurb: "On the stock list, missing on Crown.",
    marks: missingDrops.map((s) => ({
      x: s.x,
      z: s.z,
      name: `Not on Crown: ${s.name}`,
      badge: "×",
      color: "#757575",
      faded: true,
      note: "Stock airdrop point that Crown does not use.",
      facts: [],
    })),
  },
];
for (const l of layers)
  for (const m of l.marks) {
    m.x = Math.round(m.x);
    m.z = Math.round(m.z);
  }

const data = { size: crown.worldSize, reviewed: crown.reviewedAt, shared, layers };
const out = join(dirname(dirname(import.meta.dir)), "../src/maps/data/crown-differences.json");
await Bun.write(out, JSON.stringify(data) + "\n");
console.log(JSON.stringify({ out, shared, layers: Object.fromEntries(layers.map((l) => [l.id, l.marks.length])) }));
