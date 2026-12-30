import { describe, expect, it } from "vitest";
import {
  computeChsSectionProps,
  getDefaultDistrictWindSpeedMs,
  runPreliminaryStructuralChecks,
} from "../lib/structural-check";

describe("Preliminary Structural Design Basis & Checks", () => {
  it("computes exact Circular Hollow Section (CHS) properties for 60.3 x 2.5mm GI pipe", () => {
    const props = computeChsSectionProps(60.3, 2.5, 210, 'GI Pipe 2"');
    expect(props.innerDiameterMm).toBeCloseTo(55.3, 1);
    expect(props.areaMm2).toBeCloseTo(453.96, 1);
    expect(props.momentOfInertiaMm4).toBeGreaterThan(188000);
    expect(props.momentOfInertiaMm4).toBeLessThan(193000);
    expect(props.plasticModulusMm3).toBeGreaterThan(8100);
    expect(props.plasticModulusMm3).toBeLessThan(8600);
    expect(props.radiusOfGyrationMm).toBeCloseTo(20.47, 1);
    expect(props.sectionClass).toBe("Plastic (Class 1)");
  });

  it("elevates default wind speed for high-altitude Himalayan districts", () => {
    expect(getDefaultDistrictWindSpeedMs("Mustang")).toBe(50);
    expect(getDefaultDistrictWindSpeedMs("Manang")).toBe(50);
    expect(getDefaultDistrictWindSpeedMs("Kaski")).toBe(47);
    expect(getDefaultDistrictWindSpeedMs("Chitwan")).toBe(47);
  });

  it("returns all 5 IS 875/800/456 checks and computes exact design wind pressure", () => {
    const report = runPreliminaryStructuralChecks({
      lengthM: 24,
      widthM: 8,
      gutterHeightM: 3.0,
      ridgeHeightM: 4.5,
      roofShape: "Curve",
      effectiveBaySpacingM: 3.0,
      numSpansWidth: 1,
      spanWidthM: 8.0,
      roofSpanSurfaceLengthM: 8.73,
      foundationDepthM: 0.6,
      pierSizeM: 0.3,
      pitSizeM: 0.45,
      columnPipe: { name: 'GI Pipe 2"', odMm: 60.3, thicknessMm: 2.5 },
      trussPipe: { name: 'GI Pipe 1.5"', odMm: 48.3, thicknessMm: 2.0 },
      purlinPipe: { name: 'GI Pipe 1"', odMm: 33.7, thicknessMm: 1.8 },
      pipeMaterialType: "GI Pipe",
      district: "Kaski",
      hasSidewallCladding: true,
    });

    expect(report.checks).toHaveLength(5);
    const expectedVz = 47 * 0.82 * 1.0 * 1.0;
    expect(report.basis.designWindSpeedMs).toBeCloseTo(expectedVz, 1);
    expect(report.basis.designWindPressureKpa).toBeCloseTo(
      (0.6 * expectedVz * expectedVz) / 1000,
      2
    );
    expect(report.passedCount + report.reviewCount).toBe(5);
    expect(report.disclaimers.length).toBeGreaterThanOrEqual(2);
    for (const c of report.checks) {
      expect(Number.isFinite(c.ratio)).toBe(true);
      expect(c.ratio).toBeGreaterThan(0);
    }
  });

  it("flags REVIEW_REQUIRED on tall high-wind houses with light footings/pipes and improves with upgrades", () => {
    const light = runPreliminaryStructuralChecks({
      lengthM: 30,
      widthM: 16,
      gutterHeightM: 4.5,
      ridgeHeightM: 6.5,
      roofShape: "V",
      effectiveBaySpacingM: 3.0,
      numSpansWidth: 2,
      spanWidthM: 8.0,
      roofSpanSurfaceLengthM: 8.94,
      foundationDepthM: 0.6,
      pierSizeM: 0.3,
      columnPipe: { name: 'MS 1.5"', odMm: 48.3, thicknessMm: 1.8 },
      trussPipe: { name: 'MS 1.25"', odMm: 42.4, thicknessMm: 1.6 },
      purlinPipe: { name: 'MS 3/4"', odMm: 26.9, thicknessMm: 1.5 },
      pipeMaterialType: "MS Pipe",
      district: "Mustang",
      fieldType: "Terraced / Hilly Land",
      hasSidewallCladding: true,
    });

    expect(light.overallStatus).toBe("REVIEW_REQUIRED");
    expect(light.reviewCount).toBeGreaterThan(0);

    const upgraded = runPreliminaryStructuralChecks({
      lengthM: 30,
      widthM: 16,
      gutterHeightM: 4.5,
      ridgeHeightM: 6.5,
      roofShape: "V",
      effectiveBaySpacingM: 2.0,
      numSpansWidth: 2,
      spanWidthM: 8.0,
      roofSpanSurfaceLengthM: 8.94,
      foundationDepthM: 0.9,
      pierSizeM: 0.45,
      columnPipe: { name: 'GI 2.5"', odMm: 76.1, thicknessMm: 2.9 },
      trussPipe: { name: 'GI 2"', odMm: 60.3, thicknessMm: 2.5 },
      purlinPipe: { name: 'GI 1.5"', odMm: 48.3, thicknessMm: 2.0 },
      pipeMaterialType: "GI Pipe",
      district: "Mustang",
      fieldType: "Terraced / Hilly Land",
      hasSidewallCladding: true,
    });

    const lightCol = light.checks.find((c) => c.code === "CHK-01")!;
    const upCol = upgraded.checks.find((c) => c.code === "CHK-01")!;
    expect(upCol.ratio).toBeLessThan(lightCol.ratio);

    const lightUplift = light.checks.find((c) => c.code === "CHK-05")!;
    const upUplift = upgraded.checks.find((c) => c.code === "CHK-05")!;
    expect(upUplift.ratio).toBeGreaterThan(lightUplift.ratio);
  });
});
