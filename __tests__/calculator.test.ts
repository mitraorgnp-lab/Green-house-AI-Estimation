import { describe, expect, it } from "vitest";
import {
  calculateGreenhouseEstimate,
  computeStructuralGeometry,
  MAX_COLUMN_SPACING_M,
} from "../lib/calculator";
import { buildOrderBoqCsv } from "../lib/csv-export";
import {
  amountInNepaleseWords,
  formatNPR,
  isValidNepalPan,
  NEPAL_DISTRICTS,
  ropaniAanaToSqm,
  bighaKatthaToSqm,
  sqmToKatthaString,
  sqmToRopaniAanaString,
} from "../lib/nepal-format";
import { greenhouseOrderSchema, quickOrderPatchSchema } from "../lib/validation";
import type { CalculationInput, MasterCatalog } from "../lib/types";

const mockCatalog: MasterCatalog = {
  pipes: [
    {
      id: "gi-col",
      materialType: "GI Pipe",
      name: 'GI Pipe 2" (60mm)',
      outerDiameterMm: 60.3,
      thicknessMm: 2.5,
      standardLengthM: 6.0,
      weightPerMeterKg: 4.0,
      unit: "pcs",
      rateNPR: 4200,
      usageRole: "Main Column",
      isActive: true,
    },
    {
      id: "gi-arch",
      materialType: "GI Pipe",
      name: 'GI Pipe 1.5" (48mm)',
      outerDiameterMm: 48.3,
      thicknessMm: 2.0,
      standardLengthM: 6.0,
      weightPerMeterKg: 2.4,
      unit: "pcs",
      rateNPR: 2750,
      usageRole: "Arch / Truss",
      isActive: true,
    },
    {
      id: "gi-purlin",
      materialType: "GI Pipe",
      name: 'GI Pipe 1" (33.7mm)',
      outerDiameterMm: 33.7,
      thicknessMm: 1.8,
      standardLengthM: 6.0,
      weightPerMeterKg: 1.5,
      unit: "meter",
      rateNPR: 300,
      usageRole: "Purlin",
      isActive: true,
    },
    {
      id: "gi-brace",
      materialType: "GI Pipe",
      name: 'GI Pipe 3/4" (26.9mm)',
      outerDiameterMm: 26.9,
      thicknessMm: 1.6,
      standardLengthM: 6.0,
      weightPerMeterKg: 1.0,
      unit: "kg",
      rateNPR: 210,
      usageRole: "Bracing",
      isActive: true,
    },
    {
      id: "gi-door",
      materialType: "GI Pipe",
      name: 'GI Square 1.5"',
      outerDiameterMm: 40,
      thicknessMm: 1.8,
      standardLengthM: 6.0,
      weightPerMeterKg: 2.1,
      unit: "pcs",
      rateNPR: 2400,
      usageRole: "Door Frame",
      isActive: true,
    },
  ],
  polymers: [
    {
      id: "poly-200",
      name: "200 Micron UV Stabilized Clear",
      thicknessMicron: 200,
      rollWidthM: 9.0,
      ratePerSqmNPR: 115,
      warrantyYears: 5,
      isActive: true,
    },
  ],
  meshes: [
    {
      id: "mesh-40",
      name: "40-Mesh Insect Net",
      meshCategory: "Insect Net",
      rollWidthM: 3.0,
      ratePerSqmNPR: 95,
      isActive: true,
    },
  ],
  accessories: [
    {
      id: "acc-1",
      code: "C_PROFILE",
      name: "GI C-Profile",
      unit: "meter",
      rateNPR: 95,
      defaultFormulaRule: "PERIMETER_AND_GABLES",
      formulaMultiplier: 1,
      isActive: true,
    },
    {
      id: "acc-2",
      code: "ZIGZAG_WIRE",
      name: "Zigzag Spring Wire",
      unit: "meter",
      rateNPR: 42,
      defaultFormulaRule: "LOCKING_WIRE",
      formulaMultiplier: 1,
      isActive: true,
    },
    {
      id: "acc-3",
      code: "PIPE_CLAMP",
      name: "GI Pipe Clamps",
      unit: "pcs",
      rateNPR: 110,
      defaultFormulaRule: "COLUMN_PURLIN_INTERSECTIONS",
      formulaMultiplier: 1,
      isActive: true,
    },
    {
      id: "acc-4",
      code: "NUT_BOLTS",
      name: "Nut-Bolts & Screws",
      unit: "kg",
      rateNPR: 480,
      defaultFormulaRule: "HARDWARE_PER_COLUMN",
      formulaMultiplier: 1,
      isActive: true,
    },
    {
      id: "acc-5",
      code: "APRON_SHEET",
      name: "UV Apron Sheet",
      unit: "sqm",
      rateNPR: 90,
      defaultFormulaRule: "PERIMETER_APRON",
      formulaMultiplier: 1,
      isActive: true,
    },
    {
      id: "acc-6",
      code: "FOUNDATION_CONCRETE",
      name: "Foundation Cement Mix",
      unit: "bag",
      rateNPR: 780,
      defaultFormulaRule: "FOOTINGS_PER_COLUMN",
      formulaMultiplier: 1,
      isActive: true,
    },
    {
      id: "acc-7",
      code: "DOOR_KIT",
      name: "Sliding Entry Door Kit",
      unit: "set",
      rateNPR: 12500,
      defaultFormulaRule: "FIXED_PER_ORDER",
      formulaMultiplier: 1,
      isActive: true,
    },
    {
      id: "acc-8",
      code: "GUTTER_CHANNEL",
      name: "GI Valley Gutter Channel",
      unit: "meter",
      rateNPR: 450,
      defaultFormulaRule: "MULTISPAN_VALLEY_LENGTH",
      formulaMultiplier: 1,
      isActive: true,
    },
  ],
  drips: [
    {
      id: "d-main",
      code: "MAINLINE_PIPE",
      name: "Mainline HDPE 50mm",
      unit: "meter",
      rateNPR: 185,
      category: "Mainline",
      isActive: true,
    },
    {
      id: "d-sub",
      code: "SUBMAIN_PIPE",
      name: "Sub-main PVC 32mm",
      unit: "meter",
      rateNPR: 110,
      category: "Sub-main",
      isActive: true,
    },
    {
      id: "d-lat",
      code: "DRIP_LATERAL_30",
      name: "16mm Drip Lateral 30cm",
      unit: "meter",
      rateNPR: 28,
      category: "Lateral",
      isActive: true,
    },
    {
      id: "d-filter",
      code: "SCREEN_FILTER",
      name: "Screen Filter",
      unit: "pcs",
      rateNPR: 3800,
      category: "Filtration",
      isActive: true,
    },
    {
      id: "d-venturi",
      code: "VENTURI_INJECTOR",
      name: "Venturi Injector",
      unit: "set",
      rateNPR: 4500,
      category: "Fertigation",
      isActive: true,
    },
    {
      id: "d-valve",
      code: "CONTROL_VALVE",
      name: "Control Valve",
      unit: "pcs",
      rateNPR: 650,
      category: "Valves",
      isActive: true,
    },
    {
      id: "d-grom",
      code: "GROMMET_TAKEOFF",
      name: "Grommet & Take-off",
      unit: "pcs",
      rateNPR: 22,
      category: "Fittings",
      isActive: true,
    },
    {
      id: "d-end",
      code: "END_CAP",
      name: "End Cap",
      unit: "pcs",
      rateNPR: 12,
      category: "Fittings",
      isActive: true,
    },
    {
      id: "d-tank",
      code: "WATER_TANK_PUMP",
      name: "Water Tank + Pump",
      unit: "set",
      rateNPR: 38500,
      category: "Pump & Tank",
      isActive: true,
    },
  ],
  settings: {
    id: "default",
    companyName: "Test AgroTech",
    companyTagline: "Test",
    companyAddress: "Lalitpur, Nepal",
    companyPhone: "9800000000",
    companyEmail: "test@example.com",
    companyPanVat: "604829153",
    transportMode: "FLAT",
    transportRateNPR: 15000,
    insuranceMode: "PERCENT",
    insuranceRate: 1.5,
    laborMode: "PER_SQM",
    laborRateNPR: 220,
    vatRatePercent: 13,
    vatEnabledByDefault: true,
    pipeWastagePercent: 5,
    filmWastagePercent: 10,
    defaultQuotationValidityDays: 30,
  },
};

