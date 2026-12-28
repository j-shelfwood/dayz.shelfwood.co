/**
 * The map is monochrome except for the keycard levels, whose colours are the game's own (cards, doors, dark-zone rings,
 * room tints). Every other category gets a grey tone, so its glyph or shape tells it apart and the cards stand out. The
 * visitor can switch the categories to colour; that choice is remembered.
 */
export const TONE = { hi: "#ffffff", mid: "#c8c8c8", low: "#8f8f8f", dim: "#5f5f5f" };

const KEY = "moon.colour.v1";
let inColour = localStorage.getItem(KEY) === "1";

export const isColoured = () => inColour;
export function chooseColour(on: boolean) {
  inColour = on;
  localStorage.setItem(KEY, on ? "1" : "0");
}
export const tone = ({ mono, hue }: { mono: string; hue: string }) => (inColour ? hue : mono);
/** Black or white text, whichever reads better on a keycard colour. */
export function ink(hex: string): string {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  return 0.299 * r + 0.587 * g + 0.114 * b > 150 ? "#000" : "#fff";
}
