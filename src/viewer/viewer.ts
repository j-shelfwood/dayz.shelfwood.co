/** Plays the steps: loads the place a step needs, puts its stop in it, and draws a frame at a time. */
import * as THREE from "three";
import { chapters, type Step } from "../data/quest";
import { Cameras, MODES, type Mode } from "./cameras";
import { Hud } from "./hud";
import { NO_CUT, setCutaway, uniforms } from "./materials/uniforms";
import { NameTags } from "./name-tags";
import { Place } from "./place";
import { Post } from "./post";
import { QUALITIES } from "./quality";
import { fetchFine, fetchScene, type Island, type RoutePoint } from "./scene-files";
import { sky } from "./sky";
import { PlaceStop, RouteStop, type Focus, type Stop } from "./stops";

/** A fixed camera on any map position, used to check the world against the data. Angles in degrees. */
export type Shot = { at: number[]; dist: number; up: number; turn: number; cut?: number };

/** Frames between two updates of the shadows, and of what is drawn. */
const SHADOWS_EVERY = 3;
const FILL_EVERY = 6;

export class Viewer {
  readonly cameras: Cameras;
  readonly hud: Hud;
  readonly renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true, powerPreference: "high-performance" });
  chapter = 0;
  index = -1;
  mode: Mode = "follow";
  shot: Shot | null = null;
  /** The recorder draws the frames itself: no address changes, and near detail is waited for. */
  manual = false;
  stop?: Stop;
  place?: Place;
  private step?: Step;
  private readonly post = new Post(this.renderer);
  private readonly tags = new NameTags();
  private quality = QUALITIES.length - 1;
  private distance = QUALITIES[this.quality].distance;
  private plants = true;
  /** The next frame jumps to its picture instead of easing towards it. */
  private cut = true;
  private frames = 0;

  constructor(
    private readonly routes: Record<string, RoutePoint[]>,
    private readonly island: Island,
    /** Called when the picture changed without the visitor touching anything. */
    private readonly wake: () => void,
  ) {
    const { renderer } = this;
    renderer.localClippingEnabled = true;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    renderer.info.autoReset = false;
    this.hud = new Hud({
      chapter: (chapter) => this.go(chapter, 0),
      step: (index) => this.go(this.chapter, index),
      retry: () => this.go(this.chapter, this.index),
      play: () => this.togglePlaying(),
      camera: () => this.nextCamera(),
      quality: (index) => this.setQuality(index),
      distance: (metres) => this.setDistance(metres),
      plants: (visible) => this.showPlants(visible),
    });
    this.hud.stage.prepend(renderer.domElement);
    this.cameras = new Cameras(renderer.domElement);
  }

  /** Goes to a step; the place is rebuilt only when the step plays somewhere else. */
  async go(chapter: number, index: number) {
    const { steps } = chapters[chapter];
    this.chapter = chapter;
    this.index = THREE.MathUtils.clamp(index, 0, steps.length - 1);
    const step = (this.step = steps[this.index]);
    if (!this.manual) history.replaceState(null, "", `#${step.id}`);
    this.label();
    if (this.place?.id !== step.scene && !(await this.load(step))) return;
    this.hud.hideLoading();
    this.play(step, this.place!);
  }

  /** Builds the place of a step. False when it failed, or when another step was chosen meanwhile. */
  private async load(step: Step): Promise<boolean> {
    const outdated = () => step !== this.step;
    this.hud.showLoading(step);
    try {
      const files = await fetchScene(step.scene, (share) => this.hud.setLoaded(share));
      if (outdated()) return false;
      this.stop?.dispose();
      this.stop = undefined;
      this.place?.dispose();
      const place = (this.place = new Place(files, this.island, QUALITIES[this.quality].shadow));
      place.showPlants(this.plants);
      uniforms.uSea.value = place.waterLevel;
      const refined = this.refine(place);
      if (this.manual) await refined;
      return !outdated();
    } catch (error) {
      if (outdated()) return false;
      console.error(error);
      this.hud.failLoading();
      return false;
    }
  }

  /** Adds the near detail once it arrives; without it the place stays coarse. */
  private async refine(place: Place) {
    const fine = await fetchFine(place.id).catch(() => null);
    if (!fine || this.place !== place) return;
    place.refine(fine);
    this.redraw();
    this.wake();
  }

  private play(step: Step, place: Place) {
    this.stop?.dispose();
    this.stop = undefined;
    this.frame();
    const raw = step.route?.flatMap((name) => this.routes[name]);
    const stop = (this.stop = raw
      ? new RouteStop(step, raw, place, this.cameras)
      : new PlaceStop(step, place, this.cameras, this.hud.size));
    this.hud.setHint("");
    this.tags.set(stop.names);
    this.label();
    this.frame();
    this.cut = true;
    this.redraw();
    if (stop.kind === "route" && this.mode === "over") this.cameras.enterFree(stop.position);
  }

  /** Fits the picture to the stage and the text over it. */
  private frame() {
    const { size } = this.hud;
    this.cameras.frame(size.width, size.height, size.height - size.free);
    if (this.stop?.kind !== "place") return;
    this.stop.fit(size);
    this.cut = true;
  }

  resize() {
    const { width, height } = this.hud.size;
    const quality = QUALITIES[this.quality];
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, quality.pixels));
    this.renderer.setSize(width, height);
    this.post.resize(quality);
    this.frame();
  }

  /** Makes the next frame choose again what is drawn. */
  redraw() {
    this.frames = 0;
  }
  cutTo(share: number) {
    if (this.stop) this.stop.share = share;
    this.cut = true;
    this.redraw();
  }
  cutNext() {
    this.cut = true;
  }

  private label() {
    const step = this.step!;
    const { chapter, index, mode, stop } = this;
    const here = this.place?.id === step.scene;
    const crates = this.place?.files.spots.length ?? 0;
    const line = step.line ?? (here ? `${crates} possible crate spot${crates > 1 ? "s" : ""}. At most four exist on the map at once.` : "");
    this.hud.show({ chapter, index, line, route: stop?.kind === "route", playing: stop?.playing ?? true, mode });
    if (stop?.kind === "place" && here && !step.route)
      this.hud.setWhere(`${this.count()}  ·  Map ${Math.round(stop.middle.x)} / ${Math.round(stop.middle.z)}`);
  }
  private count() {
    return `Step ${this.index + 1} of ${chapters[this.chapter].steps.length}`;
  }

  togglePlaying() {
    const { stop } = this;
    if (!stop) return;
    stop.playing = !stop.playing;
    if (stop.playing && stop.kind === "route" && stop.finished) stop.share = 0;
    this.label();
  }
  /** Touching the picture stops the turn around a place, so the visitor can look. */
  stopTurning() {
    if (this.stop?.kind === "place" && this.stop.playing) this.togglePlaying();
  }
  nextCamera() {
    if (this.stop?.kind !== "route") return;
    const modes = Object.keys(MODES) as Mode[];
    this.mode = modes[(modes.indexOf(this.mode) + 1) % modes.length];
    this.cut = true;
    if (this.mode === "over") this.cameras.enterFree(this.stop.position);
    this.label();
  }
  /** The wheel moves the follow camera in and out. */
  zoomBy(delta: number) {
    if (this.stop?.kind === "route" && this.mode === "follow")
      this.cameras.zoom = THREE.MathUtils.clamp(this.cameras.zoom * Math.exp(delta * 0.001), 0.5, 6);
  }

  setQuality(index: number) {
    this.quality = index;
    this.hud.setQuality(index);
    this.setDistance(QUALITIES[index].distance);
    this.place?.resizeShadows(QUALITIES[index].shadow);
    this.resize();
  }
  /** One step down when the computer cannot keep up. */
  lowerQuality() {
    if (this.quality > 0) this.setQuality(this.quality - 1);
  }
  setDistance(metres: number) {
    this.distance = metres;
    this.hud.setDistance(metres);
    this.redraw();
  }
  showPlants(visible: boolean) {
    this.plants = visible;
    this.place?.showPlants(visible);
    this.redraw();
  }

  /** Moves everything dt seconds on and draws it. */
  draw(dt: number) {
    const { stop, place, renderer, mode, hud } = this;
    if (!stop || !place) return;
    const { camera } = this.cameras;
    renderer.info.reset();
    uniforms.uTime.value += dt;

    let focus = stop.advance({ dt, cut: this.cut, mode });
    if (stop.kind === "route") this.report(stop);
    if (this.shot) focus = this.pointAt(this.shot, stop, place);
    this.cut = false;
    this.light(focus, stop, place);

    this.tags.place(camera, hud.size, (p) => stop.shows(p, mode));
    const wide = stop.kind === "route" ? mode === "follow" || Boolean(this.step!.cut) : Boolean(this.step!.cut);
    const dark = stop.kind === "route" && mode === "eyes" && place.id === "kmuc";
    this.post.render(place.scene, camera, { exposure: dark ? 1.35 : 0.9, radius: wide ? 1.6 : 1.2 });
  }

  /** Puts the state of the run in the text. */
  private report(stop: RouteStop) {
    const { route, share, index, metresLeft } = stop;
    const [x, z] = this.place!.mapPosition(stop.runner.position).map(Math.round);
    this.hud.setProgress(share);
    this.hud.setHint(stop.finished ? "" : route.hint(index, share * route.length));
    this.hud.setWhere(`${this.count()}  ·  Map ${x} / ${z}  ·  ${Math.round(metresLeft)} m to go`);
    if (stop.finished && stop.playing) {
      stop.playing = false;
      this.label();
    }
  }

  private pointAt(shot: Shot, stop: Stop, place: Place): Focus {
    const { camera } = this.cameras;
    const centre = place.locate(shot.at);
    const up = THREE.MathUtils.degToRad(shot.up);
    const turn = THREE.MathUtils.degToRad(shot.turn);
    const direction = new THREE.Vector3(Math.sin(turn) * Math.cos(up), Math.sin(up), -Math.cos(turn) * Math.cos(up));
    camera.position.copy(centre).addScaledVector(direction, shot.dist);
    this.cameras.setNear(0.08);
    camera.lookAt(centre);
    const height = shot.cut ? centre.y + shot.cut : NO_CUT;
    setCutaway({ roof: height, water: height, open: Boolean(shot.cut), floor: centre.y - 0.6, clear: false, focus: centre });
    if (stop.kind === "route") stop.runner.visible = false;
    return { centre, span: Math.max(30, shot.dist * 1.6) };
  }

  /** Cutaway, sun, sky and haze for the picture, and which objects are drawn in it. */
  private light({ centre, span }: Focus, stop: Stop, place: Place) {
    const { camera } = this.cameras;
    const eye = camera.position;
    // the pit reaches past the camera, so its wall never stands in front of the picture
    uniforms.uCutR.value = Math.max(40, Math.hypot(eye.x - centre.x, eye.z - centre.z) + 14);
    uniforms.uEye.value.copy(eye);
    place.aimSun(centre, span);
    sky.surround(eye, place.scene, this.renderer, { open: uniforms.uCut.value > 0, sea: uniforms.uSea.value, distance: this.distance });
    if (this.frames % SHADOWS_EVERY === 0) place.refreshShadows();
    if (this.frames % FILL_EVERY === 0) {
      const { detail } = QUALITIES[this.quality];
      place.fill(camera, { focus: centre, span, distance: this.distance, detail, hidden: stop.hiddenDoors(centre, this.mode) });
    }
    this.frames++;
  }
}
