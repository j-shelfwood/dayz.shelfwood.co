/** Finds the pictures in src/assets/scenes by name; a missing one fails the build. */
import type { ImageMetadata } from "astro";
const files = import.meta.glob<{ default: ImageMetadata }>("../assets/scenes/*.{webp,jpg}", { eager: true });
const byName = new Map(
  Object.entries(files).map(([f, m]) => [
    f
      .split("/")
      .pop()!
      .replace(/\.\w+$/, ""),
    m.default,
  ]),
);
export function picture(name: string): ImageMetadata {
  const p = byName.get(name);
  if (!p) throw new Error(`no picture src/assets/scenes/${name}.webp`);
  return p;
}
