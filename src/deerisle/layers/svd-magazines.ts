/** Buildings, heli crashes and infected zones where an SVD 10-round magazine can turn up. */
import * as L from "leaflet";
import { at, extent } from "../../map/board";
import type { Layer } from "../../map/layers";
import { SIZE } from "../ground";
import { TIERS, ZONES, pointsColour, type Magazines } from "../svd-facts";
import { position } from "./places";
import { tierOverlay } from "./tier-overlay";

const load = async () => (await import("../data/svd-mag-spawns.json")).default as unknown as Magazines;
const where = (x: number, z: number) => `<span class="note">${position(x, z)}</span>`;

async function buildings() {
  const all = (await load()).buildings.toSorted((a, b) => a[4] - b[4]);
  const most = all.at(-1)![4];
  return L.layerGroup(
    all.map(([building, x, z, , points, tier]) =>
      L.circleMarker(at(x, z), {
        radius: 3 + 1.6 * Math.sqrt(points),
        color: "#000",
        weight: 1,
        fillColor: pointsColour(points / most),
        fillOpacity: 0.9,
      }).bindPopup(`<b>${building}</b><br>${where(x, z)}<br>${points} weapon loot points, tier ${tier}`),
    ),
  );
}
async function heliCrashes() {
  return L.layerGroup(
    (await load()).heli.map(([x, z, tier]) => {
      const hot = tier in TIERS;
      const icon = L.divIcon({ className: "", iconSize: hot ? [20, 20] : [14, 14], html: `<div class="heli ${hot ? "hot" : ""}">H</div>` });
      return L.marker(at(x, z), { icon, zIndexOffset: hot ? 400 : 0 }).bindPopup(
        `<b>Heli crash</b><br>${where(x, z)}<br>Tier ${tier}${hot ? ", so it can hold one" : ", too low for this magazine"}`,
      );
    }),
  );
}
async function soldiers() {
  return L.layerGroup(
    (await load()).zones.map(([name, x, z, radius, fewest, most]) =>
      L.circle(at(x, z), { radius, color: ZONES[name].colour, weight: 1.5, fillOpacity: 0.12, dashArray: "4 3" }).bindPopup(
        `<b>${ZONES[name].name}</b><br>${where(x, z)}<br>${fewest} to ${most} within ${radius} m`,
      ),
    ),
  );
}
async function density() {
  const { heat, heatSize } = await load();
  const hottest = Math.max(...heat.map((h) => h[2]));
  return L.layerGroup(
    heat.map(([column, row, points]) => {
      const share = points / hottest;
      const corner = (c: number, r: number) => at(c * heatSize, r * heatSize);
      return L.rectangle(L.latLngBounds(corner(column, row), corner(column + 1, row + 1)), {
        stroke: false,
        fillColor: `hsl(${Math.round(55 - 55 * share)}, 100%, 50%)`,
        fillOpacity: 0.2 + 0.5 * share,
      }).bindPopup(`<b>${points} weapon loot points</b> in this ${heatSize} m square`);
    }),
  );
}

const group = { level: "surface", group: "SVD magazines", off: true } as const;
const dashed = (colour: string) => `<span class="lg" style="border:1.5px dashed ${colour}"></span>`;
export const magazineLayers: Layer[] = [
  {
    ...group,
    key: "svd-buildings",
    name: "Buildings",
    colour: pointsColour(1),
    build: buildings,
    legend: "<div>Yellow for one loot point, red for the most</div>",
  },
  {
    ...group,
    key: "svd-heli",
    name: "Heli crashes",
    colour: "#00e676",
    build: heliCrashes,
    legend: "<div>Green lies in the right tiers, grey does not</div>",
  },
  {
    ...group,
    key: "svd-soldiers",
    name: "S.T.A.G. and temple soldiers",
    colour: ZONES.InfectedArmyHardJMC.colour,
    build: soldiers,
    legend: Object.values(ZONES)
      .map(({ colour, name }) => `<div>${dashed(colour)}${name}</div>`)
      .join(""),
  },
  { ...group, key: "svd-density", name: "Density, 500 m squares", colour: "#ff5722", build: density },
  ...Object.entries(TIERS).map(([tier, colour]) => ({
    ...group,
    key: `tier-${tier}`,
    name: `Loot tier ${tier}`,
    colour,
    build: async () => {
      const { tierRle, cells } = await load();
      return tierOverlay(tierRle, cells, Number(tier), colour, extent(SIZE));
    },
  })),
];
