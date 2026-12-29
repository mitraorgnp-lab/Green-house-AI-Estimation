import * as THREE from "three";
import { Layer } from "./layer";
import type { Layout } from "./layout";
import { contactShadow, mineral } from "./surfaces";

// Broad bands of sky and earth give curved metal a legible silhouette.
// Only used for reflections, never drawn as a background.
function sky(layer: Layer) {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext("2d")!;
  const light = ctx.createLinearGradient(0, 0, 0, canvas.height);
  for (const [height, color] of [
    [0,"#c0dcfa"], [0.41,"#f3f7ff"], [0.49,"#faf6e9"], [0.52,"#413e3c"],
    [0.64,"#9d9480"], [1,"#d3c5b0"],
  ] as const) light.addColorStop(height, color);
  ctx.fillStyle = light;
  ctx.fillRect(0, 0, 512, 256);
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(52, 45, 158, 26);
  ctx.fillRect(294, 65, 78, 35);
  const map = layer.own(new THREE.CanvasTexture(canvas));
  map.mapping = THREE.EquirectangularReflectionMapping;
  map.colorSpace = THREE.SRGBColorSpace;
  return map;
}

export function createLighting(scene: THREE.Scene, mobile: boolean) {
  const layer = new Layer();
  scene.environment = sky(layer);
  const ground = mineral(layer, "#ded6c1", 23, 5);
  ground.userData.castShadow = false;
  ground.map!.repeat.set(200,200);
  layer.place(layer.panel, ground, [0,-0.027,0], [1000,1000,1], [-Math.PI/2,0,0]);
  scene.add(layer.finish().group);
  const hemisphere = new THREE.HemisphereLight(0xf5faff, 0xe1cbb2);
  const sun = new THREE.DirectionalLight();
  sun.castShadow = true;
  const resolution = mobile ? 1024 : 2048;
  sun.shadow.mapSize.set(resolution,resolution);
  sun.shadow.radius = 3;
  sun.shadow.bias = -0.00018;
  sun.shadow.normalBias = 0.015;
  sun.shadow.autoUpdate = false;
  const fill = new THREE.DirectionalLight(0xc6e1ff);
  fill.position.set(-3,4,-6);
  scene.add(hemisphere,sun,fill);
  const day = new THREE.Color("#eff2ed");
  const evening = new THREE.Color("#263951");
  const sunlight = new THREE.Color("#fff1d6");
  const sunset = new THREE.Color("#f9ad82");
  const background = new THREE.Color();
  scene.background = background;
  const haze = new THREE.Fog(day, 40, 90);
  scene.fog = haze;
  const lamps = [-1,1].map(() => {
    const lamp = new THREE.PointLight(0xffcf89, 0, 16, 1.8);
    scene.add(lamp);
    return lamp;
  });

  function fit(m: Layout) {
    const bound = Math.hypot(m.width, m.ridge, m.length) / 2 + 2;
    sun.position.set(-0.6,1,0.55).normalize().multiplyScalar(bound*2.4);
    Object.assign(sun.shadow.camera, {
      near: 0.1, far: bound*4, left: -bound, right: bound, top: bound, bottom: -bound,
    });
    sun.shadow.camera.updateProjectionMatrix();
    sun.shadow.needsUpdate = true;
    lamps.forEach((light, i) => {
      light.position.set(m.entry, m.eave + 0.1, (i ? 1 : -1) * m.length*0.24);
      light.distance = Math.max(10, m.length*0.5);
    });
  }

  function illuminate(t: number, distance: number, size: number) {
    background.copy(day).lerp(evening, t);
    haze.color.copy(background);
    haze.near = distance + size * 0.55;
    haze.far = haze.near + Math.max(10, size * 0.85);
    sun.color.copy(sunlight).lerp(sunset, t);
    sun.intensity = 2.25 - t*2.03;
    hemisphere.intensity = 1.14 - t*0.9;
    fill.intensity = 0.58 - 0.26*t;
    scene.environmentIntensity = 0.66 - t*0.56;
    lamps.forEach(light => { light.intensity = 16*t; });
  }

  return { fit, illuminate, dispose() {
    sun.shadow.dispose();
    scene.environment = null;
    layer.dispose();
  }};
}

export function buildFootprint(m: Layout) {
  const layer = new Layer();
  const shade = contactShadow(layer);
  shade([0,-0.017,0], m.width+2.6, m.length+2.6);
  shade([0,-0.014,0], m.width+1.3, m.length+1.3);
  return layer.finish();
}

export function buildGrowLights(m: Layout, intensity: THREE.IUniform<number>) {
  const layer = new Layer();
  const bars = layer.own(new THREE.MeshBasicMaterial({
    color: 0xffdeb1, transparent: true, depthWrite: false, toneMapped: false,
  }));
  bars.userData.order = 1;
  const count = Math.max(2, Math.round(m.length / 4.5));
  for (const x of m.centers) {
    for (let j = 0; j < count; j++) {
      const z = ((j + 0.5)/count - 0.5)*m.length;
      layer.box(bars, [x,m.ridge - 0.23,z], [0.12,0.04,1.35]);
    }
  }
  bars.onBeforeRender = () => { bars.opacity = intensity.value; };
  return layer.finish();
}
