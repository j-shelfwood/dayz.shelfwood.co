/** What The Crown #1 adds to or changes on stock Deer Isle, on the mod's own satellite tiles. */
import * as L from "leaflet";
import "leaflet/dist/leaflet.css";
import D from "./data/crown-differences.json";
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
// CRS.Simple with latlng = game metres (lat = z, lng = x), as in world-map.js.
const B = L.latLngBounds([0, 0], [D.size, D.size]);
const map = L.map("map", { crs: L.CRS.Simple, minZoom: -6, maxZoom: 2, zoomSnap: 0.25, maxBounds: B.pad(0.15), attributionControl: false });
L.tileLayer("/tiles/deerisle/{z}/{x}/{y}.jpg", { zoomOffset: 6, minNativeZoom: -6, maxNativeZoom: 0, minZoom: -6, maxZoom: 2, bounds: B, noWrap: true }).addTo(map);
const structures = L.tileLayer("/tiles/deerisle-structures/{z}/{x}/{y}.png", { zoomOffset: 6, minNativeZoom: -3, maxNativeZoom: 0, minZoom: -6, maxZoom: 2, bounds: B, noWrap: true }).addTo(map);
L.control.layers(null, { "6.1 structures": structures }, { collapsed: false }).addTo(map);
map.fitBounds(B, { animate: false });

const badge = (m) => `<span class="badge${m.faded ? " faded" : ""}${m.square ? " square" : ""}" style="background:${m.color}">${esc(m.badge)}</span>`;
const popup = (m) => `<b class="t">${esc(m.name)}</b>X ${m.x} / Z ${m.z}<p>${esc(m.note)}</p><dl>${m.facts.map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join("")}</dl>`;

for (const layer of D.layers) {
  const group = L.layerGroup();
  const box = L.DomUtil.create("section", "", document.getElementById("layers"));
  box.dataset.layer = layer.id;
  box.innerHTML = `<label class="head"><input type="checkbox"${layer.on ? " checked" : ""}>${esc(layer.title)}<span>${layer.marks.length}</span></label><p>${esc(layer.blurb)}</p><ul></ul>`;
  const input = box.querySelector("input");
  const sync = () => { box.classList.toggle("off", !input.checked); input.checked ? group.addTo(map) : group.remove(); };
  input.addEventListener("change", sync);
  for (const m of layer.marks) {
    const marker = L.marker([m.z, m.x], { icon: L.divIcon({ className: "", html: badge(m), iconSize: [22, 22] }), zIndexOffset: m.faded ? -1000 : 0, title: m.name })
      .bindPopup(popup(m), { maxWidth: 280 }).addTo(group);
    const li = L.DomUtil.create("li", "", box.querySelector("ul"));
    li.innerHTML = `<button type="button">${badge(m)}${esc(m.name)}<small>${m.x} / ${m.z}</small></button>`;
    li.firstChild.addEventListener("click", () => {
      if (!input.checked) { input.checked = true; sync(); }
      map.closePopup();
      map.once("moveend", () => marker.openPopup());
      map.flyTo([m.z, m.x], Math.max(map.getZoom(), -1), { duration: 0.6 });
    });
  }
  sync();
}
document.getElementById("shared").textContent = D.shared.join(", ") + ".";
document.getElementById("reviewed").textContent = "reviewed " + D.reviewed;
const xz = L.control({ position: "bottomleft" });
xz.onAdd = () => { const d = L.DomUtil.create("div", "xz"); map.on("mousemove", (e) => { d.textContent = `X ${Math.round(e.latlng.lng)} / Z ${Math.round(e.latlng.lat)}`; }); return d; };
xz.addTo(map);
