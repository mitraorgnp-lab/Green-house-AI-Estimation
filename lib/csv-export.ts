import type { AgentEstimationResult } from "./agent-calculator";
import type { EngineeringEstimatePackage } from "./engineering-estimate";
import type { AppLang } from "./nepal-i18n";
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
  lang?: AppLang;
}): string {
  const isNe = params.lang === "ne";
  const rows: Array<Array<string | number>> = [];

  rows.push([params.companyName]);
  rows.push([
    isNe
      ? "ग्रीनहाउस विस्तृत लागत अनुमान तथा BOQ"
      : "GREENHOUSE DETAILED ESTIMATE & BILL OF QUANTITIES (BOQ)",
  ]);
  rows.push([
    isNe ? "कोटेशन नं." : "Quotation No.",
    params.quoteNumber,
    isNe ? "ग्राहकको नाम" : "Client Name",
    params.clientName,
  ]);
  rows.push([
    isNe ? "ग्राहक प्यान नं." : "Client PAN No.",
    params.clientPanNo || (isNe ? "उपलब्ध छैन" : "N/A"),
    isNe ? "साइट ठेगाना" : "Site Location",
    `${params.clientAddress}, ${params.clientDistrict}`,
  ]);
  rows.push([isNe ? "ग्रीनहाउस विवरण" : "Greenhouse Specs", params.dimensionsLabel]);
  rows.push([]);

  // Section 1: Structure BOQ
  rows.push([isNe ? "खण्ड १: स्टिल पाइप संरचना (BOQ)" : "SECTION 1: STRUCTURE BOQ"]);
  rows.push(
    isNe
      ? ["सि.नं.", "विवरण", "पाइप साइज", "परिमाण (मि.)", "६ मि. पाइप (थान)", "अनुमानित तौल (के.जी.)", "इकाइ", "दर (रू.)", "रकम (रू.)", "अवस्था"]
      : ["S.N.", "Item", "Pipe Specification", "Qty (m)", "6m Pipes (pcs)", "Est. Weight (kg)", "Unit", "Rate (NPR)", "Amount (NPR)", "Status"]
  );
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
  rows.push([
    isNe
      ? "खण्ड २: पोलिमर, जाली, एक्सेसरीज र मसला जग"
      : "SECTION 2: COVERING & ACCESSORIES BOQ",
  ]);
  rows.push(
    isNe
      ? ["सि.नं.", "विवरण", "स्पेसिफिकेसन", "परिमाण", "इकाइ", "दर (रू.)", "रकम (रू.)", "अवस्था"]
      : ["S.N.", "Item", "Specification", "Qty", "Unit", "Rate (NPR)", "Amount (NPR)", "Status"]
  );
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
    rows.push([
      isNe ? "खण्ड ३: थोपा सिँचाइ (ड्रिप) BOQ" : "SECTION 3: DRIP IRRIGATION BOQ",
    ]);
    rows.push(
      isNe
        ? ["सि.नं.", "विवरण", "स्पेसिफिकेसन", "परिमाण", "इकाइ", "दर (रू.)", "रकम (रू.)", "अवस्था"]
        : ["S.N.", "Item", "Specification", "Qty", "Unit", "Rate (NPR)", "Amount (NPR)", "Status"]
    );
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
  rows.push([isNe ? "कुल जम्मा (रू.)" : "GRAND TOTAL (NPR)", params.summary.amountInWords, params.summary.grandTotalNPR]);
  rows.push([isNe ? "प्रति व.मि. लागत (रू.)" : "Cost per sq.m (NPR)", "", params.summary.costPerSqmNPR]);

  // Prepend UTF-8 BOM so Nepali Devanagari characters (जाली) open cleanly in Excel
  const csvBody = rows
    .map((r) => r.map(escapeCsvCell).join(","))
    .join("\r\n");
  return `\uFEFF${csvBody}`;
}

