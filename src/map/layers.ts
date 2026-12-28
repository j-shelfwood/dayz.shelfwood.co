/**
 * The layers of a full-screen map and which of them are on. A map has one or more levels (the surface, the moonrooms
 * under it), each with its own ground; a layer belongs to one level. The visitor's choice is remembered per map.
 */
import type { LatLng, LatLngBounds, Layer as LeafletLayer, Map as Board } from "leaflet";

export type Layer = {
  level: string;
  group: string;
  key: string;
  name: string;
  /** Swatch colour; a function when it follows the visitor's choice of colour. */
  colour: string | (() => string);
  /** Badge to show in the panel instead of the swatch. */
  badge?: (colour: string) => string;
  /** How many there are, shown in the panel. */
  count?: number | string;
  /** A layer with a lot of data loads it here, the first time it is switched on. */
  build: () => LeafletLayer | Promise<LeafletLayer>;
  /** Called when a neighbouring layer comes or goes. */
  redraw?: () => void;
  legend?: string;
  /** Off until the visitor switches it on. */
  off?: boolean;
};
export type Ground = {
  layer: LeafletLayer;
  minZoom: number;
  /** How far the view may move; free without it. */
  limit?: LatLngBounds;
  /** Moves to the opening view. */
  open: () => void;
};
/** Saved choices record which layers existed at the time, so a layer added later keeps its default. */
type Saved = { on: string[]; known: string[] };

export class MapLayers {
  level = "";
  #all: Layer[] = [];
  #wanted = new Set<string>();
  #built = new Map<string, LeafletLayer>();
  /** Layers whose data is on its way, and those whose data did not arrive. */
  #loading = new Set<string>();
  #failed = new Set<string>();
  /** Centre and zoom per level, kept while another one is shown. */
  #views = new Map<string, { centre: LatLng; zoom: number }>();
  #listeners: (() => void)[] = [];

  constructor(
    readonly map: Board,
    readonly grounds: Record<string, Ground>,
    readonly storageKey: string,
  ) {}

  register(layers: Layer[]) {
    this.#all = layers;
    const saved: Saved | null = JSON.parse(localStorage.getItem(this.storageKey) ?? "null");
    for (const { key, off } of layers) if (saved?.known.includes(key) ? saved.on.includes(key) : !off) this.#wanted.add(key);
  }
  onChange(listener: () => void) {
    this.#listeners.push(listener);
  }
  #changed() {
    for (const listener of this.#listeners) listener();
  }

  get here() {
    return this.#all.filter((l) => l.level === this.level);
  }
  isWanted = (key: string) => this.#wanted.has(key);
  isLoading = (key: string) => this.#loading.has(key);
  hasFailed = (key: string) => this.#failed.has(key);

  #isShown({ key }: Layer) {
    const built = this.#built.get(key);
    return !!built && this.map.hasLayer(built);
  }
  #show(layer: Layer) {
    const { key } = layer;
    const built = this.#built.get(key);
    if (built) built.addTo(this.map);
    else if (!this.#loading.has(key)) this.#build(layer);
  }
  #build(layer: Layer) {
    const { key } = layer;
    this.#failed.delete(key);
    const result = layer.build();
    if (!(result instanceof Promise)) {
      this.#built.set(key, result.addTo(this.map));
      return;
    }
    this.#loading.add(key);
    result
      .then((built) => {
        this.#built.set(key, built);
        if (this.isWanted(key) && layer.level === this.level) built.addTo(this.map);
      })
      .catch((error) => {
        console.error(error);
        this.#wanted.delete(key);
        this.#failed.add(key);
      })
      .finally(() => {
        this.#loading.delete(key);
        this.#changed();
      });
  }
  #hide({ key }: Layer) {
    this.#built.get(key)?.remove();
  }

  /** Switches layers on or off together. */
  set(choice: Record<string, boolean>) {
    const layers = this.#all.filter((l) => l.key in choice);
    for (const layer of layers) {
      const on = choice[layer.key];
      if (on) this.#wanted.add(layer.key);
      else this.#wanted.delete(layer.key);
      if (layer.level !== this.level) continue;
      if (on && !this.#isShown(layer)) this.#show(layer);
      if (!on) this.#hide(layer);
    }
    localStorage.setItem(this.storageKey, JSON.stringify({ on: [...this.#wanted], known: this.#all.map((l) => l.key) } satisfies Saved));
    for (const other of this.#all) if (!layers.includes(other) && other.redraw && this.#isShown(other)) other.redraw();
    this.#changed();
  }

  /** Switches to a level. Without fit the view stays free for the caller to move. */
  setLevel(level: string, fit = true) {
    if (level === this.level) return;
    const { map } = this;
    const first = !this.level;
    if (!first) {
      this.#views.set(this.level, { centre: map.getCenter(), zoom: map.getZoom() });
      this.grounds[this.level].layer.remove();
    }
    for (const layer of this.#all) this.#hide(layer);
    map.closePopup();

    this.level = level;
    const { layer: ground, minZoom, limit, open } = this.grounds[level];
    map.getContainer().dataset.level = level;
    map.options.minZoom = minZoom;
    map.setMaxBounds(undefined);
    if (fit || first) {
      const view = this.#views.get(level);
      if (view) map.setView(view.centre, view.zoom, { animate: false });
      else open();
    }
    if (limit) map.setMaxBounds(limit);
    ground.addTo(map);
    for (const layer of this.here) if (this.isWanted(layer.key)) this.#show(layer);
    if (!this.#views.has(level)) this.#views.set(level, { centre: map.getCenter(), zoom: map.getZoom() });
    this.#changed();
  }

  /** Rebuilds the layers that follow the choice of colour. */
  recolour() {
    for (const layer of this.#all) {
      if (typeof layer.colour === "string") continue;
      const shown = this.#isShown(layer);
      this.#hide(layer);
      this.#built.delete(layer.key);
      if (shown) this.#show(layer);
    }
    this.#changed();
  }
}
