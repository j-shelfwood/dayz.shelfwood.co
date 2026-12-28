/** The maps inside guide pages (components/WorldMap.astro): one per figure, with a legend that flies to each mark. */
import * as L from "leaflet";
import { escapeHtml as esc } from "../dom";
import { addReadout, at, listButton, satelliteMap, type Position } from "./leaflet";

export type Mark = { kind: "pin" | "area" | "route"; label: string; badge?: string; pts: Position[] };
export type WorldMapData = {
  world: string;
  size: number;
  /** Centre and radius to show; without it the map fits the marks. */
  view?: [x: number, z: number, radius: number];
  marks: Mark[];
};

const rounded = ([x, z]: Position) => `${Math.round(x)}, ${Math.round(z)}`;

/** A mark on the map, and what the legend does to bring it into view. */
function draw(mark: Mark, map: L.Map): { layer: L.Layer; focus: () => void } {
  const tip = `<b>${esc(mark.label)}</b><br><span class="embed-map__xz">${mark.pts.map(rounded).join(" → ")}</span>`;
  if (mark.kind === "pin") {
    const position = at(mark.pts[0]);
    const icon = L.divIcon({
      className: "embed-map__pin",
      html: `<span>${esc(mark.badge ?? "")}</span>`,
      iconSize: [26, 26],
      iconAnchor: [13, 13],
    });
    const layer = L.marker(position, { icon, title: mark.label }).bindTooltip(tip, { direction: "top", offset: [0, -12] });
    return { layer, focus: () => map.flyTo(position, Math.max(map.getZoom(), 1), { duration: 0.6 }) };
  }
  const layer =
    mark.kind === "area"
      ? L.rectangle(L.latLngBounds(mark.pts.map(at)), { color: "#fff", weight: 1.5, dashArray: "4 4", fillOpacity: 0.08 })
      : L.polyline(mark.pts.map(at), { color: "#fff", weight: 2, dashArray: "6 6" });
  layer.bindTooltip(tip, { sticky: true });
  return { layer, focus: () => map.flyToBounds(layer.getBounds().pad(0.2), { duration: 0.6 }) };
}

function legend(figure: HTMLElement, map: L.Map, marks: Mark[]) {
  const list = L.DomUtil.create("ol", "embed-map__legend");
  for (const mark of marks) {
    const { layer, focus } = draw(mark, map);
    layer.addTo(map);
    const button = listButton(list);
    button.innerHTML = `<span class="embed-map__key embed-map__key--${mark.kind}">${esc(mark.badge ?? "")}</span>${esc(mark.label)}`;
    button.addEventListener("click", () => {
      focus();
      map.once("moveend", () => layer.openTooltip());
      figure.scrollIntoView({ block: "nearest", behavior: "smooth" });
    });
  }
  if (marks.length) figure.after(list);
}

for (const figure of document.querySelectorAll<HTMLElement>("figure.embed-map[data-map]")) {
  const { world, size, view, marks }: WorldMapData = JSON.parse(figure.dataset.map!);
  const { map, bounds } = satelliteMap(figure, world, size, (all) => ({ maxBounds: all, maxBoundsViscosity: 1, scrollWheelZoom: false }));
  // the wheel scrolls the page until the map is touched
  map.on("focus click", () => map.scrollWheelZoom.enable());
  map.on("blur mouseout", () => map.scrollWheelZoom.disable());
  legend(figure, map, marks);

  map.setMinZoom(map.getBoundsZoom(bounds, false));
  const points = marks.flatMap((m) => m.pts);
  if (view) {
    const [x, z, radius] = view;
    map.fitBounds(L.latLngBounds(at([x - radius, z - radius]), at([x + radius, z + radius])), { animate: false });
  } else if (points.length) map.fitBounds(L.latLngBounds(points.map(at)).pad(0.3), { animate: false, maxZoom: -1 });
  else map.fitBounds(bounds, { animate: false });
  addReadout(map, "embed-map__coord", ({ lng, lat }) => rounded([lng, lat]));
}
