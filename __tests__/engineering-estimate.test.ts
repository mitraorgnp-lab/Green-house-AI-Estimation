import { describe, expect, it } from "vitest";
import {
  calculateAgentEstimation,
  type AgentEstimationInput,
} from "../lib/agent-calculator";
import { DEFAULT_AGENT_CATALOG } from "../lib/default-agent-catalog";
import { buildEngineeringEstimatePackage } from "../lib/engineering-estimate";

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

function makeInput(
  overrides: Partial<AgentEstimationInput> = {}
): AgentEstimationInput {
  return {
    location: "Pokhara, Kaski",
    lengthM: 24,
    widthM: 8,
    gutterHeightM: 3.0,
    ridgeHeightM: 4.5,
    columnSpacingM: 3.0,
    damWidthM: 1.0,
    damGapCm: 40,
    topShape: "Curve",
    pipeMaterialType: "GI Pipe",
    polymerId: "default-uv-200",
    jaliId: "default-mesh-40",
    sidewallNetHeightM: 2.0,
    includeIrrigation: true,
    dripLinesPerDam: 2,
    includeMotor: true,
    includeAutoMixture: true,
    selectedSensors: [{ sensorId: "default-sens-temp", qty: 1 }],
    lumpsumNPR: 15000,
    lumpsumNote: "Small irons & wire",
    includeVat: true,
    ...overrides,
  };
}

