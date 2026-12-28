/** The two pictures Deer Isle is drawn on: an older satellite, and the buildings and roads of 6.1 over it. */
import { tiles } from "../map/board";

/** Metres along one side of the map. */
export const SIZE = 16384;
export const satellite = () => tiles("/tiles/deerisle/{z}/{x}/{y}.jpg", SIZE);
export const structures = () => tiles("/tiles/deerisle-structures/{z}/{x}/{y}.png", SIZE, { minNativeZoom: -3 });