const baseInput: CalculationInput = {
  fieldType: "Open Plain Field",
  lengthM: 24,
  widthM: 8,
  gutterHeightM: 3.0,
  ridgeHeightM: 4.5,
  roofShape: "V",
  columnSpacingM: 3.0,
  maxSpanWidthM: 8.0,
  pipeMaterialType: "GI Pipe",
  columnPipeId: "gi-col",
  trussPipeId: "gi-arch",
  purlinPipeId: "gi-purlin",
  bracingPipeId: "gi-brace",
  doorPipeId: "gi-door",
  polymerId: "poly-200",
  meshId: "mesh-40",
  sidewallVentHeightM: 2.0,
  apronHeightM: 0.7,
  includeDrip: true,
  bedSpacingM: 1.2,
  dripLinesPerBed: 2,
  dripLateralId: "d-lat",
  mainlineDistanceM: 10,
  includeFertigation: true,
  includeWaterTank: false,
  transportEnabled: true,
  transportMode: "FLAT",
  transportValue: 15000,
  insuranceEnabled: true,
  insuranceMode: "PERCENT",
  insuranceValue: 1.5,
  laborMode: "PER_SQM",
  laborRateNPR: 220,
  discountMode: "PERCENT",
  discountValue: 0,
  vatEnabled: true,
  vatRatePercent: 13,
};