describe("Engineering Estimate & Measurement Book (MB) Consistency", () => {
  it("matches EW-01 and CC-01 row dimensions to their reported quantities and calculator totals", () => {
    const input = makeInput({
      lengthM: 30,
      widthM: 10,
      topShape: "InverseV",
      polymerId: "default-seal-120",
    });
    const result = calculateAgentEstimation(input, DEFAULT_AGENT_CATALOG);
    const pkg = buildEngineeringEstimatePackage({
      customerName: "Test Farm",
      customerPhone: "9800000000",
      location: input.location,
      lengthM: input.lengthM,
      widthM: input.widthM,
      gutterHeightM: input.gutterHeightM,
      ridgeHeightM: result.effectiveRidgeHeightM,
      columnSpacingM: input.columnSpacingM,
      pipeMaterialType: input.pipeMaterialType,
      sidewallNetHeightM: input.sidewallNetHeightM,
      includeIrrigation: input.includeIrrigation,
      dripLinesPerDam: input.dripLinesPerDam,
      includeMotor: input.includeMotor,
      includeAutoMixture: input.includeAutoMixture,
      lumpsumNote: input.lumpsumNote ?? "",
      settings: DEFAULT_AGENT_CATALOG.settings,
      result,
    });

    const ew01 = pkg.mbRows.find((r) => r.itemCode === "EW-01")!;
    const cc01 = pkg.mbRows.find((r) => r.itemCode === "CC-01")!;

    expect(ew01.lengthM).toBe(0.45);
    expect(ew01.breadthM).toBe(0.45);
    expect(ew01.heightDepthM).toBe(0.6);
    expect(ew01.quantity).toBe(
      round2(ew01.nos * ew01.lengthM! * ew01.breadthM! * ew01.heightDepthM!)
    );

    expect(cc01.lengthM).toBe(0.3);
    expect(cc01.breadthM).toBe(0.3);
    expect(cc01.heightDepthM).toBe(0.6);
    expect(cc01.quantity).toBe(
      round2(cc01.nos * cc01.lengthM! * cc01.breadthM! * cc01.heightDepthM!)
    );
    expect(cc01.quantity).toBe(result.m15ConcreteVolumeM3);
  });

  it.each([
    { label: "single-span 24x8", lengthM: 24, widthM: 8, expectedPurlins: 5 },
    { label: "multi-span 30x16", lengthM: 30, widthM: 16, expectedPurlins: 9 },
  ])(
    "reconciles ST-01..ST-04 to totalPipeLengthM for $label without inflating ST-04",
    ({ lengthM, widthM, expectedPurlins }) => {
      const input = makeInput({ lengthM, widthM, topShape: "InverseV" });
      const result = calculateAgentEstimation(input, DEFAULT_AGENT_CATALOG);
      const pkg = buildEngineeringEstimatePackage({
        customerName: "Test Farm",
        customerPhone: "",
        location: input.location,
        lengthM: input.lengthM,
        widthM: input.widthM,
        gutterHeightM: input.gutterHeightM,
        ridgeHeightM: result.effectiveRidgeHeightM,
        columnSpacingM: input.columnSpacingM,
        pipeMaterialType: input.pipeMaterialType,
        sidewallNetHeightM: input.sidewallNetHeightM,
        includeIrrigation: input.includeIrrigation,
        dripLinesPerDam: input.dripLinesPerDam,
        includeMotor: input.includeMotor,
        includeAutoMixture: input.includeAutoMixture,
        lumpsumNote: input.lumpsumNote ?? "",
        settings: DEFAULT_AGENT_CATALOG.settings,
        result,
      });

      const st01 = pkg.mbRows.find((r) => r.itemCode === "ST-01")!;
      const st02 = pkg.mbRows.find((r) => r.itemCode === "ST-02")!;
      const st03 = pkg.mbRows.find((r) => r.itemCode === "ST-03")!;
      const st04 = pkg.mbRows.find((r) => r.itemCode === "ST-04")!;

      expect(st03.nos).toBe(expectedPurlins);
      expect(st01.quantity + st02.quantity + st03.quantity + st04.quantity).toBeCloseTo(
        result.totalPipeLengthM,
        1
      );
      expect(st04.quantity).toBeLessThan(result.totalPipeLengthM * 0.35);
    }
  );

  it("matches CV-01 effective allowance %, CV-02 jali formula/area, and partTotals sum", () => {
    const input = makeInput({
      lengthM: 30,
      widthM: 10,
      topShape: "InverseV",
      polymerId: "default-seal-120",
      jaliId: "default-mesh-40",
    });
    const result = calculateAgentEstimation(input, DEFAULT_AGENT_CATALOG);
    const pkg = buildEngineeringEstimatePackage({
      customerName: "Test Farm",
      customerPhone: "",
      location: input.location,
      lengthM: input.lengthM,
      widthM: input.widthM,
      gutterHeightM: input.gutterHeightM,
      ridgeHeightM: result.effectiveRidgeHeightM,
      columnSpacingM: input.columnSpacingM,
      pipeMaterialType: input.pipeMaterialType,
      sidewallNetHeightM: input.sidewallNetHeightM,
      includeIrrigation: input.includeIrrigation,
      dripLinesPerDam: input.dripLinesPerDam,
      includeMotor: input.includeMotor,
      includeAutoMixture: input.includeAutoMixture,
      lumpsumNote: input.lumpsumNote ?? "",
      settings: DEFAULT_AGENT_CATALOG.settings,
      result,
    });

    const cv01 = pkg.mbRows.find((r) => r.itemCode === "CV-01")!;
    expect(cv01.quantity).toBe(result.totalPolymerAreaSqm);
    expect(cv01.description).toContain(
      `${result.structuralTakeoff.effectivePolymerAllowancePct}%`
    );
    expect(cv01.description.match(/120 GSM/gi)?.length).toBe(1);

    const estCv01 = pkg.estimateRows.find((r) => r.itemCode === "CV-01")!;
    expect(estCv01.description).toContain(
      `${result.structuralTakeoff.effectivePolymerAllowancePct}%`
    );
    expect(estCv01.description.match(/120 GSM/gi)?.length).toBe(1);

    const cv02 = pkg.mbRows.find((r) => r.itemCode === "CV-02")!;
    expect(cv02.quantity).toBe(result.jaliAreaSqm);
    expect(cv02.formula).toBe("(P × H_net + Gables) × 1.08");
    expect(cv02.formula).not.toContain("Door");

    const partsSum =
      pkg.partTotals.A +
      pkg.partTotals.B +
      pkg.partTotals.C +
      pkg.partTotals.D +
      pkg.partTotals.E;
    expect(Math.abs(partsSum - result.subTotalNPR)).toBeLessThanOrEqual(0.05);

    // Formatted rate labels use Nepali comma grouping
    const motorLine = result.lineItems.find((i) => i.id === "motor")!;
    expect(motorLine.unitRateLabel).toBe("NPR 18,500");

    // Excluded jali yields 0
    const noJaliInput = makeInput({ jaliId: "NONE" });
    const noJaliResult = calculateAgentEstimation(noJaliInput, DEFAULT_AGENT_CATALOG);
    const noJaliPkg = buildEngineeringEstimatePackage({
      customerName: "Test Farm",
      customerPhone: "",
      location: noJaliInput.location,
      lengthM: noJaliInput.lengthM,
      widthM: noJaliInput.widthM,
      gutterHeightM: noJaliInput.gutterHeightM,
      ridgeHeightM: noJaliResult.effectiveRidgeHeightM,
      columnSpacingM: noJaliInput.columnSpacingM,
      pipeMaterialType: noJaliInput.pipeMaterialType,
      sidewallNetHeightM: noJaliInput.sidewallNetHeightM,
      includeIrrigation: noJaliInput.includeIrrigation,
      dripLinesPerDam: noJaliInput.dripLinesPerDam,
      includeMotor: false,
      includeAutoMixture: false,
      lumpsumNote: "",
      settings: DEFAULT_AGENT_CATALOG.settings,
      result: noJaliResult,
    });
    const noJaliRow = noJaliPkg.mbRows.find((r) => r.itemCode === "CV-02")!;
    expect(noJaliRow.quantity).toBe(0);
  });

  it("uses dynamic Grid A-C for 2-span houses, effective ridge height, door frame takeoff, and FLAT labor L.S.", () => {
    const input = makeInput({
      lengthM: 24,
      widthM: 16,
      topShape: "InverseV",
      roofSlopeDeg: 45,
      gutterHeightM: 3.0,
      ridgeHeightM: 4.5, // stale raw ridge height; 45° drives effectiveRidgeHeightM
    });
    const flatCatalog = {
      ...DEFAULT_AGENT_CATALOG,
      settings: {
        ...DEFAULT_AGENT_CATALOG.settings,
        laborMode: "FLAT",
        laborRateNPR: 45000,
      },
    };
    const result = calculateAgentEstimation(input, flatCatalog);
    const pkg = buildEngineeringEstimatePackage({
      customerName: "Test Multi-Span",
      customerPhone: "",
      location: input.location,
      lengthM: input.lengthM,
      widthM: input.widthM,
      gutterHeightM: input.gutterHeightM,
      ridgeHeightM: input.ridgeHeightM,
      columnSpacingM: input.columnSpacingM,
      pipeMaterialType: input.pipeMaterialType,
      sidewallNetHeightM: input.sidewallNetHeightM,
      includeIrrigation: input.includeIrrigation,
      dripLinesPerDam: input.dripLinesPerDam,
      includeMotor: false,
      includeAutoMixture: false,
      lumpsumNote: "",
      settings: flatCatalog.settings,
      result,
    });

    const ew01 = pkg.mbRows.find((r) => r.itemCode === "EW-01")!;
    const cc01 = pkg.mbRows.find((r) => r.itemCode === "CC-01")!;
    expect(ew01.location).toContain("Grid A–C");
    expect(cc01.location).toContain("Grid A–C");

    const st02 = pkg.mbRows.find((r) => r.itemCode === "ST-02")!;
    expect(st02.remarks).toContain(`Ridge ${result.effectiveRidgeHeightM}m`);

    const st04 = pkg.mbRows.find((r) => r.itemCode === "ST-04")!;
    expect(result.structuralTakeoff.doorFrameNetM).toBe(14);
    expect(st04.description).toContain("door frame (14m)");

    const in01 = pkg.estimateRows.find((r) => r.itemCode === "IN-01")!;
    expect(in01.quantity).toBe(1);
    expect(in01.unit).toBe("L.S.");
    expect(in01.rateNPR).toBe(45000);
    expect(in01.amountNPR).toBe(45000);

    const installLine = result.lineItems.find((l) => l.id === "installation")!;
    expect(installLine.qtyLabel).toBe("1 L.S.");
  });

  it("reconciles every estimateRow qty * rate === amount exactly and isolates docNumbers by projectId", () => {
    const input = makeInput({ lengthM: 24, widthM: 8, topShape: "Curve", roofSlopeDeg: 45 });
    const result = calculateAgentEstimation(input, DEFAULT_AGENT_CATALOG);
    const pkgA = buildEngineeringEstimatePackage({
      projectId: "PRJA",
      customerName: "Farm A",
      customerPhone: "",
      location: "Pokhara, Kaski",
      lengthM: input.lengthM,
      widthM: input.widthM,
      gutterHeightM: input.gutterHeightM,
      ridgeHeightM: input.ridgeHeightM,
      columnSpacingM: input.columnSpacingM,
      pipeMaterialType: input.pipeMaterialType,
      sidewallNetHeightM: input.sidewallNetHeightM,
      includeIrrigation: true,
      dripLinesPerDam: 2,
      includeMotor: input.includeMotor,
      includeAutoMixture: input.includeAutoMixture,
      lumpsumNote: "",
      settings: DEFAULT_AGENT_CATALOG.settings,
      result,
    });
    const pkgB = buildEngineeringEstimatePackage({
      projectId: "PRJB",
      customerName: "Farm B",
      customerPhone: "",
      location: "Jomsom, Mustang",
      lengthM: input.lengthM,
      widthM: input.widthM,
      gutterHeightM: input.gutterHeightM,
      ridgeHeightM: input.ridgeHeightM,
      columnSpacingM: input.columnSpacingM,
      pipeMaterialType: input.pipeMaterialType,
      sidewallNetHeightM: input.sidewallNetHeightM,
      includeIrrigation: true,
      dripLinesPerDam: 2,
      includeMotor: input.includeMotor,
      includeAutoMixture: input.includeAutoMixture,
      lumpsumNote: "",
      settings: DEFAULT_AGENT_CATALOG.settings,
      result,
    });

    expect(pkgA.docNumber).not.toBe(pkgB.docNumber);
    for (const row of pkgA.estimateRows) {
      const expected = Math.round(row.quantity * row.rateNPR * 100) / 100;
      expect(expected).toBe(row.amountNPR);
    }
    const partsSum =
      pkgA.partTotals.A +
      pkgA.partTotals.B +
      pkgA.partTotals.C +
      pkgA.partTotals.D +
      pkgA.partTotals.E;
    expect(Math.abs(partsSum - result.subTotalNPR)).toBeLessThanOrEqual(0.01);
  });

  it("emits cylindrical pier formula in CC-01 and separate CV-03 top ridge vent row for NCPVS 2081 mode", () => {
    const input = makeInput({ specTier: "govt-nvgh-2081" });
    const result = calculateAgentEstimation(input, DEFAULT_AGENT_CATALOG);
    const pkg = buildEngineeringEstimatePackage({
      projectId: "NVGH",
      customerName: "Model NVGH Farm",
      customerPhone: "9800000000",
      location: input.location,
      lengthM: input.lengthM,
      widthM: input.widthM,
      gutterHeightM: input.gutterHeightM,
      ridgeHeightM: result.effectiveRidgeHeightM,
      columnSpacingM: input.columnSpacingM,
      pipeMaterialType: input.pipeMaterialType,
      sidewallNetHeightM: input.sidewallNetHeightM,
      includeIrrigation: true,
      dripLinesPerDam: 2,
      includeMotor: false,
      includeAutoMixture: false,
      lumpsumNote: "",
      settings: DEFAULT_AGENT_CATALOG.settings,
      result,
    });

    const cc01 = pkg.mbRows.find((r) => r.itemCode === "CC-01")!;
    expect(cc01.formula).toBe("N × (π/4) × D² × H");
    expect(cc01.remarks).toContain("Ø0.45m × 0.90m cylindrical pier");
    expect(cc01.quantity).toBe(result.m15ConcreteVolumeM3);

    const cv03 = pkg.mbRows.find((r) => r.itemCode === "CV-03")!;
    expect(cv03).toBeDefined();
    expect(cv03.quantity).toBe(result.structuralTakeoff.topVentNetAreaSqm);
    expect(cv03.heightDepthM).toBe(0.9);
  });

  it.each([
    { label: "with 40-mesh sidewalls", jaliId: "default-mesh-40" },
    { label: "with open sidewalls (NONE)", jaliId: "NONE" },
  ])(
    "reconciles MB CV-02/CV-03 with BOQ Part C for govt-nvgh-2081 $label",
    ({ jaliId }) => {
      const input = makeInput({ specTier: "govt-nvgh-2081", jaliId });
      const result = calculateAgentEstimation(input, DEFAULT_AGENT_CATALOG);
      const pkg = buildEngineeringEstimatePackage({
        projectId: `NVGH-${jaliId}`,
        customerName: "NVGH Reconciliation Farm",
        customerPhone: "9800000000",
        location: input.location,
        lengthM: input.lengthM,
        widthM: input.widthM,
        gutterHeightM: input.gutterHeightM,
        ridgeHeightM: result.effectiveRidgeHeightM,
        columnSpacingM: input.columnSpacingM,
        pipeMaterialType: input.pipeMaterialType,
        sidewallNetHeightM: input.sidewallNetHeightM,
        includeIrrigation: true,
        dripLinesPerDam: 2,
        includeMotor: input.includeMotor,
        includeAutoMixture: input.includeAutoMixture,
        lumpsumNote: "",
        settings: DEFAULT_AGENT_CATALOG.settings,
        result,
      });

      const mbCv02 = pkg.mbRows.find((r) => r.itemCode === "CV-02")!;
      const mbCv03 = pkg.mbRows.find((r) => r.itemCode === "CV-03")!;
      const estCv02 = pkg.estimateRows.find((r) => r.itemCode === "CV-02");
      const estCv03 = pkg.estimateRows.find((r) => r.itemCode === "CV-03")!;
      const estSt02b = pkg.estimateRows.find((r) => r.itemCode === "ST-02b");

      expect(estSt02b).toBeDefined();
      expect(estSt02b!.mbRef).toBe("MB ST-02");
      expect(mbCv02.quantity + mbCv03.quantity).toBe(result.jaliAreaSqm);
      expect(estCv03.quantity).toBe(mbCv03.quantity);
      if (jaliId === "NONE") {
        expect(mbCv02.quantity).toBe(0);
        expect(estCv02).toBeUndefined();
      } else {
        expect(estCv02).toBeDefined();
        expect(estCv02!.quantity).toBe(mbCv02.quantity);
      }

      for (const row of pkg.estimateRows) {
        const expected = Math.round(row.quantity * row.rateNPR * 100) / 100;
        expect(expected).toBe(row.amountNPR);
      }
      const partsSum =
        pkg.partTotals.A +
        pkg.partTotals.B +
        pkg.partTotals.C +
        pkg.partTotals.D +
        pkg.partTotals.E;
      expect(Math.abs(partsSum - result.subTotalNPR)).toBeLessThanOrEqual(0.01);
    }
  );

  it.each(["en", "ne"] as const)(
    "reconciles all Tier 1 MB/BOQ items and totals strictly in %s mode",
    (lang) => {
      const input = makeInput({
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
        lang,
      });
      const result = calculateAgentEstimation(input, DEFAULT_AGENT_CATALOG);
      const pkg = buildEngineeringEstimatePackage({
        projectId: `TIER1-${lang.toUpperCase()}`,
        customerName: "DoAR Lumle Test",
        customerPhone: "9800000000",
        location: input.location,
        lengthM: input.lengthM,
        widthM: input.widthM,
        gutterHeightM: input.gutterHeightM,
        ridgeHeightM: result.effectiveRidgeHeightM,
        columnSpacingM: input.columnSpacingM,
        pipeMaterialType: input.pipeMaterialType,
        sidewallNetHeightM: input.sidewallNetHeightM,
        includeIrrigation: input.includeIrrigation,
        dripLinesPerDam: input.dripLinesPerDam,
        includeMotor: input.includeMotor,
        includeAutoMixture: input.includeAutoMixture,
        lumpsumNote: input.lumpsumNote ?? "",
        settings: DEFAULT_AGENT_CATALOG.settings,
        result,
        lang,
      });

      const mbCodes = new Set(pkg.mbRows.map((r) => r.itemCode));
      const estCodes = new Set(pkg.estimateRows.map((r) => r.itemCode));
      for (const code of [
        "HW-01",
        "HW-02",
        "HW-03",
        "HW-04",
        "HW-05",
        "HW-06",
        "HW-07",
        "HW-08",
        "CV-03",
        "CV-04",
        "CV-05",
        "CV-06",
        "IR-05",
        "IR-06",
      ]) {
        expect(mbCodes.has(code)).toBe(true);
        expect(estCodes.has(code)).toBe(true);
      }
      expect(estCodes.has("TR-01")).toBe(true);

      const cv03 = pkg.mbRows.find((r) => r.itemCode === "CV-03")!;
      expect(cv03.nos).toBe(2);
      expect(cv03.formula).toContain("2 ×");

      for (const row of pkg.estimateRows) {
        const expected = Math.round(row.quantity * row.rateNPR * 100) / 100;
        expect(expected).toBe(row.amountNPR);
      }
      const partsSum =
        pkg.partTotals.A +
        pkg.partTotals.B +
        pkg.partTotals.C +
        pkg.partTotals.D +
        pkg.partTotals.E;
      expect(Math.abs(partsSum - result.subTotalNPR)).toBeLessThanOrEqual(0.01);
    }
  );
});
