/**
 * Deterministic pricing layer for AAGAMI Engineering estimates.
 *
 * Geometry/quantity calculation remains in the existing calculator. This module
 * prices its traceable quantity lines using district/FY government rates,
 * supplier market rates, or explicit engineer-entered custom rates.
 * It deliberately refuses silent rate fallbacks.
 */

export type RateSource = "GOVERNMENT" | "MARKET" | "CUSTOM";
export type EstimateRateMode = "GOVERNMENT" | "MARKET" | "MIXED";
export type EstimateLanguage = "ne" | "en";
export type EstimateDocumentType = "GOVERNMENT" | "COMMERCIAL";

export interface QuantityLine {
  id: string;
  itemCode: string;
  description: string;
  specification: string;
  unit: string;
  quantity: number;
  section: string;
  formulaId: string;
  formulaVersion: string;
}

export interface GovernmentRateRecord {
  id: string;
  itemCode: string;
  specification: string;
  unit: string;
  rateNPR: number;
  district: string;
  fiscalYear: string;
  sourceDocument: string;
  effectiveDate: string;
  verified: boolean;
}

export interface MarketRateRecord {
  id: string;
  itemCode: string;
  specification: string;
  unit: string;
  rateNPR: number;
  supplierName: string;
  supplierLocation: string;
  quoteDate: string;
  validUntil?: string;
  vatIncluded: boolean;
  transportIncluded: boolean;
  verified: boolean;
}

export interface CustomRate {
  rateNPR: number;
  reason: string;
  enteredBy: string;
}

export interface RateSelection {
  source: RateSource;
  custom?: CustomRate;
}

export interface PricedBoqLine extends QuantityLine {
  rateSource: RateSource;
  rateRecordId: string | null;
  rateNPR: number;
  amountNPR: number;
  rateReference: string;
  vatIncluded: boolean;
  transportIncluded: boolean;
}

export interface EstimateCharge {
  id: string;
  description: string;
  category: "LABOUR" | "TRANSPORT" | "INSTALLATION" | "TESTING" | "INSURANCE" | "DISCOUNT" | "OTHER" | "CONTINGENCY";
  amountNPR: number;
  taxable: boolean;
}

export interface EstimateRequest {
  projectId: string;
  revision: number;
  district: string;
  fiscalYear: string;
  rateMode: EstimateRateMode;
  defaultSource?: RateSource;
  governmentRates: GovernmentRateRecord[];
  marketRates: MarketRateRecord[];
  customRates?: Record<string, CustomRate>;
  lineSources?: Record<string, RateSelection>;
  quantityLines: QuantityLine[];
  charges?: EstimateCharge[];
  vatRatePercent: number;
  vatEnabled: boolean;
  language: EstimateLanguage;
  documentType: EstimateDocumentType;
  profileId: string;
  profileVersion: string;
  calculatedAt?: string;
}

export interface EstimateSnapshot {
  projectId: string;
  revision: number;
  district: string;
  fiscalYear: string;
  rateMode: EstimateRateMode;
  profileId: string;
  profileVersion: string;
  language: EstimateLanguage;
  documentType: EstimateDocumentType;
  lines: PricedBoqLine[];
  charges: EstimateCharge[];
  materialSubtotalNPR: number;
  chargeSubtotalNPR: number;
  taxableBaseNPR: number;
  vatRatePercent: number;
  vatAmountNPR: number;
  grandTotalNPR: number;
  calculatedAt: string;
  warnings: string[];
}

const money = (value: number): number => Math.round((value + Number.EPSILON) * 100) / 100;

function assertNonNegativeFinite(value: number, label: string): void {
  if (!Number.isFinite(value) || value < 0) {
    throw new Error(`${label} must be a finite, non-negative number.`);
  }
}

function assertRateRecord(rate: number, unit: string, expectedUnit: string, label: string): void {
  assertNonNegativeFinite(rate, label);
  if (unit.trim().toLowerCase() !== expectedUnit.trim().toLowerCase()) {
    throw new Error(`${label} unit mismatch: expected "${expectedUnit}", received "${unit}".`);
  }
}

function findGovernmentRate(
  line: QuantityLine,
  rates: GovernmentRateRecord[],
  district: string,
  fiscalYear: string
): GovernmentRateRecord {
  const matches = rates.filter((r) =>
    r.verified &&
    r.itemCode === line.itemCode &&
    r.specification === line.specification &&
    r.unit === line.unit &&
    r.district.toLocaleLowerCase() === district.toLocaleLowerCase() &&
    r.fiscalYear === fiscalYear
  );
  if (matches.length !== 1) {
    throw new Error(
      matches.length === 0
        ? `No verified government rate for ${line.itemCode} in ${district}, FY ${fiscalYear}.`
        : `Multiple verified government rates found for ${line.itemCode} in ${district}, FY ${fiscalYear}; resolve duplicates.`
    );
  }
  return matches[0];
}

function findMarketRate(line: QuantityLine, rates: MarketRateRecord[]): MarketRateRecord {
  const matches = rates.filter((r) =>
    r.verified &&
    r.itemCode === line.itemCode &&
    r.specification === line.specification &&
    r.unit === line.unit
  );
  if (matches.length === 0) {
    throw new Error(`No verified supplier market rate for ${line.itemCode} (${line.specification}).`);
  }
  return matches.sort((a, b) => b.quoteDate.localeCompare(a.quoteDate))[0];
}

