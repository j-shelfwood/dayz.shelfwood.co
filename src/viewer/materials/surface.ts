/** The material of ground, rock, buildings and plants: colours with procedural grain, opened by the cutaway, tinted under water. */
import * as THREE from "three";
import { NOISE, PLANT_SHAPE, WORLD_POSITION, pit } from "./glsl";
import { patch } from "./patch";

type Surface = {
  /** Paints the inside of a closed mesh as a dark cut face where the cutaway slices it. */
  cap?: boolean;
  /** Strength of the grain. */
  grain?: number;
  plant?: boolean;
  /** Strength of the moss on level faces. */
  moss?: number;
  /** Ground: drops to the floor of the cutaway instead of vanishing, and shows earth on its walls. */
  pit?: boolean;
  /** Reads leaves and see-through panes from the vertex alpha. */
  seeThrough?: boolean;
};

const FACE_NORMAL = "normalize(cross(dFdx(vW), dFdy(vW)))";
const LAYERED = "smoothstep(.35, .65, n3(vec3(vW.x * .05, vW.y * .55, vW.z * .05)))";

/** Drops what the cutaway removes; level faces just under the slice fade out in a dither pattern. */
const CUT = `
if (dug(vW)) discard;
if (uCut > .5 && uCutY - vW.y < .5 && distance(vW.xz, uFocus.xz) < uCutR) {
  vec3 q = ${FACE_NORMAL};
  if (abs(q.y) > .9 && fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) > (uCutY - vW.y) * 2.) discard;
}`;
const PIT_WALL = `if (vPit > .001) diffuseColor.rgb = vec3(.125, .108, .088) * (.8 + .4 * ${LAYERED});`;
/** Bare rock on steep ground. */
const CLIFF = `{
  float st = smoothstep(.74, .5, abs(${FACE_NORMAL}.y)) * (1. - step(.001, vPit));
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.2, .185, .155) * (.7 + .6 * ${LAYERED}), st);
}`;
/** Alpha below a half is cut into leaves, alpha from a half to one is glass or mesh (opacity code of build-scenes.ts). */
const SEE_THROUGH = `
if (diffuseColor.a < .499) {
  float lf = n3(vW * 4.) * .6 + n3(vW * 11.) * .4;
  if (lf > .2 + diffuseColor.a * 1.2 || fd < 1.2 + 2.6 * lf) discard;
  diffuseColor.rgb *= 1.35 - .9 * lf;
  diffuseColor.a = 1.;
} else if (diffuseColor.a < .99) diffuseColor.a = diffuseColor.a * 2. - 1.;`;
const FOLIAGE = `{
  float lf = n3(vW * 3.1) * .6 + n3(vW * 9.) * .4;
  diffuseColor.rgb *= mix(1., .45 + 1.1 * lf, smoothstep(160., 30., fd));
}`;
const mossy = (strength: number) => `{
  vec3 wn = ${FACE_NORMAL};
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.075, .105, .035),
    smoothstep(.55, .9, abs(wn.y)) * smoothstep(.42, .7, n3(vW * .22) + .25 * n3(vW * 1.3)) * ${strength.toFixed(2)});
}`;
const UNDER_WATER =
  "if (vW.y < uSea) diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(.45, .95, 1.), min(1., (uSea - vW.y) / 18.));";
const CUT_FACE = `if (uCut > .5 && !gl_FrontFacing)
  gl_FragColor = vec4(vec3(.085, .08, .072) * (.8 + .4 * n3(vW * 1.2)) * (mod(vW.x + vW.z, 2.4) < .12 ? 1.25 : 1.), 1.);`;

export function surface(options: THREE.MeshStandardMaterialParameters, look: Surface = {}) {
  const { cap = false, grain = 0.35, plant = false, moss = 0, pit: ground = false, seeThrough = false } = look;
  const when = (on: unknown, glsl: string) => (on ? glsl : "");
  return patch(
    new THREE.MeshStandardMaterial({ roughness: 0.93, metalness: 0, ...options }),
    {
      common: `{chunk}
varying vec3 vW;
varying float vPit;
uniform vec3 uEye;
uniform float uClear, uTime;
${pit()}`,
      begin_vertex: `{chunk}
vPit = 0.;
${when(plant, PLANT_SHAPE)}
${when(ground, "if (dug(position)) { transformed.y = uFloor; vPit = 1.; }")}`,
      project_vertex: `{chunk}
${WORLD_POSITION}
vW = (modelMatrix * wp).xyz;`,
    },
    {
      common: `{chunk}
varying float vPit;
${pit()}${NOISE}`,
      clipping_planes_fragment: when(!ground && !plant, CUT),
      normal_fragment_maps: `{chunk}
${when(ground, "if (vPit > .001) normal = normalize(cross(dFdx(vViewPosition), dFdy(vViewPosition)));")}`,
      color_fragment: `{chunk}
${when(ground, PIT_WALL)}
float fd = length(vW - cameraPosition);
float g = n3(vW * .35) * .5 + n3(vW * 1.7) * .3 + n3(vW * 7.) * .2 * smoothstep(90., 20., fd) + .1 * smoothstep(20., 90., fd);
${when(ground, CLIFF)}
diffuseColor.rgb *= 1. + (g - .5) * 2. * ${grain.toFixed(2)};
${when(seeThrough, SEE_THROUGH)}
${when(plant, FOLIAGE)}
${when(moss, mossy(moss))}
${UNDER_WATER}`,
      opaque_fragment: `{chunk}
${when(cap, CUT_FACE)}`,
    },
  );
}
