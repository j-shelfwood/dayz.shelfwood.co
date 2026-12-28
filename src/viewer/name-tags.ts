/** Names floating at the marks that have one, above the text. Where two would touch, the farther one moves up. */
import * as THREE from "three";
import { byId } from "../dom";
import type { NameTag, Stage } from "./stops";

const LINE = 28;

export class NameTags {
  private tags: { element: HTMLElement; at: THREE.Vector3 }[] = [];

  set(names: NameTag[]) {
    this.tags = names.map(({ text, at }) => {
      const element = document.createElement("span");
      element.textContent = text;
      return { element, at };
    });
    byId("tags").replaceChildren(...this.tags.map((t) => t.element));
  }

  place(camera: THREE.Camera, { width, height, free }: Stage, shows: (p: THREE.Vector3) => boolean) {
    const nearFirst = [...this.tags].sort((a, b) => a.at.distanceTo(camera.position) - b.at.distanceTo(camera.position));
    const taken: { x: number; y: number; half: number }[] = [];
    const v = new THREE.Vector3();
    for (const { element, at } of nearFirst) {
      v.copy(at).project(camera);
      element.style.display = "";
      const half = element.offsetWidth / 2 + 4;
      const x = ((v.x + 1) / 2) * width;
      let y = ((1 - v.y) / 2) * height;
      const visible = v.z < 1 && Math.abs(v.x) < 1 && y > 24 && y < free - 8 && shows(at);
      for (let n = 0; n < 3; n++) {
        for (const other of taken) if (Math.abs(other.x - x) < other.half + half && Math.abs(other.y - y) < LINE) y = other.y - LINE;
      }
      element.style.display = visible ? "" : "none";
      if (!visible) continue;
      taken.push({ x, y, half });
      const inside = THREE.MathUtils.clamp(x, half + 2, width - half - 2);
      element.style.transform = `translate(-50%,-100%) translate(${inside}px,${y}px)`;
    }
  }
}
