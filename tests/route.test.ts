/** How the 3D view reads a computed route: names of the moves, open sky, and where the runner is. */
import { expect, test } from "bun:test";
import { Vector3 } from "three";
import { Move, Route } from "../src/viewer/route";
import type { RoutePoint } from "../src/viewer/scene-files";

type Piece = { move?: number; height?: number; room?: number };
/** A straight route of 0.3 m steps; pieces changes single points. */
function route(length: number, pieces: (i: number) => Piece = () => ({})): Route {
  const points = Array.from({ length }, (_, i): RoutePoint => {
    const { move = Move.Walk, height = 0, room = 3 } = pieces(i);
    return [i * 0.3, height, 0, move, 1.6, room, 10];
  });
  return new Route(points, ([x, y, z]) => new Vector3(x, y, -z));
}

test("a climb that ends lower than it began is a dive under something", () => {
  const dive = route(60, (i) => ({ move: i >= 20 && i < 25 ? Move.Climb : Move.Walk, height: i < 20 ? 0 : -1.5 }));
  expect(dive.hint(15, 15 * 0.3)).toBe("Swim under the door");
  expect(dive.eyes[22]).toBe(1);
});

test("climbing over something that ends well above the start is a climb", () => {
  const over = (end: number) => route(60, (i) => ({ move: i >= 20 && i < 25 ? Move.ClimbOver : Move.Walk, height: i < 22 ? 0 : end }));
  expect(over(2).hint(15, 4.5)).toBe("Climb");
  expect(over(0.2).hint(15, 4.5)).toBe("Climb over");
});

test("a short step in the air is no jump worth a hint", () => {
  const jump = (points: number) => route(60, (i) => ({ move: i >= 20 && i < 20 + points ? Move.Jump : Move.Walk }));
  expect(jump(3).hint(15, 4.5)).toBe("");
  expect(jump(9).hint(15, 4.5)).toBe("Jump");
});

test("a hole in the roof is not open sky, a courtyard is", () => {
  const roofless = (metres: number) => route(200, (i) => ({ room: i >= 50 && i < 50 + metres / 0.3 ? 60 : 3 }));
  expect(Math.max(...roofless(6).room)).toBe(3);
  expect(Math.max(...roofless(30).room)).toBe(60);
});

test("a place on the route is found by its distance", () => {
  const straight = route(100);
  const [index, part] = straight.at(10);
  expect((index + part) * 0.3).toBeCloseTo(10);
  expect(straight.at(straight.length)[0]).toBe(98);
});

test("the runner falls faster than they run", () => {
  const shaft = route(120, (i) => ({ height: i < 40 ? 30 : i < 80 ? 30 - (i - 40) * 0.75 : 0 }));
  expect(shaft.pace.follow[10]).toBeCloseTo(11);
  expect(shaft.pace.follow[60]).toBeGreaterThan(30);
});
