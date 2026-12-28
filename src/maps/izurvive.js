/**
 * Shared base of the single-purpose maps on iZurvive's satellite tiles. Game metres map linearly onto the Spherical
 * Mercator plane there, so g2ll and ll2g convert between world x, z and Leaflet's coordinates.
 */
import * as L from "leaflet";
import "leaflet/dist/leaflet.css";
const SM = L.Projection.SphericalMercator, B = SM.bounds;
export { L };
export const $ = (id) => document.getElementById(id);
export function izurvive(D, options) {
  const g2ll = (x, z) => SM.unproject(L.point(B.min.x + (x / D.mapSize) * (B.max.x - B.min.x), B.min.y + (z / D.mapSize) * (B.max.y - B.min.y)));
  const ll2g = (ll) => { const p = SM.project(ll); return [(p.x - B.min.x) / (B.max.x - B.min.x) * D.mapSize, (p.y - B.min.y) / (B.max.y - B.min.y) * D.mapSize]; };
  const all = L.latLngBounds(g2ll(0, 0), g2ll(D.mapSize, D.mapSize));
  const map = L.map("map", { minZoom: 2, maxZoom: 9, maxBounds: all.pad(0.2), zoomSnap: 0.5, ...options });
  L.tileLayer(D.tileUrl, { maxZoom: 9, maxNativeZoom: 7, minZoom: 1, noWrap: true, attribution: "tiles: iZurvive DeerIsle-Sat 4.9.0" }).addTo(map);
  const readout = L.control({ position: "bottomleft" });
  readout.onAdd = () => { const d = L.DomUtil.create("div", "xz"); map.on("mousemove", (e) => { d.textContent = ll2g(e.latlng).map(Math.round).join(", "); }); return d; };
  readout.addTo(map);
  return { map, g2ll, ll2g, all };
}
/** Puts Leaflet's layer list in the panel beside the map instead of on top of it. */
export function layerList(map, overlays) { const c = L.control.layers(null, overlays, { collapsed: false }).addTo(map); $("layers").append(c.getContainer()); }
