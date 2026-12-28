/** The guide (left) and the layers (right). On a narrow screen one is open at a time, and touching the map closes both. */
import { byId } from "../dom";
import { map } from "./board";
import { flyTo, show } from "./show";

type Popover = "guide" | "layers";
const POPOVERS: Popover[] = ["guide", "layers"];
const isNarrow = () => innerWidth <= 900;

function setOpen(id: Popover, open: boolean) {
  if (open && isNarrow()) for (const other of POPOVERS) if (other !== id) setOpen(other, false);
  byId(id).hidden = !open;
  byId(`${id}-btn`).setAttribute("aria-expanded", String(open));
}
export const toggle = (id: Popover) => setOpen(id, byId(id).hidden);
export const closeAll = () => POPOVERS.forEach((id) => setOpen(id, false));

for (const id of POPOVERS) byId(`${id}-btn`).onclick = () => toggle(id);
for (const button of document.querySelectorAll<HTMLElement>("[data-close]"))
  button.onclick = () => setOpen(button.dataset.close as Popover, false);
map.on("click", () => {
  if (isNarrow()) closeAll();
});

const tabs = [...document.querySelectorAll<HTMLElement>("#tabs button")];
for (const tab of tabs) {
  tab.onclick = () => {
    for (const other of tabs) other.setAttribute("aria-selected", String(other === tab));
    for (const pane of document.querySelectorAll(".pane")) pane.classList.toggle("on", pane.id === tab.dataset.p);
  };
}
// the guide is rendered by guide.ts: data-show holds layer keys, data-pts holds "x,z;x,z", data-x and data-z one place
for (const button of byId("guide").querySelectorAll<HTMLElement>("[data-show]")) {
  button.onclick = () => {
    const { show: keys = "", pts } = button.dataset;
    const points = pts ? pts.split(";").map((p) => p.split(",").map(Number) as [number, number]) : [];
    show(keys.split(","), points);
    if (isNarrow()) setOpen("guide", false);
  };
}
for (const row of byId("guide").querySelectorAll<HTMLElement>("[data-x]"))
  row.onclick = () => flyTo(Number(row.dataset.x), Number(row.dataset.z), 0.5);
