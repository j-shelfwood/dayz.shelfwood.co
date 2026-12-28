/** The single-purpose Deer Isle maps: their page, their picture and what they answer. */
export const MAPS = [
  {
    id: "diving-beacon-loot",
    title: "Diving gear and crates",
    line: "Every spot a sunken crate can lie, where diving gear spawns, and a filter for your tracker's reading.",
    picture: "map-diving",
  },
  {
    id: "crown-differences",
    title: "The Crown: what is different",
    line: "Keyrooms, locked containers, concrete mixers and airdrop zones that The Crown #1 adds to stock Deer Isle.",
    picture: "map-crown",
  },
  {
    id: "svd-mag-spawns",
    title: "SVD 10-round magazines",
    line: "Every building, heli crash and soldier zone where one can turn up.",
    picture: "map-svd",
  },
  {
    id: "arctic-long-sticks",
    title: "Arctic long sticks",
    line: "Every bush on the snow island that gives a long stick, for crafting in the cold.",
    picture: "map-sticks",
  },
] as const;
export type MapId = (typeof MAPS)[number]["id"];
