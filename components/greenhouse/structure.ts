import * as THREE from "three";
import { Layer, type Point } from "./layer";
import { roofProfile, type Layout } from "./layout";
import { contactShadow, mineral, steelFinish } from "./surfaces";

export function buildStructure(m: Layout) {
  const layer = new Layer();
  const { length, width, eave, ridge, radii, span, step, bays, centers } = m;
  const steel = steelFinish(layer, m.steel === "GI Pipe");
  const collar = layer.surface("#859297", 0.42, 0.68);
  const concrete = mineral(layer, "#c6c4bb", 72, 1);
  const shade = contactShadow(layer);
  concrete.name = "M15 footings";
  steel.name = m.steel;
  const front = length / 2;
  const side = width / 2;
  const profile = roofProfile(m);

  // Each line shared by adjacent roof spans gets just one set of columns.
  for (let s = 0; s <= m.spans; s++) {
    const x = s * span - side;
    for (let b = 0; b <= bays; b++) {
      const z = b * step - front;
      layer.box(concrete, [x, -0.16, z], [0.3, 0.6, 0.3]);
      shade([x, 0.008, z], 0.62, 0.62);
      layer.box(collar, [x, 0.15, z], [0.19, 0.02, 0.19]);
      layer.rod(steel, radii.column, [x, 0.15, z], [x, eave, z]);
      layer.rod(collar, radii.column + 0.013, [x, eave - 0.14, z], [x, eave + 0.02, z]);
      layer.rod(collar, radii.column + 0.008, [x, 0.16, z], [x, 0.24, z]);
      if (b === 0 || b === bays) {
        for (const sign of [-1, 1]) {
          layer.rod(steel, 0.012, [x + sign*0.068, 0.16, z], [x + sign*0.068, 0.18, z]);
        }
      }
    }
    layer.rod(steel, radii.rail, [x, eave, -front], [x, eave, front]);
  }

  // Reuse a single bent tube profile. Straight rafters meet at a sharp ridge.
  const arch = m.roof === "Curve" ? layer.own(new THREE.TubeGeometry(
    new THREE.CatmullRomCurve3(profile.map(([x,y]) => new THREE.Vector3(x, y, 0))),
    32, radii.rib, 8, false
  )) : null;
  const middle = (profile.length - 1) / 2;
  const quarter = arch ? profile[middle / 2] : [-span/4, (eave + ridge)/2];
  for (const center of centers) {
    for (let b = 0; b <= bays; b++) {
      const z = b * step - front;
      const peak: Point = [center, ridge, z];
      if (arch) layer.place(arch, steel, [center, 0, z]);
      else {
        for (const sign of [-1, 1]) {
          layer.rod(steel, radii.rib, [center + sign * span/2, eave, z], peak);
        }
      }
      layer.rod(steel, radii.rib, [center - span/2, eave, z], [center + span/2, eave, z]);
      layer.rod(steel, radii.rib, [center, eave, z], peak);
      layer.box(collar, [center, ridge - 0.03, z], [0.12, 0.1, 0.065]);
      layer.box(collar, [center, eave, z], [0.09, 0.085, 0.062]);
    }
    for (const [dx, y] of [quarter, [0, ridge], [-quarter[0], quarter[1]]]) {
      layer.rod(steel, radii.rail, [center + dx, y, -front], [center + dx, y, front]);
    }
    // One pair of diagonal roof braces at each end of each span.
    for (const end of [-1, 1]) {
      for (const sign of [-1, 1]) {
        layer.rod(steel, radii.brace, [center + sign*span/2, eave, end*front],
          [center, ridge - 0.06, end*(front-step)]);
      }
    }
  }
  for (const end of [-1, 1]) {
    for (const sign of [-1, 1]) {
      layer.rod(steel, radii.brace, [sign*side, 0.22, end*front],
        [sign*side, eave - 0.08, end*(front-step)]);
    }
  }

  // Hinged entrance leaves. The opening stays clear for the interior view.
  const height = doorHeight(m);
  const leaf = m.door / 2;
  const r = radii.door;
  layer.rod(steel, r, [m.entry-leaf, height, front], [m.entry+leaf, height, front]);
  for (const sign of [-1, 1]) {
    const x = m.entry + sign*leaf;
    const tip = x + sign * leaf * 0.34;
    const z = front + leaf * 0.94;
    layer.rod(steel, r, [x, 0, front], [x, eave, front]);
    layer.rod(steel, r, [tip, 0.07, z], [tip, height - 0.04, z]);
    for (const y of [0.07, height * 0.44, height - 0.04]) {
      layer.rod(steel, r, [x, y, front], [tip, y, z]);
      layer.rod(collar, r + 0.01, [x, y - 0.04, front], [x, y + 0.04, front]);
    }
  }
  return layer.finish();
}

export function doorHeight(m: Layout) {
  return Math.min(2.35, m.eave - 0.12);
}
