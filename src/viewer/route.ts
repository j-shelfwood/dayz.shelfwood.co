/**
 * A computed route as the viewer plays it: positions, what the body does at each point, where a camera looks and how
 * fast the runner goes. All lists run along the points, about 0.3 m apart.
 */
import * as THREE from "three";
import { smooth, smoothNumbers } from "./numbers";
import type { RoutePoint } from "./scene-files";

/** What the runner does; the first seven numbers come from tools/route.ts, 8 is recognised here. */
export const Move = { Walk: 0, Climb: 1, Drop: 2, Jump: 3, ClimbOut: 4, Fall: 5, ClimbOver: 6, Crawl: 7, Dive: 8 } as const;
type MoveId = (typeof Move)[keyof typeof Move];

const HINT: Record<MoveId, string> = {
  [Move.Walk]: "",
  [Move.Climb]: "Climb",
  [Move.Drop]: "Drop down",
  [Move.Jump]: "Jump",
  [Move.ClimbOut]: "Climb out",
  [Move.Fall]: "Fall into the water",
  [Move.ClimbOver]: "Climb over",
  [Move.Crawl]: "Crawl under the door",
  [Move.Dive]: "Swim under the door",
};

/** A free height above this means open sky. */
const OPEN_SKY = 20;
/** Metres per second. */
const RUN = 11;
const FALL = 40;

/** Place on the route: a point, and the share of the way to the next one. */
export type At = [index: number, part: number];
const last = <T>(list: T[]) => list[list.length - 1];
/** Last index of the run of equal values that starts at i. */
const runEnd = (values: number[], i: number) => {
  let end = i;
  while (values[end + 1] === values[i]) end++;
  return end;
};

export const mix = (values: number[], [i, part]: At) => values[i] + (values[Math.min(values.length - 1, i + 1)] - values[i]) * part;
export const mixPoints = (values: THREE.Vector3[], [i, part]: At) =>
  values[i].clone().lerp(values[Math.min(values.length - 1, i + 1)], part);

export class Route {
  readonly points: THREE.Vector3[];
  readonly moves: number[];
  /** Eye height, and free height above the feet. */
  readonly eyes: number[];
  readonly room: number[];
  /** How many points ahead the eyes look. */
  readonly ahead: number[];
  /** Metres from the start. */
  readonly distance: number[] = [0];
  /** Heading per camera; the one behind the runner turns much more slowly. */
  readonly heading: { follow: THREE.Vector3[]; eyes: THREE.Vector3[] };
  readonly pace: { follow: number[]; eyes: number[] };

  constructor(raw: RoutePoint[], locate: (p: RoutePoint) => THREE.Vector3) {
    this.points = raw.map(locate);
    this.moves = nameMoves(raw);
    this.eyes = raw.map((p, i) => (this.moves[i] === Move.Dive ? 1 : p[4]));
    this.room = closeSmallHoles(raw);
    this.ahead = smoothNumbers(
      raw.map((_, i) => lookAhead(raw, i)),
      4,
    );
    for (let i = 1; i < raw.length; i++) this.distance.push(this.distance[i - 1] + this.points[i].distanceTo(this.points[i - 1]));
    const steps = headings(this.points);
    const turned = (width: number) => smooth(steps, width).map((v) => v.normalize());
    this.heading = { follow: turned(55), eyes: turned(9) };
    this.pace = this.paces();
  }

  get length() {
    return last(this.distance);
  }

  /** The place at a number of metres from the start. */
  at(metres: number): At {
    const { distance } = this;
    let a = 0;
    let b = distance.length - 1;
    while (b - a > 1) {
      const middle = (a + b) >> 1;
      if (distance[middle] <= metres) a = middle;
      else b = middle;
    }
    return [a, (metres - distance[a]) / (distance[b] - distance[a] || 1)];
  }

  /** Name of the first move within 7 m. */
  hint(from: number, metres: number): string {
    const { moves, points, distance } = this;
    for (let i = from; i < points.length && distance[i] < metres + 7; i++) {
      const move = moves[i] as MoveId;
      if (move === Move.Walk) continue;
      const end = runEnd(moves, i);
      const before = points[Math.max(0, i - 1)];
      if (move !== Move.Jump) return HINT[move];
      if (points[end].distanceTo(before) > 1.5) return before.y - points[end].y > 1.2 ? HINT[Move.Drop] : HINT[move];
      i = end;
    }
    return "";
  }

  /** Lowest floor the route touches around a point, for the bottom of the cutaway. */
  floorNear(index: number, position: THREE.Vector3): number {
    let low = position.y;
    for (let i = Math.max(0, index - 60); i < Math.min(this.points.length, index + 130); i++) {
      if (this.points[i].distanceTo(position) < 34) low = Math.min(low, this.points[i].y);
    }
    return low;
  }

