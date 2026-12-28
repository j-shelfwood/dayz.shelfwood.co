/** The Deer Isle guide pages in reading order, and the addresses the rest of the site uses for them. */
import { getCollection, type CollectionEntry } from "astro:content";
import { SECTIONS, type SectionId } from "../site";
export type GuidePage = CollectionEntry<"deerisle">;
export const href = (p: GuidePage) => `/deerisle/${p.id}/`;
export async function guide(section?: SectionId): Promise<GuidePage[]> {
  const order = Object.keys(SECTIONS);
  const all = await getCollection("deerisle");
  return all
    .filter((p) => !section || p.data.section === section)
    .sort((a, b) => order.indexOf(a.data.section) - order.indexOf(b.data.section) || a.data.order - b.data.order);
}
