/** Sky dome, sun direction and the haze that hides the render distance. One dome serves every scene. */
import * as THREE from "three";

export const SUN = new THREE.Vector3(-0.5, 0.78, 0.42).normalize();
const HAZE = 0xb9c9c8;
const DEEP = 0x2c6a70;

const VERTEX =
  "varying vec3 d; void main() { d = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }";
const FRAGMENT = `
varying vec3 d;
uniform vec3 zenith, horizon, sun;
uniform float under;
void main() {
  vec3 n = normalize(d);
  float t = pow(clamp(n.y, 0., 1.), .55);
  vec3 low = mix(horizon, vec3(.05, .065, .07), smoothstep(.0, -.12, n.y) * under);
  float g = max(dot(n, sun), 0.);
  gl_FragColor = vec4(mix(low, zenith, t) + vec3(1., .8, .5) * (pow(g, 12.) * .16 + pow(g, 600.) * 4.), 1.);
}`;

class Sky extends THREE.Mesh<THREE.SphereGeometry, THREE.ShaderMaterial> {
  constructor() {
    super(
      new THREE.SphereGeometry(9000, 32, 16),
      new THREE.ShaderMaterial({
        side: THREE.BackSide,
        depthWrite: false,
        fog: false,
        uniforms: {
          zenith: { value: new THREE.Color(0x2f5f86) },
          horizon: { value: new THREE.Color(HAZE) },
          sun: { value: SUN },
          under: { value: 0 },
        },
        vertexShader: VERTEX,
        fragmentShader: FRAGMENT,
      }),
    );
  }

  /** Keeps the dome around the eye and sets the haze: far away in the air, close and green under water. */
  surround(
    eye: THREE.Vector3,
    scene: THREE.Scene,
    renderer: THREE.WebGLRenderer,
    { open, sea, distance }: { open: boolean; sea: number; distance: number },
  ) {
    const deep = eye.y < sea;
    this.visible = !deep;
    this.position.copy(eye);
    // with the ground cut open, what lies below the horizon is dark earth
    this.material.uniforms.under.value = Number(open);
    renderer.setClearColor(DEEP);
    const fog = scene.fog as THREE.Fog;
    fog.color.setHex(deep ? DEEP : HAZE);
    fog.near = deep ? 6 : distance * 0.25;
    fog.far = deep ? 190 : distance;
  }
}
export const sky = new Sky();
