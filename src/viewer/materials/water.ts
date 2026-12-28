/** Water with moving ripples. The stencil keeps overlapping water surfaces from darkening each other. */
import * as THREE from "three";
import { NOISE, WORLD_POSITION } from "./glsl";
import { patch } from "./patch";
import { waterPlane } from "./uniforms";

/** Slopes of three turned layers of moving noise, fading with distance. */
const RIPPLES = `{
  float e = .25;
  vec2 g = vec2(0.);
  for (int i = 0; i < 3; i++) {
    float t = float(i) * 2.1 + .5, f = .45 + .4 * float(i);
    mat2 r = mat2(cos(t), sin(t), -sin(t), cos(t));
    vec2 w = r * vW.xz * f;
    vec3 p = vec3(w.x, uTime * .35 + t * 9., w.y);
    g += vec2(n3(p + vec3(e, 0, 0)) - n3(p - vec3(e, 0, 0)), n3(p + vec3(0, 0, e)) - n3(p - vec3(0, 0, e))) * r;
  }
  normal = normalize(normal + (viewMatrix * vec4(g.x, 0., g.y, 0.)).xyz * .22 * smoothstep(420., 20., distance(vW, cameraPosition)));
}`;
const SKY_AT_GRAZING_ANGLES = `
float fr = pow(1. - abs(dot(normalize(vViewPosition), normal)), 3.);
outgoingLight = mix(outgoingLight, vec3(.2, .31, .34), fr * .6);
diffuseColor.a = mix(diffuseColor.a, min(1., diffuseColor.a + .1), fr);`;

export const water = (opacity: number, roughness = 0.3) =>
  patch(
    new THREE.MeshStandardMaterial({
      color: 0x1d5a63,
      roughness,
      transparent: true,
      opacity,
      depthWrite: false,
      side: THREE.DoubleSide,
      clippingPlanes: [waterPlane],
      stencilWrite: true,
      stencilRef: 1,
      stencilFunc: THREE.NotEqualStencilFunc,
      stencilZPass: THREE.ReplaceStencilOp,
    }),
    {
      common: "{chunk}\nvarying vec3 vW;",
      project_vertex: `{chunk}
${WORLD_POSITION}
vW = (modelMatrix * wp).xyz;`,
    },
    {
      common: `{chunk}
uniform float uCut;
${NOISE}`,
      normal_fragment_maps: `{chunk}
${RIPPLES}`,
      opaque_fragment: `${SKY_AT_GRAZING_ANGLES}
{chunk}`,
    },
  );
