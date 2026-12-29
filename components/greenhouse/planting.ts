import * as THREE from "three";
import type { Layout } from "./layout";
import { Layer, type Point } from "./layer";
import { bedTop } from "./beds";
import { randomSequence } from "./surfaces";

// One reusable tomato canopy. Each leaf has a raised midrib and folded,
// tapering sides. The lower branches are broader and darker.
function canopy(detailed: boolean, seed: number) {
  const random = randomSequence(seed);
  const points: number[] = [], indices: number[] = [], colors: number[] = [];
  const p = new THREE.Vector3();
  function vertex(x: number, y: number, z: number, color: THREE.Color) {
    points.push(x,y,z);
    colors.push(color.r, color.g, color.b);
  }
  const branches = detailed ? 11 : 7;
  for (let i = 0; i < branches; i++) {
    const h = i / branches;
    const a = i * 2.4 + random() * 0.6;
    const direction = new THREE.Vector3(Math.cos(a), 0, Math.sin(a));
    const length = (0.39 - 0.16 * h) * (0.8 + 0.25 * random());
    const y = 0.22 + h * 1.04;
    const green = new THREE.Color().setHSL(0.235 + random()*0.055, 0.52 + random()*0.22, 0.18 + h*0.16 + random()*0.055, THREE.SRGBColorSpace);
    if (detailed) {
      const start = points.length / 3;
      const mid = new THREE.Color("#7d963e");
      for (const k of [0, 1]) {
        for (const side of [-1,1]) {
          vertex(direction.x*k*length + side*0.005*direction.z, y+k*0.09,
            direction.z*k*length - side*0.005*direction.x, mid);
        }
      }
      indices.push(start,start+1,start+2,start+1,start+3,start+2);
    }
    for (let leaf = 0; leaf < (detailed ? 7 : 1); leaf++) {
      const t = detailed ? 0.26 + Math.floor(leaf/2) * 0.24 : 0;
      const angle = a + (leaf === 6 || !detailed ? 0 : (leaf%2 ? 1 : -1)*(1.2 - t*0.42));
      const l = detailed ? 0.12 + 0.06 * random() : length + 0.09;
      const w = detailed ? l * 0.34 : 0.15;
      const start = points.length / 3;
      const n = detailed ? 5 : 2;
      const shade = green.clone().multiplyScalar(0.66 + random()*0.55);
      for (let j = 0; j <= n; j++) {
        const u = j / n;
        const radius = w * Math.sin(Math.PI*u) * (j%2 ? 1 : 0.8);
        p.copy(direction).multiplyScalar(t*length);
        p.x += Math.cos(angle)*l*u;
        p.z += Math.sin(angle)*l*u;
        p.y = y + t*0.09 + Math.sin(Math.PI*u)*0.04 - u*u*(0.05 + 0.08*(1-h));
        for (const side of [-1,0,1]) {
          vertex(p.x + side*radius*Math.sin(angle), p.y - Math.abs(side)*radius*0.35,
            p.z - side*radius*Math.cos(angle), side === 0 ? green : shade);
        }
        if (j > 0) {
          const v = start + (j-1)*3;
          // The three vertices at either tip coincide.
          if (j > 1) indices.push(v,v+1,v+3, v+1,v+2,v+4);
          if (j < n) indices.push(v+3,v+1,v+4, v+4,v+2,v+5);
        }
      }
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(points, 3));
  geo.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

export function buildPlanting(m: Layout, time: THREE.IUniform<number>) {
  const layer = new Layer();
  const leaf = layer.own(new THREE.MeshStandardMaterial({
    vertexColors: true, side: THREE.DoubleSide, roughness: 0.88,
  }));
  leaf.name = "Tomato foliage";
  // GPU displacement keeps the stem fixed and avoids updating thousands of
  // instance matrices on the CPU every frame.
  leaf.onBeforeCompile = shader => {
    shader.uniforms.breezeTime = time;
    shader.vertexShader = "uniform float breezeTime;\n" + shader.vertexShader.replace(
      "#include <begin_vertex>",
      `#include <begin_vertex>
       float phase = dot(instanceMatrix[3].xz, vec2(0.7, 1.35));
       float wave = sin(1.6 * breezeTime + phase) + 0.31 * sin(2.7 * breezeTime - phase);
       transformed.x += 0.013 * wave * position.y * position.y;`
    );
  };
  const foliage = [layer.own(canopy(true, 12)), layer.own(canopy(true, 32))];
  const distant = layer.own(canopy(false, 44));
  const bamboo = layer.surface("#ac895d");
  const stalk = layer.surface("#769341");
  const fruit = layer.surface("#ffffff", 0.46);
  const tomato = layer.own(new THREE.SphereGeometry(1, 8, 6));
  const colors = ["#c83719", "#e05621", "#b12c11", "#a5a732"].map(c => new THREE.Color(c));
  const count = Math.max(2, Math.floor(m.bedLength / 0.86));
  const wide = Math.min(1, m.bedWidth / 0.88);
  const rand = randomSequence(2703);
  for (const x of m.beds) {
    for (let i = 0; i < count; i++) {
      const z = m.bedLength / 2 - (i + 0.5) * m.bedLength / count;
      const near = count * m.beds.length <= 150 || (i < 21 && Math.abs(x - m.aisle) < 3.4);
      const height = 0.76 + rand()*0.34;
      const base: Point = [x, bedTop, z];
      const shape = near ? foliage[i % 2] : distant;
      layer.place(shape, leaf, base, [wide, height, wide], [0,rand()*Math.PI*2,0]);
      layer.rod(bamboo, 0.012, [x-0.032,bedTop,z], [x-0.04,bedTop+1.43,z]);
      if (!near) continue;
      layer.rod(stalk, 0.009, base, [x,bedTop + height*1.17,z]);
      for (const side of [-1,1]) {
        const y = bedTop + height*(0.35 + rand()*0.45);
        layer.rod(stalk, 0.004, [x,y,z], [x+side*0.1*wide,y-0.035,z]);
        for (let j = 0; j < 3; j++) {
          const r = 0.032 + rand()*0.012;
          layer.place(tomato, fruit, [x + side*(0.09 + j*0.023)*wide, y-0.055-j*0.042,
            z + (j%2 === 0 ? 0.033 : -0.034)], [r,r*0.91,r], undefined, colors[Math.floor(rand()*colors.length)]);
        }
      }
    }
  }
  return layer.finish();
}
