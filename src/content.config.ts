import { glob } from "astro/loaders";
import { z } from "astro/zod";
import { defineCollection } from "astro:content";

/** Deer Isle guide pages. `picture` is a file in src/assets/scenes; `items` are class names whose renders stand in for one. */
const deerisle = defineCollection({
  loader: glob({ pattern: "**/*.mdx", base: "./src/content/deerisle" }),
  schema: z.object({
    title: z.string(),
    description: z.string(),
    lede: z.string(),
    card: z.string(),
    section: z.enum(["quests", "world", "items"]),
    group: z.string(),
    order: z.number(),
    picture: z.string().optional(),
    items: z.array(z.string()).default([]),
    scene: z.string().optional(),
    caption: z.string().optional(),
  }),
});
export const collections = { deerisle };
