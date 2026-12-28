/**
 * The guide (left) and the layers (right). On a wide screen the layers start open, because they say what the marks
 * mean. On a narrow screen one panel is open at a time, and touching the map closes both.
 */
import type { Map as Board } from "leaflet";
import { byId } from "../dom";
import type { Position } from "./board";

type Panel = "guide" | "layers";
const PANELS: Panel[] = ["guide", "layers"];
export const isNarrow = () => innerWidth <= 900;

type Options = {
  /** A button in the guide asks for layers and points. */
  show: (keys: string[], points: Position[]) => void;
  /** The visitor picked a tab of the guide. */
  onTab?: (id: string) => void;
};

export function panels(map: Board, { show, onTab }: Options) {
  const guide = byId("guide");
  const tabs = [...guide.querySelectorAll<HTMLElement>("[role=tab]")];

  function setOpen(id: Panel, open: boolean) {
    if (open && isNarrow()) for (const other of PANELS) if (other !== id) setOpen(other, false);
    byId(id).hidden = !open;
    byId(`${id}-btn`).setAttribute("aria-expanded", String(open));
  }
  const isOpen = (id: Panel) => !byId(id).hidden;
  const toggle = (id: Panel) => setOpen(id, !isOpen(id));
  const closeAll = () => PANELS.forEach((id) => setOpen(id, false));
  function chooseTab(id: string) {
    for (const tab of tabs) tab.setAttribute("aria-selected", String(tab.dataset.p === id));
    for (const pane of guide.querySelectorAll<HTMLElement>(".pane")) pane.hidden = pane.id !== id;
  }

  for (const id of PANELS) byId(`${id}-btn`).onclick = () => toggle(id);
  for (const button of document.querySelectorAll<HTMLElement>("[data-close]"))
    button.onclick = () => setOpen(button.dataset.close as Panel, false);
  map.on("click", () => {
    if (isNarrow()) closeAll();
  });
  for (const tab of tabs) {
    tab.onclick = () => {
      chooseTab(tab.dataset.p!);
      onTab?.(tab.dataset.p!);
    };
  }
  // data-show holds layer keys, data-pts holds "x,z;x,z"
  for (const button of guide.querySelectorAll<HTMLElement>("[data-show]")) {
    button.onclick = () => {
      const { show: keys = "", pts } = button.dataset;
      show(keys.split(","), pts ? pts.split(";").map((p) => p.split(",").map(Number) as Position) : []);
      if (isNarrow()) setOpen("guide", false);
    };
  }
  setOpen("layers", !isNarrow());
  return {
    toggle,
    closeAll,
    /** Opens the guide at one of its tabs. */
    openGuide(tab: string) {
      chooseTab(tab);
      setOpen("guide", true);
    },
    /** The tab the visitor is reading, if the guide is open. */
    reading: () => (isOpen("guide") ? tabs.find((t) => t.getAttribute("aria-selected") === "true")?.dataset.p : undefined),
  };
}
