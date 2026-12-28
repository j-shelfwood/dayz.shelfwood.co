/** Frame-by-frame control for the recorder and the checks in deerisle-3d/tools, as window.film. */
import * as THREE from "three";
import type { Mode } from "./cameras";
import type { Shot, Viewer } from "./viewer";

const TOO_EARLY = "no stop is playing yet";

export function recorder(viewer: Viewer) {
  const { camera } = viewer.cameras;
  const { renderer, hud } = viewer;
  const playing = () => {
    if (!viewer.stop) throw new Error(TOO_EARLY);
    return viewer.stop;
  };
  const route = () => {
    const stop = playing();
    return stop.kind === "route" ? stop.route : null;
  };

  return {
    /** Shows a step without loading screen, address or, unless ui is set, text. */
    async start(chapter: number, index: number, mode: Mode = "follow", ui = false) {
      viewer.manual = true;
      hud.neverShowLoading();
      hud.setClean(!ui);
      viewer.resize();
      viewer.mode = mode;
      await viewer.go(chapter, index);
      if (playing().playing) viewer.togglePlaying();
    },
    seek: (share: number) => viewer.cutTo(share),
    step: (dt: number) => viewer.draw(dt),
    /** Plays dt seconds on, or goes to a share of the route; returns the share reached. */
    drive(dt: number, share?: number) {
      const stop = playing();
      if (share === undefined) stop.playing = true;
      else stop.share = share;
      if (stop.kind === "place") viewer.cutNext();
      viewer.draw(dt);
      return stop.share;
    },
    look(shot: Shot | null) {
      viewer.shot = shot;
      viewer.redraw();
    },
    quality: (index: number) => viewer.setQuality(index),
    length: () => route()?.length,
    paced: (from: number, to: number, part: number) =>
      route()?.paced(from, to, part, viewer.mode === "eyes" ? "eyes" : "follow") ?? from + (to - from) * part,
    /** Where the marks are in the picture: x, y in pixels and depth. */
    points() {
      const stop = playing();
      const { width, height } = hud.size;
      camera.updateMatrixWorld();
      const points = stop.kind === "route" ? [stop.runner.position] : stop.points;
      return points.map((p) => p.clone().project(camera)).map((p) => [((p.x + 1) / 2) * width, ((1 - p.y) / 2) * height, p.z]);
    },
    facing: () => camera.getWorldDirection(new THREE.Vector3()).toArray(),
    info: () => ({ ...renderer.info.render }),
    /** Milliseconds per frame over n frames, waiting for the graphics card each time. */
    bench(n: number) {
      const gl = renderer.getContext();
      const pixel = new Uint8Array(4);
      const from = performance.now();
      for (let i = 0; i < n; i++) {
        viewer.draw(0.016);
        gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel);
      }
      return (performance.now() - from) / n;
    },
  };
}

declare global {
  interface Window {
    film: ReturnType<typeof recorder>;
  }
}
