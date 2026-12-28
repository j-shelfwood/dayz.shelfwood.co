/** Every plant on the Arctic island whose config gives a long stick when cut. */
import { $, L, izurvive, layerList } from "./izurvive.js";
import D from "./data/arctic-long-sticks.json";
const { map, g2ll } = izurvive(D, { preferCanvas: true });
map.fitBounds(L.latLngBounds(g2ll(12500, 12850), g2ll(16100, 16100)));

const isHard = (c) => D.classes[c].startsWith("BushHard");
const label = (c) => D.classes[c].replace(/^Bush(Hard|Soft)_/, "");
const renderer = L.canvas({ padding: 0.3 });
const mk = (p) => L.circleMarker(g2ll(p[0], p[1]), { renderer, radius: 3, weight: 0.6, color: "#000", fillColor: isHard(p[2]) ? "#ff9100" : "#00e5ff", fillOpacity: 0.9 })
  .bindTooltip(`${label(p[2])}<br>${p[3]} long stick${p[3] > 1 ? "s" : ""}<br>x ${p[0]}, z ${p[1]}`);
const hard = L.layerGroup(D.pts.filter((p) => isHard(p[2])).map(mk)).addTo(map);
const soft = L.layerGroup(D.pts.filter((p) => !isHard(p[2])).map(mk)).addTo(map);

const C = D.cell;
const maskLayer = L.layerGroup(D.maskCells.map(([cx, cz]) => L.rectangle(L.latLngBounds(g2ll(cx * C, cz * C), g2ll((cx + 1) * C, (cz + 1) * C)), { renderer, stroke: false, fillColor: "#e1f5fe", fillOpacity: 0.12, interactive: false })));

// 128 m density cells: count of long-stick plants
const H = 128, heat = new Map();
for (const p of D.pts) { const k = `${Math.floor(p[0] / H)},${Math.floor(p[1] / H)}`; heat.set(k, (heat.get(k) ?? 0) + 1); }
const heatColor = (n) => n >= 40 ? "#00e676" : n >= 20 ? "#c6ff00" : n >= 8 ? "#ffea00" : "#ff6d00";
const heatLayer = L.layerGroup([...heat].map(([k, n]) => { const [cx, cz] = k.split(",").map(Number);
  return L.rectangle(L.latLngBounds(g2ll(cx * H, cz * H), g2ll((cx + 1) * H, (cz + 1) * H)), { renderer, weight: 0, fillColor: heatColor(n), fillOpacity: 0.45 }).bindTooltip(`${n} long-stick plants in this 128 m square`); }));

layerList(map, {
  "Hard bushes (orange)": hard, "Soft bushes (cyan)": soft, "Density, 128 m squares": heatLayer, "Snow-plant area": maskLayer,
});

$("info").innerHTML = `<p><b>${D.pts.length.toLocaleString("en")}</b> plants in the north-east, <b>${D.pts.filter((p) => p[0] >= 12500 && p[1] >= 12900).length.toLocaleString("en")}</b> of them on the snow island. On the island 92 % are the bare <i>b_naked_2s</i> bush, which gives 2 sticks.</p><p>Cut them with any knife, axe, saw, machete or sickle, or with bare hands.</p>`;

const counts = new Map(); for (const p of D.pts) counts.set(p[2], (counts.get(p[2]) ?? 0) + 1);
$("info").insertAdjacentHTML("beforeend", `<details><summary>All ${counts.size} kinds</summary><table>${[...counts].sort((a, b) => b[1] - a[1]).map(([c, n]) =>
  `<tr><td><span class="sw" style="background:${isHard(c) ? "#ff9100" : "#00e5ff"}"></span>${label(c)}</td><td class="n">${n}</td></tr>`).join("")}</table></details>`);
