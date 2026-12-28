/** The Deer Isle map: one level, the satellite. */
import { byId } from "../dom";
import { createBoard, extent } from "../map/board";
import { MapLayers } from "../map/layers";
import { SIZE, satellite } from "./ground";

export const map = createBoard(byId("map"));
export const layers = new MapLayers(
  map,
  {
    surface: {
      layer: satellite(),
      minZoom: -6,
      limit: extent(SIZE).pad(0.15),
      open: () => map.fitBounds(extent(SIZE), { animate: false }),
    },
  },
  "deerisle.layers.v1",
);
