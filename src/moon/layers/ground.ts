/** Hillshade, contours, the GPS grid, the playable area and the settlements. */
import * as L from "leaflet";
import { at, label } from "../../map/board";
import type { Layer } from "../../map/layers";
import { EDGES } from "../board";
import { moon } from "../data";
import { nearbyHtml } from "../nearby";
import { TONE } from "../tones";

const { size, bounds, names } = moon;
const ground = { level: "surface", group: "Map" } as const;

function contours() {
  const group = L.layerGroup();
  for (const [, points, major] of window.CONTOURS) {
    const line = { color: "#fff", weight: major ? 1 : 0.5, opacity: major ? 0.55 : 0.3, interactive: false };
    L.polyline(
      points.map(([x, z]) => at(x, z)),
      line,
    ).addTo(group);
  }
  return group;
}

/** A line per kilometre, with the first GPS digits on all four edges. */
function grid() {
  const group = L.layerGroup();
  const line = { color: "#fff", weight: 0.5, opacity: 0.28, interactive: false };
  for (let i = 0; i <= size; i += 1000) {
    L.polyline([at(i, 0), at(i, size)], line).addTo(group);
    L.polyline([at(0, size - i), at(size, size - i)], line).addTo(group);
    if (i >= size) continue;
    const digits = String(i / 100).padStart(3, "0");
    const middle = i + 500;
    label(middle, size, "glbl", digits, [10, -4]).addTo(group);
    label(middle, 0, "glbl", digits, [10, 16]).addTo(group);
    label(0, size - middle, "glbl", digits, [34, 6]).addTo(group);
    label(size, size - middle, "glbl", digits, [-6, 6]).addTo(group);
  }
  return group;
}

const boundary = () =>
  L.rectangle([at(bounds.min, bounds.min), at(bounds.max, bounds.max)], {
    color: "#fff",
    weight: 1,
    opacity: 0.7,
    dashArray: "2 6",
    fill: false,
    interactive: false,
  });

function settlements() {
  const group = L.layerGroup();
  for (const { n, x, z } of names) {
    L.circleMarker(at(x, z), { radius: 3.5, color: "#000", weight: 1.5, fillColor: "#fff", fillOpacity: 1 })
      .bindPopup(() => nearbyHtml(n, x, z))
      .addTo(group);
    label(x, z, "lbl", n, [-6, 7]).addTo(group);
  }
  return group;
}

export const groundLayers: Layer[] = [
  { ...ground, key: "hill", name: "Hillshade", colour: "#bdbdbd", build: () => L.imageOverlay("hillshade.png", EDGES, { opacity: 0.55 }) },
  { ...ground, key: "contours", name: "Contours (elevation)", colour: TONE.mid, build: contours },
  { ...ground, key: "grid", name: "GPS grid", colour: TONE.low, build: grid },
  {
    ...ground,
    key: "bound",
    name: "Map boundary",
    colour: TONE.hi,
    build: boundary,
    legend: `<div>Playable area: ${bounds.min} to ${bounds.max} m on both axes</div>`,
  },
  { ...ground, key: "towns", name: "Settlements", colour: "#ffffff", count: names.length, build: settlements },
];
