import * as THREE from "three";

export type Point = [number, number, number];

const up = new THREE.Vector3(0, 1, 0);
const axis = new THREE.Vector3();
const placement = new THREE.Object3D();

// A layer owns all of its GPU resources. Replacing a pump, for example,
// never invalidates the frame, roof, soil textures or the WebGL context.
export class Layer {
  readonly group = new THREE.Group();
  private readonly resources = new Set<{ dispose(): void }>();
  private readonly batches = new Map<string, {
    geometry: THREE.BufferGeometry;
    material: THREE.Material;
    transforms: number[];
    colors: number[];
  }>();
  private readonly boxShape = this.own(new THREE.BoxGeometry());
  private readonly tube = this.own(new THREE.CylinderGeometry(1, 1, 1, 12));
  readonly panel = this.own(new THREE.PlaneGeometry());

  own<T extends { dispose(): void }>(resource: T): T {
    this.resources.add(resource);
    return resource;
  }

  surface(color: string, roughness = 0.8, metalness = 0) {
    return this.own(new THREE.MeshStandardMaterial({ color, roughness, metalness }));
  }

  place(geometry: THREE.BufferGeometry, material: THREE.Material, position: Point,
    scale: Point = [1, 1, 1], rotation: Point | THREE.Quaternion = [0, 0, 0], tint?: THREE.Color) {
    placement.position.set(...position);
    placement.scale.set(...scale);
    if (Array.isArray(rotation)) placement.rotation.set(...rotation);
    else placement.quaternion.copy(rotation);
    placement.updateMatrix();
    const key = geometry.id + ":" + material.id;
    let batch = this.batches.get(key);
    if (!batch) {
      batch = { geometry, material, transforms: [], colors: [] };
      this.batches.set(key, batch);
    }
    placement.matrix.toArray(batch.transforms, batch.transforms.length);
    if (tint) tint.toArray(batch.colors, batch.colors.length);
  }

  box(material: THREE.Material, position: Point, size: Point, rotation?: Point) {
    this.place(this.boxShape, material, position, size, rotation);
  }

  rod(material: THREE.Material, radius: number, a: Point, b: Point) {
    axis.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    const len = axis.length();
    if (len < 1e-6) return;
    placement.quaternion.setFromUnitVectors(up, axis.normalize());
    this.place(this.tube, material, [(a[0]+b[0])/2, (a[1]+b[1])/2, (a[2]+b[2])/2],
      [radius, len, radius], placement.quaternion);
  }

  finish() {
    for (const { geometry, material, transforms, colors } of this.batches.values()) {
      const mesh = this.own(new THREE.InstancedMesh(geometry, material, transforms.length / 16));
      mesh.instanceMatrix.array.set(transforms);
      if (colors.length) mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(colors), 3);
      mesh.name = material.name;
      mesh.castShadow = !material.transparent && material.userData.castShadow !== false;
      mesh.receiveShadow = !material.transparent;
      if (material.transparent) mesh.renderOrder = material.userData.order ?? 1;
      this.group.add(mesh);
    }
    this.batches.clear();
    return this;
  }

  dispose() {
    this.group.removeFromParent();
    this.group.clear();
    this.resources.forEach(r => r.dispose());
    this.resources.clear();
  }
}

// Sweep a planar cross-section along Z. UVs follow surface distance in metres.
export function extrudeStrip(profile: number[][], length: number) {
  const vertices: number[] = [], uv: number[] = [], indices: number[] = [];
  let distance = 0;
  profile.forEach(([x, y], i) => {
    const j = 2 * i;
    if (i) {
      distance += Math.hypot(x - profile[i-1][0], y - profile[i-1][1]);
      indices.push(j-2, j-1, j, j, j-1, j+1);
    }
    vertices.push(x, y, -length / 2, x, y, length / 2);
    uv.push(distance, 0, distance, length);
  });
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(vertices, 3));
  geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}
