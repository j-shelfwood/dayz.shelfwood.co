/** Crash terminal decoder in the guide: each listed site has a fixed screen of two numbers. */
import { byId } from "../dom";
import { at } from "../map/board";
import { map } from "./board";
import { gps, moon } from "./data";
import { show } from "./show";

const read = (id: string) => parseFloat(byId<HTMLInputElement>(id).value.replace(",", "."));

byId<HTMLFormElement>("decode").onsubmit = (e) => {
  e.preventDefault();
  const answer = byId("decr");
  const across = read("fa");
  const down = read("fb");
  if (!Number.isFinite(across) || !Number.isFinite(down)) {
    answer.textContent = "Type both numbers from the screen.";
    return;
  }
  const off = ({ screen }: (typeof moon.sites)[number]) => Math.hypot(screen[0] - across, screen[1] - down);
  const site = moon.sites.reduce((best, s) => (off(s) < off(best) ? s : best));
  answer.innerHTML =
    off(site) < 0.005
      ? `That is <b>${site.n}</b>, ${gps(site.x, site.z)}.`
      : `No site shows exactly that; closest is <b>${site.n}</b> (${site.screen.map((v) => v.toFixed(2)).join(" ")}).`;
  show(["sites"]);
  map.flyTo(at(site.x, site.z), 0, { duration: 0.6 });
};
