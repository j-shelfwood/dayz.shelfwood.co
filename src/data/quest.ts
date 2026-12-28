/** Typed view of the quest the 3D page plays (src/viewer/quest.js), shared by the guide and the overview. */
import { CHAPTERS } from "../viewer/quest.js";
export type Step = { id: string; title: string; line?: string; scene: string; needs?: string[]; gets?: string[]; route?: string[]; names?: string[] };
export const chapters = CHAPTERS as unknown as { name: string; steps: Step[] }[];
export const quest = chapters[0].steps;
export const step = (id: string) => {
  for (const c of chapters) { const s = c.steps.find((s) => s.id === id); if (s) return s; }
  throw new Error(`no 3D step "${id}"`);
};
