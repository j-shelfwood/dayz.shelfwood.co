/**
 * The questline as stops, read by the guide, the quest strip on the overview and the 3D view. Facts come from the
 * Deer Isle datamine (~/Projects/dayz/deerisle-quest/QUESTLINE.md) and the server scripts. A stop's id is its address
 * in the guide and in the 3D view (#skull-staff).
 */
/** World position in metres: x, height, z. */
export type Spot = [x: number, height: number, z: number];

export type Step = {
  id: string;
  title: string;
  /** Scene file in public/scenes the stop plays in. */
  scene: string;
  line?: string;
  /** Classes of the items the stop asks for and hands out. */
  needs?: string[];
  gets?: string[];
  /** Guide page, when it differs from the chapter's. */
  guide?: string;
  /** Names of computed routes, walked one after the other to goal. */
  route?: string[];
  goal?: Spot;
  /** Name of the goal marker, when it differs from the title. */
  end?: string;
  /** Draws a fire bowl at the goal. */
  bowl?: boolean;
  /** Markers, and their names in the same order. A stop without route or spots shows the crate spots of its scene. */
  spots?: Spot[];
  names?: string[];
  /** Distance of the orbiting camera. */
  r?: number;
  /** Height above the highest marker at which the picture is cut open. */
  cut?: number;
};

export type Chapter = { name: string; guide?: string; steps: Step[] };

/** Tables in the prison on which the Purple keycard can lie. */
const TABLES: Spot[] = [
  [15735.12, 46.79, 4847.67],
  [15731.99, 51.85, 4844.14],
  [15737.18, 46.75, 4861.55],
  [15735.23, 51.82, 4880.86],
  [15734.25, 51.81, 4867.64],
  [15738.17, 51.83, 4872.55],
  [15736.74, 46.79, 4880.51],
  [15736.09, 46.78, 4873.36],
  [15741.46, 46.78, 4910.81],
  [15738.41, 51.84, 4900.71],
  [15737.24, 51.84, 4904.42],
  [15739.57, 51.86, 4917.08],
  [15739.92, 46.78, 4900.56],
  [15740.06, 46.78, 4902.24],
  [15759.04, 16.94, 4764.09],
  [15751.54, 16.95, 4743.71],
  [15761.47, 40.55, 4746.93],
  [15759.1, 16.94, 4739.68],
  [15761.5, 40.56, 4755.4],
  [15760.39, 16.94, 4751.82],
  [15752.59, 16.95, 4755.42],
  [15760.38, 16.94, 4780.1],
  [15751.52, 16.95, 4784.6],
  [15751.52, 16.95, 4771.76],
  [15745.87, 46.77, 4819.74],
  [15758.08, 46.76, 4815.1],
  [15745.02, 46.77, 4809.88],
  [15752.87, 51.85, 4851.4],
  [15751.13, 46.79, 4835.32],
  [15754.91, 51.85, 4859.72],
  [15753.18, 51.85, 4842.3],
  [15750.6, 46.77, 4854.95],
  [15756.25, 51.85, 4878.69],
  [15753.14, 46.77, 4868.06],
  [15753.28, 46.77, 4866.64],
  [15756.43, 51.85, 4876.94],
  [15754.01, 46.77, 4884.31],
  [15773.36, 23.75, 4899.81],
  [15754.45, 46.78, 4898.64],
  [15758.05, 51.84, 4910.14],
  [15757.88, 46.78, 4915.42],
  [15755.89, 51.84, 4900.62],
  [15780.56, 44.47, 4809.71],
  [15791.88, 16.94, 4825.06],
  [15785.3, 16.94, 4818.65],
  [15791.9, 16.94, 4811.44],
  [15779.35, 44.2, 4863.53],
  [15784.93, 16.94, 4833.15],
  [15789.64, 16.94, 4838.88],
  [15791.41, 34.54, 4849.38],
  [15785.36, 16.94, 4846.21],
  [15781.47, 23.75, 4904.92],
  [15780.01, 23.75, 4905.03],
];
/**
 * The main quest as the trips you make for it. A part says what to pack and what proves it is done, so nobody finds out
 * behind a teleport that the keycard is still at home.
 */
