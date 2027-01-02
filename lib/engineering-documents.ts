import type { AgentEstimationResult } from "./agent-calculator";
import type { EngineeringEstimatePackage } from "./engineering-estimate";
import { translateUnit, type AppLang } from "./nepal-i18n";
import type { ZipEntry } from "./zip-export";

export type EngineeringDocumentKind = "measurement-book" | "abstract-of-cost" | "engineering-estimate" | "internal-rate-analysis";
export const CUSTOMER_DOCUMENT_KINDS = ["measurement-book", "abstract-of-cost", "engineering-estimate"] as const;
type Cell = string | number | null;
interface DocumentSection {
  title: string;
  columns: string[];
  rows: Cell[][];
  note?: string;
}
export interface EngineeringDocument {
  kind: EngineeringDocumentKind;
  title: string;
  filename: string;
  internal: boolean;
  sections: DocumentSection[];
  appendices: DocumentSection[];
  notes: string[];
}
export interface EngineeringDocumentContext {
  pkg: EngineeringEstimatePackage;
  result: AgentEstimationResult;
  lang: AppLang;
  remarks?: string;
  preparedBy?: string;
  checkedBy?: string;
}

export function engineeringDocumentTitle(kind: EngineeringDocumentKind, lang: AppLang): string {
  const titles = {
    "measurement-book": ["Measurement Book", "नाप पुस्तिका"],
    "abstract-of-cost": ["Abstract of Cost", "लागत सारांश"],
    "engineering-estimate": ["Engineering Estimate", "विस्तृत इन्जिनियरिङ लागत अनुमान"],
    "internal-rate-analysis": ["Internal Rate Analysis", "आन्तरिक दर विश्लेषण"],
  };
  return titles[kind][lang === "ne" ? 1 : 0];
}

function partLabels(lang: AppLang): Record<string, string> {
  return lang === "ne" ? {
    A: "भाग क — सिभिल र जग कार्य", B: "भाग ख — स्टिल संरचना",
    C: "भाग ग — पोलिमर, जाली र हार्डवेयर", D: "भाग घ — सिँचाइ र सेन्सर",
    E: "भाग ङ — ढुवानी, फुटकर र जडान",
  } : {
    A: "Part A — Civil & Foundation Works", B: "Part B — Structural Steel Works",
    C: "Part C — Cladding, Nets & Hardware Kit", D: "Part D — Irrigation & Sensors",
    E: "Part E — Transport, Consumables & Installation",
  };
}

function summarySection({ result, lang }: EngineeringDocumentContext): DocumentSection {
  const ne = lang === "ne";
  return {
    title: ne ? "कुल लागत" : "Total Cost",
    columns: ne ? ["विवरण", "रकम (रू.)"] : ["Description", "Amount (NPR)"],
    rows: [
      [ne ? "कर अघिको जम्मा" : "Subtotal before VAT", result.subTotalNPR],
      [`${ne ? "भ्याट" : "VAT"} (${result.vatEnabled ? result.vatRatePercent : 0}%)`, result.vatAmountNPR],
      [ne ? "कुल जम्मा" : "Grand Total", result.grandTotalNPR],
      [ne ? "प्रति व.मि. लागत" : "Cost per m²", result.costPerSqmNPR],
    ],
    note: result.amountInWords,
  };
}

