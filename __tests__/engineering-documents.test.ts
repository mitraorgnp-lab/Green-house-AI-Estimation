import { describe, expect, it } from "vitest";
import { calculateAgentEstimation, type AgentEstimationInput } from "../lib/agent-calculator";
import { DEFAULT_AGENT_CATALOG } from "../lib/default-agent-catalog";
import { buildEngineeringEstimatePackage } from "../lib/engineering-estimate";
import {
  buildCustomerDocumentEntries, buildEngineeringDocument, engineeringDocumentCsv,
  engineeringDocumentHtml, type EngineeringDocumentContext,
} from "../lib/engineering-documents";
import type { AppLang } from "../lib/nepal-i18n";

function fixture(overrides: Partial<AgentEstimationInput> = {}, lang: AppLang = "en"): EngineeringDocumentContext {
  const input: AgentEstimationInput = {
    location: "Pokhara, Kaski", lengthM: 24, widthM: 8, gutterHeightM: 3,
    ridgeHeightM: 4.5, columnSpacingM: 3, damWidthM: 1, damGapCm: 40,
    topShape: "Curve", pipeMaterialType: "GI Pipe", polymerId: "default-uv-200",
    jaliId: "default-mesh-40", sidewallNetHeightM: 2, includeIrrigation: true,
    dripLinesPerDam: 2, includeMotor: true, includeAutoMixture: true,
    selectedSensors: [{ sensorId: "default-sens-temp", qty: 2 }],
    lumpsumNPR: 10000, lumpsumNote: "Wire & fasteners", includeVat: true,
    lang, ...overrides,
  };
  const result = calculateAgentEstimation(input, DEFAULT_AGENT_CATALOG);
  const pkg = buildEngineeringEstimatePackage({
    ...input, projectId: "QA123", customerName: "Audit Farm", customerPhone: "9800000000",
    lumpsumNote: input.lumpsumNote ?? "", settings: DEFAULT_AGENT_CATALOG.settings, result, lang,
  });
  return { pkg, result, lang, preparedBy: "Test Engineer", checkedBy: "Test Reviewer" };
}

