import { bedTop } from "./beds";
import { Layer } from "./layer";
import type { Layout } from "./layout";

export function buildSensors(m: Layout) {
  const layer = new Layer();
  if (!m.sensors.length) return layer.finish();
  const mast = layer.surface("#8d999d", 0.43, 0.65);
  const caseMaterial = layer.surface("#ecefe7", 0.55);
  const dark = layer.surface("#222e33");
  const led = layer.surface("#459c6a");
  led.emissive.set("#38ac74");
  const total = m.sensors.reduce((n, s) => n + s.qty, 0);
  let device = 0;
  for (const {code, qty} of m.sensors) {
    const housing = layer.surface("#dce3df", 0.49);
    housing.name = code;
    for (let j = 0; j < qty; j++) {
      // Spread devices across both margins so probes don't share a location.
      const sign = device % 2 === 0 ? 1 : -1;
      const z = m.length / 2 - 0.88 - Math.floor(device/2) * (m.length - 1.76) / Math.ceil(total/2);
      const x = sign * (m.width/2 - 0.18);
      const y = Math.min(m.eave - 0.34, code === "LIGHT_LUX" ? 2.15 : 1.53);
      device++;
      if (code === "SOIL_MOISTURE") {
        const bed = m.beds[j % m.beds.length] + m.bedWidth * 0.2;
        layer.rod(mast,0.009,[bed,bedTop,z],[bed,bedTop+0.16,z]);
        layer.box(housing,[bed,bedTop+0.19,z],[0.1,0.07,0.065]);
        layer.box(led,[bed,bedTop+0.19,z+0.034],[0.012,0.012,0.006]);
        continue;
      }
      layer.rod(mast,0.017,[x,0,z],[x,y,z]);
      if (code === "LIGHT_LUX") {
        layer.rod(housing,0.082,[x,y,z],[x,y+0.046,z]);
        layer.rod(dark,0.05,[x,y+0.046,z],[x,y+0.06,z]);
        layer.rod(caseMaterial,0.033,[x,y+0.06,z],[x,y+0.085,z]);
      } else if (code === "CLIMATE_HUB" || code === "Control") {
        layer.box(housing,[x,y,z],[0.24,0.31,0.13]);
        layer.box(dark,[x,y+0.028,z+0.068],[0.18,0.1,0.012]);
        layer.box(led,[x,y-0.08,z+0.069],[0.026,0.014,0.012]);
        layer.rod(dark,0.007,[x+0.08,y+0.15,z],[x+0.08,y+0.28,z]);
      } else if (code === "CO2_SENSOR") {
        layer.box(housing,[x,y,z],[0.145,0.17,0.085]);
        for (let i = 0; i < 4; i++) layer.box(dark,[x,y+i*0.015,z+0.043],[0.085,0.007,0.005]);
      } else {
        layer.rod(housing,0.064,[x,y-0.075,z],[x,y+0.085,z]);
        for (let i = 0; i < 5; i++) {
          const h = y + i * 0.032 - 0.045;
          layer.rod(caseMaterial,0.099,[x,h,z],[x,h+0.014,z]);
        }
        layer.box(led,[x,y-0.06,z+0.064],[0.011,0.012,0.008]);
      }
    }
  }
  return layer.finish();
}
