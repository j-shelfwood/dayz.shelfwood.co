/** What the long sticks tab and its layers share. */
export type Sticks = {
  classes: string[];
  pts: [x: number, z: number, kind: number, sticks: number, onSnow: 0 | 1][];
  /** Cells of the snow-plant area, of cell metres each. */
  maskCells: [column: number, row: number][];
  cell: number;
};
export const HARD = "#ff9100";
export const SOFT = "#00e5ff";
export const isHard = (plant: string) => plant.startsWith("BushHard");
export const plantName = (plant: string) => plant.replace(/^Bush(Hard|Soft)_/, "");
