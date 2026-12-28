/** Search over places, keycards, GPS positions ("027 056") and metres ("2700 5600"). */
import * as L from "leaflet";
import { byId, escapeHtml } from "../dom";
import { at, map } from "./board";
import { fromGps, gps, moon } from "./data";
import { setLevel } from "./layers";
import { nearbyHtml } from "./nearby";
import { flyTo, show } from "./show";

type Place = { name: string; kind: string; x: number; z: number };
type Result = Place & { open: () => void };

const field = byId<HTMLInputElement>("q");
const list = byId("qr");
let cell: L.Rectangle | undefined;
let selected = 0;

/** Flies to a place and says what is near it. */
const visit = (place: Place): Result => ({
  ...place,
  open: () => {
    flyTo(place.x, place.z, 1);
    L.popup()
      .setLatLng(at(place.x, place.z))
      .setContent(nearbyHtml(escapeHtml(place.name), place.x, place.z))
      .openOn(map);
  },
});

const PLACES: Result[] = [
  ...moon.names.map(({ n, x, z }) => visit({ name: n, kind: "settlement", x, z })),
  ...moon.sites.map(({ n, x, z }) => visit({ name: `Crash ${n}`, kind: "crash site", x, z })),
  ...moon.gates.map(({ x, z }, i) => visit({ name: moon.gateNames[i], kind: "portal gate", x, z })),
  { name: "Moonrooms", kind: "underground complex", x: 9520, z: 770, open: () => setLevel("under") },
  ...moon.cards.map(({ k, name, lvl, colour, zone, pts }) => ({
    name: `${name} keycards`,
    kind: `L${lvl} ${colour}`,
    x: zone?.x ?? pts[0][0],
    z: zone?.z ?? pts[0][1],
    open: () => show([k, "dark"], pts),
  })),
];

function gpsCell(across: string, down: string): Result {
  const [x, z] = fromGps(Number(across), Number(down));
  const place = visit({ name: `GPS ${across} ${down}`, kind: "100 m cell", x, z });
  const open = () => {
    const look = { color: "#fff", weight: 2, fillColor: "#fff", fillOpacity: 0.15, interactive: false };
    cell = L.rectangle([at(x - 50, z - 50), at(x + 50, z + 50)], look).addTo(map);
    place.open();
  };
  return { ...place, open };
}

function find(text: string): Result[] {
  if (!text) return [];
  const named = PLACES.filter((p) => p.name.toLowerCase().includes(text.toLowerCase())).slice(0, 12);
  const digits = text.match(/^(?:gps\s*)?(\d{3})[\s,]+(\d{3})$/i);
  if (digits) return [gpsCell(digits[1], digits[2]), ...named];
  const metres = text.match(/^(\d+(?:\.\d+)?)[\s,]+(\d+(?:\.\d+)?)$/);
  if (metres)
    return [visit({ name: `x ${metres[1]} z ${metres[2]}`, kind: "metres", x: Number(metres[1]), z: Number(metres[2]) }), ...named];
  return named;
}

function render() {
  const results = find(field.value.trim());
  selected = 0;
  list.innerHTML = results
    .map(
      ({ name, kind, x, z }, i) =>
        `<div class="res${i ? "" : " sel"}" role="option" data-i="${i}"><b>${name}</b> <span class="note">${kind} · ${gps(x, z)}</span></div>`,
    )
    .join("");
  list.classList.toggle("on", results.length > 0);
  for (const [i, row] of [...list.children].entries()) {
    row.addEventListener("mousedown", (e) => {
      e.preventDefault();
      open(results[i]);
    });
  }
}

function open(result?: Result) {
  if (!result) return;
  list.classList.remove("on");
  field.blur();
  cell?.remove();
  result.open();
}

function move(by: number) {
  const rows = [...list.children];
  if (!rows.length) return;
  selected = (selected + by + rows.length) % rows.length;
  rows.forEach((row, i) => row.classList.toggle("sel", i === selected));
}

field.oninput = render;
field.onfocus = render;
field.onblur = () => setTimeout(() => list.classList.remove("on"), 100);
field.onkeydown = (e) => {
  if (e.key === "ArrowDown" || e.key === "ArrowUp") {
    e.preventDefault();
    move(e.key === "ArrowDown" ? 1 : -1);
  }
  if (e.key === "Enter") open(find(field.value.trim())[selected]);
  if (e.key === "Escape") field.blur();
};
export const focusSearch = () => field.focus();
