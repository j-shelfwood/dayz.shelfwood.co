/** The facts of The Moon (data.json, written by moon/tools/build-map.ts), and questions about places on its map. */
import json from "./data.json";

type Point = { x: number; z: number };
export type Category = { label: string; mono: string; hue: string; group: string; pts: [x: number, z: number, model: string][] };
export type DarkZone = Point & { n: string; r: number; inner: number };
/** A keycard level. Its spawners lie in a dark zone, with a nearest gate, or near a settlement. */
export type Card = {
  /** Key of its category. */
  k: string;
  name: string;
  colour: string;
  col: string;
  lvl: number;
  pts: [x: number, z: number][];
  /** Doors it opens, how many of those hang out of reach above the ceiling, and how many rooms lie behind them. */
  doors: [x: number, z: number][];
  high: number;
  rooms: number;
} & ({ zone: DarkZone; gate: number; dist: number; near: null } | { zone: null; gate: null; dist: null; near: string });
export type ZoneCard = Extract<Card, { zone: DarkZone }>;
export type Door = Point & { lvl: number; y: number; axis: string; high: boolean };
export type MoonData = {
  /** Metres along one side of the map. */
  size: number;
  names: (Point & { n: string })[];
  sites: (Point & { n: string; img: string; screen: [number, number] })[];
  dark: DarkZone[];
  /** tx, tz: middle of the n arrival points underground. */
  gates: (Point & { tx: number; tz: number; n: number })[];
  gateNames: string[];
  cats: Record<string, Category>;
  /** Models placed underground. */
  complex: (Point & { c: string })[];
  terms: (Point & { sites: string[] })[];
  plumes: (Point & { n: number; targets: [x: number, z: number][] })[];
  ltv1: Point & { y: number; max: number };
  cards: Card[];
  plan: {
    bounds: [number, number][];
    floor: number;
    doors: Door[];
    regions: { need: number[] | null }[];
    rooms: (Point & { t: string })[];
  };
  tiles: boolean;
  bounds: { min: number; max: number };
};
export const moon = json as unknown as MoonData;
const { size } = moon;

declare global {
  interface Window {
    /** Generated data files in public/moon, loaded by the page before the map. */
    HEIGHT: { w: number; h: number; min: number; step: number; rowOrder: "north" | "south"; data: ArrayLike<number> };
    CONTOURS: [height: number, points: [number, number][], major: boolean][];
    BUILDINGS: { models: string[]; f: number[] };
  }
}

/** The three-digit GPS position as the game shows it: 100 m cells, counted from the north-west corner. */
export function gps(x: number, z: number): string {
  const digits = (metres: number) => String(Math.min(999, Math.max(0, Math.floor(metres / 100)))).padStart(3, "0");
  return `GPS ${digits(x)} ${digits(size - z)}`;
}
/** Middle of a GPS cell. */
export const fromGps = (across: number, down: number): [x: number, z: number] => [across * 100 + 50, size - down * 100 - 50];
export const position = (x: number, z: number) => `<b>${gps(x, z)}</b> <span class="note">(x ${Math.round(x)} z ${Math.round(z)})</span>`;
/** Position as the crash terminals write it: shares of the map from the north-west corner. */
export const fractions = (x: number, z: number) => `${(x / size).toFixed(2)} ${((size - z) / size).toFixed(2)}`;

export function heightAt(x: number, z: number): number | null {
  const { w, h, min, step, rowOrder, data } = window.HEIGHT;
  const column = Math.floor((x / size) * w);
  const row = Math.floor(((rowOrder === "north" ? size - z : z) / size) * h);
  return column < 0 || row < 0 || column >= w || row >= h ? null : min + data[row * w + column] * step;
}
export function nearestGate(x: number, z: number): { name: string; metres: number } {
  const metres = moon.gates.map((g) => Math.hypot(g.x - x, g.z - z));
  const nearest = Math.min(...metres);
  return { name: moon.gateNames[metres.indexOf(nearest)], metres: nearest };
}
export const zoneAt = (x: number, z: number) => moon.dark.find((d) => Math.hypot(x - d.x, z - d.z) <= d.r);
export const zoneNumber = (zone: DarkZone) => zone.n.replace("zone_0", "");
export const zoneCards = moon.cards.filter((c): c is ZoneCard => c.zone !== null);
export const cardOfZone = (zone: DarkZone) => zoneCards.find((c) => c.zone.n === zone.n);
