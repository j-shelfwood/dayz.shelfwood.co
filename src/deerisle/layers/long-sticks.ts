/** Every plant on the Arctic island whose config gives a long stick when cut. */
import * as L from "leaflet";
import { at } from "../../map/board";
import type { Layer } from "../../map/layers";
import { HARD, SOFT, isHard, plantName, type Sticks } from "../stick-facts";
import { position } from "./places";

const DENSITY_CELL = 128;
const load = async () => (await import("../data/arctic-long-sticks.json")).default as unknown as Sticks;
const cell = (column: number, row: number, metres: number) =>
  L.latLngBounds(at(column * metres, row * metres), at((column + 1) * metres, (row + 1) * metres));

async function plants(hard: boolean) {
  const { classes, pts } = await load();
  return L.layerGroup(
    pts
      .filter(([, , kind]) => isHard(classes[kind]) === hard)
      .map(([x, z, kind, sticks]) =>
        L.circleMarker(at(x, z), { radius: 3, weight: 0.6, color: "#000", fillColor: hard ? HARD : SOFT, fillOpacity: 0.9 }).bindPopup(
          () =>
            `<b>${sticks} long stick${sticks > 1 ? "s" : ""}</b><br><span class="note">${position(x, z)}</span><br>${plantName(classes[kind])}`,
        ),
      ),
  );
}
async function density() {
  const { pts } = await load();
  const cells = Map.groupBy(pts, ([x, z]) => `${Math.floor(x / DENSITY_CELL)},${Math.floor(z / DENSITY_CELL)}`);
  const colour = (n: number) => (n >= 40 ? "#00e676" : n >= 20 ? "#c6ff00" : n >= 8 ? "#ffea00" : "#ff6d00");
  return L.layerGroup(
    [...cells].map(([key, { length }]) => {
      const [column, row] = key.split(",").map(Number);
      return L.rectangle(cell(column, row, DENSITY_CELL), { weight: 0, fillColor: colour(length), fillOpacity: 0.45 }).bindPopup(
        `<b>${length} plants</b> in this ${DENSITY_CELL} m square`,
      );
    }),
  );
}
async function snow() {
  const { maskCells, cell: metres } = await load();
  const look = { stroke: false, fillColor: "#e1f5fe", fillOpacity: 0.12, interactive: false };
  return L.layerGroup(maskCells.map(([column, row]) => L.rectangle(cell(column, row, metres), look)));
}

const group = { level: "surface", group: "Arctic long sticks", off: true } as const;
export const stickLayers: Layer[] = [
  { ...group, key: "hard", name: "Hard bushes", colour: HARD, build: () => plants(true) },
  { ...group, key: "soft", name: "Soft bushes", colour: SOFT, build: () => plants(false) },
  { ...group, key: "stick-density", name: "Density, 128 m squares", colour: "#00e676", build: density },
  { ...group, key: "snow", name: "Snow-plant area", colour: "#e1f5fe", build: snow },
];
