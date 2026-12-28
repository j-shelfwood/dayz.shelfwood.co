/** Puts a full-screen map together (components/MapViewer.astro): panels, layer list, search, position readout and keys. */
import * as L from "leaflet";
import { byId } from "../dom";
import { at, type Position } from "./board";
import { layerPanel } from "./layer-panel";
import type { Layer, MapLayers } from "./layers";
import { isNarrow, panels } from "./panels";
import { searchBox } from "./search";

type World = {
  layers: MapLayers;
  all: Layer[];
  /** Level to open on. */
  level: string;
  panel: Parameters<typeof layerPanel>[1];
  search: Parameters<typeof searchBox>[0];
  show: (keys: string[], points: Position[]) => void;
  onTab?: (id: string) => void;
  /** Text under the pointer; nothing when the level has none. */
  readout: (x: number, z: number) => string | undefined;
  /** What a click on open ground tells, as popup HTML; nothing when the world handles the click itself. */
  describe: (x: number, z: number) => string | undefined;
  /** The position as the game or a map site takes it, copied on a click. */
  copy: (x: number, z: number) => string;
  keys?: Record<string, () => void>;
};

export function createViewer({ layers, all, level, panel, search, show, onTab, readout, describe, copy, keys = {} }: World) {
  const { map } = layers;
  const ui = panels(map, { show, onTab });
  const list = layerPanel(layers, panel);
  const box = searchBox(search);
  layers.register(all);
  layers.setLevel(level);

  const position = byId("xy");
  map.on("mousemove", ({ latlng: { lng: x, lat: z } }) => {
    const text = readout(x, z);
    if (text !== undefined) position.textContent = text;
  });
  map.on("click", ({ latlng }) => {
    const { lng: x, lat: z } = latlng;
    const html = describe(x, z);
    if (html === undefined) return;
    L.popup().setLatLng(latlng).setContent(html).openOn(map);
    navigator.clipboard?.writeText(copy(x, z)).catch(() => {});
  });

  const KEYS: Record<string, (e: KeyboardEvent) => void> = {
    g: () => ui.toggle("guide"),
    l: () => ui.toggle("layers"),
    "/": (e) => {
      e.preventDefault();
      box.focus();
    },
    escape: () => {
      ui.closeAll();
      map.closePopup();
    },
    ...keys,
  };
  document.addEventListener("keydown", (e) => {
    if (/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName ?? "") || e.metaKey || e.ctrlKey || e.altKey) return;
    KEYS[e.key.toLowerCase()]?.(e);
  });
  return { ...ui, reveal: list.reveal };
}

/** Width a panel beside the map takes from it; on a narrow screen a panel covers the whole map anyway. */
const taken = (id: string) => (isNarrow() ? 0 : byId(id).offsetWidth);
/** Flies to points, in the part of the map the open panels leave free: close to a single one, around several. */
export function flyTo(map: L.Map, points: Position[], maxZoom = 1) {
  if (!points.length) return;
  map.flyToBounds(L.latLngBounds(points.map((p) => at(...p))).pad(0.05), {
    duration: 0.6,
    maxZoom,
    paddingTopLeft: [taken("guide"), 0],
    paddingBottomRight: [taken("layers"), 0],
  });
}
/** Reads "7050 11620" as metres. */
export function metres(text: string): Position | undefined {
  const typed = text.match(/^(\d+(?:\.\d+)?)[\s,/]+(\d+(?:\.\d+)?)$/);
  return typed ? [Number(typed[1]), Number(typed[2])] : undefined;
}
