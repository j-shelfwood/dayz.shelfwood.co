/** GLSL shared by the materials of the scene. */

/** World position of the vertex, instanced or not, as wp. */
export const WORLD_POSITION = `
vec4 wp = vec4(transformed, 1.);
#ifdef USE_INSTANCING
wp = instanceMatrix * wp;
#endif`;

/** dug(): whether a point falls in the cutaway. ROOF: whether a whole plant does; the default leaves plants beyond the pit. */
export const pit = (roof = "dug(vec3(c.x, instanceMatrix[3].y, c.y))") => `
#define ROOF ${roof}
uniform vec3 uFocus;
uniform float uCut, uCutY, uCutR, uFloor;
bool dug(vec3 w) { return uCut > .5 && w.y > uCutY && distance(w.xz, uFocus.xz) < uCutR; }
`;

/** n3(): smooth value noise in world space. */
export const NOISE = `
varying vec3 vW;
uniform float uTime, uSea;
float h3(vec3 p) { p = fract(p * .3183099 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float n3(vec3 x) {
  vec3 i = floor(x), f = fract(x);
  f = f * f * (3. - 2. * f);
  return mix(
    mix(mix(h3(i), h3(i + vec3(1, 0, 0)), f.x), mix(h3(i + vec3(0, 1, 0)), h3(i + vec3(1, 1, 0)), f.x), f.y),
    mix(mix(h3(i + vec3(0, 0, 1)), h3(i + vec3(1, 0, 1)), f.x), mix(h3(i + vec3(0, 1, 1)), h3(i + vec3(1, 1, 1)), f.x), f.y),
    f.z);
}
`;

/** Plants shrink away between the camera and the runner so they never hide the route, and sway a little in the wind. */
export const PLANT_SHAPE = `
#ifdef USE_INSTANCING
{
  vec2 c = instanceMatrix[3].xz;
  vec2 ab = uEye.xz - uFocus.xz;
  float h = clamp(dot(c - uFocus.xz, ab) / max(1., dot(ab, ab)), 0., 1.);
  float s = mix(1., smoothstep(13., 26., distance(c, uFocus.xz + ab * h)), uClear);
  if (ROOF) s = 0.;
  transformed *= s;
  transformed.x += sin(uTime * 1.3 + c.x * .3 + transformed.y) * .012 * transformed.y;
}
#endif`;