describe("Separate engineering documents", () => {
  it("keeps the measurement book free of price and abstract sections", () => {
    const ctx = fixture();
    const doc = buildEngineeringDocument("measurement-book", ctx);
    expect(doc.sections).toHaveLength(1);
    expect(doc.sections[0].rows).toHaveLength(ctx.pkg.mbRows.filter(r => r.quantity > 0).length);
    expect(doc.sections[0].rows[0][6]).toBe(ctx.pkg.mbRows[0].quantity);
    const html = engineeringDocumentHtml(doc, ctx);
    expect(html).toContain("Quantity Takeoff Schedule");
    expect(html).not.toContain("Unit Rate");
    expect(html).not.toContain("Subtotal before VAT");
    expect(html).not.toContain("Internal Rate Analysis");
    expect(doc.appendices[0].title).toBe("Stock Pipe & Proposed Cutting Schedule");
    expect(doc.appendices[0].rows.some(r => Number(r[5]) > 0)).toBe(true);
    expect(doc.appendices[0].note).toContain("Stock length does not determine the safe span");
  });

  it.each([
    { topShape: "Curve" as const, includeVat: true, vatRatePercent: 7.5 },
    { topShape: "InverseV" as const, includeVat: false, vatRatePercent: 13 },
    { lengthM: 60, widthM: 16, specTier: "govt-nvgh-2081" as const },
  ])("reconciles the abstract and priced estimate with the calculator for %j", input => {
    const ctx = fixture(input);
    const abstract = buildEngineeringDocument("abstract-of-cost", ctx);
    const estimate = buildEngineeringDocument("engineering-estimate", ctx);
    const total = abstract.sections[0].rows.reduce((sum, row) => sum + Number(row[1]), 0);
    expect(total).toBeCloseTo(ctx.result.subTotalNPR, 2);
    expect(abstract.sections[1].rows[1]).toEqual([
      `VAT (${ctx.result.vatEnabled ? ctx.result.vatRatePercent : 0}%)`, ctx.result.vatAmountNPR,
    ]);
    expect(abstract.sections[1].rows[2][1]).toBe(ctx.result.grandTotalNPR);
    expect(estimate.sections.at(-1)).toEqual(abstract.sections[1]);
    const detailTotal = estimate.sections.slice(0, -1).flatMap(s => s.rows).reduce((sum, r) => sum + Number(r[6]), 0);
    expect(detailTotal).toBeCloseTo(ctx.result.subTotalNPR, 2);
  });

  it("only exports selected equipment and resources", () => {
    const ctx = fixture({ includeIrrigation: false, includeMotor: false, includeAutoMixture: false, selectedSensors: [], jaliId: "NONE" });
    const doc = buildEngineeringDocument("engineering-estimate", ctx);
    const codes = doc.sections.flatMap(s => s.rows.map(r => r[0]));
    expect(codes).not.toContain("IR-02");
    expect(codes).not.toContain("IR-03");
    expect(codes).not.toContain("IR-04");
    expect(codes.some(c => String(c).startsWith("EL-"))).toBe(false);
    expect(ctx.result.irrigationComponents).toEqual([]);
    const measurements = buildEngineeringDocument("measurement-book", ctx);
    expect(measurements.sections[0].rows.every(r => Number(r[6]) > 0)).toBe(true);
    expect(measurements.sections[0].rows.some(r => r[0] === "CV-02")).toBe(false);
    expect(buildEngineeringDocument("internal-rate-analysis", ctx).sections.some(s => s.title.startsWith("IR-02"))).toBe(false);
  });

  it("uses captured irrigation resources and reconciles their cost to the BOQ", () => {
    const ctx = fixture();
    const components = ctx.result.irrigationComponents;
    expect(components).toHaveLength(6);
    expect(components.reduce((sum, c) => sum + c.amountNPR, 0)).toBeCloseTo(ctx.result.irrigationCostNPR, 2);
    const doc = buildEngineeringDocument("internal-rate-analysis", ctx);
    const irrigation = doc.sections.find(s => s.title.startsWith("IR-02"))!;
    expect(irrigation.rows).toHaveLength(6);
    expect(irrigation.rows.reduce((sum, r) => sum + Number(r[6]), 0)).toBeCloseTo(ctx.result.irrigationCostNPR, 2);
    const lateral = irrigation.rows[0];
    expect(lateral[1]).toBe(ctx.result.dripLateralMeters);
    expect(lateral[3]).toBe(DEFAULT_AGENT_CATALOG.drips.find(d => d.category === "Lateral")!.rateNPR);
    expect(lateral[4]).toBe(lateral[1]); // One irrigation package is the BOQ unit.
    expect(doc.notes.join(" ")).toContain("composite");
    expect(doc.notes.join(" ")).toContain("Overhead and profit are not separately specified");
  });

  it("reports per-unit coefficients against the priced BOQ quantity", () => {
    const ctx = fixture();
    const row = ctx.pkg.estimateRows.find(r => r.itemCode === "IN-01")!;
    const doc = buildEngineeringDocument("internal-rate-analysis", ctx);
    const labour = doc.sections.find(s => s.title.startsWith("IN-01"))!.rows[0];
    expect(labour[4]).toBe(1);
    expect(labour[5]).toBeCloseTo(row.amountNPR / row.quantity, 6);
    expect(labour[6]).toBe(row.amountNPR);
  });

  it.each(["en", "ne"] as const)("produces exactly three independent customer files in %s", lang => {
    const ctx = fixture({}, lang);
    const entries = buildCustomerDocumentEntries(ctx);
    expect(entries).toHaveLength(3);
    expect(new Set(entries.map(e => e.name)).size).toBe(3);
    for (const e of entries) {
      expect(e.name).toMatch(new RegExp(`-${lang}\\.html$`));
      expect(e.content).toContain(`lang="${lang}"`);
      expect(e.content).toContain(ctx.pkg.docNumber);
      expect(e.content).toContain(ctx.pkg.mbNumber);
      expect(e.content).not.toContain("INTERNAL USE");
      expect(e.content).not.toContain("आन्तरिक प्रयोग");
      expect(e.name).not.toContain("internal-rate-analysis");
    }
    const internal = buildEngineeringDocument("internal-rate-analysis", ctx);
    expect(internal.internal).toBe(true);
    expect(engineeringDocumentHtml(internal, ctx)).toContain(lang === "en" ? "INTERNAL USE" : "आन्तरिक प्रयोग");
  });

  it("escapes user text in HTML and neutralizes spreadsheet formulas in CSV", () => {
    const ctx = fixture();
    ctx.pkg.clientName = '<script>alert("client")</script>';
    ctx.pkg.projectLocation = '=HYPERLINK("test")';
    ctx.remarks = '<img src=x onerror="alert(1)">';
    const doc = buildEngineeringDocument("engineering-estimate", ctx);
    const html = engineeringDocumentHtml(doc, ctx);
    expect(html).not.toContain(ctx.pkg.clientName);
    expect(html).not.toContain(ctx.remarks);
    expect(html).toContain("&lt;script&gt;");
    const csv = engineeringDocumentCsv(doc, ctx);
    expect(csv.startsWith("\uFEFF")).toBe(true);
    expect(csv).toContain("'=HYPERLINK");
    expect(csv).toContain(String(ctx.result.grandTotalNPR));
  });

  it("does not mutate the bill result or package when preparing all four outputs", () => {
    const ctx = fixture();
    const before = JSON.stringify(ctx);
    for (const kind of ["measurement-book", "abstract-of-cost", "engineering-estimate", "internal-rate-analysis"] as const) {
      const doc = buildEngineeringDocument(kind, ctx);
      engineeringDocumentHtml(doc, ctx);
      engineeringDocumentCsv(doc, ctx);
    }
    expect(JSON.stringify(ctx)).toBe(before);
  });

  it("includes fogger breakdown, steel NPR/kg, M15 benchmark appendix, Share (%) and 3-column sign-off", () => {
    const ctx = fixture({
      includeFogger: true,
      includeHardwareKit: true,
      transportNPR: 15000,
    });

    // Abstract of Cost Share (%) column at index 2 sums to ~100% while Amount stays at index 1
    const abstract = buildEngineeringDocument("abstract-of-cost", ctx);
    expect(abstract.sections[0].columns).toEqual(["Work Group", "Amount (NPR)", "Share (%)"]);
    const amountTotal = abstract.sections[0].rows.reduce((s, r) => s + Number(r[1]), 0);
    const shareTotal = abstract.sections[0].rows.reduce((s, r) => s + Number(r[2]), 0);
    expect(amountTotal).toBeCloseTo(ctx.result.subTotalNPR, 2);
    expect(shareTotal).toBeGreaterThan(99.5);
    expect(shareTotal).toBeLessThan(100.5);

    // Internal Rate Analysis breaks down IR-05 fogger, annotates ST-01 & CC-01, and adds benchmark appendix
    const internal = buildEngineeringDocument("internal-rate-analysis", ctx);
    const foggerSec = internal.sections.find((s) => s.title.startsWith("IR-05"))!;
    expect(foggerSec.rows).toHaveLength(2);
    expect(foggerSec.rows.reduce((s, r) => s + Number(r[6]), 0)).toBeCloseTo(
      ctx.result.foggerCostNPR,
      2
    );

    const st01Sec = internal.sections.find((s) => s.title.startsWith("ST-01"))!;
    expect(st01Sec.note).toContain("Steel weight:");
    expect(st01Sec.note).toMatch(/Derived rate: NPR [\d.]+\/kg/);

    const cc01Sec = internal.sections.find((s) => s.title.startsWith("CC-01"))!;
    expect(cc01Sec.note).toContain("Ref. M15 (1:2:4) quantities:");
    expect(cc01Sec.note).toMatch(/Derived rate: NPR [\d.]+\/m³/);

    const bench = internal.appendices.find(
      (a) => a.title === "Steel Weight & M15 Material Benchmark"
    );
    expect(bench).toBeDefined();
    expect(bench!.rows.some((r) => r[0] === "Blended Steel Rate")).toBe(true);

    // HTML signature block has 3 columns (Prepared by, Checked by, Approved by)
    const html = engineeringDocumentHtml(internal, ctx);
    expect(html).toContain("Prepared by");
    expect(html).toContain("Checked by");
    expect(html).toContain("Approved by");
    expect(html).toContain("NEC Reg. No.");
  });
});
