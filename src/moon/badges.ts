/** Badges for the rarer categories: a glyph in a dark round badge, or a card in its level colour. Common spawners stay dots. */
import * as L from "leaflet";
import { at } from "../map/board";
import { ink } from "./tones";

const svg = (body: string) =>
  `<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${body}</svg>`;
const GLYPHS: Record<string, string> = {
  oxygen: svg('<rect x="8" y="7" width="8" height="14" rx="3" fill="currentColor" stroke="none"/><path d="M12 7V3M9 3h6"/>'),
  water: svg('<path d="M12 3c3 4.5 6 7.6 6 11a6 6 0 0 1-12 0c0-3.4 3-6.5 6-11z" fill="currentColor" stroke="none"/>'),
  hab: svg('<path d="M4 18a8 8 0 0 1 16 0z"/><path d="M3 18h18"/><path d="M10 18v-3h4v3"/>'),
  firepoint: svg(
    '<path d="M12 3c.5 3.5 5 5.5 5 10.5a5 5 0 0 1-10 0c0-2.5 1.5-4 2.5-5.5.3 1.8 1 2.8 2 3.3C12 9 11.5 6 12 3z" fill="currentColor" stroke="none"/>',
  ),
  medhab: svg('<path d="M12 6v12M6 12h12" stroke-width="3.5"/>'),
  greenhouse: svg(
    '<path d="M12 20v-8"/><path d="M12 12c0-4-3-6.5-7-6.5 0 4 3 6.5 7 6.5zM12 11c0-3.5 2.5-6 6.5-6 0 3.5-2.5 6-6.5 6z" fill="currentColor"/>',
  ),
  terminal: svg('<rect x="3" y="4" width="18" height="12" rx="1.5"/><path d="M8 20h8M12 16v4M7 9l2 2-2 2M11 13h4"/>'),
  key1: "L1",
  key2: "L2",
  key3: "L3",
  key4: "L4",
  sealed: svg('<rect x="3" y="7" width="15" height="10" rx="1.5"/><path d="M21 10.5v3"/><path d="M11 9l-2 3h3l-2 3" />'),
};
export const hasBadge = (category: string) => category in GLYPHS;
const isCard = (category: string) => /^key\d$/.test(category);
/** Width and height on the map. */
export const badgeSize = (category: string): [number, number] => (isCard(category) ? [30, 20] : [24, 24]);

/** Badge as HTML; a count above one shows as a pip in the corner. */
export function badge(category: string, colour: string, size = 24, count = 1): string {
  const pip = count > 1 ? `<i class="pip">${count}</i>` : "";
  const card = isCard(category);
  const [width, height] = card ? [Math.round(size * 1.25), Math.round(size * 0.85)] : [size, size];
  const look = card
    ? `font-size:${Math.round(size * 0.45)}px;background:${colour};color:${ink(colour)}`
    : `background:#000000d9;border-color:${colour};color:${colour}`;
  return `<span class="badge${card ? " kc" : ""}" style="width:${width}px;height:${height}px;${look}">${GLYPHS[category]}${pip}</span>`;
}

/** Badge on the map, moved aside by some pixels. */
export function badgeMarker(x: number, z: number, category: string, colour: string, count: number, aside: number) {
  const [width, height] = badgeSize(category);
  const icon = L.divIcon({
    className: "",
    html: badge(category, colour, 24, count),
    iconSize: [width, height],
    iconAnchor: [width / 2 - aside, height / 2],
    popupAnchor: [aside, -height / 2],
  });
  return L.marker(at(x, z), { icon, zIndexOffset: isCard(category) ? 500 : 0 });
}
