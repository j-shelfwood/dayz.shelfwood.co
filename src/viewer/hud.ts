/** The text and buttons over the picture: chapters, steps, what plays now, the settings menu and the loading screen. */
import { chapters, type Step } from "../data/quest";
import { byId } from "../dom";
import { MODES, type Mode } from "./cameras";

declare global {
  interface Window {
    /** Picture per step id, shown while its scene loads. Written by the page. */
    STILLS?: Record<string, string>;
  }
}

export type HudState = {
  chapter: number;
  index: number;
  /** Text under the title. */
  line: string;
  route: boolean;
  playing: boolean;
  mode: Mode;
};
type Actions = {
  chapter: (chapter: number) => void;
  step: (index: number) => void;
  retry: () => void;
  play: () => void;
  camera: () => void;
  quality: (index: number) => void;
  distance: (metres: number) => void;
  plants: (visible: boolean) => void;
};

const setText = (element: HTMLElement, text: string) => {
  if (element.textContent !== text) element.textContent = text;
};

export class Hud {
  readonly stage = byId("stage");
  private readonly row = byId("row");
  private readonly where = byId("n");
  private readonly title = byId("title");
  private readonly line = byId("line");
  private readonly hint = byId("hint");
  private readonly steps = byId("steps");
  private readonly chapters = byId("chapters");
  private readonly previous = byId<HTMLButtonElement>("prev");
  private readonly next = byId<HTMLButtonElement>("next");
  private readonly play = byId("play");
  private readonly playText = byId("playt");
  private readonly camera = byId("view");
  private readonly cameraText = byId("viewt");
  private readonly guide = byId<HTMLAnchorElement>("guide");
  private readonly gear = byId("gear");
  private readonly menu = byId("menu");
  private readonly quality = byId<HTMLSelectElement>("q");
  private readonly distance = byId<HTMLInputElement>("r");
  private readonly distanceText = byId("rv");
  private readonly loading = byId("load");
  private readonly loadingText = byId("loadt");
  private readonly loadingBar = byId("bar3d");
  private readonly retry = byId("retry");
  private shownChapter = -1;
  /** Progress of the current step in the step strip. */
  private bar?: HTMLElement;

  constructor(private readonly actions: Actions) {
    this.chapters.replaceChildren(
      ...chapters.map((chapter, i) => {
        const button = document.createElement("button");
        button.className = "talos-tab";
        button.textContent = chapter.name;
        button.onclick = () => actions.chapter(i);
        return button;
      }),
    );
    this.play.onclick = actions.play;
    this.camera.onclick = actions.camera;
    this.retry.onclick = actions.retry;
    this.gear.onclick = () => this.showMenu(this.menu.hidden);
    this.quality.onchange = () => actions.quality(Number(this.quality.value));
    this.distance.oninput = () => actions.distance(Number(this.distance.value));
    const plants = byId<HTMLInputElement>("veg");
    plants.onchange = () => actions.plants(plants.checked);
  }

  /** Size of the stage, and how much of it is left above the text, in pixels. */
  get size() {
    const { clientWidth: width, clientHeight: height } = this.stage;
    const free = this.clean ? height : this.row.getBoundingClientRect().top - this.stage.getBoundingClientRect().top;
    return { width, height, free };
  }
  /** Without text, for recordings. */
  private get clean() {
    return document.body.classList.contains("clean");
  }
  setClean(clean: boolean) {
    document.body.classList.toggle("clean", clean);
  }

  show({ chapter, index, line, route, playing, mode }: HudState) {
    const { steps, guide } = chapters[chapter];
    const step = steps[index];
    if (this.shownChapter !== chapter) this.buildSteps(chapter);
    [...this.steps.children].forEach((button, i) => {
      const bar = button.querySelector("b")!;
      button.toggleAttribute("aria-current", i === index);
      bar.style.width = i < index || (i === index && !route) ? "100%" : "0";
      if (i === index) this.bar = bar;
    });
    [...this.chapters.children].forEach((button, i) => button.setAttribute("aria-current", String(i === chapter)));

    this.title.textContent = step.title;
    this.line.textContent = line;
    this.previous.disabled = index === 0;
    this.next.disabled = index === steps.length - 1;
    this.previous.onclick = () => this.actions.step(index - 1);
    this.next.onclick = () => this.actions.step(index + 1);
    for (const button of [this.previous, this.next]) button.style.opacity = button.disabled ? "0.3" : "1";
    this.camera.hidden = !route;
    this.cameraText.textContent = MODES[mode];
    this.guide.href = step.guide ?? guide + (step.gets ? `#${step.id}` : "");
    this.playText.textContent = playing ? "Pause" : route ? "Run" : "Rotate";
    this.play.dataset.on = String(playing);
  }

  private buildSteps(chapter: number) {
    this.shownChapter = chapter;
    this.steps.replaceChildren(
      ...chapters[chapter].steps.map((step, i) => {
        const button = document.createElement("button");
        const track = document.createElement("i");
        track.append(document.createElement("b"));
        button.append(track);
        button.title = step.title;
        button.setAttribute("aria-label", `Step ${i + 1}: ${step.title}`);
        button.onclick = () => this.actions.step(i);
        return button;
      }),
    );
  }

  setProgress(share: number) {
    if (this.bar) this.bar.style.width = `${share * 100}%`;
  }
  setWhere(text: string) {
    setText(this.where, text);
  }
  setHint(text: string) {
    setText(this.hint, text);
  }

  showMenu(open: boolean) {
    this.menu.hidden = !open;
    this.gear.setAttribute("aria-expanded", String(open));
  }
  setQuality(index: number) {
    this.quality.value = String(index);
  }
  setDistance(metres: number) {
    this.distance.value = String(metres);
    this.distanceText.textContent = `${metres} m`;
  }

  /** The loading screen, with the picture of the step that is coming. */
  showLoading(step: Step) {
    this.setLoaded(0);
    this.loading.style.backgroundImage = `url(${window.STILLS?.[step.id] ?? ""})`;
    this.loadingText.textContent = `Loading ${step.title}`;
    this.retry.hidden = true;
    this.loading.hidden = false;
  }
  setLoaded(share: number) {
    this.loadingBar.style.setProperty("--done", String(share));
  }
  failLoading() {
    this.loadingText.textContent = "This place did not load. Check your connection.";
    this.retry.hidden = false;
  }
  hideLoading() {
    this.loading.hidden = true;
  }
  /** Keeps the loading screen out of recordings. */
  neverShowLoading() {
    this.loading.style.display = "none";
  }
  get ready() {
    return this.loading.hidden;
  }
}
