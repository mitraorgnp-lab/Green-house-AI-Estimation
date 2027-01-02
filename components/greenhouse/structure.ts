import * as THREE from "three";
import { Layer, type Point } from "./layer";
import { roofProfile, type Layout } from "./layout";
import { contactShadow, mineral, steelFinish } from "./surfaces";

export function buildStructure(m: Layout) {
  const layer = new Layer();
  const { length, width, eave, ridge, radii, span, step, bays, centers } = m;
  const steel = steelFinish(layer, m.steel === "GI Pipe");
  const collar = layer.surface("#859297", 0.42, 0.68);
  const stockMarker = layer.surface("#a79b79", 0.55, 0.45);
  stockMarker.name = "Indicative stock boundaries — connection design required";
  const concrete = mineral(layer, "#c6c4bb", 72, 1);
  const shade = contactShadow(layer);
  concrete.name = "M15 footings";
  steel.name = m.steel;
  const front = length / 2;
  const side = width / 2;
  const profile = roofProfile(m);

  // Stock cuts are procurement indications, not designed sleeves or supports.
  // Each ring identifies a 6 m (or selected stock length) boundary on the model.
  function rod(role: keyof typeof m.stockLengths, radius: number, a: Point, b: Point) {
    const start = new THREE.Vector3(...a), end = new THREE.Vector3(...b);
    const distance = start.distanceTo(end);
    const stock = m.stockLengths[role];
    const parts = Math.max(1, Math.ceil((distance - 1e-6) / stock));
    for (let i = 0; i < parts; i++) {
      const from = start.clone().lerp(end, i * stock / distance);
      const to = start.clone().lerp(end, Math.min(1, (i + 1) * stock / distance));
      layer.rod(steel, radius, from.toArray() as Point, to.toArray() as Point);
      if (i > 0) {
        const delta = end.clone().sub(start).normalize().multiplyScalar(0.018);
        layer.rod(stockMarker, radius + 0.006, from.clone().sub(delta).toArray() as Point,
          from.clone().add(delta).toArray() as Point);
      }
    }
  }

  // Each line shared by adjacent roof spans gets just one set of columns.
  for (let s = 0; s <= m.spans; s++) {
    const x = s * span - side;
    for (let b = 0; b <= bays; b++) {
      const z = b * step - front;
      layer.box(concrete, [x, -0.16, z], [0.3, 0.6, 0.3]);
      shade([x, 0.008, z], 0.62, 0.62);
      layer.box(collar, [x, 0.15, z], [0.19, 0.02, 0.19]);
      rod("column", radii.column, [x, 0.15, z], [x, eave, z]);
      layer.rod(collar, radii.column + 0.013, [x, eave - 0.14, z], [x, eave + 0.02, z]);
      layer.rod(collar, radii.column + 0.008, [x, 0.16, z], [x, 0.24, z]);
      if (b === 0 || b === bays) {
        for (const sign of [-1, 1]) {
          layer.rod(steel, 0.012, [x + sign*0.068, 0.16, z], [x + sign*0.068, 0.18, z]);
        }
      }
    }
    rod("rail", radii.rail, [x, eave, -front], [x, eave, front]);
  }

  // Reuse a single bent tube profile. Straight rafters meet at a sharp ridge.
  const archPath = m.roof === "Curve"
    ? new THREE.CatmullRomCurve3(profile.map(([x,y]) => new THREE.Vector3(x, y, 0))) : null;
  const archLength = archPath?.getLength() ?? 0;
  const archParts = archPath ? Math.max(1, Math.ceil((archLength - 1e-6) / m.stockLengths.rib)) : 0;
  const arches = Array.from({ length: archParts }, (_, i) => {
    const from = i * m.stockLengths.rib / archLength;
    const to = Math.min(1, (i + 1) * m.stockLengths.rib / archLength);
    const path = new THREE.CatmullRomCurve3(Array.from({ length: 17 }, (_, j) => archPath!.getPointAt(from + (to - from) * j / 16)));
    return layer.own(new THREE.TubeGeometry(path, 24, radii.rib, 8, false));
  });
  const middle = (profile.length - 1) / 2;
  const quarter = archPath ? profile[middle / 2] : [-span/4, (eave + ridge)/2];
  for (const center of centers) {
    for (let b = 0; b <= bays; b++) {
      const z = b * step - front;
      const peak: Point = [center, ridge, z];
      if (archPath) {
        for (const arch of arches) layer.place(arch, steel, [center, 0, z]);
        for (let i = 1; i < archParts; i++) {
          const u = i * m.stockLengths.rib / archLength;
          const point = archPath.getPointAt(u).add(new THREE.Vector3(center, 0, z));
          const tangent = archPath.getTangentAt(u).multiplyScalar(0.018);
          layer.rod(stockMarker, radii.rib + 0.006, point.clone().sub(tangent).toArray() as Point,
            point.clone().add(tangent).toArray() as Point);
        }
      }
      else {
        for (const sign of [-1, 1]) {
          rod("rib", radii.rib, [center + sign * span/2, eave, z], peak);
          // These two web struts are already included in the gable takeoff.
          rod("rib", radii.rib, [center, eave, z], [center + sign * span/4, (eave + ridge)/2, z]);
        }
      }
      rod("chord", radii.chord, [center - span/2, eave, z], [center + span/2, eave, z]);
      rod("rib", radii.rib, [center, eave, z], peak);
      layer.box(collar, [center, ridge - 0.03, z], [0.12, 0.1, 0.065]);
      layer.box(collar, [center, eave, z], [0.09, 0.085, 0.062]);
    }
    for (const [dx, y] of [quarter, [0, ridge], [-quarter[0], quarter[1]]]) {
      rod("rail", radii.rail, [center + dx, y, -front], [center + dx, y, front]);
    }
    // One pair of diagonal roof braces at each end of each span.
    for (const end of [-1, 1]) {
      for (const sign of [-1, 1]) {
        rod("brace", radii.brace, [center + sign*span/2, eave, end*front],
          [center, ridge - 0.06, end*(front-step)]);
      }
    }
  }
  for (const end of [-1, 1]) {
    for (const sign of [-1, 1]) {
      rod("brace", radii.brace, [sign*side, 0.22, end*front],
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