export function buildEngineeringDocument(kind: EngineeringDocumentKind, ctx: EngineeringDocumentContext): EngineeringDocument {
  const { pkg, result, lang } = ctx;
  const ne = lang === "ne";
  const labels = partLabels(lang);
  const sections: DocumentSection[] = [];
  const appendices: DocumentSection[] = [];
  const notes: string[] = [];
  const stockGroups = result.structuralTakeoff.pipeGroups;
  const jointCount = stockGroups.reduce((n, g) => n + g.cuttingPlan.minimumJointCount, 0);
  if (kind !== "abstract-of-cost") {
    appendices.push({
      title: ne ? "स्टक पाइप र प्रस्तावित काट्ने विवरण" : "Stock Pipe & Proposed Cutting Schedule",
      columns: ne
        ? ["सदस्य / पाइप समूह", "संख्या", "प्रति सदस्य लम्बाइ (मि.)", "स्टक (मि.)", "प्रस्तावित टुक्रा / सदस्य (मि.)", "प्रति सदस्य न्यूनतम जोड", "जम्मा न्यूनतम जोड"]
        : ["Member / Pipe Group", "Count", "Length per Member (m)", "Stock (m)", "Proposed Cuts per Member (m)", "Min. Joints per Member", "Total Min. Joints"],
      rows: stockGroups.flatMap(g => g.cuttingPlan.memberSchedules.map(m => [
        `${g.code} · ${m.label}\n${g.pipeName}`, m.count, m.lengthM, m.stockLengthM,
        m.proposedSegmentsM.map(v => Number(v.toFixed(4))).join(" + "), m.minimumJointsPerMember, m.totalMinimumJoints,
      ])),
      note: ne
        ? "प्रस्तावित स्टक टुक्रा मात्र। वास्तविक जोडको स्थान, ओभरल्याप, स्लिभ, क्ल्याम्प, वेल्ड र क्षमता इन्जिनियरले निर्धारण गर्नुपर्छ। स्टक लम्बाइले सुरक्षित स्पान निर्धारण गर्दैन। जोडको परिमाण र लागत यस तालिकाले स्वीकृत गर्दैन।"
        : "Proposed procurement cuts only. Actual splice locations, overlaps, sleeves, clamps, welds and capacity require engineered details. Stock length does not determine the safe span. Connection quantities and costs are not resolved by this schedule.",
    });
  }
  if (jointCount > 0) notes.push(ne
    ? `कम्तीमा ${jointCount} स्टक जोडको प्राविधिक विवरण बाँकी छ। काट्ने विवरण अन्य कागजातमा हेर्नुहोस्।`
    : `Engineered details remain pending for at least ${jointCount} stock joints. Refer to the cutting schedule in the accompanying documents.`);
  if (kind === "measurement-book") {
    sections.push({
      title: ne ? "परिमाण गणना विवरण" : "Quantity Takeoff Schedule",
      columns: ne
        ? ["कोड", "कामको विवरण / स्थान", "संख्या", "लम्बाइ (मि.)", "चौडाइ (मि.)", "उचाइ/गहिराइ (मि.)", "परिमाण", "इकाइ", "सूत्र / कैफियत"]
        : ["Code", "Description / Location", "Nos", "Length (m)", "Breadth (m)", "Height/Depth (m)", "Quantity", "Unit", "Formula / Remarks"],
      rows: pkg.mbRows.filter(r => r.quantity > 0).map(r => [r.itemCode, `${r.description}\n${r.location}`, r.nos, r.lengthM, r.breadthM, r.heightDepthM, r.quantity, r.unit, `${r.formula}\n${r.remarks}`]),
    });
    notes.push(ne ? "कन्फिगरेसनबाट निकालिएको प्रारम्भिक नाप विवरण। साइटमा वास्तविक नाप र जाँच गरी हस्ताक्षर गर्नुहोस्।" : "Preliminary measurements derived from the configured project. Verify and sign actual site measurements before recording completed work.");
  } else if (kind === "abstract-of-cost") {
    sections.push({
      title: ne ? "कार्य समूहअनुसार लागत" : "Cost by Work Group",
      columns: ne ? ["कार्य समूह", "रकम (रू.)", "हिस्सा (%)"] : ["Work Group", "Amount (NPR)", "Share (%)"],
      rows: Object.entries(pkg.partTotals).map(([part, total]) => [
        labels[part],
        total,
        result.subTotalNPR > 0 ? Number(((total / result.subTotalNPR) * 100).toFixed(1)) : 0,
      ]),
    }, summarySection(ctx));
  } else if (kind === "engineering-estimate") {
    for (const part of Object.keys(pkg.partTotals)) {
      const rows = pkg.estimateRows.filter(r => r.part === part);
      if (!rows.length) continue;
      sections.push({
        title: labels[part],
        columns: ne
          ? ["कोड", "कामको विवरण", "नाप सन्दर्भ", "परिमाण", "इकाइ", "दर (रू.)", "रकम (रू.)"]
          : ["Code", "Description of Works", "Measurement Ref.", "Quantity", "Unit", "Unit Rate (NPR)", "Amount (NPR)"],
        rows: rows.map(r => {
          const pipe = result.structuralTakeoff.pipeGroups.find(g => g.code === r.itemCode);
          const unit = pipe?.unit === "pcs" && pipe.pcs > 0
            ? `${translateUnit("pcs", lang)} (${Number((pipe.meters / pipe.pcs).toFixed(3))} m)` : r.unit;
          return [r.itemCode, r.description, r.mbRef, r.quantity, unit, r.rateNPR, r.amountNPR];
        }),
        note: `${ne ? "उपजम्मा" : "Subtotal"} · NPR ${pkg.partTotals[part as keyof typeof pkg.partTotals].toFixed(2)}`,
      });
    }
    sections.push(summarySection(ctx));
    notes.push(ne ? "दर र परिमाण हालको अनुमानमा आधारित छन्। छानिएका सामग्री र उपकरण मात्र समावेश छन्।" : "Quantities and rates follow the current estimate. Only configured materials and equipment are included.");
  } else {
    for (const row of pkg.estimateRows) {
      const resources =
        row.itemCode === "IR-02" && result.irrigationComponents?.length
          ? result.irrigationComponents
          : row.itemCode === "IR-05" && result.foggerComponents?.length
            ? result.foggerComponents
            : [{ description: row.description, quantity: row.quantity, unit: row.unit, rateNPR: row.rateNPR, amountNPR: row.amountNPR }];
      const resourceTotal = resources.reduce((sum, r) => sum + r.amountNPR, 0);
      const resourceNames: Record<string, string> = {
        LATERAL: "थोपा पाइप (५% थप सहित)", SUBMAIN: "सब-मेन पाइप (५% थप सहित)",
        MAINLINE: "मेनलाइन पाइप", FILTER: "फिल्टर प्रावधान", GROMMET: "ग्रोमेट / कनेक्टर", ENDCAP: "अन्तिम क्याप",
        FOGGER_NOZZLE: "४-वे फगर नोजल सेट", FOGGER_PIPE: "PE फगर / मिस्टिङ पाइप",
      };
      const rows: Cell[][] = resources.map(r => [
        ne && "code" in r ? resourceNames[String(r.code)] ?? r.description : r.description,
        r.quantity, r.unit, r.rateNPR,
        row.quantity > 0 ? r.quantity / row.quantity : 0,
        row.quantity > 0 ? r.amountNPR / row.quantity : 0,
        r.amountNPR,
      ]);
      const rounding = Number((row.amountNPR - resourceTotal).toFixed(2));
      if (rounding !== 0) rows.push([ne ? "राउन्डिङ समायोजन" : "Rounding adjustment", null, null, null, null, null, rounding]);
      let sectionNote = `${row.quantity} ${row.unit} · ${ne ? "अपनाइएको दर" : "Adopted rate"} NPR ${row.rateNPR} · ${ne ? "अपनाइएको रकम" : "Adopted amount"} NPR ${row.amountNPR.toFixed(2)} · ${row.basis}`;
      if (row.itemCode.startsWith("ST-")) {
        const pipeGrp = stockGroups.find(g => g.code === row.itemCode);
        if (pipeGrp && pipeGrp.weightKg > 0 && pipeGrp.meters > 0) {
          const nprPerKg = (pipeGrp.amountNPR / pipeGrp.weightKg).toFixed(2);
          const nprPerM = (pipeGrp.amountNPR / pipeGrp.meters).toFixed(2);
          sectionNote += ne
            ? `\nस्टिल तौल: ${pipeGrp.weightKg.toFixed(2)} के.जी. (${pipeGrp.meters.toFixed(2)} मि.) · व्युत्पन्न दर: रू. ${nprPerKg}/के.जी. · रू. ${nprPerM}/मि.`
            : `\nSteel weight: ${pipeGrp.weightKg.toFixed(2)} kg (${pipeGrp.meters.toFixed(2)} m) · Derived rate: NPR ${nprPerKg}/kg · NPR ${nprPerM}/m`;
        }
      } else if (row.itemCode === "CC-01" && result.m15ConcreteVolumeM3 > 0) {
        const sandM3 = (result.m15ConcreteVolumeM3 * 0.44).toFixed(2);
        const aggM3 = (result.m15ConcreteVolumeM3 * 0.88).toFixed(2);
        const nprPerM3 = (result.m15CostNPR / result.m15ConcreteVolumeM3).toFixed(2);
        sectionNote += ne
          ? `\nसन्दर्भ M15 (१:२:४) सामग्री: ${result.m15CementBags} बोरा सिमेन्ट · ${sandM3} घ.मि. बालुवा · ${aggM3} घ.मि. गिट्टी · व्युत्पन्न दर: रू. ${nprPerM3}/घ.मि.`
          : `\nRef. M15 (1:2:4) quantities: ${result.m15CementBags} cement bags · ${sandM3} m³ sand · ${aggM3} m³ aggregate · Derived rate: NPR ${nprPerM3}/m³`;
      }
      sections.push({
        title: `${row.itemCode} · ${row.description}`,
        columns: ne
          ? ["स्रोत / लागत आधार", "जम्मा परिमाण", "इकाइ", "स्रोत दर (रू.)", "प्रति BOQ इकाइ गुणक", "प्रति BOQ इकाइ लागत (रू.)", "रकम (रू.)"]
          : ["Resource / Cost Basis", "Project Quantity", "Resource Unit", "Resource Rate (NPR)", "Coefficient per BOQ Unit", "Cost per BOQ Unit (NPR)", "Amount (NPR)"],
        rows,
        note: sectionNote,
      });
    }
    const purchasedKg = stockGroups.reduce((s, g) => s + g.weightKg, 0);
    const blendedSteelNprKg = purchasedKg > 0 ? Number((result.pipesCostNPR / purchasedKg).toFixed(2)) : 0;
    const sandM3 = Number((result.m15ConcreteVolumeM3 * 0.44).toFixed(2));
    const aggM3 = Number((result.m15ConcreteVolumeM3 * 0.88).toFixed(2));
    appendices.push({
      title: ne ? "स्टिल तौल र M15 सामग्री मानक" : "Steel Weight & M15 Material Benchmark",
      columns: ne ? ["मानक विवरण", "मान", "इकाइ", "कैफियत"] : ["Benchmark Item", "Value", "Unit", "Remarks"],
      rows: [
        [ne ? "कुल खरिद स्टिल तौल" : "Total Purchased Steel Weight", Number(purchasedKg.toFixed(2)), "kg", ne ? "स्टक ६ मि. पाइप राउन्डिङ सहित" : "Includes 6 m stock-length rounding"],
        [ne ? "जडित स्टिल तौल (खुद)" : "Installed Steel Weight (Net)", result.structuralTakeoff.installedSteelWeightKg, "kg", ne ? "काट्ने अघिको खुद संरचनात्मक तौल" : "Net structural member weight"],
        [ne ? "मिश्रित स्टिल दर" : "Blended Steel Rate", blendedSteelNprKg, "NPR/kg", ne ? "कुल पाइप लागत ÷ खरिद तौल" : "Total pipes cost ÷ purchased kg"],
        [ne ? "M15 (१:२:४) ढलान आयतन" : "M15 (1:2:4) Concrete Volume", result.m15ConcreteVolumeM3, "m³", ne ? `${result.m15FootingsCount} पिलर जग` : `${result.m15FootingsCount} column footings`],
        [ne ? "सन्दर्भ सिमेन्ट (५० के.जी.)" : "Ref. OPC Cement (50 kg)", result.m15CementBags, "bags", ne ? "नेपाल १:२:४ मानक" : "Reference 1:2:4 mix norm"],
        [ne ? "सन्दर्भ बालुवा" : "Ref. Sand", sandM3, "m³", "0.44 m³ / m³ PCC"],
        [ne ? "सन्दर्भ गिट्टी (२० मि.मि.)" : "Ref. Aggregate (20 mm)", aggM3, "m³", "0.88 m³ / m³ PCC"],
      ],
    });
    sections.push(summarySection(ctx));
    notes.push(
      ne ? "आन्तरिक प्रयोग — इन्जिनियरका लागि। ग्राहकका तीन कागजातको बन्डलमा समावेश हुँदैन।" : "Internal use — for engineers. Excluded from the three customer documents and their download bundle.",
      ne ? "सिँचाइको स्रोत विवरण गणनामा प्रयोग भएका वास्तविक परिमाण र दरबाट लिइएको हो। अन्य प्याकेज दरहरू संयुक्त दर हुन्।" : "Irrigation resources are captured from the calculation that produced this estimate. Other package rates are composite rates.",
      ne ? "जगको संयुक्त दरमा लागत राखिएको छ। छुट्टै खन्ने, सिमेन्ट, बालुवा, गिट्टी, ज्याला वा उपकरणको दर उपलब्ध छैन।" : "Foundations use the existing composite footing allowance. Separate excavation, cement, sand, aggregate, labour and equipment rates are not available in the current estimate.",
      ne ? "ओभरहेड र नाफा छुट्टै निर्दिष्ट छैनन्। यी स्रोत दरहरू दर विश्लेषणको जाँचका लागि हुन्।" : "Overhead and profit are not separately specified. Review composite rates against an approved resource build-up where required.",
    );
  }
  if (kind !== "measurement-book" && ctx.remarks?.trim()) notes.push(ctx.remarks.trim());
  return {
    kind, title: engineeringDocumentTitle(kind, lang), internal: kind === "internal-rate-analysis",
    filename: `${pkg.docNumber.replace(/[^a-zA-Z0-9_-]/g, "_")}-${kind}-${lang}`,
    sections, appendices, notes,
  };
}

