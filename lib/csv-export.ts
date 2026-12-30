import type { AgentEstimationResult } from "./agent-calculator";
import type { EngineeringEstimatePackage } from "./engineering-estimate";
import type { EstimateSummary, StandardBoqItem, StructureBoqItem } from "./types";

function escapeCsvCell(value: string | number | null | undefined): string {
  const raw = String(value ?? "");
  // Neutralize spreadsheet formula injection on string cells (keep numeric negatives intact)
  const str =
    typeof value === "string" && /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  if (str.includes(",") || str.includes('"') || str.includes("\n") || str.includes("\r")) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function buildOrderBoqCsv(params: {
  quoteNumber: string;
  companyName: string;
  clientName: string;
  clientPanNo?: string | null;
  clientAddress: string;
  clientDistrict: string;
  dimensionsLabel: string;
  structureBoq: StructureBoqItem[];
  coveringBoq: StandardBoqItem[];
  dripBoq: StandardBoqItem[];
  summary: EstimateSummary;
}): string {
  const rows: Array<Array<string | number>> = [];

  rows.push([params.companyName]);
  rows.push(["GREENHOUSE DETAILED ESTIMATE & BILL OF QUANTITIES (BOQ)"]);
  rows.push(["Quotation No.", params.quoteNumber, "Client Name", params.clientName]);
  rows.push([
    "Client PAN No.",
    params.clientPanNo || "N/A",
    "Site Location",
    `${params.clientAddress}, ${params.clientDistrict}`,
  ]);
  rows.push(["Greenhouse Specs", params.dimensionsLabel]);
  rows.push([]);

  // Section 1: Structure BOQ
  rows.push(["SECTION 1: STRUCTURE BOQ"]);
  rows.push([
    "S.N.",
    "Item",
    "Pipe Specification",
    "Qty (m)",
    "6m Pipes (pcs)",
    "Est. Weight (kg)",
    "Unit",
    "Rate (NPR)",
    "Amount (NPR)",
    "Status",
  ]);
  params.structureBoq.forEach((item, idx) => {
    rows.push([
      idx + 1,
      item.item,
      item.pipeSpec,
      item.qtyMeters,
      item.pieces6m,
      item.estimatedWeightKg,
      item.unit,
      item.rateNPR,
      item.amountNPR,
      item.isOverridden ? "Manual Override" : "Auto",
    ]);
  });
  rows.push([
    "",
    "Structure BOQ Subtotal",
    "",
    "",
    params.summary.totalStandardPipesPcs,
    params.summary.totalSteelWeightKg,
    "",
    "",
    params.summary.structureSubtotalNPR,
    "",
  ]);
  rows.push([]);

  // Section 2: Covering & Accessories BOQ
  rows.push(["SECTION 2: COVERING & ACCESSORIES BOQ"]);
  rows.push([
    "S.N.",
    "Item",
    "Specification",
    "Qty",
    "Unit",
    "Rate (NPR)",
    "Amount (NPR)",
    "Status",
  ]);
  params.coveringBoq.forEach((item, idx) => {
    rows.push([
      idx + 1,
      item.item,
      item.specification,
      item.qty,
      item.unit,
      item.rateNPR,
      item.amountNPR,
      item.isOverridden ? "Manual Override" : "Auto",
    ]);
  });
  rows.push([
    "",
    "Covering & Accessories Subtotal",
    "",
    "",
    "",
    "",
    params.summary.coveringSubtotalNPR,
    "",
  ]);
  rows.push([]);

  // Section 3: Drip Irrigation BOQ
  if (params.dripBoq.length > 0) {
    rows.push(["SECTION 3: DRIP IRRIGATION BOQ"]);
    rows.push([
      "S.N.",
      "Item",
      "Specification",
      "Qty",
      "Unit",
      "Rate (NPR)",
      "Amount (NPR)",
      "Status",
    ]);
    params.dripBoq.forEach((item, idx) => {
      rows.push([
        idx + 1,
        item.item,
        item.specification,
        item.qty,
        item.unit,
        item.rateNPR,
        item.amountNPR,
        item.isOverridden ? "Manual Override" : "Auto",
      ]);
    });
    rows.push([
      "",
      "Drip Irrigation Subtotal",
      "",
      "",
      "",
      "",
      params.summary.dripSubtotalNPR,
      "",
    ]);
    rows.push([]);
  }

  // Section 4: Financial Summary
  rows.push(["DETAILED ESTIMATE SUMMARY (NPR)"]);
  rows.push(["Component", "Description", "Amount (NPR)"]);
  rows.push(["1. Structure BOQ", `${params.summary.totalStandardPipesPcs} pipes (${params.summary.totalSteelWeightKg} kg)`, params.summary.structureSubtotalNPR]);
  rows.push(["2. Covering & Accessories", "UV Polymer, Mesh, Locking & Foundation", params.summary.coveringSubtotalNPR]);
  rows.push(["3. Drip Irrigation", params.dripBoq.length > 0 ? "Included" : "Not Included", params.summary.dripSubtotalNPR]);
  rows.push(["4. Labor & Installation", params.summary.laborDescription, params.summary.laborCostNPR]);
  rows.push(["5a. Transportation", params.summary.transportDescription, params.summary.transportCostNPR]);
  rows.push(["5b. Insurance", params.summary.insuranceDescription, params.summary.insuranceCostNPR]);
  rows.push(["Sub-Total", "", params.summary.subTotalNPR]);
  if (params.summary.discountAmountNPR > 0) {
    rows.push(["Discount", params.summary.discountDescription, -params.summary.discountAmountNPR]);
  }
  rows.push(["Taxable Amount", "", params.summary.taxableAmountNPR]);
  rows.push([
    `VAT (${params.summary.vatEnabled ? params.summary.vatRatePercent : 0}%)`,
    params.summary.vatEnabled ? "Applicable Nepal VAT" : "Exempt / Excluded",
    params.summary.vatAmountNPR,
  ]);
  rows.push(["GRAND TOTAL (NPR)", params.summary.amountInWords, params.summary.grandTotalNPR]);
  rows.push(["Cost per sq.m (NPR)", "", params.summary.costPerSqmNPR]);

  // Prepend UTF-8 BOM so Nepali Devanagari characters (जाली) open cleanly in Excel
  const csvBody = rows
    .map((r) => r.map(escapeCsvCell).join(","))
    .join("\r\n");
  return `\uFEFF${csvBody}`;
}

export function buildEngineeringBoqCsv(
  pkg: EngineeringEstimatePackage,
  result: AgentEstimationResult
): string {
  const rows: Array<Array<string | number>> = [];

  rows.push([pkg.contractorName]);
  rows.push(["GREENHOUSE ENGINEERING ESTIMATE — MEASUREMENT BOOK & BOQ"]);
  rows.push(["Document No.", pkg.docNumber, "MB Ref.", pkg.mbNumber]);
  rows.push(["Revision", pkg.revision, "Date", pkg.preparationDate]);
  rows.push(["Project Name", pkg.projectName, "Location", pkg.projectLocation]);
  rows.push(["Client", pkg.clientName, "Phone", pkg.clientPhone]);
  rows.push([]);

  // Measurement Book (MB)
  rows.push(["SECTION 1: MEASUREMENT BOOK (MB) TAKEOFF"]);
  rows.push([
    "S.N.",
    "Item Code",
    "Description",
    "Location",
    "Nos",
    "Length (m)",
    "Breadth (m)",
    "Height/Depth (m)",
    "Quantity",
    "Unit",
    "Formula",
    "Remarks",
  ]);
  for (const row of pkg.mbRows) {
    rows.push([
      row.sn,
      row.itemCode,
      row.description,
      row.location,
      row.nos,
      row.lengthM ?? "",
      row.breadthM ?? "",
      row.heightDepthM ?? "",
      row.quantity,
      row.unit,
      row.formula,
      row.remarks,
    ]);
  }
  rows.push([]);

  // Detailed BOQ
  rows.push(["SECTION 2: DETAILED ENGINEERING ESTIMATE (BOQ)"]);
  rows.push([
    "S.N.",
    "Part",
    "Item Code",
    "Description",
    "MB Ref.",
    "Qty",
    "Unit",
    "Rate (NPR)",
    "Amount (NPR)",
    "Basis",
  ]);
  for (const row of pkg.estimateRows) {
    rows.push([
      row.sn,
      row.part,
      row.itemCode,
      row.description,
      row.mbRef,
      row.quantity,
      row.unit,
      row.rateNPR,
      row.amountNPR,
      row.basis,
    ]);
  }
  rows.push([]);

  // Part Totals & Grand Summary
  rows.push(["SECTION 3: ABSTRACT SUMMARY (NPR)"]);
  rows.push(["Component", "Amount (NPR)"]);
  rows.push(["Part A — Civil & M15 Foundation Works", pkg.partTotals.A]);
  rows.push(["Part B — Structural Steel Pipe Works", pkg.partTotals.B]);
  rows.push(["Part C — Roof Polymer & Sidewall Jali Cladding", pkg.partTotals.C]);
  rows.push(["Part D — Irrigation, Headworks & Climate Sensors", pkg.partTotals.D]);
  rows.push(["Part E — Minor Consumables & Erection", pkg.partTotals.E]);
  rows.push(["Sub-Total (Parts A–E)", result.subTotalNPR]);
  rows.push([
    `VAT (${result.vatEnabled ? result.vatRatePercent : 0}%)`,
    result.vatAmountNPR,
  ]);
  rows.push(["GRAND TOTAL (NPR)", result.grandTotalNPR]);
  rows.push(["Amount in Words", result.amountInWords]);
  rows.push(["Cost per sq.m (NPR)", result.costPerSqmNPR]);

  const csvBody = rows
    .map((r) => r.map(escapeCsvCell).join(","))
    .join("\r\n");
  return `\uFEFF${csvBody}`;
}
