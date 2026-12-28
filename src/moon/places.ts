/** What the search finds on The Moon: places, keycards, GPS positions ("027 056") and metres ("2700 5600"). */
import * as L from "leaflet";
import { escapeHtml } from "../dom";
import { at } from "../map/board";
import type { Result } from "../map/search";
import { metres } from "../map/viewer";
import { layers, map } from "./board";
import { fromGps, gps, moon } from "./data";
import { nearbyHtml } from "./nearby";
import { flyToSurface, show } from "./show";

/** Flies to a place and says what is near it. */
const visit = (name: string, kind: string, x: number, z: number): Result => ({
  name,
  kind: `${kind} · ${gps(x, z)}`,
  open: () => {
    flyToSurface(x, z, 1);
    L.popup()
      .setLatLng(at(x, z))
      .setContent(nearbyHtml(escapeHtml(name), x, z))
      .openOn(map);
  },
});

const cards = moon.cards.map(({ k, name, lvl, colour, pts }): Result => ({
  name: `${name} keycards`,
  kind: `L${lvl} ${colour} · ${pts.length} spawners`,
  open: () => show([k, "dark"], pts),
}));
const moonrooms: Result = { name: "Moonrooms", kind: "underground complex", open: () => layers.setLevel("under") };

export const suggestions: Result[] = [...cards, moonrooms];
export const places: Result[] = [
  ...moon.names.map(({ n, x, z }) => visit(n, "settlement", x, z)),
  ...moon.sites.map(({ n, x, z }) => visit(`Crash ${n}`, "crash site", x, z)),
  ...moon.gates.map(({ x, z }, i) => visit(moon.gateNames[i], "portal gate", x, z)),
  ...suggestions,
];

/** Outline of the GPS cell that was searched for last. */
let cell: L.Rectangle | undefined;
function gpsCell(across: string, down: string): Result {
  const [x, z] = fromGps(Number(across), Number(down));
  const place = visit(`GPS ${across} ${down}`, "100 m cell", x, z);
  const open = () => {
    cell?.remove();
    const look = { color: "#fff", weight: 2, fillColor: "#fff", fillOpacity: 0.15, interactive: false };
    cell = L.rectangle([at(x - 50, z - 50), at(x + 50, z + 50)], look).addTo(map);
    place.open();
  };
  return { ...place, open };
}
export function position(text: string): Result | undefined {
  const digits = text.match(/^(?:gps\s*)?(\d{3})[\s,]+(\d{3})$/i);
  if (digits) return gpsCell(digits[1], digits[2]);
  const point = metres(text);
  return point && visit(`x ${point[0]} z ${point[1]}`, "metres", ...point);
}
