/** Entry of the Moon page: puts the layers together and connects the level switch, the colour switch, the keys and the map itself. */
import * as L from "leaflet";
import { byId } from "../dom";
import { map } from "./board";
import { gps, heightAt } from "./data";
import { renderLayerPanel } from "./layer-panel";
import { isUnderground, recolour, registerLayers, setLevel, type Level } from "./layers";
import { buildingLayers } from "./layers/buildings";
import { groundLayers } from "./layers/ground";
import { moonroomLayers } from "./layers/moonrooms";
import { spawnerLayers } from "./layers/spawners";
import { travelLayers } from "./layers/travel";
import { nearbyHtml } from "./nearby";
import { closeAll, toggle } from "./popovers";
import { focusSearch } from "./search";
import "./terminal";
import { chooseColour, isColoured } from "./tones";

const readout = byId("xy");
const levelButtons = [...document.querySelectorAll<HTMLElement>("[data-mode]")];
const colourButton = byId("colour-btn");

let wasUnderground: boolean | undefined;
registerLayers([...groundLayers, ...buildingLayers(), ...spawnerLayers, ...travelLayers, ...moonroomLayers], () => {
  renderLayerPanel();
  if (wasUnderground === isUnderground()) return;
  wasUnderground = isUnderground();
  for (const button of levelButtons) button.setAttribute("aria-current", String((button.dataset.mode === "under") === wasUnderground));
  readout.textContent = wasUnderground ? "Underground: the moonrooms, floor at alt 37 m" : "";
});
setLevel(location.hash === "#underground" ? "under" : "surface");
for (const button of levelButtons) button.onclick = () => setLevel(button.dataset.mode as Level);

function setColour(on: boolean) {
  chooseColour(on);
  colourButton.setAttribute("aria-pressed", String(on));
  recolour();
}
colourButton.setAttribute("aria-pressed", String(isColoured()));
colourButton.onclick = () => setColour(!isColoured());

map.on("mousemove", ({ latlng: { lng: x, lat: z } }) => {
  if (isUnderground()) return;
  const height = heightAt(x, z);
  readout.textContent = `${gps(x, z)} · x ${x.toFixed(0)} z ${z.toFixed(0)}${height === null ? "" : ` · alt ${height.toFixed(0)} m`}`;
});
map.on("click", ({ latlng }) => {
  if (isUnderground()) return;
  const { lng: x, lat: z } = latlng;
  const title = navigator.clipboard ? 'Map point <span class="note">GPS copied</span>' : "Map point";
  L.popup()
    .setLatLng(latlng)
    .setContent(nearbyHtml(title, x, z))
    .openOn(map);
  navigator.clipboard?.writeText(gps(x, z).slice(4)).catch(() => {});
});

const KEYS: Record<string, (e: KeyboardEvent) => void> = {
  g: () => toggle("guide"),
  l: () => toggle("layers"),
  c: () => setColour(!isColoured()),
  u: () => setLevel(isUnderground() ? "surface" : "under"),
  "/": (e) => {
    e.preventDefault();
    focusSearch();
  },
  escape: () => {
    closeAll();
    map.closePopup();
  },
};
document.addEventListener("keydown", (e) => {
  if (/INPUT|TEXTAREA/.test(document.activeElement?.tagName ?? "") || e.metaKey || e.ctrlKey || e.altKey) return;
  KEYS[e.key.toLowerCase()]?.(e);
});
