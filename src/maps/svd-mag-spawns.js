/** Buildings, heli crashes and infected zones where an SVD 10-round magazine can turn up. */
import { $, L, izurvive, layerList } from "./izurvive.js";
import D from "./data/svd-mag-spawns.json";
const TIER_COLOR = { 5: "#ff9800", 6: "#e040fb", 7: "#f44336", 8: "#7c4dff", 9: "#00e5ff" };
const ZONE_COLOR = { InfectedArmyHardJMC: "#76ff03", InfectedArmyHardJMCWinter: "#80d8ff", InfectedTemple: "#ffd600" };

const { map, g2ll, all: mapBounds } = izurvive(D, { maxZoom: 7, preferCanvas: true });

// 1 Tier5-9 overlays from areaflags.map.
function decodeTiers() {
  const bin = atob(D.tierRle), n = D.cells * D.cells, out = new Uint8Array(n);
  let i = 0, o = 0;
  while (i < bin.length) {
    const v = bin.charCodeAt(i++); let len = 0, sh = 0, b;
    do { b = bin.charCodeAt(i++); len |= (b & 0x7f) << sh; sh += 7; } while (b & 0x80);
    if (v) out.fill(v, o, o + len);
    o += len;
  }
  if (o !== n) console.error("tier RLE length mismatch", o, n);
  return out;
}
const tierRaster = decodeTiers();
const canvas = document.createElement("canvas"); canvas.width = canvas.height = D.cells;
const ctx = canvas.getContext("2d");
const tierLayers = {};
for (const t of D.tiers) {
  const img = ctx.createImageData(D.cells, D.cells), px = img.data;
  const hex = TIER_COLOR[t], rgb = [1, 3, 5].map((k) => parseInt(hex.slice(k, k + 2), 16));
  for (let r = 0; r < D.cells; r++) {
    const rowOut = (D.cells - 1 - r) * D.cells; // raster rows run south to north, canvas rows north to south
    for (let c = 0; c < D.cells; c++) if (tierRaster[r * D.cells + c] === t) {
      const p = (rowOut + c) * 4; px[p] = rgb[0]; px[p + 1] = rgb[1]; px[p + 2] = rgb[2]; px[p + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  tierLayers[t] = L.imageOverlay(canvas.toDataURL("image/png"), mapBounds, { opacity: 0.3, className: "tier-overlay", interactive: false });
}
canvas.width = canvas.height = 1;
const tierGroup = L.layerGroup(D.tiers.map((t) => tierLayers[t])).addTo(map);

// 2 Matching buildings.
const maxPts = Math.max(...D.buildings.map((b) => b[4]));
const ptsColor = (p) => { const f = Math.sqrt(p / maxPts); return `hsl(${Math.round(60 - 60 * f)}, 100%, ${Math.round(60 - 15 * f)}%)`; };
const bldg = L.layerGroup(D.buildings
  .slice().sort((a, b) => a[4] - b[4])
  .map(([cls, x, z, y, pts, t]) => L.circleMarker(g2ll(x, z), { radius: 3 + 1.6 * Math.sqrt(pts), color: "#000", weight: 1, fillColor: ptsColor(pts), fillOpacity: 0.9 })
    .bindPopup(`<b>${cls}</b><br>weapons loot points: <b>${pts}</b><br>tier: <b>T${t}</b><br>x ${x}, z ${z} (y ${y})`))).addTo(map);

// 3 Heli crashes.
const inT = (t) => D.tiers.includes(t);
const heliIcon = (hot) => L.divIcon({ className: "", iconSize: hot ? [20, 20] : [14, 14], html: `<div class="heli ${hot ? "hot" : ""}">H</div>` });
const heliLayer = L.layerGroup(D.heli.map(([x, z, t]) => L.marker(g2ll(x, z), { icon: heliIcon(inT(t)), zIndexOffset: inT(t) ? 1000 : 0 })
  .bindPopup(`<b>StaticHeliCrash</b><br>tier: T${t}${inT(t) ? " (inside T5-9)" : ""}<br>x ${x}, z ${z}`))).addTo(map);

// 4 JMC / temple infected zones; drawn in game metres so radii stay true on the Mercator plane.
const circle = (x, z, r, n = 48) => Array.from({ length: n }, (_, i) => g2ll(x + r * Math.cos(2 * Math.PI * i / n), z + r * Math.sin(2 * Math.PI * i / n)));
const zoneLayer = L.layerGroup(D.zones.map(([name, x, z, r, dmin, dmax]) => L.polygon(circle(x, z, r), { color: ZONE_COLOR[name], weight: 1.5, fillOpacity: 0.12, dashArray: "4 3" })
  .bindPopup(`<b>${name}</b><br>r ${r} m, dmin ${dmin} / dmax ${dmax}<br>x ${x}, z ${z}`))).addTo(map);

// 5 Heat: matching loot points per 500 m cell.
const maxHeat = Math.max(...D.heat.map((h) => h[2]));
const heatLayer = L.layerGroup(D.heat.map(([cx, cz, v]) => L.rectangle(
  [g2ll(cx * D.heatSize, cz * D.heatSize), g2ll((cx + 1) * D.heatSize, (cz + 1) * D.heatSize)],
  { stroke: false, fillColor: `hsl(${Math.round(55 - 55 * v / maxHeat)}, 100%, 50%)`, fillOpacity: 0.2 + 0.5 * v / maxHeat })
  .bindPopup(`500 m cell ${cx * D.heatSize}-${(cx + 1) * D.heatSize} E, ${cz * D.heatSize}-${(cz + 1) * D.heatSize} N<br><b>${v}</b> matching loot points`)));

const overlays = {};
for (const t of D.tiers) overlays[`<span class="sw" style="background:${TIER_COLOR[t]}"></span>Tier ${t} zone`] = tierLayers[t];
overlays["Matching buildings"] = bldg;
overlays["Heli crashes"] = heliLayer;
overlays["S.T.A.G. and temple soldiers"] = zoneLayer;
overlays["Density, 500 m squares"] = heatLayer;
for (const t of D.tiers) tierLayers[t].addTo(map);
layerList(map, overlays);

const it = D.item, totalPts = D.buildings.reduce((a, b) => a + b[4], 0), heliIn = D.heli.filter((h) => inT(h[2])).length;
const NAMES = { InfectedArmyHardJMC: "S.T.A.G. soldiers", InfectedArmyHardJMCWinter: "winter S.T.A.G. soldiers", InfectedTemple: "temple soldiers" };
$("info").innerHTML = `<p>The server keeps about <b>${it.nominal}</b> of these magazines on the map, filled ${it.quantmin} to ${it.quantmax} %. They spawn in ${it.usages.join(" and ").toLowerCase()} buildings in tiers ${it.tiers.join(", ")}. A spawned SVD has one attached <b>${Math.round(it.svdAttachChance * 100)} %</b> of the time.</p>
  <p>${D.buildings.length} buildings match, with ${totalPts} weapon loot points. ${heliIn} of the ${D.heli.length} heli crash spots lie in these tiers.</p>
  <p class="keys"><span><i class="sw dot" style="background:${ptsColor(1)}"></i>1 loot point</span><span><i class="sw dot" style="background:${ptsColor(maxPts)}"></i>${maxPts} loot points</span><span><i class="sw" style="background:#00e676"></i>heli crash in these tiers</span><span><i class="sw" style="background:#bdbdbd"></i>heli crash elsewhere</span>${Object.entries(ZONE_COLOR).map(([n, c]) => `<span><i class="sw" style="border:2px dashed ${c}"></i>${NAMES[n]}</span>`).join("")}</p>`;

// View from the hash: #x,z,zoom[,tiers] in game metres; tiers=0 hides the tier overlays.
const h = location.hash.slice(1).split(",").map(Number);
if (h.length >= 3 && h.every(Number.isFinite)) map.setView(g2ll(h[0], h[1]), h[2]); else map.fitBounds(mapBounds);
if (h[3] === 0) for (const t of D.tiers) map.removeLayer(tierLayers[t]);
