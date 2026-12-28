/** Depth materials for the shadow map. Shadows ignore the roof everywhere, so light reaches the pit. */
import * as THREE from "three";
import { PLANT_SHAPE, WORLD_POSITION, pit } from "./glsl";
import { patch } from "./patch";

export const plantShadow = () =>
  patch(
    new THREE.MeshDepthMaterial(),
    {
      common: `{chunk}
uniform vec3 uEye;
uniform float uClear, uTime;
${pit("(uCut > .5 && instanceMatrix[3].y > uCutY)")}`,
      begin_vertex: `{chunk}
${PLANT_SHAPE}`,
    },
    {},
  );

/** Mostly open surfaces such as fences cast no shadow. */
export const solidShadow = () =>
  patch(
    new THREE.MeshDepthMaterial({ side: THREE.DoubleSide, vertexColors: true }),
    {
      common: `{chunk}
varying float vY, vA;
#ifndef USE_COLOR_ALPHA
attribute vec4 color;
#endif`,
      project_vertex: `{chunk}
${WORLD_POSITION}
vY = (modelMatrix * wp).y;
vA = color.a;`,
    },
    {
      common: `{chunk}
varying float vY, vA;
uniform float uCut, uCutY;`,
      clipping_planes_fragment: "if ((vA < .499 ? vA * 2. : vA < .99 ? vA * 2. - 1. : 1.) < .45 || (uCut > .5 && vY > uCutY)) discard;",
    },
  );
