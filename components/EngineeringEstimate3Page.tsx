"use client";

import React, { useState } from "react";
import { Camera, Image as ImageIcon, Printer } from "lucide-react";
import type { AgentEstimationResult } from "@/lib/agent-calculator";
import { buildEngineeringEstimatePackage } from "@/lib/engineering-estimate";
import { formatNPR, sqmToKatthaString, sqmToRopaniAanaString } from "@/lib/nepal-format";
import type { CompanySettingsDTO, PipeMaterialType } from "@/lib/types";

interface EngineeringEstimate3PageProps {
  customerName: string;
  customerPan?: string;
  customerPhone: string;
  location: string;
  lengthM: number;
  widthM: number;
  gutterHeightM: number;
  ridgeHeightM: number;
  columnSpacingM: number;
  pipeMaterialType: PipeMaterialType;
  sidewallNetHeightM: number;
  includeIrrigation: boolean;
  dripLinesPerDam: number;
  includeMotor: boolean;
  includeAutoMixture: boolean;
  lumpsumNote: string;
  billRemarks: string;
  settings: CompanySettingsDTO;
  result: AgentEstimationResult;
  captured3DSnapshot: string | null;
  onCapture3DSnapshot?: () => void;
  onPrintDocument: () => void;
}

function DocHeader({
  pkg,
  pageNum,
  totalPages = 3,
  subtitle,
}: {
  pkg: ReturnType<typeof buildEngineeringEstimatePackage>;
  pageNum: number;
  totalPages?: number;
  subtitle: string;
}) {
  return (
    <div className="border-b-2 border-[#1b2821] pb-2.5 mb-3.5">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className="text-[10px] font-extrabold uppercase tracking-[0.16em] text-[#355c3d]">
            Engineering Documentation · SI Units · Nepal Protected Cultivation
          </p>
          <h2 className="font-serif text-lg font-black uppercase tracking-[0.04em] text-[#111815] sm:text-xl">
            {pkg.contractorName}
          </h2>
          <p className="text-[11px] text-[#37473e]">
            {pkg.contractorAddress} · Tel: {pkg.contractorPhone} · {pkg.contractorEmail}
          </p>
        </div>
        <div className="border border-[#1b2821] bg-[#f7f5ec] px-2.5 py-1.5 text-[10.5px] leading-4 text-[#111815]">
          <div>
            <strong>Doc No.:</strong> <span className="font-mono">{pkg.docNumber}</span>
          </div>
          <div>
            <strong>MB Ref.:</strong> <span className="font-mono">{pkg.mbNumber}</span>
          </div>
          <div>
            <strong>Rev / Date:</strong> {pkg.revision} · {pkg.preparationDate}
          </div>
          <div>
            <strong>Sheet:</strong> Page {pageNum} of {totalPages}
          </div>
        </div>
      </div>
      <div className="mt-2 flex flex-wrap items-center justify-between gap-2 bg-[#183f2d] px-3 py-1 text-[11px] font-bold uppercase tracking-[0.12em] text-white">
        <span>{subtitle}</span>
        <span>
          Page {pageNum} / {totalPages}
        </span>
      </div>
    </div>
  );
}

