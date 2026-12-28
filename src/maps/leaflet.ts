/** What the Deer Isle maps share: the position readout, and the map on our own satellite tiles in game metres. */
import * as L from "leaflet";
import "./leaflet.css";

/** World position in metres. */
export type Position = [x: number, z: number];

/** Shows the world position under the pointer in the corner of the map. */
export function addReadout(map: L.Map, className: string, text: (at: L.LatLng) => string) {
  const readout = new L.Control({ position: "bottomleft" });
  readout.onAdd = () => {
    const box = L.DomUtil.create("div", className);
    map.on("mousemove", (e) => (box.textContent = text(e.latlng)));
    return box;
  };
  readout.addTo(map);
}

/** Leaflet position of world x, z on a satellite map: one map unit is one metre. */
export const at = ([x, z]: Position) => L.latLng(z, x);

/** A map on the tiles of public/tiles/<world> (tools/make-tiles.py), with the current structures as a layer that can be switched off. */
export function satelliteMap(element: HTMLElement, world: string, size: number, options: (bounds: L.LatLngBounds) => L.MapOptions) {
  const bounds = L.latLngBounds([0, 0], [size, size]);
  const map = L.map(element, { crs: L.CRS.Simple, minZoom: -6, maxZoom: 2, zoomSnap: 0.25, attributionControl: false, ...options(bounds) });
  const tiles = { zoomOffset: 6, maxNativeZoom: 0, minZoom: -6, maxZoom: 2, bounds, noWrap: true };
  L.tileLayer(`/tiles/${world}/{z}/{x}/{y}.jpg`, { ...tiles, minNativeZoom: -6 }).addTo(map);
  const structures = L.tileLayer(`/tiles/${world}-structures/{z}/{x}/{y}.png`, { ...tiles, minNativeZoom: -3 }).addTo(map);
  L.control.layers(undefined, { "6.1 structures": structures }, { collapsed: false }).addTo(map);
  return { map, bounds };
}

/** A button on its own line in a list. */
export function listButton(list: Element): HTMLButtonElement {
  const button = document.createElement("button");
  button.type = "button";
  const item = document.createElement("li");
  item.append(button);
  list.append(item);
  return button;
}
