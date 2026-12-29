import type { Layout } from "./layout";
import { Layer } from "./layer";
import { bedTop } from "./beds";

export function buildIrrigation(m: Layout) {
  const layer = new Layer();
  if (!m.lines) return layer.finish();
  const pipe = layer.surface("#202629", 0.47);
  const poly = layer.surface("#384049", 0.59);
  const handle = layer.surface("#ae3318", 0.43);
  const fitting = layer.surface("#24678d", 0.54);
  const tip = layer.surface("#14181b", 0.4);
  pipe.name = "Drip laterals";
  const z = m.bedLength / 2;
  const header = z + 0.23;
  const supply = -m.width / 2 - 0.26;
  const y = bedTop + 0.008;
  // Supply header, filter and stepped connectors.
  layer.rod(poly, 0.032, [supply, 0.052, header], [m.width/2 - 0.08, 0.052, header]);
  layer.rod(poly, 0.032, [supply, 0.052, header], [supply, 0.052, header+1.27]);
  layer.rod(fitting, 0.049, [supply, 0.052, header+0.14], [supply, 0.052, header+0.37]);
  layer.rod(poly, 0.086, [supply, 0.052, header+0.31], [supply, 0.32, header+0.47]);
  layer.rod(tip, 0.095, [supply, 0.32, header+0.47], [supply, 0.36, header+0.49]);
  for (const center of m.beds) {
    for (let j = 0; j < m.lines; j++) {
      const x = center + (j - (m.lines-1)/2) * m.bedWidth * 0.56 / Math.max(1,m.lines-1);
      layer.rod(pipe, 0.008, [x,y,-z], [x,y,header]);
      layer.rod(poly, 0.013, [x,0.052,header], [x,y,header]);
      layer.rod(fitting, 0.02, [x,y,header-0.04], [x,y,header+0.013]);
      layer.rod(tip, 0.013, [x,y,-z], [x,y,-z+0.055]);
      layer.rod(tip, 0.016, [x,y,z+0.05], [x,y,z+0.15]);
      layer.box(handle, [x,y+0.024,z+0.1], [0.025,0.026,0.072]);
    }
  }
  return layer.finish();
}

export function buildEquipment(m: Layout) {
  const layer = new Layer();
  if (!m.motor && !m.dosing) return layer.finish();
  const x = -m.width/2 - 0.26;
  const z = m.length/2 + 0.79;
  const concrete = layer.surface("#9a988c");
  const clamp = layer.surface("#a5a7aa", 0.37, 0.65);
  const black = layer.surface("#22272c", 0.42);
  if (m.motor) {
    const motor = layer.surface("#226391", 0.46, 0.33);
    motor.name = "Water motor";
    layer.box(concrete, [x,0.06,z], [0.58,0.12,0.7]);
    layer.box(black, [x,0.15,z], [0.24,0.06,0.33]);
    layer.rod(motor, 0.12, [x,0.285,z-0.06], [x,0.285,z+0.25]);
    layer.rod(black, 0.12, [x,0.285,z+0.25], [x,0.285,z+0.28]);
    for (let i = 0; i < 8; i++) {
      const f = z - 0.035 + i * 0.033;
      layer.rod(motor, 0.13, [x,0.285,f], [x,0.285,f+0.011]);
    }
    layer.box(black, [x,0.43,z+0.07], [0.13,0.06,0.16]);
    layer.rod(motor, 0.15, [x,0.285,z-0.22], [x,0.285,z-0.06]);
    layer.rod(clamp, 0.049, [x,0.285,z-0.29], [x,0.285,z-0.22]);
    if (m.lines) layer.rod(black, 0.032, [x,0.052,z-0.29], [x,0.285,z-0.29]);
  }
  if (m.dosing) {
    const tank = layer.surface("#236598", 0.53);
    tank.name = "Nutrient dosing";
    const tx = x - 0.66;
    layer.rod(tank, 0.28, [tx,0,z], [tx,0.82,z]);
    for (const h of [0.04,0.27,0.56,0.77]) layer.rod(tank,0.294,[tx,h,z],[tx,h+0.026,z]);
    layer.rod(black,0.27,[tx,0.82,z],[tx,0.87,z]);
    layer.rod(clamp,0.06,[tx,0.87,z],[tx,0.94,z]);
    layer.box(black,[tx,1,z],[0.18,0.13,0.16]);
    if (m.lines) {
      layer.rod(black,0.012,[tx,0.9,z],[x,0.18,z-0.49]);
      layer.rod(black,0.012,[x,0.18,z-0.49],[x,0.052,z-0.49]);
    }
  }
  return layer.finish();
}
