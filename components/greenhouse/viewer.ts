import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { createCameraMotion } from "../greenhouseCamera";
import { frame, FOV, type CameraPreset } from "./framing";
import { drawable, layout, type Layout, type ModelInput } from "./layout";
import { createLighting } from "./lighting";
import { createModel } from "./model";

export function createViewer(container: HTMLElement, snapshot: (image: string) => void) {
  const renderer = new THREE.WebGLRenderer({
    antialias: true, preserveDrawingBuffer: true, powerPreference: "high-performance",
  });
  const canvas = renderer.domElement;
  canvas.style.width = "100%";
  canvas.style.height = "100%";
  canvas.style.display = "block";
  container.replaceChildren(canvas);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.NeutralToneMapping;

  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
  const compact = window.matchMedia("(pointer: coarse)").matches;
  const scene = new THREE.Scene();
  const lighting = createLighting(scene, compact);
  const model = createModel(scene);
  const camera = new THREE.PerspectiveCamera(FOV, 1, 0.04, 1200);
  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true;
  controls.maxPolarAngle = Math.PI / 2 - 0.002;
  controls.minDistance = 1.5;
  controls.zoomSpeed = 0.85;
  const motion = createCameraMotion(camera, controls);
  let current: Layout | undefined;
  let preset: CameraPreset = "cutaway";
  let manual = false;
  let visible = false;
  let dirty = true;
  let pendingSnapshot = false;
  let intro = true;
  let time = 0;
  let last = 0;
  let raf = 0;
  let glow = 0;
  let lightTarget = 0;
  let size = 1;
  let width = 0, height = 0;

  function invalidate() {
    dirty = true;
    if (visible && !raf) raf = requestAnimationFrame(tick);
  }

  function takeControl() {
    motion.cancel();
    intro = false;
    manual = true;
    invalidate();
  }

  function goTo(next: CameraPreset, duration: number) {
    if (!current) return;
    const { position, target } = frame(current, next, camera.aspect);
    const route = next === "interior" ? "enter" : preset === "interior" ? "leave" : "orbit";
    motion.moveTo(position, target, reduced.matches ? 0 : duration, route);
    preset = next;
    manual = false;
    invalidate();
  }

  function resize() {
    const w = container.clientWidth, h = container.clientHeight;
    if (!w || !h || (width === w && height === h)) return;
    width = w;
    height = h;
    // Native MSAA and a bounded drawing buffer keep thin tubes readable
    // without allocating a full-size postprocessing chain on high-DPI devices.
    const limit = Math.sqrt((compact ? 540000 : 1100000) / (w*h));
    renderer.setDrawingBufferSize(w, h, Math.min(limit, Math.max(1.35, window.devicePixelRatio), 2));
    camera.aspect = w/h;
    camera.updateProjectionMatrix();
    if (!manual) goTo(preset, 0);
    invalidate();
  }

  function draw() {
    const distance = camera.position.distanceTo(controls.target);
    camera.near = Math.max(0.035, distance - size * 0.95);
    camera.far = Math.max(120, distance + size * 3);
    camera.updateProjectionMatrix();
    lighting.illuminate(glow, distance, size);
    model.animate(time, glow);
    renderer.render(scene, camera);
  }

  function capture() {
    pendingSnapshot = false;
    try {
      snapshot(canvas.toDataURL("image/png"));
    } catch {
      // The estimate also supports the reference photo.
    }
  }

  // The configuration form can scroll independently of the viewer on phones.
  // Keep the existing engineering image current without running an invisible loop.
  function settleSnapshot() {
    if (!pendingSnapshot) return;
    motion.update(0, true);
    controls.update();
    glow = lightTarget;
    draw();
    capture();
  }

  function tick(now: number) {
    const elapsed = now - last;
    const moving = motion.active || glow !== lightTarget;
    // Limit idle foliage updates. Direct interaction still uses display cadence.
    if (last && elapsed < 50 && !moving && !dirty) {
      raf = requestAnimationFrame(tick);
      return;
    }
    const dt = last ? Math.min(elapsed/1000, 0.25) : 1/60;
    last = now;
    if (intro && current) {
      intro = false;
      if (!reduced.matches && preset === "cutaway") {
        const target = controls.target.clone();
        const end = camera.position.clone();
        const start = new THREE.Spherical().setFromVector3(end.clone().sub(target));
        start.theta -= 0.43;
        start.phi -= 0.10;
        start.radius *= 1.16;
        camera.position.setFromSpherical(start).add(target);
        motion.moveTo(end, target, 3.2);
      }
    }
    dirty = false;
    if (!reduced.matches) time += dt;
    motion.update(dt, reduced.matches);
    controls.dampingFactor = reduced.matches ? 1 : 1 - Math.pow(0.91, dt*60);
    controls.update();
    glow = reduced.matches ? lightTarget : THREE.MathUtils.damp(glow,lightTarget,6,dt);
    if (Math.abs(glow - lightTarget) < 0.002) glow = lightTarget;
    draw();
    if (pendingSnapshot && !motion.active && glow === lightTarget) capture();
    raf = !reduced.matches || dirty ? requestAnimationFrame(tick) : 0;
  }

  function configure(input: ModelInput, dusk: boolean) {
    if (!drawable(input)) return;
    const m = layout(input);
    const previous = current;
    const changed = model.sync(m);
    const nextLight = dusk ? 1 : 0;
    if (!changed && lightTarget === nextLight) return;
    lightTarget = nextLight;
    current = m;
    size = Math.hypot(m.width,m.length,m.ridge);
    controls.maxDistance = Math.max(45,size*5);
    if (changed) lighting.fit(m);
    if (!previous) {
      goTo(preset, 0);
      glow = lightTarget;
      draw();
      capture();
    } else {
      const resizeFrame = m.width !== previous.width || m.length !== previous.length ||
        m.ridge !== previous.ridge || m.eave !== previous.eave ||
        (!manual && preset === "cutaway" && !!(m.motor || m.dosing || m.lines) !==
          !!(previous.motor || previous.dosing || previous.lines));
      if (resizeFrame || (!manual && preset === "interior" && m.aisle !== previous.aisle)) {
        intro = false;
        goTo(preset, 0.48);
      }
      pendingSnapshot = true;
      if (!visible) settleSnapshot();
    }
    invalidate();
  }

  resize();
  const observer = new ResizeObserver(resize);
  observer.observe(container);
  const visibility = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible) {
      last = 0;
      invalidate();
    } else {
      cancelAnimationFrame(raf);
      raf = 0;
      settleSnapshot();
    }
  });
  visibility.observe(container);
  controls.addEventListener("start", takeControl);
  controls.addEventListener("change", invalidate);
  reduced.addEventListener("change", invalidate);

  return {
    configure,
    select(next: CameraPreset) {
      intro = false;
      goTo(next, next === "interior" || preset === "interior" ? 1.95 : 1.35);
    },
    dispose() {
      settleSnapshot();
      cancelAnimationFrame(raf);
      visibility.disconnect();
      observer.disconnect();
      reduced.removeEventListener("change", invalidate);
      controls.removeEventListener("change", invalidate);
      controls.removeEventListener("start", takeControl);
      controls.dispose();
      model.dispose();
      lighting.dispose();
      scene.clear();
      renderer.dispose();
      canvas.remove();
    },
  };
}
