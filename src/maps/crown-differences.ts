/** What The Crown #1 adds to or changes on stock Deer Isle, on our own satellite tiles. */
import * as L from "leaflet";
import { byId, escapeHtml as esc } from "../dom";
import json from "./data/crown-differences.json";
import { addReadout, at, listButton, satelliteMap } from "./leaflet";

type Mark = {
  x: number;
  z: number;
  name: string;
  badge: string;
  color: string;
  note: string;
  facts: [string, string][];
  faded?: boolean;
  square?: boolean;
};
type Group = { id: string; title: string; on: boolean; blurb: string; marks: Mark[] };
const data = json as unknown as { size: number; reviewed: string; shared: string[]; layers: Group[] };

const { map, bounds } = satelliteMap(byId("map"), "deerisle", data.size, (all) => ({ maxBounds: all.pad(0.15) }));
map.fitBounds(bounds, { animate: false });
addReadout(map, "xz", ({ lng, lat }) => `X ${Math.round(lng)} / Z ${Math.round(lat)}`);

const badge = (m: Mark) =>
  `<span class="badge${m.faded ? " faded" : ""}${m.square ? " square" : ""}" style="background:${m.color}">${esc(m.badge)}</span>`;
const popup = (m: Mark) => {
  const facts = m.facts.map(([name, value]) => `<dt>${esc(name)}</dt><dd>${esc(value)}</dd>`).join("");
  return `<b class="t">${esc(m.name)}</b>X ${m.x} / Z ${m.z}<p>${esc(m.note)}</p><dl>${facts}</dl>`;
};

/** One group: a switch, what it is, and its marks as a list that flies to them. */
function addGroup({ id, title, on, blurb, marks }: Group) {
  const layer = L.layerGroup();
  const section = L.DomUtil.create("section", "", byId("layers"));
  section.dataset.layer = id;
  section.innerHTML =
    `<label class="head"><input type="checkbox"${on ? " checked" : ""}>${esc(title)}<span>${marks.length}</span></label>` +
    `<p>${esc(blurb)}</p><ul></ul>`;
  const box = section.querySelector("input")!;
  const sync = () => {
    section.classList.toggle("off", !box.checked);
    if (box.checked) layer.addTo(map);
    else layer.remove();
  };
  box.addEventListener("change", sync);

  for (const mark of marks) {
    const icon = L.divIcon({ className: "", html: badge(mark), iconSize: [22, 22] });
    const marker = L.marker(at([mark.x, mark.z]), { icon, zIndexOffset: mark.faded ? -1000 : 0, title: mark.name })
      .bindPopup(popup(mark), { maxWidth: 280 })
      .addTo(layer);
    const button = listButton(section.querySelector("ul")!);
    button.innerHTML = `${badge(mark)}${esc(mark.name)}<small>${mark.x} / ${mark.z}</small>`;
    button.addEventListener("click", () => {
      box.checked = true;
      sync();
      map.closePopup();
      map.once("moveend", () => marker.openPopup());
      map.flyTo(at([mark.x, mark.z]), Math.max(map.getZoom(), -1), { duration: 0.6 });
    });
  }
  sync();
}
data.layers.forEach(addGroup);

byId("shared").textContent = `${data.shared.join(", ")}.`;
byId("reviewed").textContent = `reviewed ${data.reviewed}`;
