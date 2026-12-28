/** Where the sunken crates can lie and where diving gear spawns. */
import * as L from "leaflet";
import { at, dot, type Position } from "../../map/board";
import type { Layer } from "../../map/layers";
import { DEPTHS, GEAR, depthColour } from "../diving-facts";
import { position } from "./places";

type Data = {
  crates: [x: number, z: number, height: number][];
  compressors: Position[];
  /** Buildings per item, in the order of GEAR. */
  items: { cls: string; bld: [x: number, z: number, building: string, lootPoints: number][] }[];
};
const load = async () => (await import("../data/diving-beacon-loot.json")).default as unknown as Data;

export type Crate = { x: number; z: number; mark: L.CircleMarker };
/** The crate marks, for the tracker filter. */
export const crates: Promise<Crate[]> = load().then((data) =>
  data.crates.map(([x, z, height]) => ({
    x,
    z,
    mark: dot(x, z, depthColour(height), 6)
      .setStyle({ color: "#fff", weight: 1.5 })
      .bindPopup(
        `<b>Crate spot</b><br><span class="note">${position(x, z)}</span><br>${Math.abs(height)} m ${height < 0 ? "below" : "above"} sea level`,
      ),
  })),
);

const diamond = L.divIcon({ className: "", html: '<span class="map-diamond"></span>', iconSize: [12, 12] });
const group = { level: "surface", group: "Diving", off: true } as const;

export const divingLayers: Layer[] = [
  {
    ...group,
    key: "crates",
    name: "Spots for sunken crates",
    colour: DEPTHS[2].colour,
    build: async () => L.layerGroup((await crates).map((c) => c.mark)),
    legend: DEPTHS.map(({ colour, name }) => `<div><span class="sw" style="background:${colour}"></span>${name}</div>`).join(""),
  },
  {
    ...group,
    key: "compressors",
    name: "Fixed air compressors",
    colour: "#43a047",
    build: async () =>
      L.layerGroup(
        (await load()).compressors.map(([x, z]) =>
          L.marker(at(x, z), { icon: diamond }).bindPopup(
            `<b>Air compressor</b><br><span class="note">${position(x, z)}</span><br>Refills a diving tank.`,
          ),
        ),
      ),
  },
  // items the server keeps many of get small dots
  ...GEAR.map(({ cls, name, colour, nominal }) => ({
    ...group,
    key: `gear-${cls}`,
    name,
    colour,
    count: `${nominal} in the world`,
    build: async () => {
      const { bld } = (await load()).items.find((i) => i.cls === cls)!;
      return L.layerGroup(
        bld.map(([x, z, building, points]) =>
          dot(x, z, colour, nominal <= 40 ? 5 : 2.5).bindPopup(
            `<b>${name}</b> can spawn here<br><span class="note">${position(x, z)}</span><br>${building}, ${points} loot points`,
          ),
        ),
      );
    },
  })),
];