export type QuestPart = { id: string; title: string; line: string; bring: string[]; done: string; steps: Step[] };
export const questParts: QuestPart[] = [
  {
    id: "staff",
    title: "Get the staff",
    line: "Find one keycard, open the KMUC bunker and climb down to the staff.",
    bring: ["A weapon for 20 to 30 infected", "Bandages and splints for the drops", "Food and drink for a 25 minute wait"],
    done: "You hold the Skull staff, and the Purple keycard has one use left.",
    steps: [
      {
        id: "purple-keycard",
        needs: [],
        gets: ["Jmc_Keycard"],
        title: "Purple keycard",
        line: "One card lies on one of these 53 tables in the prison, spread over several floors.",
        scene: "prison",
        spots: TABLES,
        r: 110,
        cut: 1.7,
      },
      {
        id: "open-kmuc",
        needs: ["Jmc_Keycard"],
        gets: [],
        title: "Open KMUC",
        line: "Swipe the Purple keycard and hold out: 20 to 30 infected come, and the door opens after 5 minutes. Keep the card. The reactor door needs its second use.",
        scene: "kmuc",
        spots: [[7050.2, 573.4, 11619.5]],
        names: ["Security door"],
        r: 34,
        cut: 4,
      },
      {
        id: "skull-staff",
        needs: [],
        gets: ["SRP_Staff_Skull_Basic"],
        title: "Skull staff",
        line: "Wait about 20 minutes for the water to drain, then follow the line down to the skeleton. Some drops hurt.",
        scene: "kmuc",
        route: ["staffA", "staff-gate", "staffB", "staff-fire", "staffC"],
        goal: [7267.8, 305.2, 11614.1],
        end: "Skeleton with the staff",
      },
    ],
  },
  {
    id: "handle",
    title: "Let Smokey take you",
    line: "The handle of Mjolnir only appears when Smokey sends you to the temple while somebody holds the staff.",
    bring: [
      "The Skull staff, in your hands",
      "An X65 sphere, or patience at night",
      "A gas mask and NBC gear for the crater where the X65 lies",
    ],
    done: "You have the Mjolnir handle.",
    steps: [
      {
        id: "mjolnir-handle",
        needs: ["SRP_Staff_Skull_Basic"],
        gets: ["jmc_mjolnir_handle"],
        title: "Mjolnir handle",
        line: "Hold the staff near Smokey and he freezes. Walk up to him: he sends you to the start of this line, and the handle lies at its end.",
        scene: "temple",
        route: ["handle"],
        goal: [398.1, 8, 1577.5],
      },
    ],
  },
  {
    id: "temple",
    title: "The temple",
    line: "One night trip for the head of Mjolnir and the punched card that opens the reactor.",
    bring: ["A knife, to start bleeding", "Bandages", "Diving suit, helmet and a full tank", "A weapon for heavy soldiers"],
    done: "You have the Mjolnir head and a punched card, and you left by the exit at 365, 1275.",
    steps: [
      {
        id: "blood-altar",
        needs: [],
        gets: [],
        title: "Blood altar",
        line: "Between 00:00 and 06:00, stand at the altar while bleeding. It takes you into the temple.",
        scene: "altar",
        spots: [[3880, 14.5, 9838.1]],
        names: ["Blood altar"],
        r: 60,
      },
      {
        id: "punched-card",
        needs: [],
        gets: ["STAG_PunchedCard"],
        title: "Punched card",
        line: "Dive in with scuba gear and swim back out the same way. This card sets the endgame to Normal.",
        scene: "temple",
        route: ["card"],
        goal: [981.9, 27.7, 330],
      },
      {
        id: "mjolnir-head",
        needs: [],
        gets: ["jmc_mjolnir_head"],
        title: "Mjolnir head",
        line: "Follow the line from the temple entrance to the ruin columns. It avoids the stepping stones. Up to 30 heavy soldiers wait here.",
        scene: "temple",
        route: ["hammer"],
        goal: [366.3, 54.7, 882.2],
      },
    ],
  },
  {
    id: "arctic",
    title: "The Arctic Crypt",
    line: "Break the ice with Mjolnir and light the staff at the fire bowl inside.",
    bring: ["A staff that is at least 60 minutes old", "Mjolnir", "Bear-fur suit", "A weapon for soldiers"],
    done: "The staff burns. It never goes out by itself.",
    steps: [
      {
        id: "light-the-staff",
        needs: ["SRP_Staff_Skull_Basic", "jmc_mjolnir"],
        gets: [],
        title: "Light the staff",
        line: "Break the ice with Mjolnir, then follow the line up through the open sewer hatch to the ice bowl. The climb in the hatch is about 3\u00a0m and not confirmed in game.",
        scene: "crypt",
        route: ["crypt1", "crypt2"],
        goal: [15590.1, 229.9, 14827.7],
        end: "Ice bowl",
        bowl: true,
        spots: [
          [15623.1, 233, 14856.7],
          [15636.6, 223.4, 14756.4],
        ],
        names: ["Ice at the entrance", "Sewer hatch"],
      },
    ],
  },
  {
    id: "final-run",
    title: "The final run",
    line: "Back into the temple with everything, through the centre altar and down to the reactor.",
    bring: [
      "The burning staff",
      "Purple keycard with one use left",
      "Punched card of your difficulty",
      "A knife and bandages, for the blood altar",
      "Warm clothes, water, epi pens and all the ammunition you can carry",
    ],
    done: "The reactor bowl burns, and the endgame starts.",
    steps: [
      {
        id: "centre-altar",
        needs: ["SRP_Staff_Skull_Basic"],
        gets: [],
        title: "Centre altar",
        line: "Light the fireplace with the burning staff and wait 5 minutes for the water to drain. The altar then works for 10 minutes. The reactor bowl needs this teleport.",
        scene: "temple",
        spots: [
          [366.5, 19.6, 778.7],
          [372.4, 27.3, 779.4],
        ],
        names: ["Centre altar", "Fireplace"],
        r: 42,
        cut: 6,
      },
      {
        id: "reactor-door",
        needs: ["Jmc_Keycard"],
        gets: [],
        title: "Reactor door",
        line: "The line crosses the maze in one of 12 patterns, new at every restart, so test each plate. The last drop in the shaft, up to 10\u00a0m, hurts badly. Swipe the keycard and hold out for 5 minutes.",
        scene: "temple",
        route: ["hall", "hall-out", "crawl", "gallery", "shaft", "walkway"],
        goal: [77.7, 2.3, 1938.6],
        end: "Reactor door, Purple keycard",
        spots: [
          [336.9, 92.2, 1666.1],
          [273, 60.8, 1860.2],
          [97, 47.5, 1894],
        ],
        names: ["Plate maze", "Half-open stone door", "Rock shaft"],
      },
      {
        id: "reactor-bowl",
        needs: ["SRP_Staff_Skull_Basic", "STAG_PunchedCard"],
        gets: ["STAG_Crossbow"],
        title: "Reactor bowl",
        line: "Swipe the punched card, take the crossbow, and light the bowl when everybody is inside. The staff must have burned for 30 minutes.",
        scene: "temple",
        route: ["gate", "bowl"],
        goal: [128.9, 3.4, 1706.9],
        bowl: true,
        spots: [
          [77.7, 2.3, 1938.6],
          [128.8, 2.3, 1899.5],
          [128.8, 2.3, 1858.9],
        ],
        names: ["Reactor door", "Reactor gate, punched card", "Second gate"],
      },
    ],
  },
];
/** The endgame quest, in playing order. */
export const quest = questParts.flatMap((p) => p.steps);

