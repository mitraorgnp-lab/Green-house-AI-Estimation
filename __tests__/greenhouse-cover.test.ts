import { describe, expect, it } from "vitest";
import { Box3 } from "three";
import { calculateAgentEstimation, type AgentEstimationInput } from "../lib/agent-calculator";
import { DEFAULT_AGENT_CATALOG as catalog } from "../lib/default-agent-catalog";
import { layout } from "../components/greenhouse/layout";
import { buildFilm } from "../components/greenhouse/cover";

describe("polymer roof coverage", () => {
  it.each([
    { lengthM: 21, widthM: 8, topShape: "Curve" as const },
    { lengthM: 24, widthM: 8, topShape: "InverseV" as const },
    { lengthM: 60, widthM: 16, topShape: "Curve" as const },
  ])("covers the first and last frame in $lengthM × $widthM m $topShape", shape => {
    const input: AgentEstimationInput = {
      location: "Kaski", gutterHeightM: 3, ridgeHeightM: 4.66, roofSlopeDeg: 45,
      columnSpacingM: 3, damWidthM: 1, damGapCm: 40, pipeMaterialType: "GI Pipe",
      polymerId: "default-uv-200", jaliId: "NONE", sidewallNetHeightM: 2,
      includeIrrigation: false, dripLinesPerDam: 2, includeMotor: false,
      includeAutoMixture: false, selectedSensors: [], lumpsumNPR: 10000,
      includeVat: true, ...shape,
    };
    const m = layout({ ...input, pipes: catalog.pipes, sensors: catalog.sensors,
      result: calculateAgentEstimation(input, catalog) });
    const film = buildFilm(m);
    const bounds = new Box3().setFromObject(film.group);
    expect(bounds.min.z).toBeCloseTo(-m.length / 2, 5);
    expect(bounds.max.z).toBeCloseTo(m.length / 2, 5);
    expect(bounds.min.x).toBeCloseTo(-m.width / 2, 5);
    expect(bounds.max.x).toBeCloseTo(m.width / 2, 5);
    film.dispose();
  });
});
