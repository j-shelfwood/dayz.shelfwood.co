/**
 * The subjects of the Deer Isle map. A subject is a tab of the map's guide and an address (/deerisle/map/#diving):
 * opening it switches its layers on and those of the other subjects off.
 */
export const TOPICS = [
  {
    id: "quest",
    tab: "Quests",
    title: "Quests and places",
    kind: "steps, keys and places",
    groups: ["Main quest", "Side quests and places"],
  },
  { id: "diving", tab: "Diving", title: "Diving gear and sunken crates", kind: "68 crate spots and a tracker filter", groups: ["Diving"] },
  { id: "svd", tab: "SVD", title: "SVD 10-round magazines", kind: "buildings, heli crashes and soldiers", groups: ["SVD magazines"] },
  { id: "sticks", tab: "Long sticks", title: "Arctic long sticks", kind: "bushes on the snow island", groups: ["Arctic long sticks"] },
] as const;
export type TopicId = (typeof TOPICS)[number]["id"];
