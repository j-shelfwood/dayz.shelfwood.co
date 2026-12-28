/** The Leaflet map: its two grounds (satellite and moonrooms floor plan), the opening view, and the plainest marks. */
import * as L from "leaflet";
import { moon } from "./data";
const { size, plan, tiles } = moon;

/** Leaflet position of world x, z: one map unit is one metre. */
export const at = (x: number, z: number): L.LatLngTuple => [z, x];
export const EDGES: L.LatLngBoundsLiteral = [at(0, 0), at(size, size)];
export const PLAN = L.latLngBounds(at(...plan.bounds[0]), at(...plan.bounds[1]));

export const map = L.map("map", {
  crs: L.CRS.Simple,
  minZoom: -6,
  maxZoom: 4,
  zoomSnap: 0.25,
  zoomControl: false,
  renderer: L.canvas({ padding: 0.5 }),
});
map.attributionControl.setPrefix('<a href="https://leafletjs.com" title="A JavaScript library for interactive maps">Leaflet</a>');
L.control.zoom({ position: "bottomright" }).addTo(map);
map.createPane("under").style.zIndex = "150";
Object.assign(map.createPane("plan").style, { zIndex: 390, pointerEvents: "none" });

export const surface = L.layerGroup([L.imageOverlay("satellite.jpg", EDGES, { pane: "under" })]);
if (tiles) {
  L.tileLayer("tiles/{z}/{x}/{y}.jpg", {
    tileSize: 256,
    zoomOffset: 6,
    minNativeZoom: -6,
    maxNativeZoom: 0,
    minZoom: -6,
    maxZoom: 4,
    bounds: EDGES,
    noWrap: true,
  }).addTo(surface);
}
export const moonrooms = L.layerGroup([L.imageOverlay("complex.png", PLAN, { pane: "plan" })]);

/** Opening view of the surface: every settlement, crash site and gate. */
const OPENING = L.latLngBounds([...moon.names, ...moon.sites, ...moon.gates].map((o) => at(o.x, o.z))).pad(0.05);
/**
 * Zooms to the opening view, then slides it inside the map so no edge shows empty space beside the image. On an axis
 * where the whole map fits on screen, the map is centred instead.
 */
export function fitSurface() {
  const zoom = map.getBoundsZoom(OPENING);
  const centre = OPENING.getCenter();
  const half = map.getSize().divideBy(2 * 2 ** zoom);
  const inside = (v: number, h: number) => (h * 2 >= size ? size / 2 : Math.min(Math.max(v, h), size - h));
  map.setView([inside(centre.lat, half.y), inside(centre.lng, half.x)], zoom, { animate: false });
}

/** Text on the map. */
export const label = (x: number, z: number, className: string, html: string, iconAnchor: L.PointTuple) =>
  L.marker(at(x, z), { icon: L.divIcon({ className, html, iconAnchor }), interactive: false });
export const dot = (x: number, z: number, fillColor: string) =>
  L.circleMarker(at(x, z), { radius: 4.5, color: "#000", weight: 1, fillColor, fillOpacity: 0.95 });