export function EngineeringEstimate3Page(props: EngineeringEstimate3PageProps) {
  const {
    lengthM,
    widthM,
    gutterHeightM,
    ridgeHeightM,
    pipeMaterialType,
    includeIrrigation,
    dripLinesPerDam,
    includeMotor,
    includeAutoMixture,
    billRemarks,
    result,
    captured3DSnapshot,
    onCapture3DSnapshot,
    onPrintDocument,
  } = props;

  const [visualChoice, setVisualChoice] = useState<"3d" | "photo">(
    captured3DSnapshot ? "3d" : "photo"
  );

  const pkg = buildEngineeringEstimatePackage({
    customerName: props.customerName,
    customerPhone: props.customerPhone,
    location: props.location,
    lengthM,
    widthM,
    gutterHeightM,
    ridgeHeightM,
    columnSpacingM: props.columnSpacingM,
    pipeMaterialType,
    sidewallNetHeightM: props.sidewallNetHeightM,
    includeIrrigation,
    dripLinesPerDam,
    includeMotor,
    includeAutoMixture,
    lumpsumNote: props.lumpsumNote,
    settings: props.settings,
    result,
  });

  const referencePhoto =
    result.topShape === "InverseV"
      ? "/images/roof-inverse-v.jpg"
      : "/images/roof-curve.jpg";

  const activeProposedImage =
    visualChoice === "3d" && captured3DSnapshot
      ? captured3DSnapshot
      : referencePhoto;

  const partLabels: Record<"A" | "B" | "C" | "D" | "E", string> = {
    A: "Part A · Civil & M15 Foundation Works",
    B: "Part B · Structural Steel Pipe Works",
    C: "Part C · Roof Polymer & Sidewall Jali Cladding",
    D: "Part D · Irrigation, Headworks & Climate Sensors",
    E: "Part E · Minor Consumables (Lumpsum) & Erection",
  };

  return (
    <div className="mx-auto max-w-[900px] space-y-6 print-container">
      {/* Screen-only Action Bar */}
      <div className="no-print flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#dce4d8] bg-white/95 px-5 py-3.5 shadow-sm">
        <div>
          <p className="text-sm font-extrabold text-[#153d2b]">
            3-Page Engineering Estimate, Measurement Book (MB) &amp; Proposed Visual
          </p>
          <p className="text-xs text-[#526356]">
            Formatted for A4 portrait submission (Nepal Civil/Agri Engineering standards · SI units · Zero fabricated approvals).
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {onCapture3DSnapshot && (
            <button
              type="button"
              onClick={() => {
                onCapture3DSnapshot();
                setVisualChoice("3d");
              }}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#c7d3c4] bg-[#f6f4ec] px-3.5 py-2 text-xs font-bold text-[#153d2b] hover:bg-[#e4eddd]"
            >
              <Camera className="h-3.5 w-3.5" />
              Refresh 3D Image
            </button>
          )}
          <button
            type="button"
            onClick={() =>
              setVisualChoice((v) => (v === "3d" ? "photo" : "3d"))
            }
            className="inline-flex items-center gap-1.5 rounded-full border border-[#c7d3c4] bg-white px-3.5 py-2 text-xs font-bold text-[#153d2b] hover:bg-[#f1f5ed]"
          >
            <ImageIcon className="h-3.5 w-3.5" />
            Page 3 Image: {visualChoice === "3d" && captured3DSnapshot ? "3D Model" : "Real Photo"}
          </button>
          <button
            type="button"
            onClick={onPrintDocument}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#153d2b] px-4 py-2 text-xs font-bold text-white hover:bg-[#287a50]"
          >
            <Printer className="h-3.5 w-3.5" />
            Print 3-Page A4 Estimate
          </button>
        </div>
      </div>

      {/* ================================================================= */}
      {/* PAGE 1 OF 3 — PROJECT CONTROL, DATA PROVENANCE & MEASUREMENT BOOK */}
      {/* ================================================================= */}
      <article className="paper-bill-sheet p-5 sm:p-7 print-container">
        <DocHeader
          pkg={pkg}
          pageNum={1}
          subtitle="Page 1: Project Control Sheet, Data Basis & Measurement Book (MB)"
        />

        {/* Formal Project & MB Cover Metadata */}
        <table className="paper-bill-table text-[11px] mb-3.5">
          <tbody>
            <tr>
              <td className="bg-[#f4f2e8] px-2.5 py-1.5 font-bold w-[20%]">Project Name</td>
              <td colSpan={3} className="px-2.5 py-1.5 font-bold text-[#111815]">
                {pkg.projectName}
              </td>
            </tr>
            <tr>
              <td className="bg-[#f4f2e8] px-2.5 py-1.5 font-bold">Project Location</td>
              <td className="px-2.5 py-1.5 w-[30%]">{pkg.projectLocation}</td>
              <td className="bg-[#f4f2e8] px-2.5 py-1.5 font-bold w-[20%]">Client / Employer</td>
              <td className="px-2.5 py-1.5 w-[30%]">
                {pkg.clientName}
                {props.customerPan ? ` (PAN: ${props.customerPan})` : ""}
              </td>
            </tr>
            <tr>
              <td className="bg-[#f4f2e8] px-2.5 py-1.5 font-bold">Contractor / Supplier</td>
              <td className="px-2.5 py-1.5">{pkg.contractorName}</td>
              <td className="bg-[#f4f2e8] px-2.5 py-1.5 font-bold">Consultant / Designer</td>
              <td className="px-2.5 py-1.5">[To be filled if applicable]</td>
            </tr>
            <tr>
              <td className="bg-[#f4f2e8] px-2.5 py-1.5 font-bold">Contract / Ref. No.</td>
              <td className="px-2.5 py-1.5">[To be filled upon award]</td>
              <td className="bg-[#f4f2e8] px-2.5 py-1.5 font-bold">Measurement Period</td>
              <td className="px-2.5 py-1.5">Design Takeoff · {pkg.preparationDate}</td>
            </tr>
          </tbody>
        </table>

        {/* Data Provenance & Basis Classification */}
        <div className="mb-3.5 border border-[#2b3830] bg-[#fcfbf6] px-3 py-2 text-[10.5px] leading-4 text-[#1f2e26]">
          <p className="font-extrabold uppercase tracking-[0.08em] text-[#111815] mb-1">
            Engineering Basis &amp; Information Classification:
          </p>
          <div className="grid grid-cols-1 gap-x-4 gap-y-0.5 sm:grid-cols-2">
            <div>
              <strong>• User-Provided:</strong> Footprint ({lengthM}m × {widthM}m), heights ({gutterHeightM}m/{ridgeHeightM}m), {result.topShape === "InverseV" ? "Inverse-V" : "Curve"} top, {pipeMaterialType}, {result.polymerName}, {result.hasJali ? result.jaliName : "No Jali"}, dam layout.
            </div>
            <div>
              <strong>• Calculated (SI):</strong> Excavation, M15 PCC volume, steel pipe linear meters &amp; 6m pcs, polymer area (+{result.extraAllowancePct}%), jali &amp; drip laterals.
            </div>
            <div>
              <strong>• Assumed Preliminary:</strong> 0.45×0.45×0.60m M15 footing pits, standard Nepal soil bearing, district market rates.
            </div>
            <div>
              <strong>• Requires Site Verification:</strong> Soil test, wind/snow load sign-off, actual as-built site MB measurements for RA billing.
            </div>
          </div>
        </div>

        {/* Section 1: Formal Measurement Book (MB) Table */}
        <h3 className="mb-1.5 text-xs font-extrabold uppercase tracking-[0.08em] text-[#153d2b]">
          1. Measurement Book (MB) — Preliminary Quantity Takeoff Schedule
        </h3>
        <div className="overflow-x-auto">
          <table className="paper-bill-table text-[10.5px]">
            <thead>
              <tr className="bg-[#eae7da] font-bold text-[#111815]">
                <th className="px-1.5 py-1.5 text-center w-7">S.N.</th>
                <th className="px-1.5 py-1.5 text-center w-14">Item No.</th>
                <th className="px-2 py-1.5 text-left">Description of Work</th>
                <th className="px-2 py-1.5 text-left w-28">Location / Grid</th>
                <th className="px-1.5 py-1.5 text-right w-10">Nos.</th>
                <th className="px-1.5 py-1.5 text-right w-11">L (m)</th>
                <th className="px-1.5 py-1.5 text-right w-11">B (m)</th>
                <th className="px-1.5 py-1.5 text-right w-11">H/D</th>
                <th className="px-1.5 py-1.5 text-right w-14">Qty</th>
                <th className="px-1.5 py-1.5 text-center w-11">Unit</th>
                <th className="px-2 py-1.5 text-left w-32">Formula / Remarks</th>
              </tr>
            </thead>
            <tbody>
              {pkg.mbRows.map((row) => (
                <tr key={row.itemCode}>
                  <td className="px-1.5 py-1.5 text-center tabular-nums">{row.sn}</td>
                  <td className="px-1.5 py-1.5 text-center font-mono font-bold">
                    {row.itemCode}
                  </td>
                  <td className="px-2 py-1.5 leading-snug">{row.description}</td>
                  <td className="px-2 py-1.5 text-[10px] text-[#37473e]">
                    {row.location}
                  </td>
                  <td className="px-1.5 py-1.5 text-right tabular-nums">{row.nos}</td>
                  <td className="px-1.5 py-1.5 text-right tabular-nums">
                    {row.lengthM !== null ? row.lengthM.toFixed(2) : "—"}
                  </td>
                  <td className="px-1.5 py-1.5 text-right tabular-nums">
                    {row.breadthM !== null ? row.breadthM.toFixed(2) : "—"}
                  </td>
                  <td className="px-1.5 py-1.5 text-right tabular-nums">
                    {row.heightDepthM !== null ? row.heightDepthM.toFixed(2) : "—"}
                  </td>
                  <td className="px-1.5 py-1.5 text-right font-bold tabular-nums">
                    {row.quantity}
                  </td>
                  <td className="px-1.5 py-1.5 text-center">{row.unit}</td>
                  <td className="px-2 py-1.5 text-[9.5px] leading-tight text-[#37473e]">
                    <span className="font-mono font-semibold text-[#111815]">
                      {row.formula}
                    </span>
                    <br />
                    {row.remarks}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <p className="mt-2.5 text-[10px] leading-4 text-[#4a5a51]">
          <strong>MB Audit &amp; RA Billing Note:</strong> Above schedule records calculated design quantities for contract estimation. During execution, actual site-measured quantities, authorized variations, opening deductions, and previous/current/cumulative Running Account (RA) quantities must be recorded on site without overwriting certified entries.
        </p>

        <div className="mt-3 flex items-center justify-between border-t border-[#2b3830] pt-1.5 text-[10px] text-[#4a5a51]">
          <span>{pkg.docNumber} · Measurement Book Takeoff</span>
          <span className="font-bold text-[#111815]">Page 1 of 3</span>
        </div>
      </article>

      {/* ================================================================= */}
      {/* PAGE 2 OF 3 — DETAILED ESTIMATE (BOQ), ABSTRACT & SIGN-OFFS       */}
      {/* ================================================================= */}
      <article className="paper-bill-sheet print-page-break p-5 sm:p-7 print-container">
        <DocHeader
          pkg={pkg}
          pageNum={2}
          subtitle="Page 2: Detailed Engineering Cost Estimate (BOQ), Abstract & Signatures"
        />

        <h3 className="mb-1.5 text-xs font-extrabold uppercase tracking-[0.08em] text-[#153d2b]">
          2. Item-Wise Detailed Engineering Cost Estimate (NPR)
        </h3>
        <div className="overflow-x-auto">
          <table className="paper-bill-table text-[11px]">
            <thead>
              <tr className="bg-[#eae7da] font-bold text-[#111815]">
                <th className="px-1.5 py-1.5 text-center w-8">S.N.</th>
                <th className="px-1.5 py-1.5 text-center w-16">Item Code</th>
                <th className="px-2.5 py-1.5 text-left">Description of Work &amp; Technical Specification</th>
                <th className="px-1.5 py-1.5 text-center w-22">MB Ref.</th>
                <th className="px-1.5 py-1.5 text-right w-14">Qty</th>
                <th className="px-1.5 py-1.5 text-center w-14">Unit</th>
                <th className="px-2 py-1.5 text-right w-22">Rate (Rs.)</th>
                <th className="px-2.5 py-1.5 text-right w-26">Amount (Rs.)</th>
              </tr>
            </thead>
            <tbody>
              {(["A", "B", "C", "D", "E"] as const).map((part) => {
                const rows = pkg.estimateRows.filter((r) => r.part === part);
                if (rows.length === 0) return null;
                return (
                  <React.Fragment key={part}>
                    <tr className="bg-[#f4f2e8] font-bold text-[#153d2b]">
                      <td colSpan={7} className="px-2.5 py-1">
                        {partLabels[part]}
                      </td>
                      <td className="px-2.5 py-1 text-right tabular-nums">
                        {formatNPR(pkg.partTotals[part], { decimals: 2, prefix: "" })}
                      </td>
                    </tr>
                    {rows.map((row) => (
                      <tr key={`${row.part}-${row.sn}`}>
                        <td className="px-1.5 py-1.5 text-center tabular-nums">
                          {row.sn}
                        </td>
                        <td className="px-1.5 py-1.5 text-center font-mono font-bold">
                          {row.itemCode}
                        </td>
                        <td className="px-2.5 py-1.5 leading-snug">
                          {row.description}{" "}
                          <span className="text-[9.5px] font-semibold text-[#5c785e]">
                            [{row.basis}]
                          </span>
                        </td>
                        <td className="px-1.5 py-1.5 text-center font-mono text-[10px]">
                          {row.mbRef}
                        </td>
                        <td className="px-1.5 py-1.5 text-right font-semibold tabular-nums">
                          {row.quantity}
                        </td>
                        <td className="px-1.5 py-1.5 text-center">{row.unit}</td>
                        <td className="px-2 py-1.5 text-right tabular-nums">
                          {formatNPR(row.rateNPR, { decimals: 2, prefix: "" })}
                        </td>
                        <td className="px-2.5 py-1.5 text-right font-bold tabular-nums">
                          {formatNPR(row.amountNPR, { decimals: 2, prefix: "" })}
                        </td>
                      </tr>
                    ))}
                  </React.Fragment>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Section 3: Abstract of Cost Summary */}
        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-12 print-avoid-break">
          <div className="sm:col-span-7 border border-[#2b3830] bg-[#fcfbf6] p-3 text-[11px] space-y-1.5">
            <p className="font-extrabold uppercase tracking-[0.08em] text-[#111815]">
              3. Abstract Summary, Unit Cost &amp; Remarks / कैफियत
            </p>
            <div>
              <strong>Amount in Words:</strong>{" "}
              <span className="italic font-semibold text-[#111815]">
                {result.amountInWords}
              </span>
            </div>
            <div>
              <strong>Unit Area Cost:</strong> {formatNPR(result.costPerSqmNPR)}/m² (
              {formatNPR(result.costPerSqftNPR)}/ft²) ·{" "}
              {sqmToRopaniAanaString(result.areaSqm)} / {sqmToKatthaString(result.areaSqm)}
            </div>
            <div className="border-t border-dotted border-[#4a5a51] pt-1.5">
              <strong>Remarks / कैफियत:</strong>{" "}
              {billRemarks.trim() ||
                "Rates are preliminary Nepal market estimates subject to site verification and prevailing district rate schedules."}
            </div>
          </div>

          <div className="sm:col-span-5">
            <table className="paper-bill-table text-[11px]">
              <tbody>
                <tr>
                  <td className="px-2.5 py-1.5 font-bold">Sub-Total (Parts A–E)</td>
                  <td className="px-2.5 py-1.5 text-right font-bold tabular-nums">
                    {formatNPR(result.subTotalNPR, { decimals: 2, prefix: "" })}
                  </td>
                </tr>
                <tr>
                  <td className="px-2.5 py-1.5 font-semibold">
                    VAT ({result.vatEnabled ? `${result.vatRatePercent}%` : "0% Exempt"})
                  </td>
                  <td className="px-2.5 py-1.5 text-right font-semibold tabular-nums">
                    {formatNPR(result.vatAmountNPR, { decimals: 2, prefix: "" })}
                  </td>
                </tr>
                <tr className="bg-[#eae7da] text-xs font-black text-[#111815]">
                  <td className="px-2.5 py-2">GRAND TOTAL (NPR)</td>
                  <td className="px-2.5 py-2 text-right tabular-nums underline decoration-double">
                    {formatNPR(result.grandTotalNPR, { decimals: 2, prefix: "" })}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        {/* Section 4: Formal Engineering Certification & Signature Block (Zero Fabricated Names) */}
        <div className="mt-5 print-avoid-break">
          <h3 className="mb-2 text-xs font-extrabold uppercase tracking-[0.08em] text-[#153d2b]">
            4. Technical Verification, Measurement &amp; Approval Sign-Off
          </h3>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 text-[10.5px]">
            {[
              { role: "Prepared By", sub: "Estimator / Engineer" },
              { role: "Measured / Checked By", sub: "Site / Technical Engineer" },
              { role: "Contractor / Supplier", sub: pkg.contractorName },
              { role: "Approved By", sub: "Client / Authorized Engineer" },
            ].map((sig) => (
              <div
                key={sig.role}
                className="border border-[#2b3830] bg-[#fcfbf6] p-2.5 space-y-2"
              >
                <p className="font-extrabold text-[#111815]">{sig.role}</p>
                <p className="text-[9.5px] text-[#4a5a51]">{sig.sub}</p>
                <div className="pt-5 border-b border-dotted border-[#1b2821]" />
                <div className="space-y-1 text-[9.5px] text-[#37473e]">
                  <p>Name: ____________________</p>
                  <p>NEC / Reg.: _______________</p>
                  <p>Date: _____________________</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-4 flex items-center justify-between border-t border-[#2b3830] pt-1.5 text-[10px] text-[#4a5a51]">
          <span>{pkg.docNumber} · Detailed Engineering Estimate &amp; Abstract</span>
          <span className="font-bold text-[#111815]">Page 2 of 3</span>
        </div>
      </article>

      {/* ================================================================= */}
      {/* PAGE 3 OF 3 — PROPOSED PROJECT IMAGE, SPECS & NEPAL QC CHECKLIST  */}
      {/* ================================================================= */}
      <article className="paper-bill-sheet print-page-break p-5 sm:p-7 print-container">
        <DocHeader
          pkg={pkg}
          pageNum={3}
          subtitle="Page 3: Proposed Project Visual, Technical Specifications & QC Checklist"
        />

        {/* Proposed Project Visual Render */}
        <div className="mb-4 print-avoid-break">
          <div className="mb-1.5 flex items-center justify-between">
            <h3 className="text-xs font-extrabold uppercase tracking-[0.08em] text-[#153d2b]">
              5. Visual Representation of Proposed Greenhouse Project
            </h3>
            <span className="text-[10px] font-semibold text-[#4a5a51]">
              {visualChoice === "3d" && captured3DSnapshot
                ? "Parametric 3D Structural Model (Live Specs)"
                : `Representative Site Reference (${result.topShape === "InverseV" ? "Inverse-V" : "Curve Arch"})`}
            </span>
          </div>

          <div className="border-2 border-[#1b2821] bg-white p-1.5">
            <img
              src={activeProposedImage}
              alt={`Proposed ${lengthM}m x ${widthM}m greenhouse project visual`}
              className="max-h-[340px] w-full object-cover"
            />
            <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2 border-t border-[#dce4d8] px-2 pt-1.5 text-[10.5px] text-[#1f2e26]">
              <span>
                <strong>Proposed Footprint:</strong> {lengthM}m × {widthM}m ({result.areaSqm} m²) ·{" "}
                <strong>Top:</strong> {result.topShape === "InverseV" ? "Inverse-V Truss" : "Curve Arch"} ·{" "}
                <strong>Frame:</strong> {pipeMaterialType}
              </span>
              <span className="font-mono font-bold text-[#153d2b]">
                {result.numDams} Dams ({result.damWidthM}m / {result.damGapCm}cm gap)
              </span>
            </div>
          </div>
        </div>

        {/* Technical Specification Schedule */}
        <h3 className="mb-1.5 text-xs font-extrabold uppercase tracking-[0.08em] text-[#153d2b]">
          6. Engineering Design &amp; Material Specification Schedule
        </h3>
        <table className="paper-bill-table text-[10.5px] mb-4">
          <tbody>
            <tr>
              <td className="bg-[#f4f2e8] px-2.5 py-1.5 font-bold w-[24%]">Structure Geometry</td>
              <td className="px-2.5 py-1.5 w-[26%]">
                L={lengthM}m, W={widthM}m, Gutter={gutterHeightM}m, Ridge={ridgeHeightM}m
              </td>
              <td className="bg-[#f4f2e8] px-2.5 py-1.5 font-bold w-[24%]">Structural Grid</td>
              <td className="px-2.5 py-1.5 w-[26%]">
                {result.numBaysLength} bays @ {result.effectiveBaySpacingM}m c/c (≤3.0m)
              </td>
            </tr>
            <tr>
              <td className="bg-[#f4f2e8] px-2.5 py-1.5 font-bold">Steel Frame Spec</td>
              <td className="px-2.5 py-1.5">
                {pipeMaterialType} ({result.totalPipes6mPcs} pcs × 6m · {result.totalPipeLengthM}m)
              </td>
              <td className="bg-[#f4f2e8] px-2.5 py-1.5 font-bold">Foundation Spec</td>
              <td className="px-2.5 py-1.5">
                {result.m15FootingsCount} nos. M15 (1:2:4) PCC piers ({result.m15ConcreteVolumeM3} m³)
              </td>
            </tr>
            <tr>
              <td className="bg-[#f4f2e8] px-2.5 py-1.5 font-bold">Roof Cladding</td>
              <td className="px-2.5 py-1.5">
                {result.polymerName} ({result.polymerSpecLabel} · {result.totalPolymerAreaSqm} m²)
              </td>
              <td className="bg-[#f4f2e8] px-2.5 py-1.5 font-bold">Sidewall Jali</td>
              <td className="px-2.5 py-1.5">
                {result.hasJali ? `${result.jaliName} (${result.jaliAreaSqm} m²)` : "None / Open Sidewalls"}
              </td>
            </tr>
            <tr>
              <td className="bg-[#f4f2e8] px-2.5 py-1.5 font-bold">Irrigation &amp; Beds</td>
              <td className="px-2.5 py-1.5">
                {result.numDams} dams ·{" "}
                {includeIrrigation
                  ? `${dripLinesPerDam} drip lines/dam (${result.dripLateralMeters}m)`
                  : "No Drip"}
              </td>
              <td className="bg-[#f4f2e8] px-2.5 py-1.5 font-bold">Headworks &amp; Sensors</td>
              <td className="px-2.5 py-1.5">
                {[
                  includeMotor ? "1 HP Motor" : null,
                  includeAutoMixture ? "Auto-Mixture" : null,
                  result.sensorLines.length > 0
                    ? `${result.sensorLines.length} Sensor Type(s)`
                    : null,
                ]
                  .filter(Boolean)
                  .join(", ") || "Standard Manual Operation"}
              </td>
            </tr>
          </tbody>
        </table>

        {/* Applicable Nepal Standards & Quality Control Checklist */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 text-[10.5px] print-avoid-break">
          <div className="border border-[#2b3830] bg-[#fcfbf6] p-3">
            <p className="font-extrabold uppercase tracking-[0.06em] text-[#111815] mb-1.5">
              7. Applicable Standards &amp; Norms
            </p>
            <ul className="list-disc pl-4 space-y-1 text-[#2c3a32]">
              <li>Nepal National Building Code (NBC) wind &amp; seismic guidance.</li>
              <li>IS 1161 / NS standard for structural GI/MS hollow steel tubes.</li>
              <li>IS 456 M15 (1:2:4) PCC mixing, compaction &amp; 7-day curing.</li>
              <li>DoA Nepal Protected Cultivation / Polyhouse technical norms.</li>
              <li>UV-stabilized 5-layer film &amp; GI C-profile locking channel assembly.</li>
            </ul>
          </div>

          <div className="border border-[#2b3830] bg-[#fcfbf6] p-3">
            <p className="font-extrabold uppercase tracking-[0.06em] text-[#111815] mb-1.5">
              8. Site Quality Control &amp; Handover Checklist
            </p>
            <ul className="space-y-1 text-[#2c3a32]">
              <li>☐ Pit depth (≥0.60m), plumb alignment &amp; M15 concrete curing verified.</li>
              <li>☐ Pipe OD, wall thickness &amp; zinc coating/anti-rust primer inspected.</li>
              <li>☐ Polymer tensioning, C-profile locking &amp; rainwater runoff checked.</li>
              <li>☐ Drip lateral flushing, filter pressure &amp; emitter uniformity tested.</li>
              <li>☐ As-built Measurement Book (MB) verified &amp; signed prior to handover.</li>
            </ul>
          </div>
        </div>

        <div className="mt-4 flex items-center justify-between border-t border-[#2b3830] pt-1.5 text-[10px] text-[#4a5a51]">
          <span>{pkg.docNumber} · Proposed Visual &amp; Engineering Specifications · End of Document</span>
          <span className="font-bold text-[#111815]">Page 3 of 3</span>
        </div>
      </article>
    </div>
  );
}
