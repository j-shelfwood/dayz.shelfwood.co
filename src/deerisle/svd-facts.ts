/** What the SVD magazine tab and its layers share. */
export type Magazines = {
  /** Cells along one side of the tier raster. */
  cells: number;
  tierRle: string;
  item: { nominal: number; quantmin: number; quantmax: number; tiers: number[]; usages: string[]; svdAttachChance: number };
  buildings: [building: string, x: number, z: number, height: number, lootPoints: number, tier: number][];
  heli: [x: number, z: number, tier: number][];
  zones: [name: string, x: number, z: number, radius: number, fewest: number, most: number][];
  /** Loot points per square of heatSize metres. */
  heat: [column: number, row: number, lootPoints: number][];
  heatSize: number;
};
/** The loot tiers the magazine spawns in, with their colour on the map. */
export const TIERS: Record<number, string> = { 5: "#ff9800", 6: "#e040fb", 7: "#f44336", 8: "#7c4dff", 9: "#00e5ff" };
export const ZONES: Record<string, { colour: string; name: string }> = {
  InfectedArmyHardJMC: { colour: "#76ff03", name: "S.T.A.G. soldiers" },
  InfectedArmyHardJMCWinter: { colour: "#80d8ff", name: "winter S.T.A.G. soldiers" },
  InfectedTemple: { colour: "#ffd600", name: "temple soldiers" },
};
/** Yellow for a building with few loot points to red for the one with the most. */
export function pointsColour(shareOfMost: number): string {
  const share = Math.sqrt(shareOfMost);
  return `hsl(${Math.round(60 - 60 * share)}, 100%, ${Math.round(60 - 15 * share)}%)`;
}
