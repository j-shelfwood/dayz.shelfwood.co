/** What the diving tab, its layers and the tracker filter share. */
/** Colours of the crates by height above the sea. */
export const DEPTHS = [
  { above: 0, colour: "#ffb300", name: "above sea level" },
  { above: -15, colour: "#4fc3f7", name: "under 15 m deep" },
  { above: -28, colour: "#1e88e5", name: "15 to 28 m deep" },
  { above: -Infinity, colour: "#283593", name: "deeper" },
];
export const depthColour = (height: number) => DEPTHS.find((d) => height > d.above)!.colour;

/** Diving gear and how many the server keeps in the world (types.xml), the rarest first. */
export const GEAR = [
  { cls: "ADM_Divingsuit", name: "Diving suit", colour: "#ab47bc", nominal: 8 },
  { cls: "ADM_Divinghelmet", name: "Diving helmet", colour: "#ffffff", nominal: 8 },
  { cls: "jmc_GPSReceiver", name: "Beacon tracker", colour: "#c62828", nominal: 10 },
  { cls: "ADM_Compressor", name: "Portable compressor", colour: "#9ccc65", nominal: 25 },
  { cls: "ADM_Divingtank", name: "Diving tank", colour: "#26c6da", nominal: 40 },
  { cls: "ADM_Snorkel", name: "Snorkel", colour: "#bdbdbd", nominal: 70 },
  { cls: "ADM_Flippers", name: "Flippers", colour: "#ffee58", nominal: 90 },
];

/** The tracker gives the distance to the nearest crate, rounded up to one of these. */
export const BANDS = [
  25, 50, 75, 100, 150, 200, 250, 300, 400, 500, 750, 1000, 1250, 1500, 1750, 2000, 2250, 2500, 3000, 3500, 4000, 4500, 5000,
];
/** Distances a reading allows: more than from, up to and including to. */
export function band(reading: string): { from: number; to: number } {
  if (reading === "none") return { from: 5000, to: Infinity };
  const to = Number(reading);
  return { from: BANDS[BANDS.indexOf(to) - 1] ?? 0, to };
}
