/** Entry of the Moon page: its layers, search and guide in the shared map viewer, with a level and a colour switch of its own. */
import { byId } from "../dom";
import { createViewer } from "../map/viewer";
import { isUnderground, layers } from "./board";
import { gps, heightAt } from "./data";
import { buildingLayers } from "./layers/buildings";
import { groundLayers } from "./layers/ground";
import { PLAN_LEGEND, moonroomLayers } from "./layers/moonrooms";
import { spawnerLayers } from "./layers/spawners";
import { travelLayers } from "./layers/travel";
import { nearbyHtml } from "./nearby";
import { places, position, suggestions } from "./places";
import { flyToSurface, show } from "./show";
import "./terminal";
import { chooseColour, isColoured } from "./tones";

const levelButtons = [...document.querySelectorAll<HTMLElement>("[data-mode]")];
for (const button of levelButtons) button.onclick = () => layers.setLevel(button.dataset.mode!);
layers.onChange(() => {
  for (const button of levelButtons) button.setAttribute("aria-current", String(button.dataset.mode === layers.level));
  byId("xy").textContent = isUnderground() ? "Underground: the moonrooms, floor at alt 37 m" : "";
  history.replaceState(null, "", isUnderground() ? "#underground" : location.pathname);
});

const colour = byId<HTMLInputElement>("colour");
colour.checked = isColoured();
colour.onchange = () => {
  chooseColour(colour.checked);
  layers.recolour();
};

createViewer({
  layers,
  all: [...groundLayers, ...buildingLayers(), ...spawnerLayers, ...travelLayers, ...moonroomLayers],
  level: location.hash === "#underground" ? "under" : "surface",
  panel: {
    folded: ["Loot", "Other structures"],
    heading: (level) => (level === "under" ? { title: "Underground layers", legend: PLAN_LEGEND } : { title: "Surface layers" }),
  },
  search: { places, suggestions, position },
  show,
  readout(x, z) {
    if (isUnderground()) return;
    const height = heightAt(x, z);
    return `${gps(x, z)} · x ${x.toFixed(0)} z ${z.toFixed(0)}${height === null ? "" : ` · alt ${height.toFixed(0)} m`}`;
  },
  describe: (x, z) => (isUnderground() ? undefined : nearbyHtml("Map point", x, z)),
  copy: (x, z) => gps(x, z).slice(4),
  keys: {
    c: () => colour.click(),
    u: () => layers.setLevel(isUnderground() ? "surface" : "under"),
  },
});
// rows of the guide's tables stand for one place
for (const row of byId("guide").querySelectorAll<HTMLElement>("[data-x]"))
  row.onclick = () => flyToSurface(Number(row.dataset.x), Number(row.dataset.z), 0.5);
