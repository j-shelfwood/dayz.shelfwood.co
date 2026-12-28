/** Entry of the 3D page: starts the viewer, listens to keys and pointer, and draws only while there is something to see. */
import { chapters } from "../data/quest";
import { recorder } from "./recorder";
import { fetchWorld } from "./scene-files";
import { Viewer } from "./viewer";

/** A paused picture is not drawn again until something is touched, which leaves the graphics card to the game. */
let awakeUntil = 0;
const wake = () => {
  awakeUntil = performance.now() + 2500;
};
for (const type of ["pointerdown", "pointermove", "wheel", "keydown", "resize", "change", "input", "click", "visibilitychange"]) {
  addEventListener(type, wake, { passive: true, capture: true });
}

const { routes, island } = await fetchWorld();
const viewer = new Viewer(routes, island, wake);
const { hud } = viewer;
const picture = viewer.renderer.domElement;

addEventListener("resize", () => viewer.resize());
picture.addEventListener("wheel", (e) => viewer.zoomBy(e.deltaY), { passive: true });
picture.addEventListener("pointerdown", () => viewer.stopTurning());
picture.addEventListener("click", () => hud.showMenu(false));
// a mouse click leaves no focus behind, so Space keeps meaning pause
document.addEventListener("click", (e) => {
  if (e.detail && e.target instanceof Element) e.target.closest("button")?.blur();
});
document.addEventListener("keydown", (e) => {
  const target = e.target instanceof Element ? e.target : document.body;
  if (e.key === "Escape") {
    hud.showMenu(false);
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
    return;
  }
  if (/INPUT|SELECT/.test(target.tagName) || target.closest("#bar")) return;
  if (e.key === "ArrowRight") viewer.go(viewer.chapter, viewer.index + 1);
  else if (e.key === "ArrowLeft") viewer.go(viewer.chapter, viewer.index - 1);
  else if (e.key.toLowerCase() === "v") viewer.nextCamera();
  else if (e.key === " " && target.tagName !== "BUTTON") {
    e.preventDefault();
    viewer.togglePlaying();
  }
});

/** Every step has its own address: /deerisle/3d/#skull-staff. */
function addressed(): [chapter: number, index: number] | null {
  for (const [chapter, { steps }] of chapters.entries()) {
    const index = steps.findIndex((s) => `#${s.id}` === location.hash);
    if (index >= 0) return [chapter, index];
  }
  return null;
}
addEventListener("hashchange", () => {
  const to = addressed();
  if (to && (to[0] !== viewer.chapter || to[1] !== viewer.index)) viewer.go(...to);
});

viewer.setQuality(matchMedia("(pointer:coarse)").matches ? 1 : 2);
await viewer.go(...(addressed() ?? [0, 0]));

let last = performance.now();
/** Rises with every slow frame and sinks twice as fast. */
let slowness = 0;
function loop(now: number) {
  const ms = now - last;
  last = now;
  requestAnimationFrame(loop);
  if (viewer.manual) return;
  if (!document.hidden) {
    slowness = ms > 40 ? slowness + 1 : Math.max(0, slowness - 2);
    if (slowness > 90) {
      viewer.lowerQuality();
      slowness = 0;
    }
  }
  if (viewer.stop?.playing) wake();
  if (hud.ready && now <= awakeUntil) viewer.draw(Math.min(0.1, Math.max(0, ms / 1000)));
}
loop(last);

window.film = recorder(viewer);
