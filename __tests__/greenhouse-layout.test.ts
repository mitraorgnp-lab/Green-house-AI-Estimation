import { describe, expect, it } from "vitest";
import { InstancedMesh, Matrix4, PerspectiveCamera, Scene, Vector3 } from "three";
import { calculateAgentEstimation, type AgentEstimationInput } from "../lib/agent-calculator";
import { DEFAULT_AGENT_CATALOG as catalog } from "../lib/default-agent-catalog";
import { FOV, frame } from "../components/greenhouse/framing";
import { drawable, layout, roofProfile } from "../components/greenhouse/layout";
import { createModel } from "../components/greenhouse/model";
import { buildStructure } from "../components/greenhouse/structure";

function configure(changes: Partial<AgentEstimationInput> = {}) {
  const input: AgentEstimationInput = {
    location: "Kaski", lengthM: 24, widthM: 8, gutterHeightM: 3, ridgeHeightM: 4.66,
    roofSlopeDeg: 45, columnSpacingM: 3, damWidthM: 1, damGapCm: 40,
    topShape: "Curve", pipeMaterialType: "GI Pipe", polymerId: "default-uv-200",
    jaliId: "NONE", sidewallNetHeightM: 2, includeIrrigation: false, dripLinesPerDam: 2,
    includeMotor: false, includeAutoMixture: false, selectedSensors: [],
    lumpsumNPR: 10000, includeVat: true, ...changes,
  };
  return { ...input, pipes: catalog.pipes, sensors: catalog.sensors,
    result: calculateAgentEstimation(input, catalog) };
}

