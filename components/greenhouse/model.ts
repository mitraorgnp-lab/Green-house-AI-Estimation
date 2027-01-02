import type * as THREE from "three";
import type { Layer } from "./layer";
import type { Layout } from "./layout";
import { buildFootprint, buildGrowLights } from "./lighting";
import { buildStructure } from "./structure";
import { buildFilm, buildNet } from "./cover";
import { buildBeds } from "./beds";
import { buildPlanting } from "./planting";
import { buildEquipment, buildIrrigation } from "./irrigation";
import { buildSensors } from "./sensors";

// Keys contain rendering inputs only. Typing customer details, changing VAT
// or editing a price must leave the scene (and the current orbit) untouched.
export function createModel(scene: THREE.Scene) {
  const layers = new Map<string, { key: string; layer: Layer }>();
  const time = { value: 0 };
  const dusk = { value: 0 };

  function sync(m: Layout) {
    let changed = false;
    const set = (name: string, inputs: unknown[], build: (layout: Layout) => Layer) => {
      const key = JSON.stringify(inputs);
      const prev = layers.get(name);
      if (prev?.key === key) return;
      const layer = build(m);
      layer.group.name = name;
      prev?.layer.dispose();
      layers.set(name, { key, layer });
      scene.add(layer.group);
      changed = true;
    };
    const footprint = [m.width,m.length];
    const shell = [...footprint,m.spans,m.eave,m.ridge,m.roof];
    const beds = [...footprint,m.beds,m.bedLength,m.bedWidth];
    set("Footprint", footprint, buildFootprint);
    set("Structure", [...shell,m.bays,m.steel,m.radii,m.stockLengths], buildStructure);
    set("Roof", [...shell,m.bays,m.film,m.filmName,m.spec,m.radii.rib,m.radii.rail], buildFilm);
    set("Net", [...shell,m.mesh,m.meshType,m.meshHeight], buildNet);
    set("Beds", beds, buildBeds);
    set("Crops", beds, l => buildPlanting(l,time));
    set("Drip", [...beds,m.lines], buildIrrigation);
    set("Equipment", [...footprint,m.motor,m.dosing,!!m.lines], buildEquipment);
    set("Sensors", [...beds,m.eave,m.sensors], buildSensors);
    set("Lights", shell, l => buildGrowLights(l,dusk));
    return changed;
  }

  function animate(seconds: number, light: number) {
    time.value = seconds;
    dusk.value = light;
    const lamps = layers.get("Lights");
    if (lamps) lamps.layer.group.visible = light > 0;
  }

  function dispose() {
    layers.forEach(({layer}) => layer.dispose());
    layers.clear();
  }

  return { sync, animate, dispose };
}
