import { describe, expect, it } from "vitest";
import {
  computeBlueprintPlanLayout,
  computeExactRoofPoints,
  parsePipeOdThickness,
  pickStandardScale,
  type BlueprintInput,
} from "../lib/blueprint-geometry";
import { buildGreenhouseDxf } from "../lib/dxf-export";

const sampleInput: BlueprintInput = {
  lengthM: 24,
  widthM: 16,
  gutterHeightM: 3.0,
  ridgeHeightM: 4.5,
  roofShape: "Curve",
  numBaysLength: 8,
  effectiveBaySpacingM: 3.0,
  numSpansWidth: 2,
  spanWidthM: 8.0,
  foundationDepthM: 0.6,
  pitSizeM: 0.45,
  pierSizeM: 0.3,
  pipeMaterialType: "GI Pipe",
  apronHeightM: 0.7,
  sidewallVentHeightM: 2.0,
  hasJali: true,
  polymerName: "200 Micron UV Stabilized Clear",
  meshName: "40-Mesh UV Insect Net",
  includeDrip: true,
  numBeds: 10,
  bedWidthM: 1.0,
  walkwayGapM: 0.4,
  dripLinesPerBed: 2,
  members: [
    { tag: "C1", role: "Main Column", spec: 'GI Pipe 2" (60.3×2.5mm)', odMm: 60.3, thicknessMm: 2.5, material: "GI Pipe", standard: "IS 1161 / NS" },
    { tag: "R1", role: "Arch / Rafter", spec: 'GI Pipe 1.5" (48.3×2.0mm)', odMm: 48.3, thicknessMm: 2.0, material: "GI Pipe", standard: "IS 1161 / NS" },
    { tag: "P1", role: "Purlin", spec: 'GI Pipe 1" (33.7×1.8mm)', odMm: 33.7, thicknessMm: 1.8, material: "GI Pipe", standard: "IS 1161 / NS" },
  ],
  meta: {
    docNumber: "AAG-DRG-2026-24X16-01",
    revision: "Rev. 00 (Preliminary)",
    date: "30 Dec 2026",
    projectName: "Proposed 24m x 16m Commercial Greenhouse",
    clientName: "Panchkhal Agro Farm",
    siteLocation: "Pokhara-17, Kaski",
    district: "Kaski",
    companyName: "Aagami Agriculture Suppliers",
    companyAddress: "Birauta, Pokhara-17, Kaski, Nepal",
    companyPhone: "061-455304",
    fieldType: "Open Plain Field",
  },
};

