/** The maps inside guide pages (components/WorldMap.astro): one per figure, with a legend that flies to each mark. */
import * as L from "leaflet";
import { escapeHtml as esc } from "../dom";
import { at, createBoard, extent, pin, pinHtml, type Position } from "./board";
import { SIZE, satellite, structures } from "../deerisle/ground";

export type Mark = { kind: "pin" | "area" | "route"; label: string; badge?: string; colour?: string; pts: Position[] };
export type WorldMapData = {
  /** Centre and radius to show; without it the map fits the marks. */
  view?: [x: number, z: number, radius: number];
  marks: Mark[];
};

const rounded = ([x, z]: Position) => `x ${Math.round(x)} z ${Math.round(z)}`;

/** A mark on the map, and what the legend does to bring it into view. */
function draw(mark: Mark, map: L.Map): { layer: L.Layer; focus: () => void } {
  const text = `<b>${esc(mark.label)}</b><br><span class="note">${mark.pts.map(rounded).join(" → ")}</span>`;
  if (mark.kind === "pin") {
    const [position] = mark.pts;
    const layer = pin(position, mark.label, mark.badge, mark.colour).bindPopup(text);
    return { layer, focus: () => map.flyTo(at(...position), Math.max(map.getZoom(), 0), { duration: 0.6 }) };
  }
  const line = mark.pts.map((p) => at(...p));
  const layer =
    mark.kind === "area"
      ? L.rectangle(L.latLngBounds(line), { color: "#fff", weight: 1.5, dashArray: "4 4", fillOpacity: 0.08 })
      : L.polyline(line, { color: "#fff", weight: 2, dashArray: "6 6" });
  layer.bindPopup(text);
  return { layer, focus: () => map.flyToBounds(layer.getBounds().pad(0.2), { duration: 0.6 }) };
}

function legend(figure: HTMLElement, map: L.Map, marks: Mark[]) {
  const list = L.DomUtil.create("ol", "map-legend");
  for (const mark of marks) {
    const { layer, focus } = draw(mark, map);
    layer.addTo(map);
    const button = L.DomUtil.create("button", "", L.DomUtil.create("li", "", list));
    button.type = "button";
    const key = mark.kind === "pin" ? pinHtml(mark.badge, mark.colour) : `<span class="map-key map-key--${mark.kind}"></span>`;
    button.innerHTML = `${key}${esc(mark.label)}`;
    button.addEventListener("click", () => {
      focus();
      map.once("moveend", () => layer.openPopup());
      figure.scrollIntoView({ block: "nearest", behavior: "smooth" });
    });
  }
  if (marks.length) figure.after(list);
}

for (const figure of document.querySelectorAll<HTMLElement>("figure.embed-map[data-map]")) {
  const { view, marks }: WorldMapData = JSON.parse(figure.dataset.map!);
  const bounds = extent(SIZE);
  const map = createBoard(figure, { maxZoom: 2, maxBounds: bounds, maxBoundsViscosity: 1, scrollWheelZoom: false });
  satellite().addTo(map);
  structures().addTo(map);
  // the wheel scrolls the page until the map is touched
  map.on("focus click", () => map.scrollWheelZoom.enable());
  map.on("blur mouseout", () => map.scrollWheelZoom.disable());

  map.setMinZoom(map.getBoundsZoom(bounds, false));
  const points = marks.flatMap((m) => m.pts);
  if (view) {
    const [x, z, radius] = view;
    map.fitBounds(L.latLngBounds(at(x - radius, z - radius), at(x + radius, z + radius)), { animate: false });
  } else if (points.length) map.fitBounds(L.latLngBounds(points.map((p) => at(...p))).pad(0.3), { animate: false, maxZoom: -1 });
  else map.fitBounds(bounds, { animate: false });
  legend(figure, map, marks);

  const readout = L.DomUtil.create("div", "map-xy", figure);
  map.on("mousemove", ({ latlng }) => (readout.textContent = rounded([latlng.lng, latlng.lat])));
}
