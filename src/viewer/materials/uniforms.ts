/**
 * What every shader of the scene knows, and the cutaway that opens it up. The cutaway digs a round pit: within uCutR of
 * the focus everything above uCutY goes, and the ground drops to uFloor.
 */
import * as THREE from "three";

/** A height nothing reaches, so a plane there cuts nothing. */
export const NO_CUT = 1e4;

export const uniforms = {
  uCut: { value: 0 },
  uCutY: { value: NO_CUT },
  uCutR: { value: 0 },
  uFloor: { value: 0 },
  uFocus: { value: new THREE.Vector3() },
  /** 1 clears the plants between the camera and the focus. */
  uClear: { value: 0 },
  uEye: { value: new THREE.Vector3() },
  uTime: { value: 0 },
  /** Height of the water surface; what lies under it is tinted by depth. */
  uSea: { value: 0 },
};

/** Clip the route line, and the water, at their own heights. */
export const roofPlane = new THREE.Plane(new THREE.Vector3(0, -1, 0), NO_CUT);
export const waterPlane = new THREE.Plane(new THREE.Vector3(0, -1, 0), NO_CUT);

type Cutaway = { roof: number; water: number; open: boolean; floor: number; clear: boolean; focus: THREE.Vector3 };
export function setCutaway({ roof, water, open, floor, clear, focus }: Cutaway) {
  roofPlane.constant = roof;
  waterPlane.constant = water;
  uniforms.uCut.value = Number(open);
  uniforms.uCutY.value = roof;
  uniforms.uFloor.value = floor;
  uniforms.uClear.value = Number(clear);
  uniforms.uFocus.value.copy(focus);
}
