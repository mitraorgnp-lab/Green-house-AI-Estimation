import * as THREE from "three";
import { Layer, type Point } from "./layer";

// Seeded texture grain and planting variation keep redraws stable.
export function randomSequence(seed: number) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

function texture(layer: Layer, size: number, sample: (x: number, y: number) => [number, number, number, number]) {
  const pixels = new Uint8ClampedArray(size * size * 4);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) pixels.set(sample(x, y), (y * size + x) * 4);
  }
  const map = layer.own(new THREE.DataTexture(new Uint8Array(pixels.buffer), size, size));
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.generateMipmaps = true;
  map.minFilter = THREE.LinearMipmapLinearFilter;
  map.magFilter = THREE.LinearFilter;
  map.anisotropy = 4;
  map.needsUpdate = true;
  return map;
}

export function mineral(layer: Layer, color: string, contrast: number, tile: number) {
  const rand = randomSequence(915);
  const size = 256;
  // Periodic multiscale noise, seamless at every mip level.
  const field = new Float32Array(size * size);
  for (const grid of [4, 16, 64, 256]) {
    const values = Float32Array.from({length: grid * grid}, () => rand() - 0.5);
    for (let y = 0; y < size; y++) {
      const v = y * grid / size;
      const r = Math.floor(v) * grid, s = (r + grid) % values.length;
      for (let x = 0; x < size; x++) {
        const u = x * grid / size;
        const i = Math.floor(u), j = (i + 1) % grid;
        const a = THREE.MathUtils.lerp(values[r+i], values[r+j], u - i);
        const b = THREE.MathUtils.lerp(values[s+i], values[s+j], u - i);
        field[y * size + x] += THREE.MathUtils.lerp(a, b, v - Math.floor(v)) * (grid === 256 ? 1.6 : 0.65);
      }
    }
  }
  const map = texture(layer, size, (x, y) => {
    const n = field[y * size + x] + (rand() < 0.027 ? 0.9 : 0);
    const c = 182 + n * contrast;
    return [c, c, c, 255];
  });
  map.repeat.set(1 / tile, 1 / tile);
  return layer.own(new THREE.MeshStandardMaterial({
    color, map, bumpMap: map, bumpScale: 0.006, roughness: 0.94,
  }));
}

export function steelFinish(layer: Layer, galvanized: boolean) {
  const rand = randomSequence(812);
  const grain = texture(layer, 64, () => {
    const gray = 180 + rand() * 74;
    return [gray, gray, gray, 255];
  });
  grain.repeat.set(2, 8);
  const steel = layer.surface(galvanized ? "#a9b7bf" : "#414851", galvanized ? 0.38 : 0.56, 0.76);
  steel.roughnessMap = grain;
  // Keep a subpixel edge visible at overview distances. This affects only
  // the rasterized outline, never the member diameters or joint coordinates.
  const buffer = new THREE.Vector2();
  steel.onBeforeRender = renderer => { renderer.getDrawingBufferSize(buffer); };
  steel.onBeforeCompile = shader => {
    shader.uniforms.viewportPixels = { value: buffer };
    shader.vertexShader = "uniform vec2 viewportPixels;\n" + shader.vertexShader.replace(
      "#include <project_vertex>",
      `#include <project_vertex>
       float edge = smoothstep(6., 30., -mvPosition.z);
       gl_Position.xy += normalize(transformedNormal).xy * edge * 0.92 * gl_Position.w / viewportPixels;`
    );
  };
  return steel;
}

export function weave(layer: Layer, thickness: number, laminated = false) {
  return texture(layer, 128, (x, y) => {
    const thread = Math.min(x % 16, y % 16) < thickness;
    // Film reads the green channel as an opacity map, netting uses RGBA.
    return [255, laminated && !thread ? 215 : 255, 255, thread ? 255 : 25];
  });
}

// A soft footprint darkens the intersection with the floor, even on
// small displays where narrow contact shadows are below shadow-map resolution.
export function contactShadow(layer: Layer) {
  const alpha = texture(layer, 64, (x, y) => {
    const distance = Math.max(Math.abs(x-31.5), Math.abs(y-31.5)) / 32;
    return [255, 255, 255, 255 * (1 - THREE.MathUtils.smoothstep(distance, 0.45, 1))];
  });
  const material = layer.own(new THREE.MeshBasicMaterial({
    color: "#392814", map: alpha, opacity: 0.32, transparent: true, depthWrite: false,
  }));
  material.userData.order = -1;
  return (center: Point, width: number, length: number) =>
    layer.place(layer.panel, material, center, [width, length, 1], [-Math.PI/2, 0, 0]);
}