describe("greenhouse geometry", () => {
  it.each([5, 6])("draws straight members within the selected %d m stock and includes priced gable webs", standardLengthM => {
    const input = configure({ topShape: "InverseV", roofSlopeDeg: 45 });
    const stockCatalog = { ...catalog, pipes: catalog.pipes.map(p => ({ ...p, standardLengthM })) };
    const result = calculateAgentEstimation(input, stockCatalog);
    const m = layout({ ...input, pipes: stockCatalog.pipes, result });
    const layer = buildStructure(m);
    let count = 0, webs = 0;
    const matrix = new Matrix4();
    layer.group.traverse(obj => {
      if (!(obj instanceof InstancedMesh) || obj.name !== "GI Pipe" || obj.geometry.type !== "CylinderGeometry") return;
      for (let i = 0; i < obj.count; i++) {
        obj.getMatrixAt(i, matrix);
        const scale = new Vector3().setFromMatrixScale(matrix);
        const point = new Vector3().setFromMatrixPosition(matrix);
        expect(scale.y).toBeLessThanOrEqual(standardLengthM + 1e-5);
        count++;
        if (Math.abs(Math.abs(point.x) - 1) < 1e-5 && Math.abs(point.y - 4) < 1e-5 && Math.abs(scale.y - Math.sqrt(8)) < 1e-5) webs++;
      }
    });
    expect(count).toBeGreaterThan(0);
    expect(webs).toBe((m.bays + 1) * m.spans * 2);
    layer.dispose();
  });

  it("uses quoted heavy-duty sections and marks overlength assemblies", () => {
    const input = configure({ specTier: "govt-nvgh-2081", pipeMaterialType: "GI Pipe" });
    const m = layout({ ...input, pipes: [...input.pipes].reverse() });
    expect(m.radii.column * 2000).toBe(input.result.structuralTakeoff.columnPipeOdMm);
    expect(m.radii.chord * 2000).toBe(input.result.structuralTakeoff.bottomChordPipeOdMm);
    expect(m.radii.rib * 2000).toBe(input.result.structuralTakeoff.trussPipeOdMm);
    expect(m.stockLengths.chord).toBe(6);
    const frame = buildStructure(m);
    const rings = frame.group.getObjectByName("Indicative stock boundaries — connection design required") as InstancedMesh;
    expect(rings.count).toBeGreaterThan(0);
    frame.dispose();
  });

  it.each([[4,3],[24,8],[34,16],[150,60],[4,60],[150,3]])(
    "frames the %d × %d m building and uses the full estimated layout", (lengthM,widthM) => {
      const input = configure({lengthM,widthM});
      const m = layout(input);
      expect(m.beds).toHaveLength(input.result.numDams);
      expect(m.bedLength).toBe(input.result.damLengthM);
      if (m.beds.length > 1) expect(m.beds[1] - m.beds[0] - m.bedWidth).toBeCloseTo(0.4);
      const layer = buildStructure(m);
      const footings = layer.group.getObjectByName("M15 footings") as InstancedMesh;
      expect(footings.count).toBe(input.result.m15FootingsCount);
      layer.dispose();
      for (const aspect of [1.25, 1.54, 2.1]) {
        for (const mode of ["cutaway", "front"] as const) {
          const pose = frame(m, mode, aspect);
          const camera = new PerspectiveCamera(FOV, aspect, 0.04, 1200);
          camera.position.copy(pose.position);
          camera.lookAt(pose.target);
          camera.updateMatrixWorld();
          for (const x of [-widthM/2,widthM/2]) {
            for (const z of [-lengthM/2,lengthM/2]) {
              for (const y of [0,m.ridge]) {
                const corner = new Vector3(x,y,z).project(camera);
                expect(Math.abs(corner.x)).toBeLessThan(0.91);
                expect(Math.abs(corner.y)).toBeLessThan(0.7);
                expect(Math.abs(corner.z)).toBeLessThan(1);
              }
            }
          }
        }
      }
    }
  );

  it.each(["Curve","InverseV"] as const)("meets both eaves and the estimated %s ridge", topShape => {
    const m = layout(configure({ widthM: 19, topShape }));
    const points = roofProfile(m);
    expect(points[0][0]).toBeCloseTo(-m.span/2);
    expect(points[0][1]).toBeCloseTo(m.eave);
    expect(points[points.length-1][1]).toBeCloseTo(m.eave);
    expect(points[Math.floor(points.length/2)][1]).toBeCloseTo(m.ridge);
    expect(points.length === 3).toBe(topShape === "InverseV");
  });

  it("skips unbounded numeric drafts without altering the estimator", () => {
    expect(drawable(configure({widthM: 1000}))).toBe(false);
    expect(drawable(configure({widthM: 60, ridgeHeightM: 12, roofSlopeDeg: undefined}))).toBe(true);
  });

  it("tracks the selected net height, pipe size and sensor quantities", () => {
    const m = layout(configure({
      jaliId: "default-mesh-40", sidewallNetHeightM: 1.45,
      selectedSensors: [{sensorId: "default-sens-temp",qty: 3}],
    }));
    expect(m.meshHeight).toBe(1.45);
    expect(m.radii.column).toBeCloseTo(0.03015, 5);
    expect(m.sensors).toEqual([{code: "TEMP_SENSOR",qty: 3}]);
  });

  it("invalidates layers independently and removes unselected equipment", () => {
    const scene = new Scene();
    const model = createModel(scene);
    const get = (name: string) => scene.getObjectByName(name)!;
    model.sync(layout(configure()));
    const frame = get("Structure");
    const crops = get("Crops");
    for (const name of ["Equipment", "Sensors", "Drip", "Net"]) expect(get(name).children).toHaveLength(0);
    expect(model.sync(layout(configure({includeVat:false, location:"New site"})))).toBe(false);
    const options = { includeIrrigation: true, dripLinesPerDam: 3, includeMotor: true,
      selectedSensors: [{sensorId: "default-sens-temp", qty: 2}] };
    const input = configure(options);
    model.sync(layout(input));
    expect(get("Structure")).toBe(frame);
    expect(get("Crops")).toBe(crops);
    expect((get("Drip laterals") as InstancedMesh).count).toBe(input.result.numDams * 3);
    expect((get("TEMP_SENSOR") as InstancedMesh).count).toBe(2);
    expect(get("Water motor")).toBeDefined();
    expect(get("Nutrient dosing")).toBeUndefined();
    model.sync(layout(configure({includeAutoMixture:true})));
    expect(get("Nutrient dosing")).toBeDefined();
    expect(get("Water motor")).toBeUndefined();
    expect(get("Drip laterals")).toBeUndefined();
    expect(get("TEMP_SENSOR")).toBeUndefined();
    model.dispose();
    expect(scene.children).toHaveLength(0);
  });
});
