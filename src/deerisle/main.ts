/** Entry of the Deer Isle map: its layers, search and subjects in the shared map viewer. */
import { TOPICS, type TopicId } from "../data/map-topics";
import { PLACES, questPlaces, type Place } from "../data/places";
import { at, extent, type Position } from "../map/board";
import type { Result } from "../map/search";
import { createViewer, flyTo, metres } from "../map/viewer";
import * as L from "leaflet";
import { layers, map } from "./board";
import { SIZE } from "./ground";
import { divingLayers } from "./layers/diving";
import { stickLayers } from "./layers/long-sticks";
import { names, pins, placeLayers, position } from "./layers/places";
import { magazineLayers } from "./layers/svd-magazines";
import { stand } from "./tracker";

const all = [...placeLayers, ...divingLayers, ...magazineLayers, ...stickLayers];
/** What a subject switches on, and the part of the island it is about. */
const START: Record<TopicId, { on: string[]; view: Position[] }> = {
  quest: {
    on: ["quest", "tables", "locks", "radar", "scientist", "places"],
    view: [
      [0, 0],
      [16384, 16384],
    ],
  },
  diving: {
    on: ["crates", "compressors", "gear-ADM_Divingsuit", "gear-ADM_Divinghelmet", "gear-jmc_GPSReceiver"],
    view: [
      [0, 0],
      [16384, 16384],
    ],
  },
  svd: {
    on: ["svd-buildings", "svd-heli", "svd-soldiers"],
    view: [
      [0, 0],
      [16384, 16384],
    ],
  },
  sticks: {
    on: ["hard", "soft"],
    view: [
      [12500, 12850],
      [16100, 16100],
    ],
  },
};
const isTopic = (id: string): id is TopicId => id in START;

function chooseTopic(id: string) {
  if (!isTopic(id)) return;
  const subjects = TOPICS.flatMap((t): string[] => [...t.groups]);
  const { on, view } = START[id];
  layers.set(Object.fromEntries(all.filter((l) => subjects.includes(l.group)).map(({ key }) => [key, on.includes(key)])));
  viewer.reveal(on);
  history.replaceState(null, "", `#${id}`);
  flyTo(map, view);
}
function openTopic(id: string) {
  viewer.openGuide(id);
  chooseTopic(id);
}

const layerOf = (id: string) =>
  questPlaces.some((p) => p.id === id) ? "quest" : { lock: "locks", radar: "radar", scientist: "scientist", place: "places" }[kindOf(id)];
const kindOf = (id: string) => (Object.keys(PLACES) as (keyof typeof PLACES)[]).find((kind) => PLACES[kind].some((p) => p.id === id))!;
const find = (kind: string, p: Place): Result => ({
  name: p.name,
  kind,
  open: () => {
    layers.set({ [layerOf(p.id)]: true });
    map.once("moveend", () => pins.get(p.id)!.openPopup());
    map.flyTo(at(...p.at), 0, { duration: 0.6 });
  },
});
const point = (name: string, kind: string, x: number, z: number): Result => ({
  name,
  kind,
  open: () => {
    map.flyTo(at(x, z), 0, { duration: 0.6 });
    L.popup()
      .setLatLng(at(x, z))
      .setContent(`<b>${name}</b><br><span class="note">${position(x, z)}</span>`)
      .openOn(map);
  },
});
const topics = TOPICS.map(({ id, title, kind }): Result => ({ name: title, kind, open: () => openTopic(id) }));

const viewer = createViewer({
  layers,
  all,
  level: "surface",
  panel: { folded: ["Diving", "SVD magazines", "Arctic long sticks"] },
  search: {
    suggestions: topics,
    places: [
      ...topics,
      ...questPlaces.map((p, i) => find(`step ${i + 1} of the main quest`, p)),
      ...PLACES.lock.map((p) => find("key, lock or machine", p)),
      ...PLACES.radar.map((p) => find("Arctica keys", p)),
      ...PLACES.scientist.map((p) => find("scientific briefcase", p)),
      ...PLACES.place.map((p) => find("place", p)),
      ...names.map(([name, x, z]) => point(name, "town or landmark", x, z)),
    ],
    position: (text) => {
      const typed = metres(text);
      return typed && point(position(...typed), "metres", ...typed);
    },
  },
  show(keys, points) {
    layers.set(Object.fromEntries(keys.map((key) => [key, true])));
    viewer.reveal(keys);
    flyTo(map, points);
  },
  onTab: chooseTopic,
  readout: (x, z) => (extent(SIZE).contains(at(x, z)) ? position(x, z) : ""),
  describe(x, z) {
    // while you read the diving tab, a click is where you stand with the tracker
    if (viewer.reading() === "diving") return void stand(x, z);
    return `<b>Map point</b><br><span class="note">${position(x, z)}</span>`;
  },
  copy: (x, z) => `${Math.round(x)} ${Math.round(z)}`,
});

const asked = () => location.hash.slice(1);
if (isTopic(asked())) openTopic(asked());
addEventListener("hashchange", () => isTopic(asked()) && openTopic(asked()));
