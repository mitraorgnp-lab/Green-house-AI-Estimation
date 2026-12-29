import { MathUtils, Vector3 } from "three";
import type { Layout } from "./layout";

export type CameraPreset = "cutaway" | "interior" | "front";
export const FOV = 32;

export function frame(m: Layout, preset: CameraPreset, aspect: number) {
  const { width, length, ridge, eave, aisle, door, entry } = m;
  if (preset === "interior") {
    const x = MathUtils.clamp(aisle, entry - door * 0.38, entry + door * 0.38);
    const eye = Math.min(1.74, eave - 0.28);
    return {
      position: new Vector3(x, eye, length / 2 - 0.18),
      target: new Vector3(aisle, eye - 0.28, -Math.min(length * 0.4, 6)),
    };
  }

  const normal = preset === "front"
    ? new Vector3(0, 0.075, 1).normalize()
    : new Vector3(1, 0.64, 0.83).normalize();
  const right = new Vector3().crossVectors(new Vector3(0, 1, 0), normal).normalize();
  const up = new Vector3().crossVectors(normal, right);
  const tan = Math.tan(MathUtils.degToRad(FOV / 2));
  // Reserve room for the specification and orbit labels over the viewport.
  const horizontal = tan * aspect * 0.89;
  const vertical = tan * 0.67;
  let left = Infinity, bottom = Infinity, top = -Infinity, rightEdge = -Infinity;
  function include(x: number, y: number, z: number) {
    const corner = new Vector3(x, y, z);
    const depth = normal.dot(corner);
    const u = corner.dot(right), v = corner.dot(up);
    left = Math.min(left, u - depth * horizontal);
    rightEdge = Math.max(rightEdge, u + depth * horizontal);
    bottom = Math.min(bottom, v - depth * vertical);
    top = Math.max(top, v + depth * vertical);
  }
  for (const x of [-width/2, width/2]) {
    for (const z of [-length/2, length/2]) {
      include(x, 0, z);
      include(x, ridge + 0.12, z);
    }
  }
  for (const sign of [-1, 1]) include(entry + sign * door / 2, 0, length / 2 + door / 2);
  if (m.motor || m.dosing || m.lines) include(-width/2 - 0.4, 0, length/2 + 1.2);
  const distance = Math.max((rightEdge - left) / (2 * horizontal), (top - bottom) / (2 * vertical));
  const target = right.multiplyScalar((left + rightEdge) / 2).addScaledVector(up, (bottom + top) / 2);
  return { position: target.clone().addScaledVector(normal, distance), target };
}
