/** Extends a three.js material by replacing the named chunks of its shaders, and binds the shared uniforms to it. */
import type { Material } from "three";
import { uniforms } from "./uniforms";

/** GLSL per chunk name. Write {chunk} where the original chunk belongs; leave it out to drop the original. */
type Chunks = Record<string, string>;

const replaceChunks = (shader: string, chunks: Chunks) =>
  Object.entries(chunks).reduce((source, [name, glsl]) => {
    const include = `#include <${name}>`;
    if (!source.includes(include)) throw new Error(`shader has no chunk ${name}`);
    return source.replace(include, () => glsl.replace("{chunk}", () => include));
  }, shader);

export function patch<T extends Material>(material: T, vertex: Chunks, fragment: Chunks): T {
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = replaceChunks(shader.vertexShader, vertex);
    shader.fragmentShader = replaceChunks(shader.fragmentShader, fragment);
  };
  // three.js shares one program between materials with the same key, and by default the key is the source text of
  // onBeforeCompile, which is the same for every material that comes through here
  const key = JSON.stringify([vertex, fragment]);
  material.customProgramCacheKey = () => key;
  return material;
}
