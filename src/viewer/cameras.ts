/** The cameras: behind the runner, through the runner's eyes, free around them, and circling a place. */
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { approach, turnTowards } from "./numbers";
import { mix, mixPoints, type At, type Route } from "./route";

export type Mode = "follow" | "eyes" | "over";
export const MODES: Record<Mode, string> = { follow: "Cutaway", eyes: "First person", over: "Free camera" };

/** How a camera moves to its new place: at once (a cut), or eased over dt seconds. */
type Ease = { dt: number; cut: boolean };
/** Steepest angle first person looks up or down, as a sine. */
const STEEPEST = 0.94;

export class Cameras {
  readonly camera = new THREE.PerspectiveCamera(58, 1, 0.25, 12000);
  readonly orbit: OrbitControls;
  /** Distance of the follow camera, set by the wheel. */
  zoom = 1;
  private yaw = 0;
  private look: [yaw: number, pitch: number] = [0, 0];
  private eyeHeight = 1.6;
  /** Where the moving camera is and looks. */
  private readonly eye = new THREE.Vector3();
  private readonly aim = new THREE.Vector3();

  constructor(surface: HTMLElement) {
    this.orbit = new OrbitControls(this.camera, surface);
    this.orbit.enableDamping = true;
    this.orbit.maxPolarAngle = 1.52;
  }

  /** Fits the lens to the stage; the bottom part is under the text, so the picture is centred above it. */
  frame(width: number, height: number, covered: number) {
    this.camera.aspect = width / height;
    this.camera.fov = width < height ? 72 : 58;
    this.camera.setViewOffset(width, height, 0, covered / 2, width, height);
  }

  /** Puts the free camera beside the runner. */
  enterFree(position: THREE.Vector3) {
    this.orbit.target.copy(position);
    this.camera.position.copy(position).add(new THREE.Vector3(22, 30, 30));
  }

  /** Circles a centre; share is the part of the turn, rise the height as a part of the radius. */
  circle(centre: THREE.Vector3, radius: number, rise: number, share: number) {
    const angle = share * 6.283 + 0.6;
    this.camera.position.set(centre.x + Math.sin(angle) * radius, centre.y + radius * rise, centre.z + Math.cos(angle) * radius);
  }

  /** Free camera: moves along with the runner. */
  free(runner: THREE.Vector3) {
    const move = runner.clone().sub(this.orbit.target);
    this.orbit.target.add(move);
    this.camera.position.add(move);
    this.orbit.update();
  }

  /** Behind and above the runner, turning slowly with the route. */
  follow(route: Route, at: At, runner: THREE.Vector3, ease: Ease) {
    const way = mixPoints(route.heading.follow, at);
    const heading = Math.atan2(way.x, way.z);
    this.yaw = ease.cut ? heading : turnTowards(this.yaw, heading, 1.05 * ease.dt);
    const forward = new THREE.Vector3(Math.sin(this.yaw), 0, Math.cos(this.yaw));
    const eye = runner.clone().addScaledVector(forward, -20 * this.zoom);
    eye.y += 23 * this.zoom;
    const aim = runner.clone().addScaledVector(forward, 6 * this.zoom);
    const share = ease.cut ? 1 : approach(ease.dt, 3);
    this.eye.lerp(eye, share);
    this.aim.lerp(aim, share);
    this.shoot(0.4);
  }

  /** First person: looks ahead along the route, and at the goal over the last metres. */
  eyes(route: Route, at: At, runner: THREE.Vector3, goal: THREE.Vector3, left: number, ease: Ease) {
    const [index] = at;
    const target = route.points[Math.min(route.points.length - 1, index + Math.floor(route.ahead[index]))];
    const forward = target.clone().sub(runner).setY(0);
    if (forward.length() < 0.8) forward.copy(mixPoints(route.heading.eyes, at));
    forward.normalize();

    this.eyeHeight += (route.eyes[index] - this.eyeHeight) * (ease.cut ? 1 : Math.min(1, ease.dt * 8));
    const eye = runner.clone();
    eye.y += this.eyeHeight;
    const run = Math.max(1.5, Math.hypot(target.x - runner.x, target.z - runner.z));
    forward.y = THREE.MathUtils.clamp(((target.y - runner.y) / run) * 0.8, -2.2, 0.45);
    if (left < 9) {
      const toGoal = goal.clone().sub(eye);
      toGoal.y += 0.7;
      forward.normalize().lerp(toGoal.normalize(), 1 - Math.max(0, left - 3) / 6);
    }
    this.eye.lerp(eye, ease.cut ? 1 : approach(ease.dt, 7));

    forward.normalize();
    const yaw = Math.atan2(forward.x, forward.z);
    const pitch = Math.asin(THREE.MathUtils.clamp(forward.y, -STEEPEST, STEEPEST));
    const share = approach(ease.dt, 4);
    this.look = ease.cut
      ? [yaw, pitch]
      : [turnTowards(this.look[0], yaw, 1.4 * ease.dt, share), turnTowards(this.look[1], pitch, 1.2 * ease.dt, share)];
    const [y, p] = this.look;
    this.aim.copy(this.eye).add(new THREE.Vector3(Math.sin(y) * Math.cos(p), Math.sin(p), Math.cos(y) * Math.cos(p)));
    this.shoot(0.08);
  }

  private shoot(near: number) {
    this.camera.position.copy(this.eye);
    this.camera.lookAt(this.aim);
    this.setNear(near);
    this.orbit.target.copy(this.aim);
  }

  /** The nearest thing drawn, in metres. */
  setNear(near: number) {
    if (this.camera.near === near) return;
    this.camera.near = near;
    this.camera.updateProjectionMatrix();
  }
}

export const speedAt = (route: Route, mode: Mode, at: At) => mix(route.pace[mode === "eyes" ? "eyes" : "follow"], at);