describe("Greenhouse Parametric BOQ Calculator", () => {
  it("enforces hard pillar spacing constraint <= 3.0m", () => {
    expect(() =>
      computeStructuralGeometry({ ...baseInput, columnSpacingM: 3.1 })
    ).toThrow(/cannot exceed 3\.0 meters/i);

    expect(() =>
      computeStructuralGeometry({ ...baseInput, columnSpacingM: 0 })
    ).toThrow();

    const valid = computeStructuralGeometry({
      ...baseInput,
      columnSpacingM: MAX_COLUMN_SPACING_M,
    });
    expect(valid.numBaysLength).toBe(8);
    expect(valid.numPillarLinesLength).toBe(9);
    expect(valid.effectiveBaySpacingM).toBe(3.0);
    expect(valid.totalColumns).toBe(18); // 9 lines x 2 rows
  });

  it("handles non-divisible lengths by rounding bays up so spacing stays <= 3m", () => {
    const geom = computeStructuralGeometry({
      ...baseInput,
      lengthM: 25,
      columnSpacingM: 3.0,
    });
    expect(geom.numBaysLength).toBe(9); // ceil(25/3) = 9
    expect(geom.effectiveBaySpacingM).toBeLessThanOrEqual(3.0);
    expect(geom.effectiveBaySpacingM).toBeCloseTo(2.78, 2);
  });

  it("computes V-Shape gable roof rafters accurately via Pythagoras", () => {
    // spanWidth = 8m -> halfSpan = 4m, rise = 4.5 - 3.0 = 1.5m -> slope = sqrt(16 + 2.25) = sqrt(18.25) = 4.27200187 -> 2x = 8.54m
    const geom = computeStructuralGeometry({ ...baseInput, roofShape: "V" });
    expect(geom.roofSpanSurfaceLengthM).toBeCloseTo(2 * Math.hypot(4, 1.5), 2);
    expect(geom.gableAreaPerSpanM2).toBeCloseTo(0.5 * 8 * 1.5, 2);
    expect(geom.roofSlopeAngleDeg).toBeCloseTo(20.56, 1);
    expect(geom.archRadiusM).toBeNull();
  });

  it("computes Curved Arch roof arc length accurately and longer than V-shape for same span & rise", () => {
    const vGeom = computeStructuralGeometry({ ...baseInput, roofShape: "V" });
    const cGeom = computeStructuralGeometry({ ...baseInput, roofShape: "Curve" });

    // For chord c=8, rise h=1.5: R = 0.75 + 64/12 = 6.0833m, theta = 4*atan(3/8) = 1.43508 rad -> arc = 8.73m
    expect(cGeom.archRadiusM).toBeCloseTo(6.08, 2);
    expect(cGeom.roofSpanSurfaceLengthM).toBeCloseTo(8.73, 2);
    expect(cGeom.roofSpanSurfaceLengthM).toBeGreaterThan(vGeom.roofSpanSurfaceLengthM);
    expect(cGeom.gableAreaPerSpanM2).toBeGreaterThan(vGeom.gableAreaPerSpanM2);
  });

  it("supports multi-span geometry and adds valley gutter channel when width > maxSpanWidth", () => {
    const res = calculateGreenhouseEstimate(
      { ...baseInput, widthM: 16, maxSpanWidthM: 8 },
      mockCatalog
    );
    expect(res.geometry.numSpansWidth).toBe(2);
    expect(res.geometry.numPillarLinesWidth).toBe(3);
    expect(res.geometry.totalColumns).toBe(27); // 9 lines x 3 rows
    expect(res.coveringBoq.some((i) => i.id === "cov-gutter")).toBe(true);
  });

  it("applies Terraced / Hilly Land engineering adjustments (deeper footings & more bracing)", () => {
    const plain = calculateGreenhouseEstimate(
      { ...baseInput, fieldType: "Open Plain Field" },
      mockCatalog
    );
    const hilly = calculateGreenhouseEstimate(
      { ...baseInput, fieldType: "Terraced / Hilly Land" },
      mockCatalog
    );

    expect(hilly.geometry.foundationDepthM).toBe(0.75);
    expect(plain.geometry.foundationDepthM).toBe(0.6);

    const plainBrace = plain.structureBoq.find((i) => i.id === "struct-bracing")!;
    const hillyBrace = hilly.structureBoq.find((i) => i.id === "struct-bracing")!;
    expect(hillyBrace.netLengthM).toBeGreaterThan(plainBrace.netLengthM);

    const plainCement = plain.coveringBoq.find((i) => i.id === "cov-foundation")!;
    const hillyCement = hilly.coveringBoq.find((i) => i.id === "cov-foundation")!;
    expect(hillyCement.qty).toBeGreaterThan(plainCement.qty);
  });

  it("supports pcs, meter, and kg pricing units in Structure BOQ", () => {
    const res = calculateGreenhouseEstimate(baseInput, mockCatalog);
    const col = res.structureBoq.find((i) => i.id === "struct-columns")!;
    const purlin = res.structureBoq.find((i) => i.id === "struct-purlins")!;
    const brace = res.structureBoq.find((i) => i.id === "struct-bracing")!;

    expect(col.amountNPR).toBeCloseTo(col.pieces6m * col.rateNPR, 2);
    expect(purlin.amountNPR).toBeCloseTo(purlin.qtyMeters * purlin.rateNPR, 2);
    expect(brace.amountNPR).toBeCloseTo(brace.estimatedWeightKg * brace.rateNPR, 2);
  });

  it("computes Drip Irrigation BOQ when enabled and omits it when disabled", () => {
    const withDrip = calculateGreenhouseEstimate(
      { ...baseInput, includeDrip: true, includeWaterTank: true },
      mockCatalog
    );
    expect(withDrip.geometry.numDripBeds).toBe(6); // floor((8 - 0.8) / 1.2) = 6
    expect(withDrip.geometry.totalDripLines).toBe(12); // 6 beds x 2 lines
    expect(withDrip.dripBoq.length).toBe(9);
    expect(withDrip.summary.dripSubtotalNPR).toBeGreaterThan(0);

    const withoutDrip = calculateGreenhouseEstimate(
      { ...baseInput, includeDrip: false },
      mockCatalog
    );
    expect(withoutDrip.dripBoq.length).toBe(0);
    expect(withoutDrip.summary.dripSubtotalNPR).toBe(0);
  });

  it("toggles 13% VAT, discount, transport, insurance and computes Grand Total & Cost/sq.m accurately", () => {
    const withVat = calculateGreenhouseEstimate(
      { ...baseInput, vatEnabled: true, vatRatePercent: 13, discountMode: "PERCENT", discountValue: 5 },
      mockCatalog
    );
    const withoutVat = calculateGreenhouseEstimate(
      { ...baseInput, vatEnabled: false, vatRatePercent: 13, discountMode: "PERCENT", discountValue: 5 },
      mockCatalog
    );

    expect(withVat.summary.discountAmountNPR).toBeCloseTo(
      withVat.summary.subTotalNPR * 0.05,
      2
    );
    expect(withVat.summary.vatAmountNPR).toBeCloseTo(
      withVat.summary.taxableAmountNPR * 0.13,
      2
    );
    expect(withVat.summary.grandTotalNPR).toBeCloseTo(
      withVat.summary.taxableAmountNPR + withVat.summary.vatAmountNPR,
      2
    );
    expect(withoutVat.summary.vatAmountNPR).toBe(0);
    expect(withoutVat.summary.grandTotalNPR).toBe(withoutVat.summary.taxableAmountNPR);
    expect(withVat.summary.costPerSqmNPR).toBeCloseTo(
      withVat.summary.grandTotalNPR / 192,
      2
    );
  });

  it("applies manual line-item overrides cleanly and flags overridden count", () => {
    const res = calculateGreenhouseEstimate(
      {
        ...baseInput,
        overrides: {
          "cov-polymer": { qty: 300, rateNPR: 120, note: "Negotiated bulk roll rate" },
          "struct-columns": { qty: 15 },
        },
      },
      mockCatalog
    );
    const polymer = res.coveringBoq.find((i) => i.id === "cov-polymer")!;
    expect(polymer.isOverridden).toBe(true);
    expect(polymer.qty).toBe(300);
    expect(polymer.rateNPR).toBe(120);
    expect(polymer.amountNPR).toBe(36000);

    const cols = res.structureBoq.find((i) => i.id === "struct-columns")!;
    expect(cols.isOverridden).toBe(true);
    expect(cols.pieces6m).toBe(15);
    expect(res.summary.overriddenCount).toBe(2);
  });
});

