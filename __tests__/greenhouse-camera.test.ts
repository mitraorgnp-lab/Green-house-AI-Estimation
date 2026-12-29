import { PerspectiveCamera, Vector3 } from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { describe, expect, it } from "vitest";
import { createCameraMotion } from "../components/greenhouseCamera";

function setup() {
  const camera = new PerspectiveCamera();
  camera.position.set(1, 4, -10);
  const controls = new OrbitControls(camera);
  controls.enableDamping = true;
  const motion = createCameraMotion(camera, controls);
  return { camera, controls, motion };
}

describe("greenhouse camera", () => {
  it("crosses the angle boundary along the short arc", () => {
    const { camera, motion } = setup();
    motion.moveTo(new Vector3(-1, 4, -10), new Vector3(), 1);
    motion.update(0.5, false);
    expect(camera.position.x).toBeCloseTo(0);
    expect(camera.position.z).toBeLessThan(-10);
  });

  it("lands at the same position and target across frame rates", () => {
    for (const fps of [24, 60, 120]) {
      const { camera, controls, motion } = setup();
      const end = new Vector3(0.7, 1.78, 11.55);
      const target = new Vector3(0.7, 1.15, -6.6);
      motion.moveTo(end, target, 1.95, "enter");
      for (let frame = 0; frame < 2 * fps; frame++) {
        motion.update(1 / fps, false);
        controls.update();
      }
      expect(camera.position.distanceTo(end)).toBeLessThan(1e-6);
      expect(controls.target.distanceTo(target)).toBeLessThan(1e-6);
    }
  });

  it("allows manual control to interrupt an active move", () => {
    const { camera, motion } = setup();
    motion.moveTo(new Vector3(5, 3, 12), new Vector3(), 2);
    motion.update(0.5, false);
    motion.cancel();
    const manual = new Vector3(3, 4, 10);
    camera.position.copy(manual);
    motion.update(2, false);
    expect(camera.position.equals(manual)).toBe(true);
  });

  it("settles immediately if reduced motion is enabled mid-transition", () => {
    const { camera, motion } = setup();
    const end = new Vector3(5, 3, 12);
    motion.moveTo(end, new Vector3(), 2, "leave");
    motion.update(0.2, true);
    expect(camera.position.distanceTo(end)).toBeLessThan(1e-6);
  });
});
