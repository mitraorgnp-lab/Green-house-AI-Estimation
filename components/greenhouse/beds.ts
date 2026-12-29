import * as THREE from "three";
import { Layer, extrudeStrip } from "./layer";
import type { Layout } from "./layout";
import { contactShadow, mineral } from "./surfaces";

export const bedTop = 0.27;

export function buildBeds(m: Layout) {
  const layer = new Layer();
  const floor = mineral(layer, "#c1aa87", 47, 2.6);
  floor.userData.castShadow = false;
  const pad = layer.own(new THREE.PlaneGeometry(m.width + 0.4, m.length + 0.4));
  floor.map!.repeat.set(m.width/2.6, m.length/2.6);
  layer.place(pad, floor, [0, 0, 0], [1, 1, 1], [-Math.PI/2, 0, 0]);

  const earth = mineral(layer, "#704329", 118, 0.9);
  earth.name = "Raised beds";
  const w = m.bedWidth / 2;
  const profile = [
    [-w, 0], [-w*0.97, 0.075], [-w*0.87, 0.21], [-w*0.8, 0.248],
    [-w*0.68, bedTop], [w*0.68, bedTop], [w*0.8, 0.248],
    [w*0.87, 0.21], [w*0.97, 0.075], [w, 0],
  ];
  const mound = layer.own(extrudeStrip(profile, m.bedLength));
  const end = layer.own(new THREE.ShapeGeometry(new THREE.Shape(
    profile.map(([x,y]) => new THREE.Vector2(x,y))
  )));
  const shade = contactShadow(layer);
  for (const x of m.beds) {
    layer.place(mound, earth, [x, 0, 0]);
    layer.place(end, earth, [x, 0, m.bedLength/2]);
    layer.place(end, earth, [x, 0, -m.bedLength/2], [1,1,1], [0, Math.PI, 0]);
    shade([x, 0.004, 0], m.bedWidth + 0.48, m.bedLength + 0.4);
    shade([x, bedTop + 0.003, 0], m.bedWidth * 0.67, m.bedLength);
  }
  return layer.finish();
}
