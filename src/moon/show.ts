/** Switches layers on and flies to points; the "show" buttons in the guide and the search use it. */
import type { Position } from "../map/board";
import { flyTo } from "../map/viewer";
import { layers, map } from "./board";
import { moon } from "./data";

/** "moonrooms" stands for the underground itself. Asking for a card's rooms hides those of the other cards. */
export function show(keys: string[], points: Position[] = []) {
  const under = keys.some((k) => k === "moonrooms" || k.startsWith("u_"));
  layers.setLevel(under ? "under" : "surface", !points.length);
  const rooms = keys.some((k) => /^u_l\d$/.test(k)) ? moon.cards.map(({ lvl }) => [`u_l${lvl}`, false]) : [];
  layers.set({ ...Object.fromEntries(rooms), ...Object.fromEntries(keys.map((k) => [k, true])) });
  flyTo(map, points, under ? 3 : 1);
}
export function flyToSurface(x: number, z: number, zoom: number) {
  layers.setLevel("surface", false);
  map.flyTo([z, x], zoom, { duration: 0.6 });
}
