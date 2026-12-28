/**
 * What plays at a stop: a runner on a route, or a camera circling the marks at a place. Both move themselves through
 * one frame and say what the picture centres on.
 */
import * as THREE from "three";
import type { Spot, Step } from "../data/quest";
import { speedAt, type Cameras, type Mode } from "./cameras";
import { disposeMarks, fireBowl, goalMark, routeLine, runnerFigure, spotMarks } from "./marks";
import { NO_CUT, setCutaway, uniforms } from "./materials/uniforms";
import { approach } from "./numbers";
import type { Place } from "./place";
import { Move, Route, mixPoints } from "./route";
import type { RoutePoint } from "./scene-files";

/** Centre of the picture, and half the width of the ground around it that throws shadows. */
export type Focus = { centre: THREE.Vector3; span: number };
/** One frame: the time since the last, whether to cut to the new picture instead of easing, and the camera in use. */
export type Beat = { dt: number; cut: boolean; mode: Mode };
export type NameTag = { text: string; at: THREE.Vector3 };
/** Size of the stage, the height left free above the text, both in pixels. */
export type Stage = { width: number; height: number; free: number };

const above = (p: THREE.Vector3, metres: number) => p.clone().add(new THREE.Vector3(0, metres, 0));
const NAME_HEIGHT = 3.4;

export class RouteStop {
  readonly kind = "route";
  readonly marks = new THREE.Group();
  readonly names: NameTag[];
  readonly route: Route;
  readonly runner = runnerFigure();
  playing = true;
  /** Share of the route behind the runner. */
  share = 0;
  /** Point of the route the runner is at. */
  index = 0;
  private readonly lamp = new THREE.PointLight(0xffc98a, 20, 22, 1.7);
  private readonly goal = goalMark();
  private readonly goalPoint: THREE.Vector3;
  private readonly ghost: THREE.Mesh;
  private readonly doors: THREE.Vector3[];
  /** Height of the slice and floor of the pit, which follow the runner smoothly. */
  private roof = NO_CUT;
  private floor = uniforms.uFloor.value;

  constructor(
    step: Step,
    raw: RoutePoint[],
    private readonly place: Place,
    private readonly cameras: Cameras,
  ) {
    if (!step.goal) throw new Error(`route stop ${step.id} has no goal`);
    this.route = new Route(raw, place.locate);
    this.goalPoint = place.locate(step.goal);
    const spots = (step.spots ?? []).map(place.locate);
    const names = step.names ?? [];
    this.doors = spots.filter((_, i) => /door|gate/i.test(names[i] ?? ""));
    this.names = [
      { text: step.end ?? step.title, at: above(this.goalPoint, 2.6) },
      ...names.map((text, i) => ({ text, at: above(spots[i], NAME_HEIGHT) })),
    ];

    const { line, ghost } = routeLine(this.route);
    this.ghost = ghost;
    this.goal.position.copy(this.goalPoint);
    this.marks.add(line, ghost, this.runner, this.lamp, this.goal);
    if (step.bowl) this.marks.add(...fireBowl(this.goalPoint));
    place.scene.add(this.marks);
  }

  get finished() {
    return this.share >= 1;
  }
  get metresLeft() {
    return this.route.length * (1 - this.share);
  }
  get position() {
    return mixPoints(this.route.points, this.route.at(this.share * this.route.length));
  }

  /** Closed doors near the runner, which first person looks straight through. */
  hiddenDoors(focus: THREE.Vector3, mode: Mode) {
    return mode === "eyes" ? this.doors.filter((d) => Math.hypot(d.x - focus.x, d.z - focus.z) < 7) : [];
  }

  /** On a route a mark shows only when the runner is near it, so nothing far below seems to be next to you. */
  shows(p: THREE.Vector3, mode: Mode) {
    const { position } = this.runner;
    return mode === "over" || (p.distanceTo(position) < 70 && Math.abs(p.y - position.y) < 12);
  }

  advance({ dt, cut, mode }: Beat): Focus {
    const { route, cameras } = this;
    const eyes = mode === "eyes";
    if (this.playing)
      this.share = Math.min(1, this.share + (dt * speedAt(route, mode, route.at(this.share * route.length))) / route.length);
    // first person stops an arm's length before the goal, so the goal stays in the picture
    const metres = this.share * route.length;
    const at = route.at(eyes ? Math.min(metres, route.length - 3.2) : metres);
    const position = mixPoints(route.points, at);
    this.index = at[0];

    this.dress(position, mode);
    this.cutAround(position, { dt, cut, mode });
    cameras.orbit.enabled = mode === "over";
    if (mode === "follow") cameras.follow(route, at, position, { dt, cut });
    if (mode === "eyes") cameras.eyes(route, at, position, this.goalPoint, this.metresLeft, { dt, cut });
    if (mode === "over") {
      cameras.free(position);
      const { target } = cameras.orbit;
      return { centre: target, span: Math.min(700, cameras.camera.position.distanceTo(target)) };
    }
    return { centre: position, span: eyes ? 60 : 75 * Math.max(1, cameras.zoom) };
  }