function htmlEscape(value: Cell | undefined): string {
  return String(value ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}

function csvCell(value: Cell): string {
  let text = String(value ?? "");
  if (typeof value === "string" && /^[\s]*[=+\-@]/.test(text)) text = `'${text}`;
  return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

function metadata(ctx: EngineeringDocumentContext): Cell[][] {
  const { pkg, lang } = ctx;
  const ne = lang === "ne";
  return [
    [ne ? "कागजात नं." : "Document No.", pkg.docNumber],
    [ne ? "नाप पुस्तिका नं." : "Measurement Book Ref.", pkg.mbNumber],
    [ne ? "संस्करण" : "Revision", pkg.revision],
    [ne ? "मिति" : "Date", pkg.preparationDate],
    [ne ? "परियोजना" : "Project", pkg.projectName],
    [ne ? "ग्राहक" : "Client", pkg.clientName],
    [ne ? "स्थान" : "Location", pkg.projectLocation],
    [ne ? "फोन" : "Phone", pkg.clientPhone],
  ];
}

export function engineeringDocumentCsv(doc: EngineeringDocument, ctx: EngineeringDocumentContext): string {
  const rows: Cell[][] = [[ctx.pkg.contractorName], [doc.title], ...metadata(ctx), []];
  for (const section of [...doc.sections, ...doc.appendices]) {
    rows.push([section.title], section.columns, ...section.rows);
    if (section.note) rows.push([section.note]);
    rows.push([]);
  }
  rows.push(...doc.notes.map(note => [note]));
  rows.push([ctx.lang === "ne" ? "तयार पार्ने" : "Prepared by", ctx.preparedBy ?? ""], [ctx.lang === "ne" ? "जाँच गर्ने" : "Checked by", ctx.checkedBy ?? ""]);
  return `\uFEFF${rows.map(row => row.map(csvCell).join(",")).join("\r\n")}`;
}

export function engineeringDocumentHtml(doc: EngineeringDocument, ctx: EngineeringDocumentContext, fontCss = ""): string {
  const ne = ctx.lang === "ne";
  const e = htmlEscape;
  const fmt = (v: Cell) => typeof v === "number"
    ? new Intl.NumberFormat(ne ? "ne-NP" : "en-IN", { maximumFractionDigits: doc.internal ? 6 : 4 }).format(v) : e(v);
  const money = (v: Cell, precision = 2) => typeof v === "number"
    ? new Intl.NumberFormat(ne ? "ne-NP" : "en-IN", { minimumFractionDigits: 2, maximumFractionDigits: precision }).format(v) : e(v);
  const content = [...doc.sections, ...doc.appendices].map(s => `<section><h2>${e(s.title)}</h2><div class="table-wrap"><table><thead><tr>${s.columns.map(c => `<th>${e(c)}</th>`).join("")}</tr></thead><tbody>${s.rows.map(row => `<tr>${row.map((cell, i) => `<td${typeof cell === "number" ? ' class="number"' : ""}>${s.columns[i]?.includes("NPR") || s.columns[i]?.includes("रू.") ? money(cell, doc.internal && i < row.length - 1 ? 6 : 2) : fmt(cell)}</td>`).join("")}</tr>`).join("")}</tbody></table></div>${s.note ? `<p class="section-note">${e(s.note)}</p>` : ""}</section>`).join("");
  const orientation = doc.kind === "abstract-of-cost" ? "portrait" : "landscape";
  return `<!doctype html><html lang="${ctx.lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${e(doc.title)} · ${e(ctx.pkg.docNumber)}</title><style>${fontCss}
*{box-sizing:border-box}body{margin:0;color:#172820;background:#eef2eb;font:12px/1.5 "Export Inter","Export Noto",Arial,sans-serif}main{max-width:1120px;background:white;margin:24px auto;padding:32px}header{border-top:4px solid #163f2c;padding-top:14px}h1{font-size:23px;line-height:1.3;margin:10px 0;color:#153d2b}h2{font-size:13px;margin:22px 0 8px}p{margin:6px 0}header p{overflow-wrap:anywhere}.company{font-size:17px;font-weight:700}.status{color:#6a491d;font-weight:650}.internal{background:#fff1dc;border:1px solid #ceae73;padding:10px}.meta{display:grid;grid-template-columns:1fr 1fr;gap:6px 24px;margin:18px 0}.meta div{overflow-wrap:anywhere}table{border-collapse:collapse;width:100%;font-size:11px}thead{display:table-header-group}th,td{border:1px solid #aab8ab;padding:7px;text-align:left;vertical-align:top;white-space:pre-line;overflow-wrap:anywhere}th{background:#edf4ed;font-weight:650}td.number{text-align:right;font-variant-numeric:tabular-nums}tbody tr:nth-child(even){background:#fafcf8}.section-note{font-size:11px;font-weight:600;margin-top:8px;white-space:pre-line}.notes{border-top:1px solid #b8c8ba;margin-top:20px;padding-top:12px}.signatures{display:grid;grid-template-columns:1fr 1fr 1fr;gap:24px;margin-top:32px}.signatures div{border-top:1px solid #748a77;padding-top:8px}button{background:#164832;color:white;border:0;border-radius:6px;padding:10px 16px;cursor:pointer;font:inherit}.tools{margin-bottom:16px}.table-wrap{overflow:auto}small{font-size:10px}@media(max-width:650px){main{margin:0;padding:16px}.meta{grid-template-columns:1fr}table{min-width:660px}}@page{size:A4 ${orientation};margin:12mm}@media print{body{background:white;font-size:10px}main{max-width:none;margin:0;padding:0}.tools{display:none}h2{break-after:avoid}.table-wrap{overflow:visible}table{min-width:0;font-size:9px}th,td{padding:4px}tr,.section-note,.signatures{break-inside:avoid}.meta{grid-template-columns:1fr 1fr}.signatures{margin-top:22px}a{color:inherit}}
</style></head><body><main><div class="tools"><button id="print-document" type="button">${ne ? "प्रिन्ट / PDF सेभ गर्नुहोस्" : "Print / Save as PDF"}</button></div><header><div class="company">${e(ctx.pkg.contractorName)}</div><p>${e(ctx.pkg.contractorAddress)} · ${e(ctx.pkg.contractorPhone)} · ${e(ctx.pkg.contractorEmail)}</p><h1>${e(doc.title)}</h1><p class="status">${ne ? "प्रारम्भिक अनुमान — प्राविधिक जाँचका लागि" : "Preliminary estimate — for technical review"}</p>${doc.internal ? `<p class="internal">${ne ? "आन्तरिक प्रयोग — इन्जिनियरका लागि" : "INTERNAL USE — FOR ENGINEERS"}</p>` : ""}</header><div class="meta">${metadata(ctx).map(([k,v]) => `<div><strong>${e(k)}</strong> &nbsp; ${e(v)}</div>`).join("")}</div>${content}<div class="notes">${doc.notes.map(note => `<p>${e(note)}</p>`).join("")}</div><div class="signatures"><div>${ne ? "तयार पार्ने" : "Prepared by"}<p>${e(ctx.preparedBy || "____________________")}</p><small>${ne ? "हस्ताक्षर / मिति" : "Signature / Date"} ____________________</small></div><div>${ne ? "जाँच गर्ने" : "Checked by"}<p>${e(ctx.checkedBy || "____________________")}</p><small>${ne ? "हस्ताक्षर / मिति" : "Signature / Date"} ____________________</small></div><div>${ne ? "स्वीकृत गर्ने" : "Approved by"}<p>____________________</p><small>${ne ? "NEC दर्ता नं." : "NEC Reg. No."} ____________<br>${ne ? "हस्ताक्षर / मिति" : "Signature / Date"} ____________________</small></div></div></main><script>document.getElementById('print-document').addEventListener('click',async function(){await document.fonts.ready;window.print();});</script></body></html>`;
}

export function buildCustomerDocumentEntries(ctx: EngineeringDocumentContext, fontCss = ""): ZipEntry[] {
  return CUSTOMER_DOCUMENT_KINDS.map(kind => {
    const doc = buildEngineeringDocument(kind, ctx);
    return { name: `${doc.filename}.html`, content: engineeringDocumentHtml(doc, ctx, fontCss) };
  });
}
