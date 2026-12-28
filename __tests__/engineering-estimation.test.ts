import { describe, expect, it } from "vitest";
import { assertFinalReportCanBeIssued, priceEstimate, type EstimateRequest } from "../lib/engineering-estimation";

const base: EstimateRequest = {
  projectId: "AAG-TEST-001",
  revision: 1,
  district: "Kaski",
  fiscalYear: "2083/84",
  rateMode: "MIXED",
  governmentRates: [{
    id: "gov-1", itemCode: "GI-PIPE-50", specification: "50mm x 2mm GI",
    unit: "m", rateNPR: 450, district: "Kaski", fiscalYear: "2083/84",
    sourceDocument: "District Rate Schedule", effectiveDate: "2026-07-17", verified: true,
  }],
  marketRates: [{
    id: "market-1", itemCode: "UV-FILM-200", specification: "200 micron UV film",
    unit: "sqm", rateNPR: 120, supplierName: "Test Supplier", supplierLocation: "Pokhara",
    quoteDate: "2026-12-01", vatIncluded: false, transportIncluded: false, verified: true,
  }],
  quantityLines: [
    { id: "l1", itemCode: "GI-PIPE-50", description: "GI pipe", specification: "50mm x 2mm GI", unit: "m", quantity: 10, section: "Structure", formulaId: "PIPE-LENGTH", formulaVersion: "1.0" },
    { id: "l2", itemCode: "UV-FILM-200", description: "UV film", specification: "200 micron UV film", unit: "sqm", quantity: 20, section: "Covering", formulaId: "FILM-AREA", formulaVersion: "1.0" },
  ],
  lineSources: { l1: { source: "GOVERNMENT" }, l2: { source: "MARKET" } },
  charges: [{ id: "labour", description: "Installation labour", category: "LABOUR", amountNPR: 1000, taxable: true }],
  vatRatePercent: 13,
  vatEnabled: true,
  language: "en",
  documentType: "GOVERNMENT",
  profileId: "NV-POLYHOUSE",
  profileVersion: "0.1-draft",
  calculatedAt: "2026-12-28T00:00:00.000Z",
};

describe("AAGAMI engineering estimate pricing", () => {
  it("prices each line from its selected source and calculates totals", () => {
    const result = priceEstimate(base);
    expect(result.lines[0].amountNPR).toBe(4500);
    expect(result.lines[0].rateSource).toBe("GOVERNMENT");
    expect(result.lines[1].amountNPR).toBe(2400);
    expect(result.lines[1].rateSource).toBe("MARKET");
    expect(result.materialSubtotalNPR).toBe(6900);
    expect(result.taxableBaseNPR).toBe(7900);
    expect(result.vatAmountNPR).toBe(1027);
    expect(result.grandTotalNPR).toBe(8927);
  });

  it("refuses a government rate from another district or fiscal year", () => {
    expect(() => priceEstimate({
      ...base,
      district: "Parsa",
    })).toThrow(/No verified government rate/);
  });

  it("refuses unverified supplier rates", () => {
    expect(() => priceEstimate({
      ...base,
      marketRates: base.marketRates.map((rate) => ({ ...rate, verified: false })),
    })).toThrow(/No verified supplier market rate/);
  });

  it("requires a reason and actor for custom pricing", () => {
    expect(() => priceEstimate({
      ...base,
      lineSources: { l1: { source: "CUSTOM" }, l2: { source: "MARKET" } },
    })).toThrow(/Custom rate details are missing/);
  });

  it("prevents final issue without approval of the current revision", () => {
    expect(() => assertFinalReportCanBeIssued({
      status: "APPROVED", approvedRevision: 1, currentRevision: 2,
    })).toThrow(/requires Engineer approval/);
    expect(() => assertFinalReportCanBeIssued({
      status: "APPROVED", approvedRevision: 2, currentRevision: 2,
    })).not.toThrow();
  });
});
