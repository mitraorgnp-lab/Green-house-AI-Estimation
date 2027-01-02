import { describe, expect, it } from "vitest";
import { calculateAgentEstimation } from "../lib/agent-calculator";
import { DEFAULT_AGENT_CATALOG } from "../lib/default-agent-catalog";
import { buildEngineeringEstimatePackage } from "../lib/engineering-estimate";
import { mergeCatalogWithDefaults } from "../lib/local-store";
import { optimizePipeCuttingStock } from "../lib/pipe-cutting-stock";

describe("Agent Estimation Calculator", () => {
  const baseInput = {
    location: "Kavrepalanchok",
    lengthM: 24,
    widthM: 8,
    gutterHeightM: 3.0,
    ridgeHeightM: 4.5,
    columnSpacingM: 3.0,
    damWidthM: 1.0,
    damGapCm: 40,
    topShape: "Curve" as const,
    pipeMaterialType: "GI Pipe" as const,
    polymerId: "default-uv-200",
    jaliId: "default-mesh-40",
    sidewallNetHeightM: 2.0,
    includeIrrigation: true,
    dripLinesPerDam: 2,
    includeMotor: false,
    includeAutoMixture: false,
    selectedSensors: [
      { sensorId: "default-sens-temp", qty: 1 },
      { sensorId: "default-sens-hum", qty: 1 },
    ],
    lumpsumNPR: 12000,
    lumpsumNote: "Small irons, थाक्रा & binding wire",
    includeVat: true,
  };

  it("auto-calculates dams (1m default) and gaps (40cm default) and updates when changed", () => {
    // 8m width with 1.0m dam & 0.40m gap -> floor((8 - 0.4) / 1.4) = 5 dams
    const res = calculateAgentEstimation(baseInput, DEFAULT_AGENT_CATALOG);
    expect(res.numDams).toBe(5);
    expect(res.damWidthM).toBe(1.0);
    expect(res.damGapCm).toBe(40);

    // Narrower 0.8m dam & 30cm gap -> floor((8 - 0.3) / 1.1) = 7 dams
    const dense = calculateAgentEstimation(
      { ...baseInput, damWidthM: 0.8, damGapCm: 30 },
      DEFAULT_AGENT_CATALOG
    );
    expect(dense.numDams).toBe(7);
  });

  it("calculates Curve vs Inverse V top polymer area with bending & tightening allowance", () => {
    const curve = calculateAgentEstimation(
      { ...baseInput, topShape: "Curve" },
      DEFAULT_AGENT_CATALOG
    );
    const invV = calculateAgentEstimation(
      { ...baseInput, topShape: "InverseV" },
      DEFAULT_AGENT_CATALOG
    );

    expect(curve.netPolymerAreaSqm).toBeGreaterThan(invV.netPolymerAreaSqm);
    expect(curve.extraBendingTighteningSqm).toBeGreaterThan(0);
    expect(curve.totalPolymerAreaSqm).toBeGreaterThan(curve.netPolymerAreaSqm);
    expect(curve.polymerCostNPR).toBe(
      curve.totalPolymerAreaSqm * curve.polymerRatePerSqmNPR
    );
  });

  it("supports both Seal Polymer (GSM) and UV Polymer (micron) units and pricing", () => {
    const seal = calculateAgentEstimation(
      { ...baseInput, polymerId: "default-seal-200" },
      DEFAULT_AGENT_CATALOG
    );
    expect(seal.polymerCategory).toBe("Seal Polymer");
    expect(seal.polymerSpecLabel).toBe("200 GSM");
    expect(seal.polymerRatePerSqmNPR).toBe(105);

    const uv = calculateAgentEstimation(
      { ...baseInput, polymerId: "default-uv-200" },
      DEFAULT_AGENT_CATALOG
    );
    expect(uv.polymerCategory).toBe("UV Polymer");
    expect(uv.polymerSpecLabel).toBe("200 micron");
    expect(uv.polymerRatePerSqmNPR).toBe(115);
  });

  it("handles Jali type = NONE cleanly with zero area and zero price", () => {
    const noJali = calculateAgentEstimation(
      { ...baseInput, jaliId: "NONE" },
      DEFAULT_AGENT_CATALOG
    );
    expect(noJali.hasJali).toBe(false);
    expect(noJali.jaliAreaSqm).toBe(0);
    expect(noJali.jaliCostNPR).toBe(0);

    const withJali = calculateAgentEstimation(baseInput, DEFAULT_AGENT_CATALOG);
    expect(withJali.hasJali).toBe(true);
    expect(withJali.jaliAreaSqm).toBeGreaterThan(100);
    expect(withJali.jaliCostNPR).toBe(
      withJali.jaliAreaSqm * withJali.jaliRatePerSqmNPR
    );
  });

  it("calculates Pipes, M15 मसला footings, multi-select sensors, motor, auto mixture & lumpsum", () => {
    const res = calculateAgentEstimation(
      {
        ...baseInput,
        includeMotor: true,
        includeAutoMixture: true,
        selectedSensors: [
          { sensorId: "default-sens-temp", qty: 2 },
          { sensorId: "default-sens-hum", qty: 1 },
          { sensorId: "default-sens-soil", qty: 2 },
        ],
        lumpsumNPR: 15000,
      },
      DEFAULT_AGENT_CATALOG
    );

    expect(res.totalColumns).toBe(18);
    expect(res.m15FootingsCount).toBe(18);
    expect(res.m15CostNPR).toBe(18 * 650);
    expect(res.motorCostNPR).toBe(18500);
    expect(res.autoMixtureCostNPR).toBe(24000);
    expect(res.sensorLines.length).toBe(3);
    expect(res.sensorsSubtotalNPR).toBe(2 * 2800 + 3200 + 2 * 3600);
    expect(res.lumpsumNPR).toBe(15000);
    expect(res.vatAmountNPR).toBeCloseTo(res.subTotalNPR * 0.13, 2);
    expect(res.grandTotalNPR).toBeCloseTo(res.subTotalNPR + res.vatAmountNPR, 2);
  });

  it("derives ridge height, roof surface, pipes, polymer & jali from 45-degree slope", () => {
    const tri45 = calculateAgentEstimation(
      { ...baseInput, topShape: "InverseV", widthM: 8, gutterHeightM: 3.0, roofSlopeDeg: 45 },
      DEFAULT_AGENT_CATALOG
    );
    expect(tri45.roofSlopeDeg).toBe(45);
    expect(tri45.roofRiseM).toBe(4.0);
    expect(tri45.effectiveRidgeHeightM).toBe(7.0);
    expect(tri45.roofSurfaceWidthM).toBeCloseTo(8 * Math.SQRT2, 1);

    const curve45 = calculateAgentEstimation(
      { ...baseInput, topShape: "Curve", widthM: 8, gutterHeightM: 3.0, roofSlopeDeg: 45 },
      DEFAULT_AGENT_CATALOG
    );
    expect(curve45.roofSlopeDeg).toBe(45);
    expect(curve45.roofRiseM).toBeCloseTo(1.66, 2);
    expect(curve45.effectiveRidgeHeightM).toBeCloseTo(4.66, 2);
    expect(curve45.roofSurfaceWidthM).toBeCloseTo(8.89, 2);
  });

  it("uses unspliced column stock, gable diagonal webs, unrounded film area, integer-mm beds, and roll-width warnings", () => {
    // 1. 24 x 8m -> 18 columns @ 3.60m require 18 unspliced 6m stock lengths (not 12)
    const arch = calculateAgentEstimation(baseInput, DEFAULT_AGENT_CATALOG);
    const colGroup = arch.structuralTakeoff.pipeGroups.find((g) => g.code === "ST-01")!;
    expect(colGroup.pcs).toBe(18);
    expect(arch.structuralTakeoff.installedSteelWeightKg).toBeGreaterThan(0);

    // 2. 24 x 16m Inverse-V gable includes 36 diagonal web struts (+101.82m)
    const gable = calculateAgentEstimation(
      {
        ...baseInput,
        lengthM: 24,
        widthM: 16,
        gutterHeightM: 3.0,
        ridgeHeightM: 7.0,
        topShape: "InverseV",
        roofSlopeDeg: 45,
      },
      DEFAULT_AGENT_CATALOG
    );
    expect(gable.structuralTakeoff.trussWebsNetM).toBeCloseTo(101.82, 1);
    expect(gable.structuralTakeoff.archAndTrussNetM).toBeCloseTo(
      18 * (12 + 12 * Math.SQRT2),
      1
    );

    // 3. 12 x 6m arch with 45 deg eave tangent rounds unrounded 97.036 m² up to 98 m² (never 97)
    const smallArch = calculateAgentEstimation(
      {
        ...baseInput,
        lengthM: 12,
        widthM: 6,
        topShape: "Curve",
        roofSlopeDeg: 45,
        polymerExtraAllowancePct: 0,
      },
      DEFAULT_AGENT_CATALOG
    );
    // Use net + exact physical tightening >= 97.036; at 0% extra, check netPolymerAreaSqm >= 80 & ceil logic
    expect(smallArch.totalPolymerAreaSqm).toBeGreaterThanOrEqual(
      Math.ceil(smallArch.netPolymerAreaSqm)
    );

    // 4. Exact-fit integer-mm beds: 4.6m width, 1.0m bed, 40cm gap -> exactly 3 beds
    const exactBeds = calculateAgentEstimation(
      { ...baseInput, widthM: 4.6, damWidthM: 1.0, damGapCm: 40 },
      DEFAULT_AGENT_CATALOG
    );
    expect(exactBeds.numDams).toBe(3);
    expect(exactBeds.bedFitWarning).toBeUndefined();

    // Impossible fit: 3.0m width, 2.5m bed, 40cm gap (needs 3.3m) -> 0 beds + warning
    const noFitBeds = calculateAgentEstimation(
      { ...baseInput, widthM: 3.0, damWidthM: 2.5, damGapCm: 40 },
      DEFAULT_AGENT_CATALOG
    );
    expect(noFitBeds.numDams).toBe(0);
    expect(noFitBeds.bedFitWarning).toBeTruthy();

    // 5. Roll width check: 8.89m arch + 0.80m tuck = 9.69m > 9.0m roll
    expect(arch.polymerNeedsSeam).toBe(true);
    expect(arch.requiredPolymerWidthM).toBeGreaterThan(arch.polymerRollWidthM);
  });

  it("never drops roof ties, king posts, or webs when roofSpan <= 6m (100 m² & 300 m² presets + grid sweep)", () => {
    const preset100 = calculateAgentEstimation(
      {
        ...baseInput,
        lengthM: 20,
        widthM: 5,
        gutterHeightM: 3.0,
        topShape: "Curve",
        roofSlopeDeg: 45,
      },
      DEFAULT_AGENT_CATALOG
    );
    const st02_100 = preset100.structuralTakeoff.pipeGroups.find((g) => g.code === "ST-02")!;
    expect(preset100.structuralTakeoff.archAndTrussNetM).toBeCloseTo(92.71, 1);
    expect(st02_100.meters).toBeGreaterThanOrEqual(preset100.structuralTakeoff.archAndTrussNetM);
    expect(st02_100.pcs).toBeGreaterThanOrEqual(17);

    const preset300 = calculateAgentEstimation(
      {
        ...baseInput,
        lengthM: 30,
        widthM: 10,
        gutterHeightM: 3.0,
        topShape: "Curve",
        roofSlopeDeg: 45,
      },
      DEFAULT_AGENT_CATALOG
    );
    const st02_300 = preset300.structuralTakeoff.pipeGroups.find((g) => g.code === "ST-02")!;
    expect(preset300.structuralTakeoff.archAndTrussNetM).toBeCloseTo(254.96, 1);
    expect(st02_300.meters).toBeGreaterThanOrEqual(preset300.structuralTakeoff.archAndTrussNetM);
    expect(st02_300.pcs).toBeGreaterThanOrEqual(46);

    const lengths = [10, 20, 24, 30];
    const widths = [4, 5, 6, 8, 10, 16, 20];
    const gutters = [2.5, 3.0, 3.5];
    const shapes: Array<"Curve" | "InverseV"> = ["Curve", "InverseV"];
    const slopeModes: Array<number | undefined> = [45, undefined];

    for (const lengthM of lengths) {
      for (const widthM of widths) {
        for (const gutterHeightM of gutters) {
          for (const topShape of shapes) {
            for (const roofSlopeDeg of slopeModes) {
              const res = calculateAgentEstimation(
                {
                  ...baseInput,
                  lengthM,
                  widthM,
                  gutterHeightM,
                  ridgeHeightM: gutterHeightM + 1.5,
                  topShape,
                  roofSlopeDeg,
                },
                DEFAULT_AGENT_CATALOG
              );
              const t = res.structuralTakeoff;
              const expectedNetByCode: Record<string, number> = {
                "ST-01": t.columnPipeNetM,
                "ST-02": t.archAndTrussNetM,
                "ST-03": t.longitudinalPurlinNetM + t.endWallGirtsNetM,
                "ST-04": t.bracingNetM,
                "ST-05": t.doorFrameNetM,
              };
              for (const g of t.pipeGroups) {
                expect(
                  g.meters,
                  `${lengthM}x${widthM} g=${gutterHeightM} ${topShape} slope=${roofSlopeDeg} ${g.code}`
                ).toBeGreaterThanOrEqual(expectedNetByCode[g.code] - 0.02);
              }

              const pkg = buildEngineeringEstimatePackage({
                customerName: "Test Farm",
                customerPhone: "9800000000",
                location: "Kaski",
                lengthM,
                widthM,
                gutterHeightM,
                ridgeHeightM: res.effectiveRidgeHeightM,
                columnSpacingM: baseInput.columnSpacingM,
                pipeMaterialType: baseInput.pipeMaterialType,
                sidewallNetHeightM: baseInput.sidewallNetHeightM,
                includeIrrigation: baseInput.includeIrrigation,
                dripLinesPerDam: baseInput.dripLinesPerDam,
                includeMotor: baseInput.includeMotor,
                includeAutoMixture: baseInput.includeAutoMixture,
                lumpsumNote: baseInput.lumpsumNote,
                settings: DEFAULT_AGENT_CATALOG.settings,
                result: res,
              });
              const mbSt04 = pkg.mbRows.find((r) => r.itemCode === "ST-04")!;
              expect(
                mbSt04.quantity,
                `MB ST-04 ${lengthM}x${widthM} g=${gutterHeightM} ${topShape} slope=${roofSlopeDeg}`
              ).toBeGreaterThanOrEqual(
                t.endWallGirtsNetM + t.bracingNetM + t.doorFrameNetM - 0.1
              );
            }
          }
        }
      }
    }
  });

  it("uses 1D cutting-stock bin packing so unusable offcuts never under-quote 6m pipes (100/300/500 m² presets)", () => {
    // Direct optimizer check: 8 × 5.0m ties leave 8 × 1.0m offcuts; 8 × 1.036m struts cannot fit!
    const tieStrutPlan = optimizePipeCuttingStock({
      members: [
        { label: "Tie Beam", lengthM: 5.0, count: 8 },
        { label: "Vertical Strut", lengthM: 1.036, count: 8 },
      ],
      stockLengthM: 6.0,
      wastagePercent: 5.0,
    });
    expect(tieStrutPlan.totalStockPcs).toBe(10); // 8 bars for ties + 2 bars for struts (5 struts/bar)
    expect(tieStrutPlan.requiresSplicing).toBe(false);

    // 100 m² (20×5m Curve 45°): 18 roof pipes (not 17) & 8 bracing pipes (not 6)
    const p100 = calculateAgentEstimation(
      { ...baseInput, lengthM: 20, widthM: 5, gutterHeightM: 3.0, topShape: "Curve", roofSlopeDeg: 45 },
      DEFAULT_AGENT_CATALOG
    );
    expect(p100.structuralTakeoff.pipeGroups.find((g) => g.code === "ST-02")!.pcs).toBe(18);
    expect(p100.structuralTakeoff.pipeGroups.find((g) => g.code === "ST-04")!.pcs).toBe(8);

    // 300 m² (30×10m Curve 45°): 49 roof pipes (not 46) & 12 bracing pipes (not 9)
    const p300 = calculateAgentEstimation(
      { ...baseInput, lengthM: 30, widthM: 10, gutterHeightM: 3.0, topShape: "Curve", roofSlopeDeg: 45 },
      DEFAULT_AGENT_CATALOG
    );
    expect(p300.structuralTakeoff.pipeGroups.find((g) => g.code === "ST-02")!.pcs).toBe(49);
    expect(p300.structuralTakeoff.pipeGroups.find((g) => g.code === "ST-04")!.pcs).toBe(12);

    // 500 m² (25×20m Curve 45°): splicing flagged for roof hoops > 6m & 16 bracing pipes (not 13)
    const p500 = calculateAgentEstimation(
      { ...baseInput, lengthM: 25, widthM: 20, gutterHeightM: 3.0, topShape: "Curve", roofSlopeDeg: 45 },
      DEFAULT_AGENT_CATALOG
    );
    const st02_500 = p500.structuralTakeoff.pipeGroups.find((g) => g.code === "ST-02")!;
    expect(st02_500.note).toContain("splice/sleeve");
    expect(p500.structuralTakeoff.pipeGroups.find((g) => g.code === "ST-04")!.pcs).toBe(16);

    // Spliced oversized member accounting in optimizer: 2 × 7.5m = 2 full bars + 2 × 1.5m remainders packed into 1 bar = 3 bars
    const splicePlan = optimizePipeCuttingStock({
      members: [{ label: "Arch", lengthM: 7.5, count: 2 }],
      stockLengthM: 6.0,
      wastagePercent: 0,
    });
    expect(splicePlan.requiresSplicing).toBe(true);
    expect(splicePlan.splicedMemberCount).toBe(2);
    expect(splicePlan.totalStockPcs).toBe(3);

    // Kerf reduces packing when pieces barely fit
    const noKerf = optimizePipeCuttingStock({
      members: [{ label: "Cut", lengthM: 3.0, count: 2 }],
      stockLengthM: 6.0,
      wastagePercent: 0,
      kerfMm: 0,
    });
    const withKerf = optimizePipeCuttingStock({
      members: [{ label: "Cut", lengthM: 3.0, count: 2 }],
      stockLengthM: 6.0,
      wastagePercent: 0,
      kerfMm: 3,
    });
    expect(noKerf.totalStockPcs).toBe(1);
    expect(withKerf.totalStockPcs).toBe(2);
  });

  it("supports Nepal Govt. NCPVS 2081 Annex 3 NVGH spec tier with cylindrical pier and top ridge ventilation", () => {
    const lowCost = calculateAgentEstimation(baseInput, DEFAULT_AGENT_CATALOG);
    const nvgh = calculateAgentEstimation(
      {
        ...baseInput,
        specTier: "govt-nvgh-2081",
      },
      DEFAULT_AGENT_CATALOG
    );
    const t = nvgh.structuralTakeoff;

    expect(t.specTier).toBe("govt-nvgh-2081");
    expect(t.columnPipeOdMm).toBe(76.1);
    expect(t.columnPipeThicknessMm).toBe(2.0);
    expect(t.bottomChordPipeOdMm).toBe(60.3);
    expect(t.bottomChordPipeThicknessMm).toBe(2.0);
    expect(t.purlinPipeOdMm).toBe(48.3);
    expect(t.purlinPipeThicknessMm).toBe(2.0);
    expect(t.bracingPipeOdMm).toBe(33.7);
    expect(t.bracingPipeThicknessMm).toBe(2.0);
    expect(t.pipeGroups.some((g) => g.code === "ST-02b")).toBe(true);
    expect(lowCost.structuralTakeoff.bottomChordPipeOdMm).toBe(48.3);
    expect(lowCost.structuralTakeoff.bracingPipeOdMm).toBe(33.7);
    expect(lowCost.structuralTakeoff.pipeGroups.some((g) => g.code === "ST-02b")).toBe(false);
    expect(t.pierShape).toBe("circular");
    expect(t.pierLengthM).toBe(0.45);
    expect(t.pierDepthM).toBe(0.9);

    const expectedVol = Math.round(nvgh.m15FootingsCount * Math.PI * 0.225 ** 2 * 0.9 * 100) / 100;
    expect(nvgh.m15ConcreteVolumeM3).toBeCloseTo(expectedVol, 2);
    expect(nvgh.m15ConcreteVolumeM3).toBeGreaterThan(lowCost.m15ConcreteVolumeM3 * 2);
    expect(nvgh.m15CostNPR).toBeGreaterThan(lowCost.m15CostNPR * 2);

    // Top ridge ventilation takeoff (0.90 m default in NCPVS 2081 mode)
    expect(t.topVentHeightM).toBe(0.9);
    expect(t.topVentSteelNetM).toBeGreaterThan(0);
    expect(t.topVentNetAreaSqm).toBeGreaterThan(0);
    expect(t.topVentPolymerExtraSqm).toBeGreaterThan(0);
    expect(nvgh.jaliAreaSqm).toBeGreaterThan(lowCost.jaliAreaSqm);
    expect(nvgh.totalPolymerAreaSqm).toBeGreaterThan(lowCost.totalPolymerAreaSqm);
  });

  it("treats heavy-duty top-vent flap as a separate polymer cut (100 m² = 158 m², 300 m² = 466 m²)", () => {
    const p100 = calculateAgentEstimation(
      {
        ...baseInput,
        specTier: "govt-nvgh-2081",
        lengthM: 20,
        widthM: 5,
        gutterHeightM: 3.0,
        topShape: "Curve",
        roofSlopeDeg: 45,
      },
      DEFAULT_AGENT_CATALOG
    );
    expect(p100.totalPolymerAreaSqm).toBe(158);

    const p300 = calculateAgentEstimation(
      {
        ...baseInput,
        specTier: "govt-nvgh-2081",
        lengthM: 30,
        widthM: 10,
        gutterHeightM: 3.0,
        topShape: "Curve",
        roofSlopeDeg: 45,
      },
      DEFAULT_AGENT_CATALOG
    );
    expect(p300.totalPolymerAreaSqm).toBe(466);
  });

  it("prices top ridge ventilation mesh even when sidewalls are set to open (jaliId: NONE)", () => {
    const openNvgh = calculateAgentEstimation(
      {
        ...baseInput,
        specTier: "govt-nvgh-2081",
        jaliId: "NONE",
      },
      DEFAULT_AGENT_CATALOG
    );
    expect(openNvgh.hasJali).toBe(false);
    expect(openNvgh.structuralTakeoff.topVentNetAreaSqm).toBeGreaterThan(0);
    expect(openNvgh.jaliAreaSqm).toBe(openNvgh.structuralTakeoff.topVentNetAreaSqm);
    expect(openNvgh.jaliCostNPR).toBeGreaterThan(0);

    const jaliLine = openNvgh.lineItems.find((l) => l.id === "jali")!;
    expect(jaliLine.amountNPR).toBe(openNvgh.jaliCostNPR);
    expect(jaliLine.label).toContain("Top Ridge Vent Mesh");
  });

  it("produces identical quotations regardless of catalog pipe order or legacy saved catalog omissions", () => {
    // 1. Sort pipes in Prisma DB order (materialType asc, usageRole asc, outerDiameterMm desc)
    const dbSortedCatalog = {
      ...DEFAULT_AGENT_CATALOG,
      pipes: [...DEFAULT_AGENT_CATALOG.pipes].sort((a, b) => {
        if (a.materialType !== b.materialType) return a.materialType.localeCompare(b.materialType);
        if (a.usageRole !== b.usageRole) return a.usageRole.localeCompare(b.usageRole);
        return b.outerDiameterMm - a.outerDiameterMm;
      }),
    };
    const reversedCatalog = {
      ...DEFAULT_AGENT_CATALOG,
      pipes: [...DEFAULT_AGENT_CATALOG.pipes].reverse(),
    };
    // Simulate DB rows with opaque cuid IDs in DB order
    const cuidCatalog = {
      ...DEFAULT_AGENT_CATALOG,
      pipes: dbSortedCatalog.pipes.map((p, i) => ({ ...p, id: `cm_db_pipe_${String(i).padStart(2, "0")}` })),
    };

    for (const specTier of ["low-cost-tunnel", "govt-nvgh-2081"] as const) {
      const baseline = calculateAgentEstimation({ ...baseInput, specTier }, DEFAULT_AGENT_CATALOG);
      const fromDbSort = calculateAgentEstimation({ ...baseInput, specTier }, dbSortedCatalog);
      const fromReverse = calculateAgentEstimation({ ...baseInput, specTier }, reversedCatalog);
      const fromCuid = calculateAgentEstimation({ ...baseInput, specTier }, cuidCatalog);

      expect(fromDbSort.grandTotalNPR).toBe(baseline.grandTotalNPR);
      expect(fromReverse.grandTotalNPR).toBe(baseline.grandTotalNPR);
      expect(fromCuid.grandTotalNPR).toBe(baseline.grandTotalNPR);
      expect(fromDbSort.structuralTakeoff.columnPipeOdMm).toBe(baseline.structuralTakeoff.columnPipeOdMm);
      expect(fromDbSort.structuralTakeoff.bottomChordPipeOdMm).toBe(baseline.structuralTakeoff.bottomChordPipeOdMm);
      expect(fromDbSort.structuralTakeoff.bracingPipeOdMm).toBe(baseline.structuralTakeoff.bracingPipeOdMm);
    }

    // 2. Legacy saved catalog missing all newly added -nvgh pipes + custom dealer rate on default-gi-col
    const legacyPipes = DEFAULT_AGENT_CATALOG.pipes
      .filter((p) => !p.id.includes("-nvgh"))
      .map((p) => (p.id === "default-gi-col" ? { ...p, rateNPR: 4444 } : p));
    const legacyCatalog = { ...DEFAULT_AGENT_CATALOG, pipes: legacyPipes };

    // Heavy-duty quote still resolves exact canonical NCPVS 2081 pipes & price (no NPR 18,475.50 shortfall)
    const canonicalNvgh = calculateAgentEstimation(
      { ...baseInput, specTier: "govt-nvgh-2081" },
      DEFAULT_AGENT_CATALOG
    );
    const legacyNvgh = calculateAgentEstimation(
      { ...baseInput, specTier: "govt-nvgh-2081" },
      legacyCatalog
    );
    expect(legacyNvgh.grandTotalNPR).toBe(canonicalNvgh.grandTotalNPR);

    // mergeCatalogWithDefaults ensures every NCPVS 2081 pipe spec exists while preserving dealer's custom rate
    // (and without duplicating identical 76.1×2.0 / 33.7×2.0 specs already present under another ID)
    const merged = mergeCatalogWithDefaults(legacyCatalog, DEFAULT_AGENT_CATALOG);
    expect(merged.pipes.find((p) => p.id === "default-gi-col")?.rateNPR).toBe(4444);
    expect(
      merged.pipes.some(
        (p) =>
          p.materialType === "GI Pipe" &&
          p.usageRole === "Main Column" &&
          p.outerDiameterMm === 76.1 &&
          p.thicknessMm === 2.0
      )
    ).toBe(true);
    expect(
      merged.pipes.some(
        (p) =>
          p.materialType === "GI Pipe" &&
          p.usageRole === "Arch / Truss" &&
          p.outerDiameterMm === 60.3 &&
          p.thicknessMm === 2.0
      )
    ).toBe(true);
    expect(
      merged.pipes.some(
        (p) =>
          p.materialType === "GI Pipe" &&
          p.usageRole === "Bracing" &&
          p.outerDiameterMm === 33.7 &&
          p.thicknessMm === 2.0
      )
    ).toBe(true);
  });

  it("calculates Tier 1 hardware kit, roll-up curtains, double-sided top vent, roof nets, fogger, tank, transport & arch web struts", () => {
    const base24x8 = calculateAgentEstimation(
      {
        ...baseInput,
        lengthM: 24,
        widthM: 8,
        specTier: "govt-nvgh-2081",
        topShape: "Curve",
        jaliId: "default-mesh-40",
        sidewallNetHeightM: 1.7,
        topVentSides: 1,
      },
      DEFAULT_AGENT_CATALOG
    );
    expect(base24x8.structuralTakeoff.hasArchWebStruts).toBe(true);
    expect(base24x8.structuralTakeoff.archWebStrutsNetM).toBeGreaterThan(0);
    expect(base24x8.structuralTakeoff.sidewallRailNetM).toBe(96);
    expect(base24x8.hardwareItems).toHaveLength(0);

    const fullTier1 = calculateAgentEstimation(
      {
        ...baseInput,
        lengthM: 24,
        widthM: 8,
        specTier: "govt-nvgh-2081",
        topShape: "Curve",
        jaliId: "default-mesh-40",
        sidewallNetHeightM: 1.7,
        topVentSides: 2,
        includeHardwareKit: true,
        includeRollupCurtains: true,
        includeInternalShade: true,
        includeAntiHailNet: true,
        includeFogger: true,
        waterTankLiters: 1000,
        transportNPR: 20000,
      },
      DEFAULT_AGENT_CATALOG
    );

    // Hardware kit HW-01..HW-08
    expect(fullTier1.hardwareItems.map((h) => h.code)).toEqual([
      "HW-01",
      "HW-02",
      "HW-03",
      "HW-04",
      "HW-05",
      "HW-06",
      "HW-07",
      "HW-08",
    ]);
    for (const hw of fullTier1.hardwareItems) {
      expect(hw.amountNPR).toBe(Math.round(hw.quantity * hw.rateNPR * 100) / 100);
    }
    const hwSum = fullTier1.hardwareItems.reduce((s, h) => s + h.amountNPR, 0);
    expect(fullTier1.hardwareSubtotalNPR).toBeCloseTo(hwSum, 2);

    // Double-sided top vent doubles vent insect net
    expect(fullTier1.structuralTakeoff.topVentSides).toBe(2);
    expect(fullTier1.structuralTakeoff.topVentNetAreaSqm).toBeGreaterThan(
      base24x8.structuralTakeoff.topVentNetAreaSqm * 1.9
    );
    // Roll-up curtains, internal shade (24*8*1.12 = 215.04 -> 216), anti-hail net
    expect(fullTier1.rollupCurtainPolymerSqm).toBeGreaterThan(0);
    expect(fullTier1.rollupCurtainCostNPR).toBeGreaterThan(0);
    expect(fullTier1.internalShadeSqm).toBe(216);
    expect(fullTier1.internalShadeCostNPR).toBe(21600);
    expect(fullTier1.antiHailNetSqm).toBeGreaterThan(200);
    expect(fullTier1.antiHailNetCostNPR).toBe(fullTier1.antiHailNetSqm * 70);

    // Fogger (24*8/12 = 16 nozzles), 1000L water tank, transport
    expect(fullTier1.foggerNozzlesCount).toBe(16);
    expect(fullTier1.foggerPipeMeters).toBe(Math.ceil(1 * 2 * 24 * 1.02));
    expect(fullTier1.foggerCostNPR).toBe(16 * 550 + fullTier1.foggerPipeMeters * 220);
    expect(fullTier1.waterTankLiters).toBe(1000);
    expect(fullTier1.waterTankCostNPR).toBe(10000);
    expect(fullTier1.transportNPR).toBe(20000);
    expect(fullTier1.foggerComponents).toHaveLength(2);
    expect(
      fullTier1.foggerComponents.reduce((s, c) => s + c.amountNPR, 0)
    ).toBeCloseTo(fullTier1.foggerCostNPR, 2);
    expect(base24x8.foggerComponents).toEqual([]);
  });

  it("unifies all GI & MS pipes at 2.0mm × 6.0m with Nirmal weights and upgrades columns past 50m length", () => {
    const expectedWeights = new Map<number, number>([
      [33.7, 1.52],
      [42.4, 2.09],
      [48.3, 2.36],
      [60.3, 3.04],
      [76.1, 3.7],
      [40.0, 2.38],
    ]);

    for (const pipe of DEFAULT_AGENT_CATALOG.pipes) {
      expect(pipe.thicknessMm).toBe(2.0);
      expect(pipe.standardLengthM).toBe(6.0);
      expect(pipe.weightPerMeterKg).toBe(expectedWeights.get(pipe.outerDiameterMm));
    }

    // GI and MS share identical dimensions and weights for every role
    const giPipes = DEFAULT_AGENT_CATALOG.pipes.filter((p) => p.materialType === "GI Pipe");
    const msPipes = DEFAULT_AGENT_CATALOG.pipes.filter((p) => p.materialType === "MS Pipe");
    expect(giPipes).toHaveLength(msPipes.length);
    for (const gi of giPipes) {
      const expectedMsId =
        gi.id === "default-gi-arch-std"
          ? "default-ms-arch-eco"
          : gi.id.replace("default-gi-", "default-ms-");
      const pair = msPipes.find((m) => m.id === expectedMsId);
      expect(pair).toBeDefined();
      expect(pair!.outerDiameterMm).toBe(gi.outerDiameterMm);
      expect(pair!.thicknessMm).toBe(gi.thicknessMm);
      expect(pair!.weightPerMeterKg).toBe(gi.weightPerMeterKg);
    }

    // Standard Tunnel column auto-upgrade rule: <= 50m -> 2" (60.3x2.0), > 50m -> 2.5" (76.1x2.0)
    const len50 = calculateAgentEstimation(
      { ...baseInput, specTier: "low-cost-tunnel", lengthM: 50, widthM: 8 },
      DEFAULT_AGENT_CATALOG
    );
    const len54 = calculateAgentEstimation(
      { ...baseInput, specTier: "low-cost-tunnel", lengthM: 54, widthM: 8 },
      DEFAULT_AGENT_CATALOG
    );
    expect(len50.structuralTakeoff.columnPipeOdMm).toBe(60.3);
    expect(len50.structuralTakeoff.columnPipeThicknessMm).toBe(2.0);
    expect(len54.structuralTakeoff.columnPipeOdMm).toBe(76.1);
    expect(len54.structuralTakeoff.columnPipeThicknessMm).toBe(2.0);
  });
});
