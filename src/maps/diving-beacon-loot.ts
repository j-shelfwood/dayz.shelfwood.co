/** Points where the sunken cargo can lie, where diving gear spawns, and a filter for the beacon tracker's reading. */
import * as L from "leaflet";
import { byId } from "../dom";
import json from "./data/diving-beacon-loot.json";
import { izurvive, layerList } from "./izurvive";
import type { Position } from "./leaflet";

type Gear = {
  cls: string;
  label: string;
  color: string;
  /** How many the server keeps on the map. */
  nominal: number;
  use: string[];
  tiers: number[];
  bld: [x: number, z: number, building: string, lootPoints: number][];
};
const data = json as unknown as {
  mapSize: number;
  tileUrl: string;
  maxContainers: number;
  crates: [x: number, z: number, height: number][];
  compressors: Position[];
  labels: [name: string, x: number, z: number][];
  items: Gear[];
};
const { map, toMap, toWorld, bounds, circle } = izurvive(data);
map.fitBounds(bounds);

/** Colours of the crates by height; below sea level is under water. */
const DEPTHS = [
  { above: 0, colour: "#ffb300", name: "above sea level" },
  { above: -15, colour: "#4fc3f7", name: "under 15 m deep" },
  { above: -28, colour: "#1e88e5", name: "15 to 28 m" },
  { above: -Infinity, colour: "#283593", name: "deeper" },
];
const depthColour = (height: number) => DEPTHS.find((d) => height > d.above)!.colour;
const crates = data.crates.map(([x, z, height]) =>
  L.circleMarker(toMap(x, z), { radius: 6, color: "#fff", weight: 1.5, fillColor: depthColour(height), fillOpacity: 0.95 }).bindTooltip(
    `Crate spot ${x} / ${z}<br>${height < 0 ? `${-height} m below sea level` : `${height} m altitude (above sea level)`}`,
  ),
);

const diamond = L.divIcon({
  className: "",
  html: '<div style="width:12px;height:12px;background:#43a047;border:2px solid #fff;transform:rotate(45deg)"></div>',
  iconSize: [12, 12],
});
const compressors = data.compressors.map(([x, z]) =>
  L.marker(toMap(x, z), { icon: diamond }).bindTooltip(`Static air compressor ${x} / ${z}`),
);

const renderer = L.canvas({ padding: 0.5 });
/** Buildings where an item spawns; items the server keeps many of get small dots. */
function gearLayer({ label, color, nominal, bld }: Gear) {
  const rare = nominal <= 40;
  const look = { renderer, radius: rare ? 5 : 2.5, color: "#000", weight: rare ? 1 : 0, fillColor: color, fillOpacity: 0.9 };
  return L.layerGroup(
    bld.map(([x, z, building, points]) =>
      L.circleMarker(toMap(x, z), look).bindTooltip(`<b>${label}</b> can spawn here<br>${building}, ${points} loot points<br>${x} / ${z}`),
    ),
  );
}
const gear = new Map(data.items.map((item) => [item, gearLayer(item)]));
// the rarest start visible, added last so their marks lie on top
for (const [{ nominal }, layer] of [...gear].sort(([a], [b]) => b.bld.length - a.bld.length)) if (nominal <= 10) layer.addTo(map);
const gearName = ({ color, label, nominal, bld, use, tiers }: Gear) =>
  `<span class="sw" style="background:${color}"></span>${label} <small>${nominal} on the map, ${bld.length.toLocaleString("en")} buildings: ` +
  `${use.join(", ")}, tier ${tiers.join("/")}</small>`;

const placeNames = data.labels.map(([name, x, z]) =>
  L.marker(toMap(x, z), { icon: L.divIcon({ className: "lbl", html: name, iconSize: undefined }), interactive: false }),
);
layerList(map, {
  [`Crate spots (${crates.length})`]: L.layerGroup(crates).addTo(map),
  "Static air compressors": L.layerGroup(compressors).addTo(map),
  ...Object.fromEntries([...gear].map(([item, layer]) => [gearName(item), layer])),
  "Place names": L.layerGroup(placeNames).addTo(map),
});