export function buildEngineeringBoqCsv(
  pkg: EngineeringEstimatePackage,
  result: AgentEstimationResult,
  lang: AppLang = "en"
): string {
  const isNe = lang === "ne";
  const rows: Array<Array<string | number>> = [];

  rows.push([pkg.contractorName]);
  rows.push([
    isNe
      ? "ग्रीनहाउस इन्जिनियरिङ अनुमान — नाप पुस्तिका (MB) र विस्तृत BOQ"
      : "GREENHOUSE ENGINEERING ESTIMATE — MEASUREMENT BOOK & BOQ",
  ]);
  rows.push([
    isNe ? "कागजात नं." : "Document No.",
    pkg.docNumber,
    isNe ? "MB नं." : "MB Ref.",
    pkg.mbNumber,
  ]);
  rows.push([
    isNe ? "संस्करण" : "Revision",
    pkg.revision,
    isNe ? "मिति" : "Date",
    pkg.preparationDate,
  ]);
  rows.push([
    isNe ? "परियोजना" : "Project Name",
    pkg.projectName,
    isNe ? "ठेगाना" : "Location",
    pkg.projectLocation,
  ]);
  rows.push([
    isNe ? "ग्राहक" : "Client",
    pkg.clientName,
    isNe ? "फोन" : "Phone",
    pkg.clientPhone,
  ]);
  rows.push([]);

  // Measurement Book (MB)
  rows.push([
    isNe
      ? "खण्ड १: नाप पुस्तिका (MB) परिमाण विवरण"
      : "SECTION 1: MEASUREMENT BOOK (MB) TAKEOFF",
  ]);
  rows.push(
    isNe
      ? ["सि.नं.", "कोड", "विवरण", "स्थान", "संख्या", "लम्बाइ (मि.)", "चौडाइ (मि.)", "उचाइ/गहिराइ (मि.)", "परिमाण", "इकाइ", "सूत्र", "कैफियत"]
      : ["S.N.", "Item Code", "Description", "Location", "Nos", "Length (m)", "Breadth (m)", "Height/Depth (m)", "Quantity", "Unit", "Formula", "Remarks"]
  );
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
  rows.push([
    isNe
      ? "खण्ड २: विस्तृत इन्जिनियरिङ लागत अनुमान (BOQ)"
      : "SECTION 2: DETAILED ENGINEERING ESTIMATE (BOQ)",
  ]);
  rows.push(
    isNe
      ? ["सि.नं.", "भाग", "कोड", "विवरण", "MB सन्दर्भ", "परिमाण", "इकाइ", "दर (रू.)", "रकम (रू.)", "आधार"]
      : ["S.N.", "Part", "Item Code", "Description", "MB Ref.", "Qty", "Unit", "Rate (NPR)", "Amount (NPR)", "Basis"]
  );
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
  rows.push([isNe ? "कुल जम्मा (रू.)" : "GRAND TOTAL (NPR)", result.grandTotalNPR]);
  rows.push([isNe ? "अक्षरेपी" : "Amount in Words", result.amountInWords]);
  rows.push([isNe ? "प्रति व.मि. लागत (रू.)" : "Cost per sq.m (NPR)", result.costPerSqmNPR]);

  rows.push([]);
  rows.push([isNe ? "स्टक पाइप र प्रस्तावित काट्ने विवरण" : "STOCK PIPE & PROPOSED CUTTING SCHEDULE"]);
  rows.push(isNe
    ? ["समूह", "सदस्य", "संख्या", "लम्बाइ / सदस्य (मि.)", "स्टक (मि.)", "प्रस्तावित टुक्रा (मि.)", "न्यूनतम जोड / सदस्य", "जम्मा न्यूनतम जोड"]
    : ["Group", "Member", "Count", "Length per Member (m)", "Stock (m)", "Proposed Cuts (m)", "Min. Joints per Member", "Total Min. Joints"]);
  for (const group of result.structuralTakeoff?.pipeGroups ?? []) {
    for (const member of group.cuttingPlan?.memberSchedules ?? []) {
      rows.push([group.code, member.label, member.count, member.lengthM, member.stockLengthM,
        member.proposedSegmentsM.map(n => Number(n.toFixed(4))).join(" + "),
        member.minimumJointsPerMember, member.totalMinimumJoints]);
    }
  }
  rows.push([isNe
    ? "प्रस्तावित स्टक टुक्रा मात्र। जोडको स्थान, क्षमता, ओभरल्याप, कनेक्टर र लागत इन्जिनियरले जाँच गर्नुपर्छ।"
    : "Procurement cuts only. Splice locations, capacity, overlaps, connectors and costs require engineered details."]);

  const csvBody = rows
    .map((r) => r.map(escapeCsvCell).join(","))
    .join("\r\n");
  return `\uFEFF${csvBody}`;
}
