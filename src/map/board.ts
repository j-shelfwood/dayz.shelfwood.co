/** The ground every map stands on: a Leaflet map in game metres with the same zoom buttons, tiles and plain marks for every world. */
import * as L from "leaflet";
import "./leaflet.css";

/** World position in metres. */
export type Position = [x: number, z: number];

/** Leaflet position of world x, z: one map unit is one metre. */
export const at = (x: number, z: number): L.LatLngTuple => [z, x];
export const extent = (size: number) => L.latLngBounds(at(0, 0), at(size, size));

export function createBoard(element: HTMLElement, options: L.MapOptions = {}): L.Map {
  const map = L.map(element, {
    crs: L.CRS.Simple,
    minZoom: -6,
    maxZoom: 4,
    zoomSnap: 0.25,
    zoomControl: false,
    attributionControl: false,
    renderer: L.canvas({ padding: 0.5 }),
    ...options,
  });
  L.control.zoom({ position: "bottomright" }).addTo(map);
  return map;
}

/** Satellite tiles written by tools/make-tiles.py: 1 metre per pixel at zoom 0. */
export const tiles = (url: string, size: number, options: L.TileLayerOptions = {}) =>
  L.tileLayer(url, {
    zoomOffset: 6,
    minNativeZoom: -6,
    maxNativeZoom: 0,
    minZoom: -6,
    maxZoom: 4,
    bounds: extent(size),
    noWrap: true,
    ...options,
  });

/** Text on the map. */
export const label = (x: number, z: number, className: string, html: string, iconAnchor: L.PointTuple) =>
  L.marker(at(x, z), { icon: L.divIcon({ className, html, iconAnchor }), interactive: false });
export const dot = (x: number, z: number, fillColor: string, radius = 4.5) =>
  L.circleMarker(at(x, z), { radius, color: "#000", weight: 1, fillColor, fillOpacity: 0.95 });

/** A numbered or lettered pin, the same in the full map and in the maps inside guide pages. */
export const pinHtml = (badge = "", colour = "#fff") => `<span class="map-pin" style="background:${colour}">${badge}</span>`;
export const pin = ([x, z]: Position, title: string, badge?: string, colour?: string) =>
  L.marker(at(x, z), {
    title,
    zIndexOffset: 500,
    icon: L.divIcon({ className: "", html: pinHtml(badge, colour), iconSize: [26, 26], iconAnchor: [13, 13], popupAnchor: [0, -12] }),
  });
