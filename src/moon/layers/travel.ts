/** Crash sites, dark zones, portal gates, and the beams that lead back up from the moonrooms. */
import * as L from "leaflet";
import { at, label } from "../../map/board";
import type { Layer } from "../../map/layers";
import { cardOfZone, gps, moon, position, zoneCards, zoneNumber } from "../data";
import { TONE } from "../tones";

const { sites, dark, gates, gateNames, plumes } = moon;

function crashSites() {
  const group = L.layerGroup();
  for (const { n, x, z, screen, img } of sites) {
    L.circle(at(x, z), { radius: 75, color: "#fff", weight: 1.5, dashArray: "3 4", fill: false }).addTo(group);
    const reads = screen.map((v) => v.toFixed(2)).join(" ");
    L.marker(at(x, z), { icon: L.divIcon({ className: "site", html: `✈ ${n}`, iconAnchor: [-8, 6] }) })
      .bindPopup(
        `<b>Crash site ${n}</b><br>${position(x, z)}<br>Terminal screen reads <b>${reads}</b><br>` +
          `<img src="${img}" alt="" style="width:160px;margin-top:4px;display:block">`,
      )
      .addTo(group);
  }
  return group;
}

function darkZones() {
  const group = L.layerGroup();
  for (const zone of dark) {
    const { x, z, r, inner } = zone;
    const card = cardOfZone(zone);
    const color = card?.col ?? TONE.low;
    const title = card ? `: <span style="color:${card.col}">${card.name} keycards (L${card.lvl}, ${card.colour})</span>` : "";
    const holds = card
      ? `Holds all ${card.pts.length} ${card.name} keycard spawners.<br>Nearest gate: <b>${gateNames[card.gate]}</b>, ${Math.round(card.dist)} m.`
      : "";
    L.circle(at(x, z), { radius: r, color, weight: 2, fillColor: "#000", fillOpacity: 0.3 }).addTo(group);
    L.circle(at(x, z), { radius: inner, color, weight: 3, fillColor: "#000", fillOpacity: 0.35 })
      .bindPopup(
        `<b>Dark zone ${zoneNumber(zone)}${title}</b><br>${position(x, z)}<br>Fully dark within ${inner} m, fading out to ${r} m.<br>${holds}`,
      )
      .addTo(group);
    if (card) label(x, z - r, "zlbl", `<span><i style="background:${card.col}"></i>${card.name} cards</span>`, [0, -6]).addTo(group);
  }
  return group;
}

function portalGates() {
  const group = L.layerGroup();
  gates.forEach(({ x, z }, i) => {
    const near = zoneCards
      .filter((c) => c.gate === i)
      .map((c) => `Nearest gate to the <b style="color:${c.col}">${c.name}</b> dark zone (${Math.round(c.dist)} m).<br>`)
      .join("");
    L.circleMarker(at(x, z), { radius: 9, color: "#fff", weight: 3, fillColor: "#000", fillOpacity: 0.85 })
      .bindPopup(
        `<b>${gateNames[i]}</b><br>${position(x, z)}<br>${near}Opens when the dust storm front passes over it: 1 min spin-up, then 2 min teleporting. ` +
          `Walk into the beam from the front of the ring.<br>Lands you in arrival room ${i + 1} of the moonrooms.`,
      )
      .addTo(group);
    label(x, z, "gate", `<span>◎ Gate ${i + 1}</span>`, [0, -14]).addTo(group);
  });
  return group;
}

function plumeExits() {
  const group = L.layerGroup();
  for (const { n, x, z, targets } of plumes) {
    L.circleMarker(at(x, z), { radius: 7, color: TONE.mid, weight: 2, fillColor: "#000", fillOpacity: 0.9 })
      .bindPopup(
        `<b>Plume ${n} exit beam</b><br>${position(x, z)}, east end of arrival room ${n} (underground)<br>` +
          `Always on. Walk into it to go up to one of ${targets.length} surface points.`,
      )
      .addTo(group);
    for (const target of targets) {
      L.circleMarker(at(...target), { radius: 4, color: "#000", weight: 1, fillColor: TONE.mid, fillOpacity: 0.9 })
        .bindTooltip(`Plume ${n} surface exit<br>${gps(...target)}`)
        .addTo(group);
      L.polyline([at(x, z), at(...target)], { color: "#fff", weight: 1, dashArray: "2 8", opacity: 0.3, interactive: false }).addTo(group);
    }
  }
  return group;
}

const travel = { level: "surface", group: "Events and travel" } as const;
export const travelLayers: Layer[] = [
  { ...travel, key: "sites", name: "Lander crash sites", colour: TONE.hi, count: sites.length, build: crashSites },
  { ...travel, key: "dark", name: "Dark zones", colour: TONE.dim, count: dark.length, build: darkZones },
  { ...travel, key: "gates", name: "Portal gates", colour: TONE.hi, count: gates.length, build: portalGates },
  { ...travel, key: "plumes", name: "Plume exits (complex to surface)", colour: TONE.mid, count: plumes.length, build: plumeExits },
];
