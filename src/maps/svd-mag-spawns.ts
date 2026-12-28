/** Buildings, heli crashes and infected zones where an SVD 10-round magazine can turn up. */
import * as L from "leaflet";
import { byId } from "../dom";
import json from "./data/svd-mag-spawns.json";
import { izurvive, layerList } from "./izurvive";
import { tierOverlays } from "./tier-overlay";

const data = json as unknown as {
  mapSize: number;
  tileUrl: string;
  /** Cells along one side of the tier raster. */
  cells: number;
  tiers: number[];
  tierRle: string;
  item: { nominal: number; quantmin: number; quantmax: number; tiers: number[]; usages: string[]; svdAttachChance: number };
  buildings: [building: string, x: number, z: number, height: number, lootPoints: number, tier: number][];
  heli: [x: number, z: number, tier: number][];
  zones: [name: string, x: number, z: number, radius: number, fewest: number, most: number][];
  /** Loot points per square of heatSize metres. */
  heat: [column: number, row: number, lootPoints: number][];
  heatSize: number;
};
const { item, buildings, heli, zones, heat, heatSize } = data;

const TIERS: Record<number, string> = { 5: "#ff9800", 6: "#e040fb", 7: "#f44336", 8: "#7c4dff", 9: "#00e5ff" };
const ZONES: Record<string, { colour: string; name: string }> = {
  InfectedArmyHardJMC: { colour: "#76ff03", name: "S.T.A.G. soldiers" },
  InfectedArmyHardJMCWinter: { colour: "#80d8ff", name: "winter S.T.A.G. soldiers" },
  InfectedTemple: { colour: "#ffd600", name: "temple soldiers" },
};

const { map, toMap, bounds, circle, cell } = izurvive(data, { maxZoom: 7, preferCanvas: true });
const tiers = tierOverlays(data.tierRle, data.cells, TIERS, bounds);
const inTiers = (tier: number) => tiers.has(tier);
const place = (x: number, z: number) => `x ${x}, z ${z}`;

const mostPoints = Math.max(...buildings.map((b) => b[4]));
/** Yellow for one loot point to red for the most. */
function pointsColour(points: number): string {
  const share = Math.sqrt(points / mostPoints);
  return `hsl(${Math.round(60 - 60 * share)}, 100%, ${Math.round(60 - 15 * share)}%)`;
}
const buildingMarks = buildings
  .toSorted((a, b) => a[4] - b[4])
  .map(([building, x, z, height, points, tier]) =>
    L.circleMarker(toMap(x, z), {
      radius: 3 + 1.6 * Math.sqrt(points),
      color: "#000",
      weight: 1,
      fillColor: pointsColour(points),
      fillOpacity: 0.9,
    }).bindPopup(`<b>${building}</b><br>weapons loot points: <b>${points}</b><br>tier: <b>T${tier}</b><br>${place(x, z)} (y ${height})`),
  );

const heliMarks = heli.map(([x, z, tier]) => {
  const hot = inTiers(tier);
  const icon = L.divIcon({ className: "", iconSize: hot ? [20, 20] : [14, 14], html: `<div class="heli ${hot ? "hot" : ""}">H</div>` });
  return L.marker(toMap(x, z), { icon, zIndexOffset: hot ? 1000 : 0 }).bindPopup(
    `<b>StaticHeliCrash</b><br>tier: T${tier}${hot ? " (inside T5-9)" : ""}<br>${place(x, z)}`,
  );
});

const zoneMarks = zones.map(([name, x, z, radius, fewest, most]) =>
  L.polygon(circle(x, z, radius, 48), { color: ZONES[name].colour, weight: 1.5, fillOpacity: 0.12, dashArray: "4 3" }).bindPopup(
    `<b>${name}</b><br>r ${radius} m, dmin ${fewest} / dmax ${most}<br>${place(x, z)}`,
  ),
);

const hottest = Math.max(...heat.map((h) => h[2]));
const heatMarks = heat.map(([column, row, points]) => {
  const share = points / hottest;
  const range = (i: number) => `${i * heatSize}-${(i + 1) * heatSize}`;
  return L.rectangle(cell(column, row, heatSize), {
    stroke: false,
    fillColor: `hsl(${Math.round(55 - 55 * share)}, 100%, 50%)`,
    fillOpacity: 0.2 + 0.5 * share,
  }).bindPopup(`${heatSize} m cell ${range(column)} E, ${range(row)} N<br><b>${points}</b> matching loot points`);
});

layerList(map, {
  ...Object.fromEntries(
    [...tiers].map(([tier, overlay]) => [
      `<span class="sw" style="background:${TIERS[tier]}"></span>Tier ${tier} zone`,
      overlay.addTo(map),
    ]),
  ),
  "Matching buildings": L.layerGroup(buildingMarks).addTo(map),
  "Heli crashes": L.layerGroup(heliMarks).addTo(map),
  "S.T.A.G. and temple soldiers": L.layerGroup(zoneMarks).addTo(map),
  "Density, 500 m squares": L.layerGroup(heatMarks),
});

const allPoints = buildings.reduce((sum, b) => sum + b[4], 0);
const key = (className: string, style: string, text: string) => `<span><i class="${className}" style="${style}"></i>${text}</span>`;
const legend = [
  key("sw dot", `background:${pointsColour(1)}`, "1 loot point"),
  key("sw dot", `background:${pointsColour(mostPoints)}`, `${mostPoints} loot points`),
  key("sw", "background:#00e676", "heli crash in these tiers"),
  key("sw", "background:#bdbdbd", "heli crash elsewhere"),
  ...Object.values(ZONES).map(({ colour, name }) => key("sw", `border:2px dashed ${colour}`, name)),
];
byId("info").innerHTML =
  `<p>The server keeps about <b>${item.nominal}</b> of these magazines on the map, filled ${item.quantmin} to ${item.quantmax} %. ` +
  `They spawn in ${item.usages.join(" and ").toLowerCase()} buildings in tiers ${item.tiers.join(", ")}. ` +
  `A spawned SVD has one attached <b>${Math.round(item.svdAttachChance * 100)} %</b> of the time.</p>
  <p>${buildings.length} buildings match, with ${allPoints} weapon loot points. ${heli.filter((h) => inTiers(h[2])).length} of the ${heli.length} heli crash spots lie in these tiers.</p>
  <p class="keys">${legend.join("")}</p>`;

map.fitBounds(bounds);