describe("Nepal Formatting, PAN & Land Conversion Helpers", () => {
  it("formats NPR using Nepali/South Asian comma grouping", () => {
    expect(formatNPR(450000)).toBe("NPR 4,50,000.00");
    expect(formatNPR(12345678.5)).toBe("NPR 1,23,45,678.50");
    expect(formatNPR(950, { decimals: 0 })).toBe("NPR 950");
  });

  it("converts NPR amount into Nepalese words (Lakh / Crore)", () => {
    expect(amountInNepaleseWords(450000)).toBe(
      "Nepalese Rupees Four Lakh Fifty Thousand Only"
    );
    expect(amountInNepaleseWords(1250425.5)).toBe(
      "Nepalese Rupees Twelve Lakh Fifty Thousand Four Hundred Twenty Five and Fifty Paisa Only"
    );
  });

  it("validates 9-digit Nepal PAN (optional for individuals)", () => {
    expect(isValidNepalPan("")).toBe(true);
    expect(isValidNepalPan("604829153")).toBe(true);
    expect(isValidNepalPan("12345")).toBe(false);
    expect(isValidNepalPan("60482915A")).toBe(false);
  });

  it("converts Ropani/Aana and Bigha/Kattha to sq.m", () => {
    expect(ropaniAanaToSqm(1, 0, 0)).toBeCloseTo(508.737, 2);
    expect(bighaKatthaToSqm(0, 1, 0)).toBeCloseTo(338.63, 2);
  });

  it("handles paisa rounding overflow at .999 without undefined words", () => {
    expect(amountInNepaleseWords(99.999)).toBe("Nepalese Rupees One Hundred Only");
    expect(amountInNepaleseWords(331486.63)).toBe(
      "Nepalese Rupees Three Lakh Thirty One Thousand Four Hundred Eighty Six and Sixty Three Paisa Only"
    );
  });

  it("neutralizes CSV formula injection in string cells while preserving negative numbers", () => {
    const res = calculateGreenhouseEstimate(
      { ...baseInput, discountMode: "FLAT", discountValue: 5000 },
      mockCatalog
    );
    const csv = buildOrderBoqCsv({
      quoteNumber: "GH-2026-TEST",
      companyName: "Test Agro",
      clientName: "=SUM(A1:A2)",
      clientPanNo: "604829153",
      clientAddress: "+123 Test St",
      clientDistrict: "Kaski",
      dimensionsLabel: "24m x 8m",
      structureBoq: res.structureBoq,
      coveringBoq: res.coveringBoq,
      dripBoq: res.dripBoq,
      summary: res.summary,
    });
    expect(csv).toContain("'=SUM(A1:A2)");
    expect(csv).toContain("'+123 Test St");
    expect(csv).toContain(",-5000");
    expect(csv).not.toContain(",'-5000");
  });

  it("lists all 77 unique Nepal districts", () => {
    expect(NEPAL_DISTRICTS).toHaveLength(77);
    expect(new Set(NEPAL_DISTRICTS).size).toBe(77);
  });

  it("rolls over Ropani/Aana and Bigha/Kattha conversions cleanly without 16.0 Aana", () => {
    expect(sqmToRopaniAanaString(0)).toBe("0.00 Aana");
    expect(sqmToRopaniAanaString(-10)).toBe("0.00 Aana");
    expect(sqmToRopaniAanaString(508.7)).toBe("1 Ropani 0.0 Aana");
    expect(sqmToRopaniAanaString(1017.4)).toBe("2 Ropani 0.0 Aana");
    expect(sqmToKatthaString(0)).toBe("0.00 Kattha");
    expect(sqmToKatthaString(6772.63)).toBe("1 Bigha 0.0 Kattha");
  });

  it("preserves Seal Polymer GSM unit in Full BOQ covering specification", () => {
    const gsmCatalog: MasterCatalog = {
      ...mockCatalog,
      polymers: [
        {
          id: "seal-200",
          name: "200 GSM Seal Polymer",
          polymerCategory: "Seal Polymer",
          specValue: 200,
          specUnit: "GSM",
          thicknessMicron: 200,
          rollWidthM: 9.0,
          ratePerSqmNPR: 105,
          warrantyYears: 3,
          isActive: true,
        },
      ],
    };
    const res = calculateGreenhouseEstimate(
      { ...baseInput, polymerId: "seal-200" },
      gsmCatalog
    );
    const poly = res.coveringBoq.find((i) => i.id === "cov-polymer")!;
    expect(poly.specification).toContain("200 GSM");
    expect(poly.specification).not.toContain("micron");
  });

  it("enforces discount <= 100%, valid orderDate, and safe quick-patch overrides", () => {
    const baseOrder = {
      clientName: "Test Farm",
      clientPanNo: "604829153",
      clientPhone: "9800000000",
      clientAddress: "Pokhara-17",
      clientDistrict: "Kaski",
      orderDate: "2026-12-31",
      fieldType: "Open Plain Field",
      lengthM: 24,
      widthM: 8,
      gutterHeightM: 3,
      ridgeHeightM: 4.5,
      roofShape: "Curve",
      columnSpacingM: 3,
      pipeMaterialType: "GI Pipe",
      columnPipeId: "gi-col",
      trussPipeId: "gi-arch",
      purlinPipeId: "gi-purlin",
      bracingPipeId: "gi-brace",
      polymerId: "poly-200",
      meshId: "mesh-40",
      discountMode: "PERCENT",
      discountValue: 120,
    };

    expect(greenhouseOrderSchema.safeParse(baseOrder).success).toBe(false);
    expect(
      greenhouseOrderSchema.safeParse({
        ...baseOrder,
        discountValue: 10,
        orderDate: "not-a-date",
      }).success
    ).toBe(false);
    expect(
      greenhouseOrderSchema.safeParse({ ...baseOrder, discountValue: 10 }).success
    ).toBe(true);

    expect(
      quickOrderPatchSchema.safeParse({
        _patchMode: "quick",
        overrides: { "cov-polymer": { qty: -5 } },
      }).success
    ).toBe(false);
    expect(
      quickOrderPatchSchema.safeParse({
        _patchMode: "quick",
        overrides: { "cov-polymer": { rateNPR: -100 } },
      }).success
    ).toBe(false);
    expect(
      quickOrderPatchSchema.safeParse({
        _patchMode: "quick",
        status: "Approved",
        vatEnabled: false,
      }).success
    ).toBe(true);
  });

  it("allocates unspliced 6m stock lengths for columns and uses semi-ellipse parity for tall arches", () => {
    // 24 x 8m has 18 columns of 3.60m (3.0m gutter + 0.6m footing) -> 1 col/6m tube -> 18 stock lengths
    const res = calculateGreenhouseEstimate(baseInput, mockCatalog);
    const cols = res.structureBoq.find((i) => i.id === "struct-columns")!;
    expect(cols.pieces6m).toBe(18);
    expect(cols.formulaNote).toContain("unspliced stock");
    expect(res.summary.installedSteelWeightKg).toBeDefined();
    expect(res.summary.installedSteelWeightKg!).toBeLessThan(res.summary.totalSteelWeightKg);

    // Tall arch: 4m span, 3m gutter, 6m ridge (rise 3m > halfSpan 2m) -> Ramanujan semi-ellipse ~7.93m
    const tall = computeStructuralGeometry({
      ...baseInput,
      widthM: 4,
      gutterHeightM: 3,
      ridgeHeightM: 6,
      roofShape: "Curve",
    });
    expect(tall.archRadiusM).toBeNull();
    expect(tall.roofSpanSurfaceLengthM).toBeCloseTo(7.93, 1);

    // Half-up paisa rounding on 1.5% insurance for 12 x 8m arch, 2m bays
    const halfUp = calculateGreenhouseEstimate(
      { ...baseInput, lengthM: 12, widthM: 8, columnSpacingM: 2, roofShape: "Curve" },
      mockCatalog
    );
    const base =
      halfUp.summary.materialSubtotalNPR +
      halfUp.summary.laborCostNPR +
      halfUp.summary.transportCostNPR;
    expect(halfUp.summary.insuranceCostNPR).toBe(
      Math.round((base * 1.5 + 1e-9)) / 100
    );

    // Cutting-stock parity in Full BOQ: 20 x 5m house diagonal bracing each needs its own 6m stock bar
    const boq100 = calculateGreenhouseEstimate(
      { ...baseInput, lengthM: 20, widthM: 5, gutterHeightM: 3.0, ridgeHeightM: 4.0, roofShape: "Curve" },
      mockCatalog
    );
    expect(boq100.structureBoq.find((i) => i.id === "struct-columns")!.pieces6m).toBe(16);
    expect(boq100.structureBoq.find((i) => i.id === "struct-roof-arches")!.pieces6m).toBe(8);
    expect(boq100.structureBoq.find((i) => i.id === "struct-bracing")!.pieces6m).toBeGreaterThanOrEqual(8);
  });
});