export function priceEstimate(request: EstimateRequest): EstimateSnapshot {
  if (!request.projectId.trim()) throw new Error("Project ID is required.");
  if (!request.district.trim()) throw new Error("Project district is required.");
  if (!request.fiscalYear.trim()) throw new Error("Fiscal year is required.");
  if (!request.profileId.trim() || !request.profileVersion.trim()) {
    throw new Error("A versioned design profile is required.");
  }
  if (!Number.isInteger(request.revision) || request.revision < 1) {
    throw new Error("Revision must be a positive integer.");
  }
  if (!Number.isFinite(request.vatRatePercent) || request.vatRatePercent < 0 || request.vatRatePercent > 50) {
    throw new Error("VAT rate must be between 0 and 50 percent.");
  }

  const warnings: string[] = [];
  const lines = request.quantityLines.map((line): PricedBoqLine => {
    assertNonNegativeFinite(line.quantity, `Quantity for ${line.itemCode}`);
    if (!line.itemCode || !line.unit || !line.formulaId || !line.formulaVersion) {
      throw new Error(`BOQ line ${line.id} is missing item code, unit or formula traceability.`);
    }
    const selection = request.lineSources?.[line.id];
    const source: RateSource = selection?.source ?? (request.customRates?.[line.id] ? "CUSTOM" : (request.defaultSource ?? (
      request.rateMode === "MARKET" ? "MARKET" : "GOVERNMENT"
    )));

    if (request.rateMode !== "MIXED" && source !== "CUSTOM" && source !== request.rateMode) {
      throw new Error(`Line ${line.id} rate source conflicts with estimate rate mode.`);
    }

    if (source === "GOVERNMENT") {
      const record = findGovernmentRate(line, request.governmentRates, request.district, request.fiscalYear);
      assertRateRecord(record.rateNPR, record.unit, line.unit, `Government rate ${record.id}`);
      return {
        ...line, rateSource: source, rateRecordId: record.id,
        rateNPR: money(record.rateNPR), amountNPR: money(line.quantity * record.rateNPR),
        rateReference: `${record.district} / FY ${record.fiscalYear} / ${record.sourceDocument}`,
        vatIncluded: false, transportIncluded: false,
      };
    }

    if (source === "MARKET") {
      const record = findMarketRate(line, request.marketRates);
      assertRateRecord(record.rateNPR, record.unit, line.unit, `Market rate ${record.id}`);
      return {
        ...line, rateSource: source, rateRecordId: record.id,
        rateNPR: money(record.rateNPR), amountNPR: money(line.quantity * record.rateNPR),
        rateReference: `${record.supplierName}, ${record.supplierLocation}, quote ${record.quoteDate}`,
        vatIncluded: record.vatIncluded, transportIncluded: record.transportIncluded,
      };
    }

    const custom = selection?.custom ?? request.customRates?.[line.id];
    if (!custom) throw new Error(`Custom rate details are missing for BOQ line ${line.id}.`);
    assertRateRecord(custom.rateNPR, line.unit, line.unit, `Custom rate ${line.id}`);
    if (!custom.reason.trim() || !custom.enteredBy.trim()) {
      throw new Error(`Custom rate for ${line.id} requires a reason and responsible user.`);
    }
    warnings.push(`Custom rate used for ${line.itemCode}: ${custom.reason}`);
    return {
      ...line, rateSource: "CUSTOM", rateRecordId: null,
      rateNPR: money(custom.rateNPR), amountNPR: money(line.quantity * custom.rateNPR),
      rateReference: `Custom by ${custom.enteredBy}: ${custom.reason}`,
      vatIncluded: false, transportIncluded: false,
    };
  });

  const charges = (request.charges ?? []).map((charge) => {
    assertNonNegativeFinite(charge.amountNPR, `Charge ${charge.id}`);
    return { ...charge, amountNPR: money(charge.amountNPR) };
  });
  const materialSubtotalNPR = money(lines.reduce((sum, line) => sum + line.amountNPR, 0));
  const chargeSubtotalNPR = money(charges.reduce((sum, charge) => sum + charge.amountNPR, 0));
  const taxableMaterials = lines.reduce((sum, line) =>
    sum + (line.vatIncluded ? 0 : line.amountNPR), 0);
  const taxableCharges = charges.reduce((sum, charge) =>
    sum + (charge.taxable ? charge.amountNPR : 0), 0);
  const taxableBaseNPR = money(request.vatEnabled ? taxableMaterials + taxableCharges : 0);
  const vatAmountNPR = request.vatEnabled
    ? money(taxableBaseNPR * request.vatRatePercent / 100)
    : 0;
  const grandTotalNPR = money(materialSubtotalNPR + chargeSubtotalNPR + vatAmountNPR);

  if (lines.some((line) => line.transportIncluded)) {
    warnings.push("One or more supplier rates include transport; avoid charging the same transport twice.");
  }
  if (lines.some((line) => line.vatIncluded)) {
    warnings.push("One or more supplier rates include VAT; included VAT is excluded from the additional VAT base.");
  }

  return {
    projectId: request.projectId,
    revision: request.revision,
    district: request.district,
    fiscalYear: request.fiscalYear,
    rateMode: request.rateMode,
    profileId: request.profileId,
    profileVersion: request.profileVersion,
    language: request.language,
    documentType: request.documentType,
    lines,
    charges,
    materialSubtotalNPR,
    chargeSubtotalNPR,
    taxableBaseNPR,
    vatRatePercent: request.vatRatePercent,
    vatAmountNPR,
    grandTotalNPR,
    calculatedAt: request.calculatedAt ?? new Date().toISOString(),
    warnings,
  };
}

/** Guard used by report endpoints before a final document can be issued. */
export function assertFinalReportCanBeIssued(input: {
  status: string;
  approvedRevision: number | null;
  currentRevision: number;
}): void {
  if (input.status !== "APPROVED" || input.approvedRevision !== input.currentRevision) {
    throw new Error("Final report cannot be issued: the current revision requires Engineer approval.");
  }
}
