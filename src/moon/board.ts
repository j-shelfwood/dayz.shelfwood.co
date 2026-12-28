/** The Moon's map and its two grounds: the satellite, and the floor plan of the moonrooms under it. */
import * as L from "leaflet";
import { byId } from "../dom";
import { at, createBoard, extent, tiles } from "../map/board";
import { MapLayers } from "../map/layers";
import { moon } from "./data";
const { size, plan } = moon;

export const EDGES = extent(size);
export const PLAN = L.latLngBounds(at(...plan.bounds[0]), at(...plan.bounds[1]));

export const map = createBoard(byId("map"));
map.createPane("under").style.zIndex = "150";
Object.assign(map.createPane("plan").style, { zIndex: 390, pointerEvents: "none" });

const satellite = L.layerGroup([L.imageOverlay("satellite.jpg", EDGES, { pane: "under" })]);
if (moon.tiles) tiles("tiles/{z}/{x}/{y}.jpg", size).addTo(satellite);

/** Opening view of the surface: every settlement, crash site and gate. */
const OPENING = L.latLngBounds([...moon.names, ...moon.sites, ...moon.gates].map((o) => at(o.x, o.z))).pad(0.05);
/**
 * Zooms to the opening view, then slides it inside the map so no edge shows empty space beside the image. On an axis
 * where the whole map fits on screen, the map is centred instead.
 */
function openSurface() {
  const zoom = map.getBoundsZoom(OPENING);
  const centre = OPENING.getCenter();
  const half = map.getSize().divideBy(2 * 2 ** zoom);
  const inside = (v: number, h: number) => (h * 2 >= size ? size / 2 : Math.min(Math.max(v, h), size - h));
  map.setView([inside(centre.lat, half.y), inside(centre.lng, half.x)], zoom, { animate: false });
}

export const layers = new MapLayers(
  map,
  {
    surface: { layer: satellite, minZoom: -6, open: openSurface },
    under: {
      layer: L.layerGroup([L.imageOverlay("complex.png", PLAN, { pane: "plan" })]),
      minZoom: 0,
      limit: PLAN.pad(0.25),
      open: () => map.fitBounds(PLAN, { animate: false, padding: [20, 20] }),
    },
  },
  "moon.layers.v4",
);
export const isUnderground = () => layers.level === "under";