/** The tracker gives the distance to the nearest crate, rounded up to one of these. */
const BANDS = [25, 50, 75, 100, 150, 200, 250, 300, 400, 500, 750, 1000, 1250, 1500, 1750, 2000, 2250, 2500, 3000, 3500, 4000, 4500, 5000];
const keys = [DEPTHS[1], DEPTHS[2], DEPTHS[3], DEPTHS[0]].map(
  ({ colour, name }) => `<span><i class="sw" style="background:${colour}"></i>${name}</span>`,
);
byId("info").innerHTML =
  `<p>The server places <b>${data.maxContainers}</b> crates at every restart, on ${crates.length} possible spots. Each holds 30 random items and 1 elite S.T.A.G. item.</p>
  <p class="keys">${keys.join("")}</p>
  <section><h2>Use your beacon tracker</h2><p>Click the map where you stand, then pick the distance the tracker gives.</p>
  <p class="row"><select id="band" class="talos-select talos-select--sm" aria-label="Tracker reading"><option value="">No reading</option>${BANDS.map((b) => `<option value="${b}">${b} m</option>`).join("")}<option value="none">No signal within 5 km</option></select> <button id="clr" class="talos-button talos-button--sm">Clear</button></p>
  <p id="readout" aria-live="polite">Click the map to set your position.</p></section>`;
const reading = byId<HTMLSelectElement>("band");
const answer = byId("readout");

let me: Position | null = null;
let myMark: L.Layer | undefined;
let rings: L.Layer | undefined;

/** Distances a reading allows: more than from, up to and including to. */
function band(value: string): { from: number; to: number } {
  if (value === "none") return { from: 5000, to: Infinity };
  const to = Number(value);
  return { from: BANDS[BANDS.indexOf(to) - 1] ?? 0, to };
}

function applyReading() {
  rings?.remove();
  if (!me || !reading.value) {
    for (const crate of crates) crate.setStyle({ opacity: 1, fillOpacity: 0.95 });
    if (me) answer.textContent = `You: ${me.map((v) => v.toFixed(0)).join(" / ")}`;
    return;
  }
  const [x, z] = me;
  const { from, to } = band(reading.value);
  let fitting = 0;
  data.crates.forEach(([cx, cz], i) => {
    const metres = Math.hypot(cx - x, cz - z);
    const fits = metres > from && metres <= to;
    if (fits) fitting++;
    crates[i].setStyle(fits ? { opacity: 1, fillOpacity: 0.95, radius: 8 } : { opacity: 0.15, fillOpacity: 0.1, radius: 5 });
  });
  const ring = { color: "#ffeb3b", weight: 1, fill: false, dashArray: "4 4", interactive: false };
  const radii = [to, from].filter((r) => r > 0 && Number.isFinite(to));
  rings = L.layerGroup(radii.map((r) => L.polygon(circle(x, z, r, 72), ring))).addTo(map);
  const given = Number.isFinite(to) ? `${from}-${to} m` : "no signal";
  answer.innerHTML =
    `You: ${x.toFixed(0)} / ${z.toFixed(0)}. <b>${fitting}</b> spot(s) fit ${given}. ` +
    `Only the <i>nearest</i> live crate is reported, so a spot nearer than this band is not live.`;
}

map.on("click", ({ latlng }) => {
  me = toWorld(latlng);
  myMark?.remove();
  myMark = L.circleMarker(latlng, { radius: 7, color: "#ffeb3b", weight: 3, fillOpacity: 0 }).addTo(map);
  applyReading();
});
reading.onchange = applyReading;
byId("clr").onclick = () => {
  me = null;
  reading.value = "";
  myMark?.remove();
  applyReading();
  answer.textContent = "Click the map to set your position.";
};
