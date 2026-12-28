/** Switches layers on and flies to points; the "show" buttons in the guide and the search use it. */
import * as L from "leaflet";
import { at, map } from "./board";
import { moon } from "./data";
import { setLayer, setLevel } from "./layers";

/** "moonrooms" stands for the underground itself. Asking for a card's rooms hides those of the other cards. */
export function show(keys: string[], points: [x: number, z: number][] = []) {
  const under = keys.some((k) => k === "moonrooms" || k.startsWith("u_"));
  setLevel(under ? "under" : "surface", !points.length);
  if (keys.some((k) => /^u_l\d$/.test(k))) for (const { lvl } of moon.cards) setLayer(`u_l${lvl}`, keys.includes(`u_l${lvl}`));
  for (const key of keys) setLayer(key, true);
  if (points.length) map.flyToBounds(L.latLngBounds(points.map((p) => at(...p))).pad(0.15), { duration: 0.6, maxZoom: under ? 3 : 1 });
}
export function flyTo(x: number, z: number, zoom: number) {
  setLevel("surface", false);
  map.flyTo(at(x, z), zoom, { duration: 0.6 });
}
