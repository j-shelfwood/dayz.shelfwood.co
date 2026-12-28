/**
 * Building footprints from moon.wrp (tools/build-buildings.ts): fill by model height, black tick towards the front.
 * Pipelines and scaffolding are drawn as lines instead of footprints, so a 3 m pipe still reads at overview zoom:
 * a pipe is a cased stroke along its long axis (supports sit under it and are not drawn), scaffolding a cased outline
 * with an X brace on the square towers.
 */
import * as L from "leaflet";
import { at } from "../../map/board";
import type { Layer } from "../../map/layers";
import { TONE, tone } from "../tones";

type Corner = [x: number, z: number];
type Pipe = { line: [Corner, Corner]; tip: string };
type Scaffold = { corners: Corner[]; tip: string };

const PIPE = /^(pipeline_segment|largepipe_(long|short|knee)|pipe\d|wall_cables)/;
const SUPPORT = /^(pipeline_support|largepipe_support)/;
const SCAFFOLD = /^(support_vertical|ms_supportanchor|ms_primarycatwalk|catwalk_|towerstairs|megaframe|circular_truss)/;
const HEIGHTS = [
  { from: 30, fill: "#ffffff", opacity: 0.7 },
  { from: 15, fill: "#d0d0d0", opacity: 0.5 },
  { from: 8, fill: "#9a9a9a", opacity: 0.4 },
  { from: 0, fill: "#6a6a6a", opacity: 0.3 },
];
const COMPASS = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"];
/** Dark line under a pipe or scaffold. */
const CASING = { color: "#000", opacity: 0.6, interactive: false };
const PIPE_TONE = { mono: "#e6e6e6", hue: "#ffab40" };
const SCAFFOLD_TONE = { mono: "#ffffff", hue: "#80d8ff" };

const middle = (a: Corner, b: Corner): Corner => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
const apart = (a: Corner, b: Corner) => Math.hypot(b[0] - a[0], b[1] - a[1]);
const small = (id: string) => `<br><span style="opacity:.6">${id}</span>`;

/** One footprint, with a tick from its centre to the front when it is tall enough to matter. */
function footprint(corners: Corner[], height: number, name: string, id: string, enterable: boolean): L.Layer[] {
  const { fill, opacity } = HEIGHTS.find((h) => height >= h.from)!;
  const centre = middle(corners[0], corners[2]);
  const front = middle(corners[2], corners[3]);
  const degrees = (Math.atan2(front[0] - centre[0], front[1] - centre[1]) * 180) / Math.PI + 360;
  const facing = COMPASS[Math.round((degrees % 360) / 45) % 8];
  const shape = L.polygon(
    corners.map((c) => at(...c)),
    {
      color: enterable ? "#fff" : "#bdbdbd",
      weight: enterable ? 1.4 : 0.6,
      opacity: enterable ? 1 : 0.7,
      fillColor: fill,
      fillOpacity: opacity,
    },
  ).bindTooltip(`<b>${name}</b>${enterable ? " (enterable)" : ""}<br>${height} m tall, front faces ${facing}${small(id)}`, {
    sticky: true,
  });
  if (height < 8) return [shape];
  return [shape, L.polyline([at(...centre), at(...front)], { color: "#000", weight: 2, opacity: 0.9, interactive: false })];
}

/** Sorts every record of BUILDINGS: a model index, then four corners in decimetres. */
function readBuildings() {
  const { models, f } = window.BUILDINGS;
  const enterable = L.layerGroup();
  const props = L.layerGroup();
  const pipes: Pipe[] = [];
  const scaffolds: Scaffold[] = [];
  const counts = { enterable: 0, props: 0 };
  for (let i = 0; i < f.length; i += 9) {
    const [id, kind, metres, name] = models[f[i]].split("|");
    const height = Number(metres);
    const corners = [1, 3, 5, 7].map((k): Corner => [f[i + k] / 10, f[i + k + 1] / 10]);
    const [a, b, c, d] = corners;
    const tip = `<b>${name}</b><br>${height} m tall${small(id)}`;
    if (kind === "1") {
      counts.enterable++;
      footprint(corners, height, name, id, true).forEach((l) => l.addTo(enterable));
    } else if (SUPPORT.test(id)) continue;
    else if (PIPE.test(id))
      pipes.push({ line: apart(a, b) >= apart(b, c) ? [middle(a, d), middle(b, c)] : [middle(a, b), middle(c, d)], tip });
    else if (SCAFFOLD.test(id)) scaffolds.push({ corners, tip });
    else {
      counts.props++;
      footprint(corners, height, name, id, false).forEach((l) => l.addTo(props));
    }
  }
  return { enterable, props, pipes, scaffolds, counts };
}

function pipeLayer(pipes: Pipe[], color: string) {
  const lines = pipes.map((p) => p.line.map((c) => at(...c)));
  const group = L.layerGroup([L.polyline(lines, { ...CASING, weight: 6, lineCap: "butt" })]);
  pipes.forEach(({ tip }, i) =>
    L.polyline(lines[i], { color, weight: 3, opacity: 0.95, lineCap: "butt" }).bindTooltip(tip, { sticky: true }).addTo(group),
  );
  return group;
}

function scaffoldLayer(scaffolds: Scaffold[], color: string) {
  const group = L.layerGroup();
  for (const { corners, tip } of scaffolds) {
    const ring = corners.map((c) => at(...c));
    const sides = [apart(corners[0], corners[1]), apart(corners[1], corners[2])];
    L.polygon(ring, { ...CASING, weight: 4, fill: false }).addTo(group);
    L.polygon(ring, { color, weight: 1.5, fillColor: "#000", fillOpacity: 0.4 }).bindTooltip(tip, { sticky: true }).addTo(group);
    if (Math.max(...sides) / Math.min(...sides) >= 1.6) continue;
    const brace = [
      [ring[0], ring[2]],
      [ring[1], ring[3]],
    ];
    L.polyline(brace, { color, weight: 1, opacity: 0.9, interactive: false }).addTo(group);
  }
  return group;
}

const box = (fill: string) => `<span class="lg" style="background:${fill};border-color:#fff"></span>`;
const LEGEND = [
  `${box("#ffffffb3")}30 m and taller`,
  `${box("#d0d0d080")}15 to 30 m`,
  `${box("#9a9a9a66")}8 to 15 m`,
  `${box("#6a6a6a4d")}under 8 m`,
  `${box("transparent")}solid outline: enterable`,
  `<span class="lg" style="border:0;height:2px;background:#000;box-shadow:0 0 0 1px #fff6"></span>dark tick: the front`,
];

export function buildingLayers(): Layer[] {
  const { enterable, props, pipes, scaffolds, counts } = readBuildings();
  const surface = { level: "surface", group: "Map" } as const;
  return [
    {
      ...surface,
      key: "buildings",
      name: "Buildings you can enter",
      colour: TONE.hi,
      count: counts.enterable,
      build: () => enterable,
      legend: LEGEND.map((line) => `<div>${line}</div>`).join(""),
    },
    {
      ...surface,
      key: "pipes",
      name: "Pipelines and cables",
      colour: () => tone(PIPE_TONE),
      count: pipes.length,
      build: () => pipeLayer(pipes, tone(PIPE_TONE)),
    },
    {
      ...surface,
      key: "scaf",
      name: "Scaffolding and catwalks",
      colour: () => tone(SCAFFOLD_TONE),
      count: scaffolds.length,
      build: () => scaffoldLayer(scaffolds, tone(SCAFFOLD_TONE)),
    },
    { ...surface, key: "props", name: "Structures and props", colour: TONE.low, count: counts.props, build: () => props },
  ];
}
