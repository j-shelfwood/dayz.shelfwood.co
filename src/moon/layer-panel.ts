/** The layer list: a switch per layer in groups that fold, for the level that is shown. */
import { byId } from "../dom";
import { badge, hasBadge } from "./badges";
import { isUnderground, isWanted, layersHere, setLayer, type Layer } from "./layers";

const FOLDED_KEY = "moon.groups.v1";
const folded = new Set<string>(JSON.parse(localStorage.getItem(FOLDED_KEY) ?? '["Loot","Other structures"]'));

const swatch = (fill: string, border: string) => `<span class="lg" style="background:${fill};border-color:${border}"></span>`;
const PLAN_LEGEND = `<div class="legend">${[
  `${swatch("#d6dee2", "#d6dee2")}wall`,
  `${swatch("#78848c", "#78848c")}ordinary door`,
  `${swatch("#fff", "#000")}button door`,
  `${swatch("#ffd600", "#000")}keycard door, in its card colour`,
  `${swatch("#ffd60070", "#ffd600")}tinted room: opened by that card`,
]
  .map((line) => `<div>${line}</div>`)
  .join(
    "",
  )}<div class="note">Cut 1.2 m above the floor. The corridors are open from every arrival room; each keycard door leads into one locked room.</div></div>`;

function layerHtml({ key, name, colour, count, legend }: Layer): string {
  const paint = typeof colour === "string" ? colour : colour();
  const on = isWanted(key);
  return (
    `<label class="lay">${hasBadge(key) ? badge(key, paint, 18) : `<span class="sw" style="background:${paint}"></span>`}` +
    `<span class="t">${name}</span>${count === undefined ? "" : `<span class="ct">${count}</span>`}` +
    `<input type="checkbox" class="talos-switch" data-k="${key}"${on ? " checked" : ""}></label>` +
    (legend ? `<div class="sub" id="sub-${key}"${on ? "" : " hidden"}>${legend}</div>` : "")
  );
}

function groupHtml(group: string, layers: Layer[]): string {
  const open = !folded.has(group);
  const on = layers.filter((l) => isWanted(l.key)).length;
  return (
    `<section class="grp"><button class="grp-h talos-eyebrow" aria-expanded="${open}" data-g="${group}"><span>${group}</span>` +
    `<span class="talos-flag talos-flag--sm" title="layers on">${on} of ${layers.length} on</span></button>` +
    `<div class="grp-b"${open ? "" : " hidden"}>${layers.map(layerHtml).join("")}</div></section>`
  );
}

export function renderLayerPanel() {
  const groups = Map.groupBy(layersHere(), (l) => l.group);
  byId("layers-title").textContent = isUnderground() ? "Underground layers" : "Surface layers";
  const list = byId("layer-list");
  list.innerHTML = (isUnderground() ? PLAN_LEGEND : "") + [...groups].map(([group, layers]) => groupHtml(group, layers)).join("");
  for (const box of list.querySelectorAll<HTMLInputElement>(".lay input")) box.onchange = () => setLayer(box.dataset.k!, box.checked);
  for (const head of list.querySelectorAll<HTMLElement>(".grp-h")) head.onclick = () => fold(head.dataset.g!);
}

function fold(group: string) {
  if (!folded.delete(group)) folded.add(group);
  localStorage.setItem(FOLDED_KEY, JSON.stringify([...folded]));
  renderLayerPanel();
}
