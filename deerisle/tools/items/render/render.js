/**
 * Renders every GLB the server lists to a 512x512 transparent PNG: 3/4 view from front-left and above,
 * rendered at 1024 with the camera fitted to the bounding sphere, then cropped to the opaque pixels, hemisphere light plus a key and a rim light.
 * Each PNG is POSTed back to the server; window.renderDone is set when the list is finished.
 */
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";

const SIZE = 512;
const RENDER = 1024;
const MARGIN = 0.06;
const out = Object.assign(document.createElement("canvas"), { width: SIZE, height: SIZE });
const scratch = Object.assign(document.createElement("canvas"), { width: RENDER, height: RENDER });

/** Crops the rendered frame to the opaque pixels, centred in a square with a margin, scaled to SIZE. */
function frame(src) {
  const sx = scratch.getContext("2d", { willReadFrequently: true });
  sx.clearRect(0, 0, RENDER, RENDER);
  sx.drawImage(src, 0, 0);
  const a = sx.getImageData(0, 0, RENDER, RENDER).data;
  let x0 = RENDER,
    y0 = RENDER,
    x1 = -1,
    y1 = -1;
  for (let y = 0; y < RENDER; y++)
    for (let x = 0; x < RENDER; x++) {
      if (a[(y * RENDER + x) * 4 + 3] > 8) {
        if (x < x0) x0 = x;
        if (x > x1) x1 = x;
        if (y < y0) y0 = y;
        if (y > y1) y1 = y;
      }
    }
  if (x1 < 0) throw new Error("empty render");
  const side = Math.max(x1 - x0 + 1, y1 - y0 + 1) / (1 - 2 * MARGIN);
  const cx = (x0 + x1 + 1) / 2,
    cy = (y0 + y1 + 1) / 2;
  const ox = out.getContext("2d");
  ox.clearRect(0, 0, SIZE, SIZE);
  ox.imageSmoothingQuality = "high";
  ox.drawImage(scratch, cx - side / 2, cy - side / 2, side, side, 0, 0, SIZE, SIZE);
  return out;
}

const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1);
renderer.setSize(RENDER, RENDER);
renderer.setClearColor(0x000000, 0);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.5;
document.body.appendChild(renderer.domElement);

const loader = new GLTFLoader();
const items = await (await fetch("/list")).json();
const results = [];
for (const name of items) {
  try {
    const gltf = await loader.loadAsync(`/glb/${name}.glb`);
    const scene = new THREE.Scene();
    scene.add(new THREE.HemisphereLight(0xffffff, 0x404048, 1.6));
    const key = new THREE.DirectionalLight(0xffffff, 2.2);
    const rim = new THREE.DirectionalLight(0xc8d8ff, 1.0);
    scene.add(key, rim);
    const obj = gltf.scene;
    scene.add(obj);
    const box = new THREE.Box3().setFromObject(obj);
    const sphere = box.getBoundingSphere(new THREE.Sphere());
    const dir = new THREE.Vector3(-0.62, 0.45, 0.64).normalize();
    const fov = 30;
    const cam = new THREE.PerspectiveCamera(fov, 1, sphere.radius / 100, sphere.radius * 100);
    const dist = (sphere.radius / Math.sin(THREE.MathUtils.degToRad(fov / 2))) * 1.02;
    cam.position.copy(sphere.center).addScaledVector(dir, dist);
    cam.lookAt(sphere.center);
    key.position.copy(sphere.center).add(new THREE.Vector3(-1, 2, 1.5).multiplyScalar(sphere.radius * 4));
    rim.position.copy(sphere.center).add(new THREE.Vector3(1.5, 1, -2).multiplyScalar(sphere.radius * 4));
    renderer.render(scene, cam);
    const blob = await new Promise((r) => frame(renderer.domElement).toBlob(r, "image/png"));
    const res = await fetch(`/out/${name}`, { method: "POST", body: blob });
    results.push({ name, ok: res.ok });
    gltf.scene.traverse((o) => {
      if (o.isMesh) {
        o.geometry.dispose();
        for (const m of [o.material].flat()) {
          m.map?.dispose();
          m.dispose();
        }
      }
    });
  } catch (e) {
    results.push({ name, ok: false, error: String(e) });
  }
}
await fetch("/done", { method: "POST", body: JSON.stringify(results) });
window.renderDone = true;
