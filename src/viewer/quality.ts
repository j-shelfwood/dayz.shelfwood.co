/** Picture quality: pixel ratio, shadow map size, ambient occlusion samples, detail factor, render distance, multisampling. */
export type Quality = { pixels: number; shadow: number; occlusion: number; detail: number; distance: number; samples: number };

/** Fast, Balanced and High; the index is the value of the option in the settings menu. */
export const QUALITIES: Quality[] = [
  { pixels: 1, shadow: 1024, occlusion: 0, detail: 0.5, distance: 900, samples: 0 },
  { pixels: 1.5, shadow: 2048, occlusion: 8, detail: 1, distance: 2000, samples: 4 },
  { pixels: 2, shadow: 4096, occlusion: 14, detail: 1.8, distance: 4500, samples: 4 },
];
