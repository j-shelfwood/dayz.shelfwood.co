/**
 * The layers of the map and which of them are on. The map has two levels: the surface (satellite and every surface
 * layer) and the underground moonrooms (the floor plan alone, view locked to the complex). Each layer belongs to one.
 */
import type { LatLng, Layer as LeafletLayer } from "leaflet";
import { PLAN, fitSurface, map, moonrooms, surface } from "./board";

export type Level = "surface" | "under";
export type Layer = {
  level: Level;
  group: string;
  key: string;
  name: string;
  /** Swatch colour; a function when it follows the visitor's choice of colour. */
  colour: string | (() => string);
  /** How many there are, shown in the panel. */
  count?: number | string;
  build: () => LeafletLayer;
  /** Called when a neighbouring layer comes or goes. */
  redraw?: () => void;
  legend?: string;
};

/** Saved choices record which layers existed at the time, so a layer added later starts on. */
const STATE_KEY = "moon.layers.v4";
type Saved = { on: string[]; known: string[] };

let all: Layer[] = [];
const wanted = new Set<string>();
const built = new Map<string, LeafletLayer>();
let current: Level | null = null;
/** Centre and zoom per level, kept while the other one is shown. */
const views = new Map<Level, { centre: LatLng; zoom: number }>();
let changed = () => {};

export function registerLayers(layers: Layer[], onChange: () => void) {
  all = layers;
  changed = onChange;
  const saved: Saved | null = JSON.parse(localStorage.getItem(STATE_KEY) ?? "null");
  for (const { key } of layers) if (!saved?.known.includes(key) || saved.on.includes(key)) wanted.add(key);
}
export const layersHere = () => all.filter((l) => l.level === current);
export const isWanted = (key: string) => wanted.has(key);
export const isUnderground = () => current === "under";

const isShown = ({ key }: Layer) => built.has(key) && map.hasLayer(built.get(key)!);
function show(layer: Layer) {
  if (!built.has(layer.key)) built.set(layer.key, layer.build());
  built.get(layer.key)!.addTo(map);
}
const hide = ({ key }: Layer) => built.get(key)?.remove();

export function setLayer(key: string, on: boolean) {
  const layer = all.find((l) => l.key === key);
  if (!layer) return;
  if (on) wanted.add(key);
  else wanted.delete(key);
  localStorage.setItem(STATE_KEY, JSON.stringify({ on: [...wanted], known: all.map((l) => l.key) } satisfies Saved));
  if (layer.level !== current) return;
  if (on && !isShown(layer)) show(layer);
  if (!on) hide(layer);
  for (const other of all) if (other !== layer && layer.redraw && isShown(other)) other.redraw?.();
  changed();
}

/** Switches between the surface and the moonrooms. Without fit the view stays free for the caller to move. */
export function setLevel(level: Level, fit = true) {
  if (level === current) return;
  if (current) views.set(current, { centre: map.getCenter(), zoom: map.getZoom() });
  all.forEach(hide);
  surface.remove();
  moonrooms.remove();
  map.closePopup();

  const first = current === null;
  current = level;
  const under = level === "under";
  map.getContainer().classList.toggle("under", under);
  map.options.minZoom = under ? 0 : -6;
  map.setMaxBounds(undefined);
  if (fit || first) {
    const view = views.get(level);
    if (view) map.setView(view.centre, view.zoom, { animate: false });
    else if (under) map.fitBounds(PLAN, { animate: false, padding: [20, 20] });
    else fitSurface();
  }
  if (under) map.setMaxBounds(PLAN.pad(0.25));
  (under ? moonrooms : surface).addTo(map);
  for (const layer of layersHere()) if (isWanted(layer.key)) show(layer);
  if (!views.has(level)) views.set(level, { centre: map.getCenter(), zoom: map.getZoom() });
  history.replaceState(null, "", under ? "#underground" : location.pathname);
  changed();
}

/** Rebuilds the layers that follow the choice of colour. */
export function recolour() {
  for (const layer of all) {
    if (typeof layer.colour === "string") continue;
    const shown = isShown(layer);
    hide(layer);
    built.delete(layer.key);
    if (shown) show(layer);
  }
  changed();
}
