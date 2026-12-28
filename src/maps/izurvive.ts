/**
 * Shared base of the single-purpose maps on iZurvive's satellite tiles. Game metres map linearly onto the Spherical
 * Mercator plane there, so toMap and toWorld convert between world x, z and Leaflet's coordinates.
 */
import * as L from "leaflet";
import { byId } from "../dom";
import { addReadout, type Position } from "./leaflet";

const { SphericalMercator } = L.Projection;
const { min, max } = SphericalMercator.bounds as unknown as { min: L.Point; max: L.Point };

export function izurvive({ mapSize, tileUrl }: { mapSize: number; tileUrl: string }, options: L.MapOptions = {}) {
  const width = max.x - min.x;
  const height = max.y - min.y;
  const toMap = (x: number, z: number) =>
    SphericalMercator.unproject(L.point(min.x + (x / mapSize) * width, min.y + (z / mapSize) * height));
  const toWorld = (latlng: L.LatLng): Position => {
    const p = SphericalMercator.project(latlng);
    return [((p.x - min.x) / width) * mapSize, ((p.y - min.y) / height) * mapSize];
  };
  const bounds = L.latLngBounds(toMap(0, 0), toMap(mapSize, mapSize));
  const map = L.map("map", { minZoom: 2, maxZoom: 9, maxBounds: bounds.pad(0.2), zoomSnap: 0.5, ...options });
  L.tileLayer(tileUrl, { maxZoom: 9, maxNativeZoom: 7, minZoom: 1, noWrap: true, attribution: "tiles: iZurvive DeerIsle-Sat 4.9.0" }).addTo(
    map,
  );
  addReadout(map, "xz", (latlng) => toWorld(latlng).map(Math.round).join(", "));
  /** A circle in game metres. L.circle counts in real-world metres, which are wrong on this projection. */
  const circle = (x: number, z: number, radius: number, corners: number) =>
    Array.from({ length: corners }, (_, i) => {
      const turn = (2 * Math.PI * i) / corners;
      return toMap(x + radius * Math.cos(turn), z + radius * Math.sin(turn));
    });
  /** A square cell of a grid with its origin in the south-west corner. */
  const cell = (column: number, row: number, metres: number) =>
    L.latLngBounds(toMap(column * metres, row * metres), toMap((column + 1) * metres, (row + 1) * metres));
  return { map, toMap, toWorld, bounds, circle, cell };
}

/** Puts Leaflet's layer list in the panel beside the map instead of on top of it. */
export function layerList(map: L.Map, overlays: Record<string, L.Layer>) {
  byId("layers").append(L.control.layers(undefined, overlays, { collapsed: false }).addTo(map).getContainer()!);
}
