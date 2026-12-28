/** The layer list: a switch per layer in groups that fold, for the level that is shown. */
import { byId } from "../dom";
import type { Layer, MapLayers } from "./layers";

type Options = {
  /** Groups that start folded. */
  folded: string[];
  /** Heading and explanation above the list, per level. */
  heading?: (level: string) => { title: string; legend?: string };
};

export function layerPanel(layers: MapLayers, { folded: start, heading }: Options) {
  const key = `${layers.storageKey}.folded`;
  const folded = new Set<string>(JSON.parse(localStorage.getItem(key) ?? "null") ?? start);
  const list = byId("layer-list");

  function layerHtml({ key, name, colour, badge, count, legend }: Layer): string {
    const paint = typeof colour === "string" ? colour : colour();
    const on = layers.isWanted(key);
    const note = layers.isLoading(key) ? "loading" : layers.hasFailed(key) ? "did not load, try again" : count?.toLocaleString("en");
    return (
      `<label class="lay" aria-busy="${layers.isLoading(key)}">${badge?.(paint) ?? `<span class="sw" style="background:${paint}"></span>`}` +
      `<span class="t">${name}</span>${note === undefined ? "" : `<span class="ct">${note}</span>`}` +
      `<input type="checkbox" class="talos-switch" data-k="${key}"${on ? " checked" : ""}></label>` +
      (legend ? `<div class="sub"${on ? "" : " hidden"}>${legend}</div>` : "")
    );
  }
  function groupHtml(group: string, own: Layer[]): string {
    const open = !folded.has(group);
    const on = own.filter((l) => layers.isWanted(l.key)).length;
    return (
      `<section class="grp"><button class="grp-h talos-eyebrow" aria-expanded="${open}" data-g="${group}"><span>${group}</span>` +
      `<span class="talos-flag talos-flag--sm" title="layers on">${on} of ${own.length} on</span></button>` +
      `<div class="grp-b"${open ? "" : " hidden"}>${own.map(layerHtml).join("")}</div></section>`
    );
  }
  function fold(group: string) {
    if (!folded.delete(group)) folded.add(group);
    localStorage.setItem(key, JSON.stringify([...folded]));
    render();
  }
  function render() {
    // the list is drawn again on every change, so keyboard focus is put back on the same control
    const { k, g } = list.contains(document.activeElement) ? (document.activeElement as HTMLElement).dataset : ({} as DOMStringMap);
    const { title = "Layers", legend = "" } = heading?.(layers.level) ?? {};
    byId("layers-title").textContent = title;
    list.innerHTML = legend + [...Map.groupBy(layers.here, (l) => l.group)].map(([group, own]) => groupHtml(group, own)).join("");
    for (const box of list.querySelectorAll<HTMLInputElement>(".lay input")) {
      box.onchange = () => layers.set({ [box.dataset.k!]: box.checked });
      if (box.dataset.k === k) box.focus();
    }
    for (const head of list.querySelectorAll<HTMLElement>(".grp-h")) {
      head.onclick = () => fold(head.dataset.g!);
      if (head.dataset.g === g) head.focus();
    }
  }
  layers.onChange(render);
  return {
    /** Unfolds the groups of these layers. */
    reveal(keys: string[]) {
      for (const layer of layers.here) if (keys.includes(layer.key)) folded.delete(layer.group);
      render();
    },
  };
}