  /** Speed along the route: a run, slower through tight turns in first person, fast down a fall. */
  private paces() {
    const { points, distance, heading } = this;
    const around = (i: number, n: number) => [Math.max(0, i - n), Math.min(points.length - 1, i + n)];
    const falling = points.map((_, i) => {
      const [a, b] = around(i, 3);
      const [c, d] = around(i, 14);
      return points[a].y - points[b].y > 0.8 * (distance[b] - distance[a]) && points[c].y - points[d].y > 7;
    });
    const turning = heading.eyes.map((_, i) => {
      const [a, b] = around(i, 4);
      let angle = 0;
      for (let k = a; k < b; k++) angle += heading.eyes[k].angleTo(heading.eyes[k + 1]);
      return angle / Math.max(0.5, distance[b] - distance[a]);
    });
    return {
      follow: smoothNumbers(
        falling.map((f) => (f ? FALL : RUN)),
        6,
      ),
      eyes: smoothNumbers(
        falling.map((f, i) => (f ? FALL : THREE.MathUtils.clamp(0.8 / turning[i], 2.6, RUN))),
        6,
      ),
    };
  }

  /** Share of the route reached after a part of the time between two shares, at the pace of a camera. */
  paced(from: number, to: number, part: number, camera: "follow" | "eyes"): number {
    const { distance, length } = this;
    const pace = this.pace[camera];
    const seconds = [0];
    for (let i = 1; i < distance.length; i++) seconds.push(seconds[i - 1] + (distance[i] - distance[i - 1]) / pace[i]);
    const when = (share: number) => mix(seconds, this.at(share * length));
    const goal = when(from) + (when(to) - when(from)) * part;
    const i = seconds.findIndex((s) => s >= goal);
    if (i < 1) return from;
    return (distance[i - 1] + ((distance[i] - distance[i - 1]) * (goal - seconds[i - 1])) / (seconds[i] - seconds[i - 1] || 1)) / length;
  }
}

const apart = (a: RoutePoint, b: RoutePoint) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

/** Tells apart what the route finder calls alike: a climb that ends lower is a dive under something, a climb over that ends higher is a climb. */
function nameMoves(raw: RoutePoint[]): number[] {
  const moves: number[] = raw.map((p) => p[3]);
  const heightAfter = (end: number) => raw[Math.min(raw.length - 1, end + 3)][1];
  for (let i = 1; i < moves.length; i++) {
    if (moves[i] !== Move.Climb || moves[i - 1] === Move.Climb) continue;
    let end = runEnd(moves, i);
    if (heightAfter(end) < raw[i - 1][1] - 0.5) {
      while (moves[end + 1] === Move.Walk && apart(raw[end], raw[i]) < 3) end++;
      moves.fill(Move.Dive, i, end + 1);
    }
    i = end;
  }
  for (let i = 1; i < moves.length; i++) {
    if (moves[i] !== Move.ClimbOver || moves[i - 1] === Move.ClimbOver) continue;
    const end = runEnd(moves, i);
    if (heightAfter(end) > raw[i - 1][1] + 1.5) moves.fill(Move.Climb, i, end + 1);
    i = end;
  }
  return moves;
}

/** The turn into a crawl shows before the piece it belongs to begins. */
function lookAhead(raw: RoutePoint[], i: number): number {
  if (raw[i][3] !== Move.Crawl) for (let k = 1; k <= 10; k++) if (raw[i + k]?.[3] === Move.Crawl) return k + 9;
  return raw[i][6];
}

/** Free height per point; a hole in a roof shorter than 15 m is not open sky. */
function closeSmallHoles(raw: RoutePoint[]): number[] {
  const room: number[] = raw.map((p) => p[5]);
  for (let i = 0; i < room.length; i++) {
    if (room[i] <= OPEN_SKY) continue;
    let end = i;
    let metres = 0;
    for (; end < room.length && room[end] > OPEN_SKY; end++) metres += apart(raw[end], raw[Math.max(0, end - 1)]);
    if (metres < 15 && i > 0 && end < room.length) room.fill(Math.max(room[i - 1], room[end]), i, end);
    i = end;
  }
  return room;
}

/** Level direction of travel per point; where the runner barely moves sideways, the last direction holds. */
function headings(points: THREE.Vector3[]): THREE.Vector3[] {
  const steps = points.map((_, i) =>
    points[Math.min(points.length - 1, i + 3)]
      .clone()
      .sub(points[Math.max(0, i - 3)])
      .setY(0),
  );
  let held =
    steps
      .find((d) => d.length() > 0.3)
      ?.clone()
      .normalize() ?? new THREE.Vector3(0, 0, -1);
  return steps.map((d) => (held = d.length() > 0.3 ? d.normalize() : held.clone()));
}
