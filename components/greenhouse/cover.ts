import * as THREE from "three";
import { Layer, extrudeStrip } from "./layer";
import { roofProfile, type Layout } from "./layout";
import { doorHeight } from "./structure";
import { weave } from "./surfaces";

export function buildFilm(m: Layout) {
  const layer = new Layer();
  const seal = m.film === "Seal Polymer";
  const diffuse = /diffused/i.test(m.filmName);
  const thermal = /thermal/i.test(m.filmName);
  const gauge = parseFloat(m.spec) || 200;
  const opacity = THREE.MathUtils.clamp((seal ? 0.63 : 0.39) + (gauge - 200) * 0.00065, 0.25, 0.72);
  const film = layer.own(new THREE.MeshPhysicalMaterial({
    color: seal ? "#ece7ce" : thermal ? "#dae8db" : "#c9e3ec",
    roughness: seal || diffuse ? 0.57 : 0.38,
    metalness: 0, clearcoat: seal ? 0.05 : 0.17, clearcoatRoughness: 0.38,
    transparent: true, opacity: diffuse ? opacity + 0.12 : opacity, depthWrite: false, side: THREE.DoubleSide,
    envMapIntensity: 0.52,
  }));
  film.name = m.film;
  film.forceSinglePass = true;
  film.userData.order = 3;
  // Tension changes the reflection around each hoop. Use the same bay
  // interval as the frame and fade fine detail out at a distance.
  film.onBeforeCompile = shader => {
    shader.uniforms.bayLength = { value: m.step };
    shader.vertexShader = "varying vec2 filmUv;\n" + shader.vertexShader.replace(
      "#include <uv_vertex>", "#include <uv_vertex>\nfilmUv = uv;"
    );
    shader.fragmentShader = "varying vec2 filmUv; uniform float bayLength;\n" + shader.fragmentShader.replace(
      "#include <opaque_fragment>",
      `float bay = filmUv.y / bayLength;
       float alignment = abs(dot(normalize(vViewPosition),normal));
       float grazing = pow(1.0 - alignment, 2.0);
       float detail = 1.0 - smoothstep(0.06,0.42,fwidth(bay));
       float tension = cos(bay * 6.2831853);
       float ribbon = smoothstep(0.85,1.0,tension) * detail;
       float sheen = 0.5 + 0.5 * cos(filmUv.x * 2.4 + tension * 0.12);
       outgoingLight *= 0.88 + 0.18 * sheen + 0.21 * ribbon;
       diffuseColor.a = min(0.88, diffuseColor.a + 0.33 * grazing + 0.11 * ribbon);
       #include <opaque_fragment>`
    );
  };
  if (seal) {
    const thread = weave(layer, 5, true);
    thread.repeat.set(3, 3);
    film.alphaMap = thread;
  }
  const clearance = Math.max(m.radii.rib, m.radii.rail) + 0.022;
  const profile = roofProfile(m).map(([x, y]) => [x, y + clearance]);
  // Cover the complete footprint, including the first and last frame.
  // Camera presets must never silently remove part of the quoted cladding.
  const skin = layer.own(extrudeStrip(profile, m.length));
  // Separate facets keep the inverse-V crease crisp under moving highlights.
  const shape = m.roof === "InverseV" ? layer.own(skin.toNonIndexed()) : skin;
  shape.computeVertexNormals();
  for (const x of m.centers) layer.place(shape, film, [x, 0, 0]);
  return layer.finish();
}

export function buildNet(m: Layout) {
  const layer = new Layer();
  if (!m.mesh) return layer.finish();
  const shade = /shade/i.test(m.meshType + m.mesh);
  const dark = /black|75%/i.test(m.mesh);
  const mesh = layer.own(new THREE.MeshStandardMaterial({
    color: shade ? (dark ? "#282f30" : "#276242") : "#dde4d8",
    side: THREE.DoubleSide, transparent: true, depthWrite: false,
    roughness: 0.95, opacity: shade ? 0.88 : 0.69,
    map: weave(layer, shade ? (dark ? 8 : 5) : /50/.test(m.mesh) ? 3 : 2),
  }));
  mesh.name = m.mesh;
  mesh.forceSinglePass = true;
  mesh.userData.order = 2;
  mesh.map!.repeat.set(4, 4);
  const h = m.meshHeight;
  const base = m.eave - h;
  const front = m.length / 2 + 0.045;
  const edge = m.width / 2;
  const side = layer.own(extrudeStrip([[0, base], [0, m.eave]], m.length));
  for (const sign of [-1, 1]) layer.place(side, mesh, [sign*(edge+0.045), 0, 0]);

  function panel(left: number, right: number, bottom: number, outline: number[][], z: number) {
    const shape = new THREE.Shape();
    shape.moveTo(left, bottom);
    for (const [x, y] of outline) shape.lineTo(x, y);
    shape.lineTo(right, bottom);
    shape.closePath();
    layer.place(layer.own(new THREE.ShapeGeometry(shape)), mesh, [0, 0, z]);
  }
  const wall = (l: number, r: number, y: number, z: number) =>
    panel(l, r, y, [[l, m.eave], [r, m.eave]], z);
  wall(-edge, edge, base, -front);
  const left = m.entry - m.door/2, right = m.entry + m.door/2;
  wall(-edge, left, base, front);
  wall(right, edge, base, front);
  wall(left, right, Math.max(base, doorHeight(m)), front);
  const outline = roofProfile(m);
  for (const center of m.centers) {
    for (const z of [-front, front]) {
      panel(center - m.span/2, center + m.span/2, m.eave,
        outline.map(([x, y]) => [x + center, y]), z);
    }
  }
  return layer.finish();
}
