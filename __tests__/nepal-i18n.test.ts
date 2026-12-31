import { describe, expect, it } from "vitest";
import { calculateAgentEstimation } from "../lib/agent-calculator";
import { buildEngineeringBoqCsv, buildOrderBoqCsv } from "../lib/csv-export";
import { DEFAULT_AGENT_CATALOG } from "../lib/default-agent-catalog";
import { buildEngineeringEstimatePackage } from "../lib/engineering-estimate";
import {
  amountInNepaliWordsDevanagari,
  formatNPRLocalized,
  NEPAL_DISTRICTS,
  sqmToKatthaLocalized,
  sqmToRopaniAanaLocalized,
  toDevanagariDigits,
} from "../lib/nepal-format";
import {
  NEPAL_DISTRICTS_NE,
  translateDistrictName,
  translateStructuralCheck,
  translateUnit,
} from "../lib/nepal-i18n";
import { runPreliminaryStructuralChecks } from "../lib/structural-check";

describe("Nepali (Devanagari) Localization, Dealer Terminology & Bilingual Bills", () => {
  it("converts NPR amounts into accurate Nepali words (अक्षरेपी) and Devanagari digits", () => {
    expect(toDevanagariDigits("1234567890")).toBe("१२३४५६७८९०");
    expect(amountInNepaliWordsDevanagari(0)).toBe("नेपाली रुपैयाँ शून्य मात्र");
    expect(amountInNepaliWordsDevanagari(450000)).toBe(
      "नेपाली रुपैयाँ चार लाख पचास हजार मात्र"
    );
    expect(amountInNepaliWordsDevanagari(1250425.5)).toBe(
      "नेपाली रुपैयाँ बाह्र लाख पचास हजार चार सय पच्चीस र पचास पैसा मात्र"
    );
    expect(amountInNepaliWordsDevanagari(99.999)).toBe("नेपाली रुपैयाँ एक सय मात्र");
    expect(amountInNepaliWordsDevanagari(10000000)).toBe(
      "नेपाली रुपैयाँ एक करोड मात्र"
    );
  });

  it("formats NPR and Nepal land units cleanly in Nepali and English", () => {
    expect(formatNPRLocalized(450000, "ne")).toBe("रू. ४,५०,०००.००");
    expect(formatNPRLocalized(450000, "ne", { decimals: 0, prefix: "" })).toBe(
      "४,५०,०००"
    );
    expect(formatNPRLocalized(450000, "en")).toBe("NPR 450,000.00".replace("450,000", "4,50,000"));
    expect(sqmToRopaniAanaLocalized(508.7, "ne")).toBe("१ रोपनी ०.० आना");
    expect(sqmToKatthaLocalized(6772.63, "ne")).toBe("१ बिघा ०.० कठ्ठा");
  });

  it("provides Devanagari names for all 77 official Nepal districts and dealer units", () => {
    expect(NEPAL_DISTRICTS).toHaveLength(77);
    for (const d of NEPAL_DISTRICTS) {
      expect(NEPAL_DISTRICTS_NE[d], `Missing Nepali name for ${d}`).toBeTruthy();
      expect(translateDistrictName(d, "ne")).toBe(NEPAL_DISTRICTS_NE[d]);
    }
    expect(translateUnit("pcs", "ne")).toBe("थान");
    expect(translateUnit("m²", "ne")).toBe("व.मि.");
    expect(translateUnit("m³", "ne")).toBe("घ.मि.");
    expect(translateUnit("L.S.", "ne")).toBe("लमसम्");
  });

  it("generates Nepali Agent estimation bills with authentic dealer terminology and exact totals", () => {
    const input = {
      location: "पोखरा, कास्की",
      lengthM: 24,
      widthM: 8,
      gutterHeightM: 3.0,
      ridgeHeightM: 4.66,
      roofSlopeDeg: 45,
      columnSpacingM: 3.0,
      damWidthM: 1.0,
      damGapCm: 40,
      specTier: "govt-nvgh-2081" as const,
      topShape: "Curve" as const,
      pipeMaterialType: "GI Pipe" as const,
      polymerId: "default-uv-200",
      jaliId: "default-mesh-40",
      sidewallNetHeightM: 2.0,
      includeIrrigation: true,
      dripLinesPerDam: 2,
      includeMotor: true,
      includeAutoMixture: true,
      selectedSensors: [{ sensorId: "default-sens-temp", qty: 1 }],
      lumpsumNPR: 10000,
      includeVat: true,
    };

    const enRes = calculateAgentEstimation({ ...input, lang: "en" }, DEFAULT_AGENT_CATALOG);
    const neRes = calculateAgentEstimation({ ...input, lang: "ne" }, DEFAULT_AGENT_CATALOG);

    // Identical math between EN and NE
    expect(neRes.grandTotalNPR).toBe(enRes.grandTotalNPR);
    expect(neRes.subTotalNPR).toBe(enRes.subTotalNPR);
    expect(neRes.amountInWords.startsWith("नेपाली रुपैयाँ ")).toBe(true);
    expect(neRes.amountInWords.endsWith(" मात्र")).toBe(true);

    const labels = neRes.lineItems.map((l) => l.label).join(" | ");
    expect(labels).toContain("स्टिल पाइप");
    expect(labels).toContain("मसला");
    expect(labels).toContain("पोलिमर");
    expect(labels).toContain("जाली");
    expect(labels).toContain("थोपा सिँचाइ");
    expect(labels).toContain("लमसम्");

    // 5-page Engineering Package (MB + BOQ) in Nepali preserves exact totals
    const nePkg = buildEngineeringEstimatePackage({
      customerName: "गण्डकी कृषि फार्म",
      customerPhone: "9856000000",
      location: "पोखरा, कास्की",
      lengthM: input.lengthM,
      widthM: input.widthM,
      gutterHeightM: input.gutterHeightM,
      ridgeHeightM: neRes.effectiveRidgeHeightM,
      columnSpacingM: input.columnSpacingM,
      pipeMaterialType: input.pipeMaterialType,
      sidewallNetHeightM: input.sidewallNetHeightM,
      includeIrrigation: true,
      dripLinesPerDam: 2,
      includeMotor: true,
      includeAutoMixture: true,
      lumpsumNote: "",
      settings: DEFAULT_AGENT_CATALOG.settings,
      result: neRes,
      lang: "ne",
    });

    expect(nePkg.contractorName).toBe("आगामी एग्रिकल्चर सप्लायर्स");
    expect(nePkg.revision).toContain("संस्करण");
    expect(nePkg.mbRows.some((r) => r.itemCode === "CV-03")).toBe(true);
    expect(nePkg.mbRows.find((r) => r.itemCode === "CC-01")!.description).toContain("मसला");
    const partsSum =
      nePkg.partTotals.A +
      nePkg.partTotals.B +
      nePkg.partTotals.C +
      nePkg.partTotals.D +
      nePkg.partTotals.E;
    expect(Math.abs(partsSum - neRes.subTotalNPR)).toBeLessThanOrEqual(0.05);

    // CSV exports prepend UTF-8 BOM and contain Nepali headers
    const engCsv = buildEngineeringBoqCsv(nePkg, neRes, "ne");
    expect(engCsv.startsWith("\uFEFF")).toBe(true);
    expect(engCsv).toContain("नाप पुस्तिका");
    expect(engCsv).toContain("कुल जम्मा");

    const orderCsv = buildOrderBoqCsv({
      quoteNumber: "GH-2026-NE",
      companyName: nePkg.contractorName,
      clientName: "=SUM(A1:A2)",
      clientAddress: "बिरौटा",
      clientDistrict: "कास्की",
      dimensionsLabel: "२४×८ मि.",
      structureBoq: [],
      coveringBoq: [],
      dripBoq: [],
      summary: {
        structureSubtotalNPR: 0,
        coveringSubtotalNPR: 0,
        dripSubtotalNPR: 0,
        materialSubtotalNPR: 0,
        logisticsSubtotalNPR: 0,
        totalStandardPipesPcs: 0,
        totalSteelWeightKg: 0,
        laborDescription: "जडान",
        laborCostNPR: 0,
        transportDescription: "ढुवानी",
        transportCostNPR: 0,
        insuranceDescription: "बीमा",
        insuranceCostNPR: 0,
        subTotalNPR: 0,
        discountDescription: "",
        discountAmountNPR: 0,
        taxableAmountNPR: 0,
        vatEnabled: true,
        vatRatePercent: 13,
        vatAmountNPR: 0,
        grandTotalNPR: 0,
        costPerSqmNPR: 0,
        costPerSqftNPR: 0,
        amountInWords: "नेपाली रुपैयाँ शून्य मात्र",
        overriddenCount: 0,
      },
      lang: "ne",
    });
    expect(orderCsv.startsWith("\uFEFF")).toBe(true);
    expect(orderCsv).toContain("ग्रीनहाउस विस्तृत लागत अनुमान");
    expect(orderCsv).toContain("'=SUM(A1:A2)");

    // Structural check translations
    const report = runPreliminaryStructuralChecks({
      lengthM: 24,
      widthM: 8,
      gutterHeightM: 3,
      ridgeHeightM: 4.66,
      roofShape: "Curve",
      effectiveBaySpacingM: 3,
      numSpansWidth: 1,
      spanWidthM: 8,
      roofSpanSurfaceLengthM: 8.89,
      foundationDepthM: 0.9,
      pierShape: "circular",
      pierSizeM: 0.45,
      columnPipe: { name: "GI 76", odMm: 76.1, thicknessMm: 2.0 },
      trussPipe: { name: "GI 48", odMm: 48.3, thicknessMm: 2.0 },
      purlinPipe: { name: "GI 48", odMm: 48.3, thicknessMm: 2.0 },
      pipeMaterialType: "GI Pipe",
      district: "Kaski",
      localUnit: "Pokhara Lekhnath Mahanagarpalika",
      hasSidewallCladding: true,
    });
    const loc = translateStructuralCheck(report.checks[0], "ne");
    expect(loc.title).toContain("पिलर");
    expect(["प्रारम्भिक पास", "जाँच आवश्यक"]).toContain(loc.statusLabel);
  });
});
