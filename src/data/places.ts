/**
 * The places of Deer Isle that carry a pin, on the map and in the guide pages. A place is written here once; a page
 * names it by its id. The steps of the main quest are places too, with their number as badge (data/quest.ts).
 */
import { quest, type Step } from "./quest";

export type PlaceKind = "lock" | "radar" | "scientist" | "place";
export type Place = {
  id: string;
  name: string;
  /** World x, z in metres. */
  at: [x: number, z: number];
  badge: string;
  /** Only for the coloured keys, whose colour is the game's own. */
  colour?: string;
  line?: string;
  /** Guide page that tells more. */
  guide: string;
};

const KEYS = "/deerisle/quests/arctica-keys/";
const CARGO = "/deerisle/quests/sunken-cargo/";
const RIGS = "/deerisle/places/oil-rigs/";
const BRIEFCASE = "/deerisle/quests/scientific-briefcase/";

const radar = (id: string, n: number, key: string, colour: string, at: Place["at"]): Place => ({
  id: `radar-${id}`,
  name: `Radar station ${n}: ${key} key`,
  at,
  badge: key[0],
  colour,
  line: "Stays on for 30 minutes. All four on at once open the portals.",
  guide: KEYS,
});
const scientist = (n: number, at: Place["at"], where = ""): Place => ({
  id: `scientist-${n}`,
  name: `Frozen scientist${where && ` (${where})`}`,
  at,
  badge: "F",
  line: "One of nine spots where the scientific briefcase can lie. One is in the world at a time.",
  guide: BRIEFCASE,
});

export const PLACES: Record<PlaceKind, Place[]> = {
  lock: [
    {
      id: "x65",
      name: "X65 sphere: calls Smokey",
      at: [13999, 2156],
      badge: "X",
      line: "On a lab table in the tower of Barringer Crater, inside the gas zone. Throw it with the staff at hand.",
      guide: "/deerisle/quests/road-to-the-endgame/#mjolnir-handle",
    },
    {
      id: "carrier-door",
      name: "Carrier loot room: Green keycard",
      at: [13219, 15527],
      badge: "G",
      line: "The card is used up. The ship lies in a permanent gas zone.",
      guide: "/deerisle/quests/carrier/",
    },
    {
      id: "crypt-ice",
      name: "Arctic Crypt entrance: Mjolnir",
      at: [15623, 14857],
      badge: "M",
      line: "Mjolnir breaks the ice, which grows back after 15 minutes.",
      guide: "/deerisle/quests/road-to-the-endgame/#light-the-staff",
    },
    {
      id: "crypt-door",
      name: "Arctic Crypt door: lever",
      at: [15640, 14744],
      badge: "L",
      line: "The lever is in one of 8 spots in the crypt, new at every restart.",
      guide: "/deerisle/quests/road-to-the-endgame/#light-the-staff",
    },
    {
      id: "pcm",
      name: "PCM machines: punched cards",
      at: [2698, 3461],
      badge: "C",
      line: "Change the difficulty of a punched card.",
      guide: "/deerisle/quests/endgame/#difficulty",
    },
  ],
  radar: [
    radar("blue", 1, "Blue", "#5b9dff", [14461, 15676]),
    radar("orange", 2, "Orange", "#ff9a3c", [13470, 14776]),
    radar("yellow", 3, "Yellow", "#ffe14d", [13435, 13034]),
    radar("red", 4, "Red", "#ff6259", [14714, 13799]),
    {
      id: "eye-portal",
      name: "EYE portal",
      at: [13540, 13754],
      badge: "E",
      line: "Opens when all four stations run, and leads to 12873, 12815.",
      guide: KEYS,
    },
  ],
  scientist: [
    scientist(1, [14073, 15716]),
    scientist(2, [14468, 15681], "by the Blue station"),
    scientist(3, [13512, 14745], "by the Orange station"),
    scientist(4, [13422, 13035], "by the Yellow station"),
    scientist(5, [14723, 13778], "by the Red station"),
    scientist(6, [14942, 13603]),
    scientist(7, [15569, 13837]),
    scientist(8, [13856, 12654], "shoreline"),
    scientist(9, [12835, 12917], "shoreline"),
  ],
  place: [
    {
      id: "deepwater",
      name: "Deepwater",
      at: [1663, 12709],
      badge: "D",
      line: "The largest oil rig, with the most military loot.",
      guide: RIGS,
    },
    {
      id: "rogue-wave",
      name: "Rogue Wave",
      at: [2149, 14621],
      badge: "R",
      line: "Oil rig in the middle of the sunken cargo spots.",
      guide: RIGS,
    },
    {
      id: "horizon",
      name: "Horizon",
      at: [4133, 15465],
      badge: "H",
      line: "Oil rig with a wrecked ship, cranes and containers.",
      guide: RIGS,
    },
    {
      id: "piper-alpha",
      name: "Piper Alpha",
      at: [3509, 12441],
      badge: "P",
      line: "Oil rig with about 30 military cases on deck.",
      guide: RIGS,
    },
    { id: "tickets", name: "Ticket readers", at: [8302, 13369], badge: "T", line: "A boat or a diving tank for a ticket.", guide: CARGO },
    { id: "ticket-boat", name: "Boat spawns here", at: [8341, 13432], badge: "B", guide: CARGO },
    { id: "ticket-tank", name: "Diving tank spawns here", at: [8298, 13423], badge: "D", guide: CARGO },
    {
      id: "tisy",
      name: "Tisy launch control",
      at: [12101, 15238],
      badge: "L",
      line: "A military bunker that needs no key.",
      guide: "/deerisle/places/tisy-launch-control/",
    },
    { id: "stag-boat", name: "S.T.A.G. boat spawn point", at: [11997, 15180], badge: "B", guide: "/deerisle/places/tisy-launch-control/" },
  ],
};

/** The place of a quest step: where its route ends, else the middle of its marks. */
export function stepPlace(step: Step): [x: number, z: number] {
  if (step.goal) return [step.goal[0], step.goal[2]];
  const spots = step.spots!;
  if (step.names) return [spots[0][0], spots[0][2]];
  const middle = (k: 0 | 2) => spots.reduce((sum, s) => sum + s[k], 0) / spots.length;
  return [middle(0), middle(2)];
}
const ROAD = "/deerisle/quests/road-to-the-endgame/";
export const questPlaces: Place[] = quest.map((s, i) => ({
  id: s.id,
  name: s.title,
  at: stepPlace(s),
  badge: String(i + 1),
  line: s.line,
  guide: `${ROAD}#${s.id}`,
}));

const byId = new Map([...questPlaces, ...Object.values(PLACES).flat()].map((p) => [p.id, p]));
export function place(id: string): Place {
  const found = byId.get(id);
  if (!found) throw new Error(`no place "${id}"`);
  return found;
}