  /** The runner, their lamp and the goal, as the camera in use shows them. */
  private dress(position: THREE.Vector3, mode: Mode) {
    const { runner, lamp, goal, goalPoint } = this;
    const eyes = mode === "eyes";
    const crawling = this.route.moves[this.index] === Move.Crawl;
    runner.visible = !eyes;
    runner.scale.y = crawling ? 0.42 : 1;
    runner.position.copy(position).y += crawling ? 0.4 : 0.9;
    lamp.position.copy(position).y += eyes ? 1.3 : 2.2;
    lamp.intensity = eyes ? 2.5 : 16;
    lamp.color.setHex(eyes ? 0xffeedd : 0xffc98a);
    lamp.decay = eyes ? 1.1 : 1.7;
    this.ghost.visible = !eyes;
    goal.rotation.y = uniforms.uTime.value;
    goal.visible = this.shows(goal.position, mode);
    goal.scale.setScalar(eyes ? 0.22 : 1);
    goal.position.y = goalPoint.y + (eyes ? 0.9 : 1.6);
    this.names[0].at.y = goal.position.y + (eyes ? 0.3 : 1.1);
  }

  /** Opens the world just below the ceiling the runner is under. First person needs no cut. */
  private cutAround(position: THREE.Vector3, { dt, cut, mode }: Beat) {
    const { route, index } = this;
    const open = mode !== "eyes";
    const eyes = route.eyes[index];
    const share = cut ? 1 : approach(dt, 3);
    const room = mode === "over" ? Math.min(route.room[index], 4.5) : route.room[index];
    const roof = open ? position.y + room : NO_CUT;
    this.roof = !open || cut || this.roof > NO_CUT / 2 ? roof : THREE.MathUtils.lerp(this.roof, roof, share);
    this.floor = THREE.MathUtils.lerp(this.floor, route.floorNear(index, position) - 0.6, share);
    setCutaway({
      roof: this.roof,
      water: open ? position.y + (eyes < 0.6 ? 3 : Math.max(2.5, eyes + 0.2)) : NO_CUT,
      open,
      floor: this.floor,
      clear: true,
      focus: position,
    });
    // the temple has flooded passages, which only count as under water while the runner swims
    if (this.place.id === "temple") uniforms.uSea.value = (eyes < 0.6 || eyes > 1.7) && position.y < 0 ? 0 : this.place.waterLevel;
  }

  dispose() {
    disposeMarks(this.marks);
  }
}

export class PlaceStop {
  readonly kind = "place";
  readonly marks = new THREE.Group();
  readonly names: NameTag[];
  /** World position shown in the text: the mark, or the middle of many. */
  readonly middle: { x: number; z: number };
  readonly points: THREE.Vector3[];
  playing = true;
  /** Share of the turn around the place. */
  share = 0;
  private readonly centre: THREE.Vector3;
  private readonly top: number;
  private readonly low: number;
  /** Starts at the distance of the step and grows until every mark is in the picture. */
  private radius: number;

  constructor(
    private readonly step: Step,
    private readonly place: Place,
    private readonly cameras: Cameras,
    stage: Stage,
  ) {
    const spots: Spot[] = step.spots ?? place.files.spots;
    const feet = spots.map(place.locate);
    this.points = feet.map((p) => above(p, 1));
    this.names = (step.names ?? []).map((text, i) => ({ text, at: above(feet[i], NAME_HEIGHT) }));
    const mean = (axis: 0 | 2) => spots.reduce((sum, p) => sum + p[axis], 0) / spots.length;
    this.middle = step.spots && spots.length < 9 ? { x: spots[0][0], z: spots[0][2] } : { x: mean(0), z: mean(2) };
    this.centre = new THREE.Box3().setFromPoints(feet).getCenter(new THREE.Vector3());
    this.top = Math.max(...spots.map((p) => p[1]));
    this.low = Math.min(...spots.map((p) => p[1]));
    this.radius = step.r ?? 60;
    this.fit(stage);
    this.marks.add(...spotMarks(feet, step.r ?? 100, Math.max(1, this.radius / 130)));
    place.scene.add(this.marks);
  }

  private get rise() {
    if (this.place.id === "lake") return 1.05;
    return this.step.cut !== undefined ? 1.1 : 0.62;
  }

  /** Moves out until every mark stays in the space above the text for a full turn. */
  fit({ height, free }: Stage) {
    const { camera } = this.cameras;
    const v = new THREE.Vector3();
    const inPicture = (p: THREE.Vector3) => {
      v.copy(p).project(camera);
      const y = ((1 - v.y) / 2) * height;
      return Math.abs(v.x) < 0.93 && y > height * 0.06 && y < free - 14;
    };
    const turns = Array.from({ length: 16 }, (_, k) => k / 16);
    const allSeen = () =>
      turns.every((turn) => {
        this.cameras.circle(this.centre, this.radius, this.rise, turn);
        camera.lookAt(this.centre);
        camera.updateMatrixWorld();
        return this.points.every(inPicture);
      });
    for (let n = 0; n < 40 && !allSeen(); n++) this.radius *= 1.07;
  }

  shows() {
    return true;
  }
  hiddenDoors(): THREE.Vector3[] {
    return [];
  }

  advance({ dt, cut }: Beat): Focus {
    const { cameras, step, centre } = this;
    if (this.playing) this.share = (this.share + dt / 45) % 1;
    if (this.playing || cut) {
      cameras.circle(centre, this.radius, this.rise, this.share);
      cameras.orbit.target.copy(centre);
    }
    cameras.orbit.enabled = true;
    cameras.orbit.update();
    const close = (step.r ?? 100) < 100;
    const open = step.cut !== undefined;
    setCutaway({
      roof: open ? this.top + step.cut! : NO_CUT,
      water: open && close ? this.top + 0.6 : NO_CUT,
      open,
      floor: this.low - 0.6,
      clear: close,
      focus: centre,
    });
    return { centre, span: this.radius * 1.1 };
  }

  dispose() {
    disposeMarks(this.marks);
  }
}

export type Stop = RouteStop | PlaceStop;
