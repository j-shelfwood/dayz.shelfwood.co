/** Underground, over the floor plan (tools/complex-plan.py): one layer per card with its doors and the rooms it opens, and the ways in and out. */
import * as L from "leaflet";
import { at, label } from "../../map/board";
import type { Layer } from "../../map/layers";
import { PLAN } from "../board";
import { gps, moon, type Card, type Door } from "../data";
import { TONE } from "../tones";

const { plan, cards, gates, gateNames, plumes, ltv1 } = moon;

const pin = (x: number, z: number, size: number, fill: string, ring: string) =>
  L.marker(at(x, z), {
    icon: L.divIcon({
      className: "",
      html: `<div class="pin" style="width:${size}px;height:${size}px;background:${fill};border-color:${ring}"></div>`,
      iconSize: [size, size],
      iconAnchor: [size / 2, size / 2],
    }),
  });

function doorShape({ x, z, axis }: Door, color: string) {
  const [across, along] = axis === "z" ? [0.3, 0.8] : [0.8, 0.3];
  return L.rectangle([at(x - across, z - along), at(x + across, z + along)], { color, weight: 4, fillColor: color, fillOpacity: 1 });
}

function cardLayer({ lvl, name, colour, col }: Card): Layer {
  const rooms = plan.regions.filter(({ need }) => need?.length === 1 && need[0] === lvl);
  const build = () => {
    const group = L.layerGroup([L.imageOverlay(`complex-l${lvl}.png`, PLAN, { pane: "plan" })]);
    for (const door of plan.doors.filter((d) => d.lvl === lvl)) {
      if (door.high) {
        pin(door.x, door.z, 12, col, "#000")
          .bindPopup(
            `<b>${name} keycard door</b><br>Placed ${Math.round(door.y - plan.floor)} m above the corridor floor, above the ceiling: looks unreachable.`,
          )
          .addTo(group);
      } else {
        doorShape(door, col)
          .bindPopup(
            `<b>${name} keycard door (L${lvl}, ${colour})</b><br>${gps(door.x, door.z)}<br>` +
              `Swipe a ${colour} card at the reader. Only ${colour} cards open it.`,
          )
          .addTo(group);
      }
    }
    return group;
  };
  return {
    level: "under",
    group: "Keycard rooms",
    key: `u_l${lvl}`,
    name: `L${lvl} ${name} (${colour})`,
    colour: col,
    count: `${rooms.length} rooms`,
    build,
  };
}

const buttonDoors = plan.doors.filter((d) => d.lvl === 0);
const buttonLayer = () =>
  L.layerGroup(
    buttonDoors.map((door) =>
      doorShape(door, "#ffffff").bindPopup("<b>Button door</b><br>Press the button from the arrival side; from outside it does not open."),
    ),
  );

function arrivals() {
  const group = L.layerGroup();
  gates.forEach(({ tx, tz, n }, i) =>
    pin(tx, tz, 14, "#000", "#fff")
      .bindPopup(`<b>Arrival room ${i + 1}</b><br>${gateNames[i]} drops you here, at one of ${n} points, in the dark.`)
      .addTo(group),
  );
  for (const { n, x, z, targets } of plumes) {
    pin(x, z, 14, TONE.mid, "#000")
      .bindPopup(
        `<b>Plume ${n} exit beam</b><br>East end of arrival room ${n}. Always on: walk into it to go up to one of ${targets.length} surface points.`,
      )
      .addTo(group);
  }
  return group;
}

const landingPad = () =>
  pin(ltv1.x, ltv1.z, 20, "#fff", "#000").bindPopup(
    `<b>LTV1 "Selene" pad</b> (alt ${Math.round(ltv1.y)} m)<br>Behind the two blue Vaporum doors, under the vertical tunnel. ` +
      `A new LTV1 spawns when the pad is clear, nobody is within 38 m and fewer than ${ltv1.max} exist.`,
  );

const swatch = (fill: string, border: string) => `<span class="lg" style="background:${fill};border-color:${border}"></span>`;
const KEY = [
  `${swatch("#d6dee2", "#d6dee2")}wall`,
  `${swatch("#78848c", "#78848c")}ordinary door`,
  `${swatch("#fff", "#000")}button door`,
  `${swatch("#ffd600", "#000")}keycard door, in its card colour`,
  `${swatch("#ffd60070", "#ffd600")}tinted room: opened by that card`,
];
/** Explains the colours of the floor plan above the layer list. */
export const PLAN_LEGEND =
  `<div class="legend">${KEY.map((line) => `<div>${line}</div>`).join("")}` +
  `<div class="note">Cut 1.2 m above the floor. The corridors are open from every arrival room; each keycard door leads into one locked room.</div></div>`;

const around = { level: "under", group: "Getting around" } as const;
export const moonroomLayers: Layer[] = [
  ...cards.map(cardLayer),
  { ...around, key: "u_button", name: "Arrival-room button doors", colour: "#ffffff", count: buttonDoors.length, build: buttonLayer },
  { ...around, key: "u_arrival", name: "Arrival points and plume exits", colour: TONE.hi, build: arrivals },
  { ...around, key: "u_ltv1", name: 'LTV1 "Selene" pad', colour: TONE.hi, build: landingPad },
  {
    ...around,
    key: "u_names",
    name: "Room names",
    colour: TONE.low,
    build: () => L.layerGroup(plan.rooms.map((r) => label(r.x, r.z, "room", r.t, [0, 0]))),
  },
];
