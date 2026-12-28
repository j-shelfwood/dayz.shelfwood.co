/** Paints the loot tiers of areaflags.map, one image per tier over the whole map. */
import * as L from "leaflet";

/** Unpacks the raster: pairs of a value and a run length, the length in 7-bit groups, lowest first. */
function unpack(packed: string, cells: number): Uint8Array {
  const bytes = Uint8Array.from(atob(packed), (c) => c.charCodeAt(0));
  const tiers = new Uint8Array(cells * cells);
  let at = 0;
  for (let i = 0; i < bytes.length;) {
    const value = bytes[i++];
    let length = 0;
    let shift = 0;
    let part: number;
    do {
      part = bytes[i++];
      length |= (part & 0x7f) << shift;
      shift += 7;
    } while (part & 0x80);
    if (value) tiers.fill(value, at, at + length);
    at += length;
  }
  if (at !== tiers.length) throw new Error(`tier raster holds ${at} cells instead of ${tiers.length}`);
  return tiers;
}

export function tierOverlays(
  packed: string,
  cells: number,
  colours: Record<number, string>,
  bounds: L.LatLngBounds,
): Map<number, L.ImageOverlay> {
  const raster = unpack(packed, cells);
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = cells;
  const context = canvas.getContext("2d")!;
  const paint = (tier: number, colour: string) => {
    const image = context.createImageData(cells, cells);
    const pixels = new Uint32Array(image.data.buffer);
    const [red, green, blue] = [1, 3, 5].map((k) => parseInt(colour.slice(k, k + 2), 16));
    const pixel = ((255 << 24) | (blue << 16) | (green << 8) | red) >>> 0;
    for (let row = 0; row < cells; row++) {
      // raster rows run south to north, canvas rows north to south
      const from = row * cells;
      const to = (cells - 1 - row) * cells;
      for (let column = 0; column < cells; column++) if (raster[from + column] === tier) pixels[to + column] = pixel;
    }
    context.putImageData(image, 0, 0);
    return L.imageOverlay(canvas.toDataURL("image/png"), bounds, { opacity: 0.3, className: "tier-overlay", interactive: false });
  };
  return new Map(Object.entries(colours).map(([tier, colour]) => [Number(tier), paint(Number(tier), colour)]));
}
