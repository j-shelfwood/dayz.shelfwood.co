/** The steps of the main quest, the places of the side quests, and the names on the map. */
import * as L from "leaflet";
import { escapeHtml as esc } from "../../dom";
import { dot, label, pin, pinHtml } from "../../map/board";
import type { Layer } from "../../map/layers";
import { PLACES, questPlaces, type Place } from "../../data/places";
import { step } from "../../data/quest";
import { structures } from "../ground";
import NAMES from "../data/place-names.json";

export const position = (x: number, z: number) => `x ${Math.round(x)} z ${Math.round(z)}`;
export const placeHtml = ({ name, at, line, guide }: Place) =>
  `<b>${esc(name)}</b><br><span class="note">${position(...at)}</span>${line ? `<p>${esc(line)}</p>` : ""}<a href="${guide}">Read more in the guide</a>`;

export const pins = new Map([...questPlaces, ...Object.values(PLACES).flat()].map((p) => [p.id, pin(p.at, p.name, p.badge, p.colour)]));
for (const p of [...questPlaces, ...Object.values(PLACES).flat()]) pins.get(p.id)!.bindPopup(placeHtml(p));

const pinLayer = (key: string, group: string, name: string, places: Place[], badge?: string): Layer => ({
  level: "surface",
  group,
  key,
  name,
  colour: "#fff",
  badge: () => pinHtml(badge ?? places[0].badge, places[0].colour),
  count: places.length,
  build: () => L.layerGroup(places.map((p) => pins.get(p.id)!)),
});

const tables = step("purple-keycard").spots!;
const quests = "Main quest";
const sides = "Side quests and places";
export const placeLayers: Layer[] = [
  pinLayer("quest", quests, "Steps of the main quest", questPlaces),
  {
    level: "surface",
    group: quests,
    key: "tables",
    name: "Tables with the Purple keycard",
    colour: "#b56bff",
    count: tables.length,
    build: () =>
      L.layerGroup(
        tables.map(([x, , z]) =>
          dot(x, z, "#b56bff").bindPopup(`<b>Purple keycard table</b><br><span class="note">${position(x, z)}</span>`),
        ),
      ),
  },
  pinLayer("locks", sides, "Keys, locks and machines", PLACES.lock, "G"),
  pinLayer("radar", sides, "Arctica keys", PLACES.radar),
  pinLayer("scientist", sides, "Scientific briefcase", PLACES.scientist),
  pinLayer("places", sides, "Oil rigs, harbour and bunker", PLACES.place),
  { level: "surface", group: "Map", key: "structures", name: "Buildings and roads of 6.1", colour: "#fff", build: structures },
  {
    level: "surface",
    group: "Map",
    key: "names",
    name: "Place names",
    colour: "#fff",
    count: NAMES.length,
    build: () => L.layerGroup(NAMES.map(([name, x, z]) => label(x as number, z as number, "lbl", name as string, [0, 0]))),
  },
];
export const names = NAMES as [name: string, x: number, z: number][];
