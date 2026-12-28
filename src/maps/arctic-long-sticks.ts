/** Every plant on the Arctic island whose config gives a long stick when cut. */
import * as L from "leaflet";
import { byId } from "../dom";
import json from "./data/arctic-long-sticks.json";
import { izurvive, layerList } from "./izurvive";

type Plant = [x: number, z: number, kind: number, sticks: number, height: number];
const data = json as unknown as {
  mapSize: number;
  tileUrl: string;
  classes: string[];
  pts: Plant[];
  maskCells: [number, number][];
  cell: number;
};
const { classes, pts: plants, maskCells } = data;

const HARD = "#ff9100";
const SOFT = "#00e5ff";
const DENSITY_CELL = 128;

const { map, toMap, cell } = izurvive(data, { preferCanvas: true });
map.fitBounds(L.latLngBounds(toMap(12500, 12850), toMap(16100, 16100)));
const renderer = L.canvas({ padding: 0.3 });

const isHard = (kind: number) => classes[kind].startsWith("BushHard");
const nameOf = (kind: number) => classes[kind].replace(/^Bush(Hard|Soft)_/, "");
const colourOf = (kind: number) => (isHard(kind) ? HARD : SOFT);

function plantLayer(shown: Plant[]) {
  const marks = shown.map(([x, z, kind, sticks]) =>
    L.circleMarker(toMap(x, z), {
      renderer,
      radius: 3,
      weight: 0.6,
      color: "#000",
      fillColor: colourOf(kind),
      fillOpacity: 0.9,
    }).bindTooltip(`${nameOf(kind)}<br>${sticks} long stick${sticks > 1 ? "s" : ""}<br>x ${x}, z ${z}`),
  );
  return L.layerGroup(marks);
}

function densityLayer() {
  const cells = Map.groupBy(plants, ([x, z]) => `${Math.floor(x / DENSITY_CELL)},${Math.floor(z / DENSITY_CELL)}`);
  const colour = (n: number) => (n >= 40 ? "#00e676" : n >= 20 ? "#c6ff00" : n >= 8 ? "#ffea00" : "#ff6d00");
  const squares = [...cells].map(([key, { length }]) => {
    const [column, row] = key.split(",").map(Number);
    return L.rectangle(cell(column, row, DENSITY_CELL), { renderer, weight: 0, fillColor: colour(length), fillOpacity: 0.45 }).bindTooltip(
      `${length} long-stick plants in this ${DENSITY_CELL} m square`,
    );
  });
  return L.layerGroup(squares);
}

const snowArea = () =>
  L.layerGroup(
    maskCells.map(([column, row]) =>
      L.rectangle(cell(column, row, data.cell), { renderer, stroke: false, fillColor: "#e1f5fe", fillOpacity: 0.12, interactive: false }),
    ),
  );

layerList(map, {
  "Hard bushes (orange)": plantLayer(plants.filter((p) => isHard(p[2]))).addTo(map),
  "Soft bushes (cyan)": plantLayer(plants.filter((p) => !isHard(p[2]))).addTo(map),
  "Density, 128 m squares": densityLayer(),
  "Snow-plant area": snowArea(),
});

const onIsland = plants.filter(([x, z]) => x >= 12500 && z >= 12900).length;
const kinds = [...Map.groupBy(plants, (p) => p[2])]
  .map(([kind, { length }]) => ({ kind, count: length }))
  .sort((a, b) => b.count - a.count);
const rows = kinds.map(
  ({ kind, count }) =>
    `<tr><td><span class="sw" style="background:${colourOf(kind)}"></span>${nameOf(kind)}</td><td class="n">${count}</td></tr>`,
);
byId("info").innerHTML =
  `<p><b>${plants.length.toLocaleString("en")}</b> plants in the north-east, <b>${onIsland.toLocaleString("en")}</b> of them on the snow island. ` +
  `On the island 92 % are the bare <i>b_naked_2s</i> bush, which gives 2 sticks.</p>` +
  `<p>Cut them with any knife, axe, saw, machete or sickle, or with bare hands.</p>` +
  `<details><summary>All ${kinds.length} kinds</summary><table>${rows.join("")}</table></details>`;
