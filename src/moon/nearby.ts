/** What lies near a point: counts per category, the nearest necessities, gate and dark zone. */
import { cardOfZone, fractions, heightAt, moon, nearestGate, position, zoneAt, zoneNumber } from "./data";
import { tone } from "./tones";

const RADIUS = 300;
const NECESSITIES = { oxygen: "Nearest oxygen", water: "Nearest water", hab: "Nearest hab" };
const row = (name: string, value: string | number) => `<tr><td>${name}</td><td>${value}</td></tr>`;

export function nearbyHtml(title: string, x: number, z: number): string {
  const metres = (key: string) => moon.cats[key].pts.map(([px, pz]) => Math.hypot(px - x, pz - z));
  const rows: string[] = [];
  for (const [key, category] of Object.entries(moon.cats)) {
    const count = metres(key).filter((m) => m <= RADIUS).length;
    if (count) rows.push(row(`<span class="sw" style="background:${tone(category)}"></span> ${category.label}`, count));
  }
  for (const [key, name] of Object.entries(NECESSITIES)) rows.push(row(name, `${Math.round(Math.min(...metres(key)))} m`));
  const gate = nearestGate(x, z);
  rows.push(row("Nearest gate", `${gate.name}, ${Math.round(gate.metres)} m`));
  const zone = zoneAt(x, z);
  if (zone) {
    const card = cardOfZone(zone);
    const cards = card ? `: <span style="color:${card.col}">${card.name} cards</span>` : "";
    rows.push(`<tr><td colspan="2"><b>Inside dark zone ${zoneNumber(zone)}</b>${cards}</td></tr>`);
  }
  const height = heightAt(x, z);
  return (
    `<b>${title}</b><br>${position(x, z)}${height === null ? "" : `, alt ${height.toFixed(0)} m`}` +
    `<table class="k talos-table talos-table--dense">${rows.join("")}</table>` +
    `<span class="note">within ${RADIUS} m · terminal fractions ${fractions(x, z)}</span>`
  );
}
