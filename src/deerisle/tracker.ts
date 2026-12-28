/** The beacon tracker filter in the diving tab: your position and the reading leave only the crate spots that fit. */
import * as L from "leaflet";
import { byId } from "../dom";
import { at, type Position } from "../map/board";
import { map } from "./board";
import { band } from "./diving-facts";
import { crates } from "./layers/diving";
import { position } from "./layers/places";

const reading = byId<HTMLSelectElement>("band");
const answer = byId("readout");
const ASK = answer.textContent!;
/** Your mark and the rings around it. */
const drawn = L.layerGroup().addTo(map);
let me: Position | undefined;

async function apply() {
  const spots = await crates;
  drawn.clearLayers();
  if (!me) answer.textContent = ASK;
  else L.circleMarker(at(...me), { radius: 7, color: "#ffeb3b", weight: 3, fillOpacity: 0, interactive: false }).addTo(drawn);
  if (!me || !reading.value) {
    for (const { mark } of spots) mark.setStyle({ opacity: 1, fillOpacity: 0.95 }).setRadius(6);
    if (me) answer.textContent = `You are at ${position(...me)}. Now pick the distance.`;
    return;
  }
  const [x, z] = me;
  const { from, to } = band(reading.value);
  let fitting = 0;
  for (const spot of spots) {
    const metres = Math.hypot(spot.x - x, spot.z - z);
    const fits = metres > from && metres <= to;
    if (fits) fitting++;
    spot.mark.setStyle(fits ? { opacity: 1, fillOpacity: 0.95 } : { opacity: 0.15, fillOpacity: 0.1 }).setRadius(fits ? 8 : 5);
  }
  for (const radius of [from, to])
    if (radius && Number.isFinite(to))
      L.circle(at(x, z), { radius, color: "#ffeb3b", weight: 1, fill: false, dashArray: "4 4", interactive: false }).addTo(drawn);
  const given = Number.isFinite(to) ? `${from} to ${to} m` : "no signal";
  answer.innerHTML =
    `From ${position(x, z)}, <b>${fitting}</b> ${fitting === 1 ? "spot fits" : "spots fit"} ${given}. ` +
    "The tracker reports only the nearest crate, so no crate lies closer than this.";
}

reading.onchange = apply;
byId("clr").onclick = () => {
  me = undefined;
  reading.value = "";
  apply();
};
/** You stand here. */
export function stand(x: number, z: number) {
  me = [x, z];
  apply();
}