/** What the 3D view offers, one tab per chapter. */
export const chapters: Chapter[] = [
  { name: "Quest", guide: "/deerisle/quests/road-to-the-endgame/", steps: quest },
  {
    name: "Diving crates",
    guide: "/deerisle/quests/sunken-cargo/",
    steps: [
      { id: "north-west-wrecks", title: "North-west shipwrecks", scene: "wreck-nw" },
      { id: "rogue-wave", title: "Rogue Wave platform", scene: "harbour-nw" },
      { id: "eastern-rocks", title: "Eastern rocks and wrecks", scene: "rocks-east" },
      { id: "mountain-lake", title: "Mountain lake", scene: "lake", r: 170 },
      { id: "southern-reef", title: "Southern reef", scene: "wreck-mid", r: 130 },
    ],
  },
  {
    name: "Places",
    steps: [
      {
        id: "carrier",
        title: "Carrier S.T.A.G. Invictus",
        guide: "/deerisle/quests/carrier/",
        line: "The Green keycard opens the loot room. The whole ship lies in a permanent gas zone, so bring a mask and NBC gear.",
        scene: "carrier",
        spots: [[13219, 14.6, 15527]],
        names: ["Loot room door"],
        r: 150,
      },
      {
        id: "radar",
        title: "Radar station 1",
        guide: "/deerisle/quests/arctica-keys/",
        line: "One of four stations that each take a coloured key. Running all four within 30 minutes opens the portals.",
        scene: "radar",
        spots: [[14461, 281, 15676]],
        names: ["Blue key"],
        r: 70,
      },
      {
        id: "tisy",
        title: "Tisy launch control",
        guide: "/deerisle/places/tisy-launch-control/",
        line: "A military bunker on the Arctic west coast. It needs no key.",
        scene: "tisy",
        spots: [[12101, 5, 15238]],
        names: ["Launch control"],
        r: 110,
      },
      {
        id: "deepwater",
        title: "Deepwater",
        guide: "/deerisle/places/oil-rigs/",
        line: "The largest rig, with the most military loot. Smoke rises from it while a player is there.",
        scene: "deepwater",
        spots: [[1663, 33, 12709]],
        names: ["Deepwater"],
        r: 130,
      },
      {
        id: "horizon",
        title: "Horizon",
        guide: "/deerisle/places/oil-rigs/",
        line: "A rig with a wrecked ship, pier cranes and containers.",
        scene: "horizon",
        spots: [[4133, 25.6, 15465]],
        names: ["Horizon"],
        r: 130,
      },
      {
        id: "piper-alpha",
        title: "Piper Alpha",
        guide: "/deerisle/places/oil-rigs/",
        line: "About 30 military cases stand on this deck.",
        scene: "piper-alpha",
        spots: [[3509, 14, 12441]],
        names: ["Piper Alpha"],
        r: 120,
      },
      {
        id: "portland",
        title: "Portland harbour",
        guide: "/deerisle/quests/sunken-cargo/",
        line: "Two ticket readers: one hands out a boat, the other a diving tank.",
        scene: "portland",
        spots: [
          [8302, 6.2, 13369],
          [8341, 0.5, 13432],
          [8298, 2.6, 13423],
        ],
        names: ["Ticket readers", "Boat", "Diving tank"],
        r: 90,
      },
    ],
  },
];

export function step(id: string): Step {
  const found = chapters.flatMap((c) => c.steps).find((s) => s.id === id);
  if (!found) throw new Error(`no 3D step "${id}"`);
  return found;
}
