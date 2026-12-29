import { MathUtils, Spherical, Vector3, type PerspectiveCamera } from "three";
import type { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";

// Interpolate around the subject instead of cutting through the structure
// when the viewer has been dragged to the far side of the greenhouse.
export function createCameraMotion(camera: PerspectiveCamera, controls: OrbitControls) {
  const from = new Spherical();
  const to = new Spherical();
  const startTarget = new Vector3();
  const endTarget = new Vector3();
  const offset = new Vector3();
  let duration = 0;
  let elapsed = 0;
  let path: "enter" | "leave" | "orbit" = "orbit";

  function cancel() {
    duration = 0;
  }

  function update(deltaSeconds: number, reducedMotion: boolean) {
    if (!duration) return;
    elapsed += deltaSeconds;
    const t = reducedMotion ? 1 : Math.min(1, elapsed / duration);
    const k = MathUtils.smootherstep(t, 0, 1);
    // Line up with the door before moving in, or pull back before orbiting out.
    const angle = path === "enter" ? MathUtils.smootherstep(t, 0, 0.72)
      : path === "leave" ? MathUtils.smootherstep(t, 0.28, 1) : k;
    controls.target.lerpVectors(startTarget, endTarget, k);
    camera.position.setFromSphericalCoords(
      MathUtils.lerp(from.radius, to.radius, k),
      MathUtils.lerp(from.phi, to.phi, angle),
      MathUtils.lerp(from.theta, to.theta, angle)
    ).add(controls.target);
    if (t === 1) cancel();
  }

  function moveTo(position: Vector3, target: Vector3, seconds: number, route: typeof path = "orbit") {
    path = route;
    startTarget.copy(controls.target);
    endTarget.copy(target);
    from.setFromVector3(offset.subVectors(camera.position, startTarget));
    to.setFromVector3(offset.subVectors(position, endTarget));
    const turn = to.theta - from.theta;
    to.theta = from.theta + Math.atan2(Math.sin(turn), Math.cos(turn));
    elapsed = 0;
    duration = seconds;

    // Flush any remaining pan/rotate inertia before taking over the camera.
    const damping = controls.enableDamping;
    controls.enableDamping = false;
    controls.update();
    controls.target.copy(seconds ? startTarget : endTarget);
    if (seconds) camera.position.setFromSpherical(from).add(startTarget);
    else camera.position.copy(position);
    controls.update();
    controls.enableDamping = damping;
  }

  return { moveTo, update, cancel, get active() { return duration > 0; } };
}
