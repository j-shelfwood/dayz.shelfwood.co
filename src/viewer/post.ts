/** The final image: the scene in HDR, ambient occlusion rebuilt from depth, an edge-aware blur, then tone mapping. */
import * as THREE from "three";
import type { Quality } from "./quality";

const FULL_SCREEN = "varying vec2 v; void main() { v = uv; gl_Position = vec4(position.xy, 0., 1.); }";
/** P(): position in front of the camera, from the depth texture. */
const POSITION = `
uniform sampler2D tD;
uniform mat4 iP;
vec3 P(vec2 u) { vec4 c = iP * vec4(vec3(u, texture2D(tD, u).x) * 2. - 1., 1.); return c.xyz / c.w; }`;

const OCCLUSION = `
varying vec2 v;
uniform mat4 pP;
uniform vec2 px;
uniform float rad;
${POSITION}
void main() {
  vec3 p = P(v);
  if (-p.z > 900.) { gl_FragColor = vec4(1.); return; }
  vec3 r = P(v + vec2(px.x, 0.)) - p, l = p - P(v - vec2(px.x, 0.)), u = P(v + vec2(0., px.y)) - p, d = p - P(v - vec2(0., px.y));
  vec3 n = normalize(cross(abs(r.z) < abs(l.z) ? r : l, abs(u.z) < abs(d.z) ? u : d));
  float a = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) * 6.2831;
  float o = 0., R = rad * (1. + max(0., -p.z - 20.) * .02);
  for (int i = 0; i < TAPS; i++) {
    float f = (float(i) + .5) / float(TAPS), t = a + float(i) * 2.39996;
    vec2 s = v + vec2(cos(t), sin(t)) * sqrt(f) * R * vec2(pP[0][0], pP[1][1]) * .5 / -p.z;
    vec3 q = P(s) - p;
    float L = length(q);
    o += max(0., dot(n, q) / (L + 1e-4) - .08) * smoothstep(R * 1.6, R * .3, L);
  }
  gl_FragColor = vec4(clamp(1. - o * 2.1 / float(TAPS), 0., 1.));
}`;

const OUTPUT = `
varying vec2 v;
uniform sampler2D tC, tA;
uniform vec2 px;
uniform float on, ex;
${POSITION}
vec3 aces(vec3 x) { return clamp(x * (2.51 * x + .03) / (x * (2.43 * x + .59) + .14), 0., 1.); }
void main() {
  vec3 c = texture2D(tC, v).rgb;
  if (on > .5) {
    float z = P(v).z, s = 0., w = 0.;
    for (int i = -2; i <= 2; i++) for (int j = -2; j <= 2; j++) {
      vec2 u = v + vec2(i, j) * px;
      float k = exp(-abs(P(u).z - z) * 8. / max(1., -z * .1));
      s += texture2D(tA, u).r * k;
      w += k;
    }
    c *= mix(1., s / w, .9);
  }
  c = aces(c * ex);
  c = pow(c, vec3(1. / 2.2));
  vec2 q = v - .5;
  c *= 1. - dot(q, q) * .35;
  c += (fract(sin(dot(gl_FragCoord.xy, vec2(12.98, 78.23))) * 43758.5) - .5) / 255.;
  gl_FragColor = vec4(c, 1.);
}`;

type Frame = {
  exposure: number;
  /** Metres within which surfaces darken each other. */
  radius: number;
};

const pass = (fragmentShader: string, uniforms: Record<string, unknown>, defines = {}) =>
  new THREE.ShaderMaterial({
    vertexShader: FULL_SCREEN,
    fragmentShader,
    uniforms: Object.fromEntries(
      Object.entries({ tD: null, iP: new THREE.Matrix4(), px: new THREE.Vector2(), ...uniforms }).map(([name, value]) => [name, { value }]),
    ),
    defines,
    depthTest: false,
    depthWrite: false,
  });

export class Post {
  private readonly screen = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  private readonly quad = new THREE.Mesh<THREE.PlaneGeometry, THREE.Material>(new THREE.PlaneGeometry(2, 2));
  private readonly stage = new THREE.Scene().add(this.quad);
  private readonly occlusion = pass(OCCLUSION, { pP: new THREE.Matrix4(), rad: 1.2 }, { TAPS: 14 });
  private readonly output = pass(OUTPUT, { tC: null, tA: null, on: 1, ex: 1 });
  private readonly picture: THREE.WebGLRenderTarget;
  private readonly shade = new THREE.WebGLRenderTarget(1, 1);
  private shaded = true;

  constructor(private readonly renderer: THREE.WebGLRenderer) {
    this.quad.frustumCulled = false;
    const depthTexture = new THREE.DepthTexture(1, 1, THREE.UnsignedInt248Type);
    depthTexture.format = THREE.DepthStencilFormat;
    this.picture = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, stencilBuffer: true, depthTexture });
  }

  resize({ samples, occlusion }: Quality) {
    const { x, y } = this.renderer.getDrawingBufferSize(new THREE.Vector2());
    this.picture.samples = samples;
    // setSize only frees the old buffers when the size changes, and the number of samples may be all that did
    this.picture.dispose();
    this.picture.setSize(x, y);
    this.shade.setSize(x, y);
    for (const { uniforms } of [this.occlusion, this.output]) uniforms.px.value.set(1 / x, 1 / y);
    this.shaded = occlusion > 0;
    this.occlusion.defines.TAPS = Math.max(1, occlusion);
    this.occlusion.needsUpdate = true;
  }

  private draw(material: THREE.ShaderMaterial, target: THREE.WebGLRenderTarget | null) {
    this.quad.material = material;
    this.renderer.setRenderTarget(target);
    this.renderer.render(this.stage, this.screen);
  }

  render(scene: THREE.Scene, camera: THREE.PerspectiveCamera, { exposure, radius }: Frame) {
    this.renderer.setRenderTarget(this.picture);
    this.renderer.render(scene, camera);
    for (const { uniforms } of [this.occlusion, this.output]) {
      uniforms.tD.value = this.picture.depthTexture;
      uniforms.iP.value.copy(camera.projectionMatrixInverse);
    }
    this.occlusion.uniforms.pP.value.copy(camera.projectionMatrix);
    this.occlusion.uniforms.rad.value = radius;
    if (this.shaded) this.draw(this.occlusion, this.shade);
    const { uniforms } = this.output;
    uniforms.tC.value = this.picture.texture;
    uniforms.tA.value = this.shade.texture;
    uniforms.on.value = Number(this.shaded);
    uniforms.ex.value = exposure;
    this.draw(this.output, null);
  }
}
