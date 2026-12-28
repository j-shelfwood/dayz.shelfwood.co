/**
 * The spawner categories. Points of one category whose badges would overlap on screen merge into one badge with a
 * count, at their mean position, so a cluster of spawners reads as a cluster instead of a pile. A badge that would
 * cover a badge of another visible category moves half a badge aside, the earlier category to the left. Plain dots are
 * never merged.
 */
import * as L from "leaflet";
import { dot } from "../../map/board";
import type { Layer } from "../../map/layers";
import { badge, badgeMarker, badgeSize, hasBadge } from "../badges";
import { layers, map } from "../board";
import { moon, position, type Category } from "../data";
import { tone } from "../tones";

type Spawner = Category["pts"][number];
const withBadge = Object.keys(moon.cats).filter(hasBadge);

/** Popup line for one spawner; terminals add the crash sites they list. */
function spawnerHtml(key: string, [x, z, model]: Spawner): string {
  const terminal = key === "terminal" && moon.terms.find((t) => t.x === x && t.z === z);
  const sites = terminal ? `<br>Listed sites in range (1500 m): ${terminal.sites.join(", ") || "none"}` : "";
  return `${model}<br>${position(x, z)}${sites}`;
}

function dots(key: string, category: Category) {
  const group = L.layerGroup();
  for (const spawner of category.pts) {
    dot(spawner[0], spawner[1], tone(category))
      .bindPopup(`<b>${category.label}</b><br>${spawnerHtml(key, spawner)}`)
      .addTo(group);
  }
  return group;
}

/** Groups spawners closer together than a number of metres to one already in the group. */
function clusters(spawners: Spawner[], metres: number): Spawner[][] {
  const groups: Spawner[][] = [];
  for (const spawner of spawners) {
    const near = groups.find((g) => g.some(([x, z]) => Math.hypot(x - spawner[0], z - spawner[1]) < metres));
    if (near) near.push(spawner);
    else groups.push([spawner]);
  }
  return groups;
}

function badgeLayer(key: string, category: Category): Pick<Layer, "build" | "redraw"> {
  const group = L.layerGroup();
  const gap = badgeSize(key)[0] + 4;
  const redraw = () => {
    group.clearLayers();
    const metres = gap / 2 ** map.getZoom();
    const aside = (x: number, z: number) => {
      const covers = (other: string) => moon.cats[other].pts.some(([ox, oz]) => Math.hypot(ox - x, oz - z) < metres);
      const other = withBadge.find((k) => k !== key && layers.isWanted(k) && covers(k));
      return other ? ((withBadge.indexOf(key) < withBadge.indexOf(other) ? -1 : 1) * gap) / 2 : 0;
    };
    for (const cluster of clusters(category.pts, metres)) {
      const x = cluster.reduce((sum, p) => sum + p[0], 0) / cluster.length;
      const z = cluster.reduce((sum, p) => sum + p[1], 0) / cluster.length;
      const lines = cluster.map((p) => spawnerHtml(key, p));
      const html =
        cluster.length === 1
          ? `<b>${category.label}</b><br>${lines[0]}`
          : `<b>${cluster.length} × ${category.label}</b> <span class="note">zoom in to separate</span>${lines.map((line) => `<hr>${line}`).join("")}`;
      badgeMarker(x, z, key, tone(category), cluster.length, aside(x, z)).bindPopup(html, { maxHeight: 320 }).addTo(group);
    }
  };
  group
    .on("add", () => {
      redraw();
      map.on("zoomend", redraw);
    })
    .on("remove", () => map.off("zoomend", redraw));
  return { build: () => group, redraw };
}

export const spawnerLayers: Layer[] = Object.entries(moon.cats).map(([key, category]) => ({
  level: "surface",
  group: category.group,
  key,
  name: category.label,
  colour: () => tone(category),
  count: category.pts.length,
  ...(hasBadge(key)
    ? { ...badgeLayer(key, category), badge: (colour: string) => badge(key, colour, 18) }
    : { build: () => dots(key, category) }),
}));
