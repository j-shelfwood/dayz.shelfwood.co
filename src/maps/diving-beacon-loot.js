/** Points where the sunken cargo can lie, where diving gear spawns, and a filter for the beacon tracker's reading. */
import { $, L, izurvive, layerList } from "./izurvive.js";
import D from "./data/diving-beacon-loot.json";
const { map, g2ll, ll2g, all } = izurvive(D);
map.fitBounds(all);

// Crates, coloured by height: below sea level = underwater, above = on land.
const depthColor = (y) => y > 0 ? "#ffb300" : y > -15 ? "#4fc3f7" : y > -28 ? "#1e88e5" : "#283593";
const crateMarkers = D.crates.map(([x, z, y]) => L.circleMarker(g2ll(x, z), { radius: 6, color: "#fff", weight: 1.5, fillColor: depthColor(y), fillOpacity: 0.95 })
  .bindTooltip(`Crate spot ${x} / ${z}<br>${y < 0 ? `${-y} m below sea level` : `${y} m altitude (above sea level)`}`));
const crates = L.layerGroup(crateMarkers).addTo(map);
const comp = L.layerGroup(D.compressors.map(([x, z]) => L.marker(g2ll(x, z), { icon: L.divIcon({ className: "", html: '<div style="width:12px;height:12px;background:#43a047;border:2px solid #fff;transform:rotate(45deg)"></div>', iconSize: [12, 12] }) })
  .bindTooltip(`Static air compressor ${x} / ${z}`))).addTo(map);
// Item spawn buildings. Rare items (nominal <= 40) start visible with larger markers; common ones start hidden.
const canvas = L.canvas({ padding: 0.5 });
const itemLayers = {}, built = new Map();
// Draw common items first so rarer markers stay on top; the legend keeps the source order.
for (const it of [...D.items].sort((a, b) => b.bld.length - a.bld.length)) {
  const rare = it.nominal <= 40;
  const lg = L.layerGroup(it.bld.map(([x, z, n, p]) => L.circleMarker(g2ll(x, z), { renderer: canvas, radius: rare ? 5 : 2.5, color: "#000", weight: rare ? 1 : 0, fillColor: it.color, fillOpacity: 0.9 })
    .bindTooltip(`<b>${it.label}</b> can spawn here<br>${n}, ${p} loot points<br>${x} / ${z}`)));
  if (it.nominal <= 10) lg.addTo(map);
  built.set(it.cls, lg);
}
for (const it of D.items) {
  const lg = built.get(it.cls);
  itemLayers[`<span class="sw" style="background:${it.color}"></span>${it.label} <small>${it.nominal} on the map, ${it.bld.length.toLocaleString("en")} buildings: ${it.use.join(", ")}, tier ${it.tiers.join("/")}</small>`] = lg;
}
const labels = L.layerGroup(D.labels.map(([n, x, z]) => L.marker(g2ll(x, z), { icon: L.divIcon({ className: "lbl", html: n, iconSize: null }), interactive: false }))).addTo(map);
layerList(map, { [`Crate spots (${D.crates.length})`]: crates, "Static air compressors": comp, ...itemLayers, "Place names": labels });

// Tracker filter: the device reports the nearest crate's distance rounded UP to one of these bands.
const BANDS = [25, 50, 75, 100, 150, 200, 250, 300, 400, 500, 750, 1000, 1250, 1500, 1750, 2000, 2250, 2500, 3000, 3500, 4000, 4500, 5000];
let me = null, meMarker = null, ring = null;
$("info").innerHTML = `<p>The server places <b>${D.maxContainers}</b> crates at every restart, on ${D.crates.length} possible spots. Each holds 30 random items and 1 elite S.T.A.G. item.</p>
  <p class="keys"><span><i class="sw" style="background:#4fc3f7"></i>under 15 m deep</span><span><i class="sw" style="background:#1e88e5"></i>15 to 28 m</span><span><i class="sw" style="background:#283593"></i>deeper</span><span><i class="sw" style="background:#ffb300"></i>above sea level</span></p>
  <section><h2>Use your beacon tracker</h2><p>Click the map where you stand, then pick the distance the tracker gives.</p>
  <p class="row"><select id="band" class="talos-select talos-select--sm" aria-label="Tracker reading"><option value="">No reading</option>${BANDS.map((b) => `<option value="${b}">${b} m</option>`).join("")}<option value="none">No signal within 5 km</option></select> <button id="clr" class="talos-button talos-button--sm">Clear</button></p>
  <p id="readout" aria-live="polite">Click the map to set your position.</p></section>`;
const bandSel = $("band"), out = $("readout");
function apply() {
  if (ring) { map.removeLayer(ring); ring = null; }
  const v = bandSel.value;
  if (!me || !v) { crateMarkers.forEach((m) => m.setStyle({ opacity: 1, fillOpacity: 0.95 })); if (me) out.textContent = `You: ${me[0].toFixed(0)} / ${me[1].toFixed(0)}`; return; }
  let lo, hi;
  if (v === "none") { lo = 5000; hi = Infinity; } else { hi = +v; const i = BANDS.indexOf(hi); lo = i > 0 ? BANDS[i - 1] : 0; }
  let n = 0;
  D.crates.forEach(([x, z], i) => { const d = Math.hypot(x - me[0], z - me[1]); const ok = v === "none" ? d > 5000 : d > lo && d <= hi; if (ok) n++;
    crateMarkers[i].setStyle(ok ? { opacity: 1, fillOpacity: 0.95, radius: 8 } : { opacity: 0.15, fillOpacity: 0.1, radius: 5 }); });
  if (v !== "none") {
    // Rings drawn as polygons in game metres (L.circle radius is in real-world metres, wrong on this projection).
    const circ = (r) => L.polygon(Array.from({ length: 72 }, (_, k) => g2ll(me[0] + r * Math.cos(k / 36 * Math.PI), me[1] + r * Math.sin(k / 36 * Math.PI))), { color: "#ffeb3b", weight: 1, fill: false, dashArray: "4 4", interactive: false });
    ring = L.layerGroup([circ(hi), ...(lo > 0 ? [circ(lo)] : [])]).addTo(map); }
  out.innerHTML = `You: ${me[0].toFixed(0)} / ${me[1].toFixed(0)}. <b>${n}</b> spot(s) fit ${v === "none" ? "no signal" : `${lo}-${hi} m`}. Only the <i>nearest</i> live crate is reported, so a spot nearer than this band is not live.`;
}
map.on("click", (e) => { me = ll2g(e.latlng); if (meMarker) map.removeLayer(meMarker);
  meMarker = L.circleMarker(e.latlng, { radius: 7, color: "#ffeb3b", weight: 3, fillOpacity: 0 }).addTo(map); apply(); });
bandSel.onchange = apply;
$("clr").onclick = () => { me = null; bandSel.value = ""; if (meMarker) map.removeLayer(meMarker); meMarker = null; apply(); out.textContent = "Click the map to set your position."; };