describe("Blueprint CAD Geometry & AutoCAD R12 DXF Export", () => {
  it("computes exact circular arc points (equidistant from center) for Curve roof and 3 points for V roof", () => {
    const vPts = computeExactRoofPoints(8, 3.0, 4.5, "V");
    expect(vPts).toEqual([
      [-4, 3.0],
      [0, 4.5],
      [4, 3.0],
    ]);

    const cPts = computeExactRoofPoints(8, 3.0, 4.5, "Curve", 24);
    expect(cPts).toHaveLength(25);
    const R = 1.5 / 2 + (8 * 8) / (8 * 1.5); // 6.083333...
    const cy = 4.5 - R;
    for (const [x, y] of cPts) {
      expect(Math.hypot(x, y - cy)).toBeCloseTo(R, 3);
    }
    expect(cPts[0][0]).toBeCloseTo(-4, 3);
    expect(cPts[0][1]).toBeCloseTo(3.0, 3);
    expect(cPts[12][1]).toBeCloseTo(4.5, 3);
    expect(cPts[24][0]).toBeCloseTo(4, 3);
  });

  it("places entry door inside a span (never colliding with interior column on 2-span greenhouse)", () => {
    const plan = computeBlueprintPlanLayout(sampleInput);
    expect(plan.widthAxes.map((a) => a.label)).toEqual(["A", "B", "C"]);
    expect(plan.lengthAxes).toHaveLength(9);
    expect(plan.columns).toHaveLength(27);
    // Interior column B is at x = 8.0m; door in span 2 must be centered at x = 12.0m
    expect(plan.doorCenterXM).toBeCloseTo(12.0, 2);
    expect(plan.doorCenterXM - plan.doorWidthM / 2).toBeGreaterThan(8.0);
    expect(plan.doorCenterXM + plan.doorWidthM / 2).toBeLessThan(16.0);
  });

  it("picks valid ISO metric scales with uniform X/Y scaling", () => {
    const small = pickStandardScale(8, 5, 195, 82);
    expect(small.denominator).toBe(75);
    expect(small.label).toBe("1:75");

    const large = pickStandardScale(24, 16, 195, 76);
    expect(large.denominator).toBe(250);
    expect(large.label).toBe("1:250");
  });

  it("parses pipe OD and wall thickness from pipeSpec labels", () => {
    expect(parsePipeOdThickness('GI Pipe 2" (60mm OD, B-Class) (60.3mm × 2.5mm)', 60, 2)).toEqual({
      odMm: 60.3,
      thicknessMm: 2.5,
    });
    expect(parsePipeOdThickness("Unknown pipe", 48.3, 2.0)).toEqual({
      odMm: 48.3,
      thicknessMm: 2.0,
    });
  });

  it("exports valid ASCII AutoCAD R12 DXF with all 9 layers, entities, grid labels, and metadata", () => {
    const dxf = buildGreenhouseDxf(sampleInput);
    expect(dxf).toContain("AC1009");
    expect(dxf).toContain("HEADER");
    expect(dxf).toContain("TABLES");
    expect(dxf).toContain("ENTITIES");
    expect(dxf.trimEnd().endsWith("EOF")).toBe(true);

    for (const layer of [
      "GRID",
      "FOUNDATION",
      "STEEL_MAIN",
      "STEEL_SEC",
      "CLADDING",
      "IRRIGATION",
      "DIMS",
      "DETAILS",
      "TITLEBLOCK",
    ]) {
      expect(dxf).toContain(layer);
    }

    expect(dxf).toContain("AAG-DRG-2026-24X16-01");
    expect(dxf).toContain("Panchkhal Agro Farm");
    expect(dxf).toContain("NEC ENGINEER");
    expect(dxf).toContain("SECTION A-A");
    expect(dxf).toContain("ELEVATION B-B");
    expect(dxf).toContain("DETAIL D1: M15 FOUNDATION PIER");
    expect(dxf).toContain("DETAIL D2: EAVE / TRUSS JOINT");
    expect(dxf).toContain("DETAIL D3: CLADDING LOCKING");
    expect(dxf).toContain("GENERAL STRUCTURAL NOTES");
    expect(dxf).toContain("LINE");
    expect(dxf).toContain("CIRCLE");
    expect(dxf).toContain("TEXT");
  });

  it("embeds optional revision note and reviewer metadata inside the DXF title block", () => {
    const dxf = buildGreenhouseDxf({
      ...sampleInput,
      meta: {
        ...sampleInput.meta,
        revision: "Rev. 01",
        revisionNote: "Updated for Mustang wind check",
        preparedBy: "Estimator A",
        checkedBy: "Reviewer B",
        necRegNo: "12345-CIVIL",
      },
    });
    expect(dxf).toContain("Rev. 01");
    expect(dxf).toContain("Updated for Mustang wind check");
    expect(dxf).toContain("Estimator A");
    expect(dxf).toContain("Reviewer B");
    expect(dxf).toContain("12345-CIVIL");
  });

  it("draws circular piers and cylindrical M15 foundation notes in DXF when pierShape is circular", () => {
    const dxf = buildGreenhouseDxf({
      ...sampleInput,
      pierShape: "circular",
      pierSizeM: 0.45,
      foundationDepthM: 0.9,
      pitSizeM: 0.6,
    });
    expect(dxf).toContain("DETAIL D1: M15 CYLINDRICAL PIER");
    expect(dxf).toContain("M15 DIA 0.45m CYL");
    expect(dxf).toContain("FOUNDATION: DIA 0.45m x 0.9m CYLINDRICAL M15 PIER");
    expect(dxf).not.toContain("M15 0.45x0.45m");
    // Plan circular pier uses radius 0.225 (half of 0.45m) on STEEL_MAIN layer
    expect(dxf).toMatch(/CIRCLE\r?\n8\r?\nSTEEL_MAIN\r?\n10\r?\n[^\r\n]+\r?\n20\r?\n[^\r\n]+\r?\n30\r?\n0\r?\n40\r?\n0\.225/);
  });

  it("emits diagonal arch web struts on STEEL_SEC for curved arches when hasArchWebStruts is true", () => {
    const withoutWebs = buildGreenhouseDxf({
      ...sampleInput,
      roofShape: "Curve",
      hasArchWebStruts: false,
    });
    const withWebs = buildGreenhouseDxf({
      ...sampleInput,
      roofShape: "Curve",
      hasArchWebStruts: true,
    });
    const countSteelSecLines = (dxf: string) =>
      (dxf.match(/LINE\r?\n8\r?\nSTEEL_SEC\r?\n/g) || []).length;
    // 2 spans * 2 diagonal web struts = 4 extra STEEL_SEC lines in Section A-A
    expect(countSteelSecLines(withWebs) - countSteelSecLines(withoutWebs)).toBe(4);
  });
});
