"use client";

import React, { useCallback, useRef, useState } from "react";
import { Camera, FileCode2, FolderArchive, Image as ImageIcon, Printer } from "lucide-react";
import type { AgentEstimationResult } from "@/lib/agent-calculator";
import {
  type BlueprintInput,
  type BlueprintMember,
  type BlueprintTitleMeta,
} from "@/lib/blueprint-geometry";
import {
  buildStructuralCalcExportJson,
  type StructuralOverrideState,
} from "@/lib/calc-overrides";
import { buildEngineeringBoqCsv } from "@/lib/csv-export";
import { buildGreenhouseDxf } from "@/lib/dxf-export";
import { buildEngineeringEstimatePackage } from "@/lib/engineering-estimate";
import { formatNPR, sqmToKatthaString, sqmToRopaniAanaString } from "@/lib/nepal-format";
import type { StructuralCheckReport } from "@/lib/structural-check";
import type { CompanySettingsDTO, PipeMaterialType, StructuralGeometry } from "@/lib/types";
import {
  buildEngineerHandoffReadme,
  buildZipArchive,
  type ZipEntry,
} from "@/lib/zip-export";
import { GreenhouseBlueprint } from "./GreenhouseBlueprint";
import { StructuralCalcSheet } from "./StructuralCalcSheet";

interface EngineeringEstimate3PageProps {
  projectId?: string;
  localUnit?: string;
  siteLocality?: string;
  customerName: string;
  customerPan?: string;
  customerPhone: string;
  district?: string;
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
  calcStorageKey?: string;
  onCalcOverridesChange?: (
    state: StructuralOverrideState,
    report: StructuralCheckReport,
    isOverridden?: boolean
  ) => void;
}

function DocHeader({
  pkg,
  pageNum,
  totalPages = 5,
  subtitle,
}: {
  pkg: ReturnType<typeof buildEngineeringEstimatePackage>;
  pageNum: number;
  totalPages?: number;
  subtitle: string;
}) {
  return (
    <div className="mb-3.5">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="flex-auto basis-[360px]">
          <p className="text-[10px] font-bold uppercase tracking-[0.1em] text-[#415b4a]">
            Engineering Documentation · SI Units · Nepal Protected Cultivation
          </p>
          <h2 className="mt-1 text-lg font-extrabold uppercase tracking-tight text-(--forest) sm:text-xl">
            {pkg.contractorName}
          </h2>
          <p className="text-[11px] text-[#37473e]">
            {pkg.contractorAddress} · Tel: {pkg.contractorPhone} · {pkg.contractorEmail}
          </p>
        </div>
        <div className="border-l-2 border-(--emerald) bg-[#f0f8f2] px-3 py-1.5 text-xs print:text-[10px]">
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
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 bg-(--forest) px-3 py-2 text-xs font-bold uppercase tracking-[0.04em] text-white print:border-b-2 print:border-(--forest) print:bg-white print:px-0 print:py-1 print:text-[10px] print:text-(--forest)">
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
  const blueprintContainerRef = useRef<HTMLDivElement | null>(null);
  const [calcSync, setCalcSync] = useState<{
    overrides: StructuralOverrideState;
    report: StructuralCheckReport;
  } | null>(null);
  const handleOverridesChange = useCallback(
    (
      overrides: StructuralOverrideState,
      report: StructuralCheckReport,
      isOverridden?: boolean
    ) => {
      setCalcSync({ overrides, report });
      props.onCalcOverridesChange?.(overrides, report, isOverridden);
    },
    [props.onCalcOverridesChange]
  );

  const pkg = buildEngineeringEstimatePackage({
    projectId: props.projectId,
    district: props.district,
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

  const t = result.structuralTakeoff;
  const roofShapeMapped: "V" | "Curve" = result.topShape === "InverseV" ? "V" : "Curve";
  const stdLabel =
    pipeMaterialType === "GI Pipe"
      ? "IS 1161 / NS (Hot-Dip GI)"
      : "IS 1161 / NS (Painted MS)";

  const blueprintMembers: BlueprintMember[] = [
    { tag: "C1", role: "Main Column", spec: `${t.columnPipeName} (${t.columnPipeOdMm}×${t.columnPipeThicknessMm}mm)`, odMm: t.columnPipeOdMm, thicknessMm: t.columnPipeThicknessMm, material: pipeMaterialType, standard: stdLabel },
    { tag: "R1", role: "Arch / Rafter", spec: `${t.trussPipeName} (${t.trussPipeOdMm}×${t.trussPipeThicknessMm}mm)`, odMm: t.trussPipeOdMm, thicknessMm: t.trussPipeThicknessMm, material: pipeMaterialType, standard: stdLabel },
    { tag: "T1", role: "Tie Chord / King Post", spec: `${t.trussPipeName} (${t.trussPipeOdMm}×${t.trussPipeThicknessMm}mm)`, odMm: t.trussPipeOdMm, thicknessMm: t.trussPipeThicknessMm, material: pipeMaterialType, standard: stdLabel },
    { tag: "P1", role: "Longitudinal Purlin", spec: `${t.purlinPipeName} (${t.purlinPipeOdMm}×${t.purlinPipeThicknessMm}mm)`, odMm: t.purlinPipeOdMm, thicknessMm: t.purlinPipeThicknessMm, material: pipeMaterialType, standard: stdLabel },
    { tag: "B1", role: "Wind Bracing", spec: `${t.bracingPipeName} (${t.bracingPipeOdMm}×${t.bracingPipeThicknessMm}mm)`, odMm: t.bracingPipeOdMm, thicknessMm: t.bracingPipeThicknessMm, material: pipeMaterialType, standard: stdLabel },
    { tag: "D1", role: "Door Frame", spec: `${t.doorPipeName} (${t.doorPipeOdMm}×${t.doorPipeThicknessMm}mm)`, odMm: t.doorPipeOdMm, thicknessMm: t.doorPipeThicknessMm, material: pipeMaterialType, standard: stdLabel },
  ];

  const blueprintGeometry: StructuralGeometry = {
    lengthM,
    widthM,
    areaSqm: result.areaSqm,
    areaSqft: result.areaSqft,
    gutterHeightM,
    ridgeHeightM: result.effectiveRidgeHeightM,
    archRiseM: result.roofRiseM,
    foundationDepthM: t.pitDepthM,
    roofShape: roofShapeMapped,
    requestedSpacingM: props.columnSpacingM,
    numBaysLength: result.numBaysLength,
    effectiveBaySpacingM: result.effectiveBaySpacingM,
    numPillarLinesLength: t.numFrames,
    numSpansWidth: result.numSpansWidth,
    spanWidthM: result.spanWidthM,
    numPillarLinesWidth: result.numSpansWidth + 1,
    totalColumns: result.totalColumns,
    roofSpanSurfaceLengthM: t.roofSpanArcOrSlopeM,
    totalRoofSurfaceWidthM: result.roofSurfaceWidthM,
    gableAreaPerSpanM2: 0,
    archRadiusM:
      roofShapeMapped === "Curve" && result.roofRiseM > 0
        ? Math.round((result.roofRiseM / 2 + (result.spanWidthM * result.spanWidthM) / (8 * result.roofRiseM)) * 100) / 100
        : null,
    roofSlopeAngleDeg: result.roofSlopeDeg,
    perimeterM: Math.round(2 * (lengthM + widthM) * 100) / 100,
    bracingFactor: 1.0,
    numDripBeds: result.numDams,
    totalDripLines: includeIrrigation ? result.numDams * dripLinesPerDam : 0,
  };

  const derivedDistrict =
    props.district ||
    (props.location.includes(",") ? props.location.split(",").pop()!.trim() : props.location.trim()) ||
    "Kaski";

  const blueprintMeta: BlueprintTitleMeta = {
    docNumber: pkg.docNumber,
    revision: calcSync?.overrides.revision || pkg.revision,
    revisionNote: calcSync?.overrides.revisionNote || undefined,
    date: pkg.preparationDate,
    projectName: pkg.projectName,
    clientName: pkg.clientName,
    siteLocation: pkg.projectLocation,
    district: derivedDistrict,
    companyName: pkg.contractorName,
    companyAddress: pkg.contractorAddress,
    companyPhone: pkg.contractorPhone,
    fieldType: "Open Plain Field",
    preparedBy: calcSync?.overrides.preparedBy || undefined,
    checkedBy: calcSync?.overrides.checkedBy || undefined,
    necRegNo: calcSync?.overrides.necRegNo || undefined,
  };

  const buildBlueprintInput = (): BlueprintInput => ({
    lengthM,
    widthM,
    gutterHeightM,
    ridgeHeightM: result.effectiveRidgeHeightM,
    roofShape: roofShapeMapped,
    numBaysLength: result.numBaysLength,
    effectiveBaySpacingM: result.effectiveBaySpacingM,
    numSpansWidth: result.numSpansWidth,
    spanWidthM: result.spanWidthM,
    foundationDepthM: t.pitDepthM,
    pitSizeM: t.pitLengthM,
    pierSizeM: t.pierLengthM,
    pipeMaterialType,
    apronHeightM: 0.7,
    sidewallVentHeightM: props.sidewallNetHeightM,
    hasJali: result.hasJali,
    polymerName: result.polymerName,
    meshName: result.jaliName,
    includeDrip: includeIrrigation,
    numBeds: result.numDams,
    bedWidthM: result.damWidthM,
    walkwayGapM: result.damGapCm / 100,
    dripLinesPerBed: dripLinesPerDam,
    members: blueprintMembers,
    meta: blueprintMeta,
  });

  const handleDownloadDxf = () => {
    const dxf = buildGreenhouseDxf(buildBlueprintInput());
    const blob = new Blob([dxf], { type: "application/dxf;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${pkg.docNumber.replace(/[^a-zA-Z0-9_-]/g, "_")}-blueprint.dxf`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleDownloadBundle = () => {
    const baseName = pkg.docNumber.replace(/[^a-zA-Z0-9_-]/g, "_");
    const entries: ZipEntry[] = [];

    entries.push({
      name: `${baseName}-blueprint.dxf`,
      content: buildGreenhouseDxf(buildBlueprintInput()),
    });

    const serializer = new XMLSerializer();
    const svgs = blueprintContainerRef.current?.querySelectorAll("svg[data-blueprint-view]") ?? [];
    svgs.forEach((svg) => {
      const view = svg.getAttribute("data-blueprint-view") || "drawing";
      entries.push({
        name: `${baseName}-${view}.svg`,
        content: serializer.serializeToString(svg),
      });
    });

    entries.push({
      name: `${baseName}-mb-boq.csv`,
      content: buildEngineeringBoqCsv(pkg, result),
    });

    if (calcSync) {
      entries.push({
        name: `${baseName}-structural-calc.json`,
        content: buildStructuralCalcExportJson({
          docNumber: pkg.docNumber,
          projectName: pkg.projectName,
          clientName: pkg.clientName,
          companyName: pkg.contractorName,
          overrides: calcSync.overrides,
          report: calcSync.report,
        }),
      });
    }

    const fileList = [...entries.map((e) => e.name), "README.txt"];
    entries.push({
      name: "README.txt",
      content: buildEngineerHandoffReadme({
        docNumber: pkg.docNumber,
        projectName: pkg.projectName,
        clientName: pkg.clientName,
        revision: blueprintMeta.revision,
        fileList,
      }),
    });

    const zipBytes = buildZipArchive(entries);
    const blob = new Blob([zipBytes.slice().buffer], { type: "application/zip" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${baseName}-engineering-bundle.zip`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const partLabels: Record<"A" | "B" | "C" | "D" | "E", string> = {
    A: "Part A · Civil & M15 Foundation Works",
    B: "Part B · Structural Steel Pipe Works",
    C: "Part C · Roof Polymer & Sidewall Jali Cladding",
    D: "Part D · Irrigation, Headworks & Climate Sensors",
    E: "Part E · Minor Consumables (Lumpsum) & Erection",
  };

  return (
    <div className="engineering-doc mx-auto max-w-[1024px] space-y-5 print-container">
      {/* Screen-only Action Bar */}
      <div className="no-print flex flex-wrap items-center justify-between gap-3 rounded-xl border border-(--line) bg-white p-4 sm:p-5">
        <div>
          <p className="text-sm font-bold text-(--ink)">
            5-Page Engineering Package: MB, BOQ, Visual, CAD Blueprints &amp; Structural Check
          </p>
          <p className="mt-1 text-xs text-(--muted)">
            A4 portrait submission · SI units · Uniform-scale CAD drawings + AutoCAD .DXF + preliminary IS 875/800/456 checks.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleDownloadDxf}
            className="ae-button"
          >
            <FileCode2 className="h-3.5 w-3.5" />
            Export .DXF
          </button>
          <button
            type="button"
            onClick={handleDownloadBundle}
            className="ae-button"
          >
            <FolderArchive className="h-3.5 w-3.5" />
            Download Bundle (.ZIP)
          </button>
          {onCapture3DSnapshot && (
            <button
              type="button"
              onClick={() => {
                onCapture3DSnapshot();
                setVisualChoice("3d");
              }}
              className="ae-button"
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
            className="ae-button"
          >
            <ImageIcon className="h-3.5 w-3.5" />
            Page 3 Image: {visualChoice === "3d" && captured3DSnapshot ? "3D Model" : "Real Photo"}
          </button>
          <button
            type="button"
            onClick={onPrintDocument}
            className="ae-button ae-primary"
          >
            <Printer className="h-3.5 w-3.5" />
            Print 5-Page A4 Package
          </button>
        </div>
      </div>

      {/* ================================================================= */}
      {/* PAGE 1 OF 3 — PROJECT CONTROL, DATA PROVENANCE & MEASUREMENT BOOK */}
      {/* ================================================================= */}
      <article className="paper-bill-sheet print-container">
        <DocHeader
          pkg={pkg}
          pageNum={1}
          subtitle="Page 1: Project Control Sheet, Data Basis & Measurement Book (MB)"
        />

        {/* Formal Project & MB Cover Metadata */}
        <table className="paper-bill-table doc-key-values mb-3.5 text-[11px]">
          <tbody>
            <tr>
              <td className="px-2.5 py-1.5 font-bold w-[20%]">Project Name</td>
              <td colSpan={3} className="px-2.5 py-1.5 font-bold text-[#111815]">
                {pkg.projectName}
              </td>
            </tr>
            <tr>
              <td className="px-2.5 py-1.5 font-bold">Project Location</td>
              <td className="px-2.5 py-1.5 w-[30%]">{pkg.projectLocation}</td>
              <td className="px-2.5 py-1.5 font-bold w-[20%]">Client / Employer</td>
              <td className="px-2.5 py-1.5 w-[30%]">
                {pkg.clientName}
                {props.customerPan ? ` (PAN: ${props.customerPan})` : ""}
              </td>
            </tr>
            <tr>
              <td className="px-2.5 py-1.5 font-bold">Contractor / Supplier</td>
              <td className="px-2.5 py-1.5">{pkg.contractorName}</td>
              <td className="px-2.5 py-1.5 font-bold">Consultant / Designer</td>
              <td className="px-2.5 py-1.5">[To be filled if applicable]</td>
            </tr>
            <tr>
              <td className="px-2.5 py-1.5 font-bold">Contract / Ref. No.</td>
              <td className="px-2.5 py-1.5">[To be filled upon award]</td>
              <td className="px-2.5 py-1.5 font-bold">Measurement Period</td>
              <td className="px-2.5 py-1.5">Design Takeoff · {pkg.preparationDate}</td>
            </tr>
          </tbody>
        </table>

        {/* Data Provenance & Basis Classification */}
        <div className="mb-3.5 border border-[#d2ded6] bg-[#f8faf7] px-3 py-2 text-xs print:text-[10.5px]">
          <p className="font-extrabold uppercase tracking-[0.08em] text-[#111815] mb-1">
            Engineering Basis &amp; Information Classification:
          </p>
          <div className="grid grid-cols-1 gap-x-4 gap-y-0.5 sm:grid-cols-2">
            <div>
              <strong>• User-Provided:</strong> Footprint ({lengthM}m × {widthM}m), heights ({gutterHeightM}m/{ridgeHeightM}m), {result.topShape === "InverseV" ? "Inverse-V" : "Curve"} top, {pipeMaterialType}, {result.polymerName}, {result.hasJali ? result.jaliName : "No Jali"}, dam layout.
            </div>
            <div>
              <strong>• Calculated (SI):</strong> Excavation, M15 PCC volume, steel pipe linear meters &amp; 6m pcs, polymer area (+{result.structuralTakeoff.effectivePolymerAllowancePct}%), jali &amp; drip laterals.
            </div>
            <div>
              <strong>• Assumed Preliminary:</strong> 0.45×0.45×0.60m excavation pits with 0.30×0.30×0.60m M15 concrete piers, standard Nepal soil bearing, district market rates.
            </div>
            <div>
              <strong>• Requires Site Verification:</strong> Soil test, wind/snow load sign-off, actual as-built site MB measurements for RA billing.
            </div>
          </div>
        </div>

        {/* Section 1: Formal Measurement Book (MB) Table */}
        <h3 id="measurements-heading" className="mb-1.5 text-xs font-bold uppercase tracking-[0.04em] text-(--forest)">
          1. Measurement Book (MB) — Preliminary Quantity Takeoff Schedule
        </h3>
        <div className="overflow-x-auto" role="region" tabIndex={0} aria-labelledby="measurements-heading">
          <table className="paper-bill-table doc-ledger doc-measurements">
            <thead>
              <tr>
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
          <span className="font-bold text-[#111815]">Page 1 of 5</span>
        </div>
      </article>

      {/* ================================================================= */}
      {/* PAGE 2 OF 3 — DETAILED ESTIMATE (BOQ), ABSTRACT & SIGN-OFFS       */}
      {/* ================================================================= */}
      <article className="paper-bill-sheet print-page-break print-container">
        <DocHeader
          pkg={pkg}
          pageNum={2}
          subtitle="Page 2: Detailed Engineering Cost Estimate (BOQ), Abstract & Signatures"
        />

        <h3 id="boq-heading" className="mb-1.5 text-xs font-bold uppercase tracking-[0.04em] text-(--forest)">
          2. Item-Wise Detailed Engineering Cost Estimate (NPR)
        </h3>
        <div className="overflow-x-auto" role="region" tabIndex={0} aria-labelledby="boq-heading">
          <table className="paper-bill-table doc-ledger">
            <thead>
              <tr>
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
                    <tr className="bg-[#eef6f0] font-bold text-(--forest)">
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
          <div className="sm:col-span-7 border border-[#d2ded6] bg-[#f8faf7] p-3 text-xs space-y-1.5 print:text-[10px]">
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
                <tr className="quote-total text-xs">
                  <td className="px-2.5 py-2">GRAND TOTAL (NPR)</td>
                  <td className="px-2.5 py-2 text-right tabular-nums">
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
                className="border border-[#d2ded6] p-2.5 space-y-2"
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
          <span className="font-bold text-[#111815]">Page 2 of 5</span>
        </div>
      </article>

      {/* ================================================================= */}
      {/* PAGE 3 OF 3 — PROPOSED PROJECT IMAGE, SPECS & NEPAL QC CHECKLIST  */}
      {/* ================================================================= */}
      <article className="paper-bill-sheet print-page-break print-container">
        <DocHeader
          pkg={pkg}
          pageNum={3}
          subtitle="Page 3: Proposed Project Visual, Technical Specifications & QC Checklist"
        />

        {/* Proposed Project Visual Render */}
        <div className="mb-4 print-avoid-break">
          <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-xs font-extrabold uppercase tracking-[0.08em] text-[#153d2b]">
              5. Visual Representation of Proposed Greenhouse Project
            </h3>
            <span className="text-[10px] font-semibold text-[#4a5a51]">
              {visualChoice === "3d" && captured3DSnapshot
                ? "Parametric 3D Structural Model (Live Specs)"
                : `Representative Site Reference (${result.topShape === "InverseV" ? "Inverse-V" : "Curve Arch"})`}
            </span>
          </div>

          <div className="border border-[#d2ded6] bg-white p-1.5">
            <img
              src={activeProposedImage}
              alt={`Proposed ${lengthM}m x ${widthM}m greenhouse project visual`}
              className="max-h-[340px] w-full object-contain"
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
        <table className="paper-bill-table doc-key-values text-[10.5px] mb-4">
          <tbody>
            <tr>
              <td className="px-2.5 py-1.5 font-bold w-[24%]">Structure Geometry</td>
              <td className="px-2.5 py-1.5 w-[26%]">
                L={lengthM}m, W={widthM}m, Gutter={gutterHeightM}m, Ridge={ridgeHeightM}m
              </td>
              <td className="px-2.5 py-1.5 font-bold w-[24%]">Structural Grid</td>
              <td className="px-2.5 py-1.5 w-[26%]">
                {result.numBaysLength} bays @ {result.effectiveBaySpacingM}m c/c (≤3.0m)
              </td>
            </tr>
            <tr>
              <td className="px-2.5 py-1.5 font-bold">Steel Frame Spec</td>
              <td className="px-2.5 py-1.5">
                {pipeMaterialType} ({result.totalPipes6mPcs} pcs × 6m · {result.totalPipeLengthM}m)
              </td>
              <td className="px-2.5 py-1.5 font-bold">Foundation Spec</td>
              <td className="px-2.5 py-1.5">
                {result.m15FootingsCount} nos. M15 (1:2:4) PCC piers ({result.m15ConcreteVolumeM3} m³)
              </td>
            </tr>
            <tr>
              <td className="px-2.5 py-1.5 font-bold">Roof Cladding</td>
              <td className="px-2.5 py-1.5">
                {result.polymerName.toLowerCase().includes(result.polymerSpecLabel.toLowerCase())
                  ? `${result.polymerName} (${result.totalPolymerAreaSqm} m²)`
                  : `${result.polymerName} (${result.polymerSpecLabel} · ${result.totalPolymerAreaSqm} m²)`}
              </td>
              <td className="px-2.5 py-1.5 font-bold">Sidewall Jali</td>
              <td className="px-2.5 py-1.5">
                {result.hasJali ? `${result.jaliName} (${result.jaliAreaSqm} m²)` : "None / Open Sidewalls"}
              </td>
            </tr>
            <tr>
              <td className="px-2.5 py-1.5 font-bold">Irrigation &amp; Beds</td>
              <td className="px-2.5 py-1.5">
                {result.numDams} dams ·{" "}
                {includeIrrigation
                  ? `${dripLinesPerDam} drip lines/dam (${result.dripLateralMeters}m)`
                  : "No Drip"}
              </td>
              <td className="px-2.5 py-1.5 font-bold">Headworks &amp; Sensors</td>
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
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 text-xs print:text-[10.5px] print-avoid-break">
          <div className="border border-[#d2ded6] bg-[#f8faf7] p-3">
            <p className="font-extrabold uppercase tracking-[0.06em] text-[#111815] mb-1.5">
              7. Applicable Standards &amp; Norms
            </p>
            <ul className="list-disc pl-4 space-y-1 text-[#2c3a32]">
              <li>Nepal National Building Code (NBC 104 wind, NBC 105:2025 seismic, NBC 106 snow).</li>
              <li>NCPVS 2081 Annex 3 (Naturally Ventilated Greenhouse norms differ from standard low-cost tunnels: 45cm dia × 75–100cm pier + 0.8–1.0m top vent).</li>
              <li>IS 1161 / NS standard for structural GI/MS hollow steel tubes.</li>
              <li>IS 456 M15 (1:2:4) PCC mixing, compaction &amp; 7-day curing.</li>
              <li>DoA Nepal Protected Cultivation / Polyhouse technical norms.</li>
              <li>UV-stabilized 5-layer film &amp; GI C-profile locking channel assembly.</li>
            </ul>
          </div>

          <div className="border border-[#d2ded6] bg-[#f8faf7] p-3">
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
          <span>{pkg.docNumber} · Proposed Visual &amp; Engineering Specifications</span>
          <span className="font-bold text-[#111815]">Page 3 of 5</span>
        </div>
      </article>

      {/* ================================================================= */}
      {/* PAGE 4 OF 5 — CAD-STANDARD STRUCTURAL BLUEPRINTS & DETAILS        */}
      {/* ================================================================= */}
      <div ref={blueprintContainerRef} className="print-page-break">
        <GreenhouseBlueprint
          geometry={blueprintGeometry}
          pipeMaterialType={pipeMaterialType}
          sidewallVentHeightM={props.sidewallNetHeightM}
          apronHeightM={0.7}
          includeDrip={includeIrrigation}
          dripLinesPerBed={dripLinesPerDam}
          bedSpacingM={result.damWidthM + result.damGapCm / 100}
          mode="full"
          blueprintMeta={blueprintMeta}
          members={blueprintMembers}
          bedWidthM={result.damWidthM}
          walkwayGapM={result.damGapCm / 100}
          hasJali={result.hasJali}
          polymerName={result.polymerName}
          meshName={result.jaliName}
          pitSizeM={t.pitLengthM}
          pierSizeM={t.pierLengthM}
          sheetLabel="Page 4 of 5"
          onPrintBlueprints={onPrintDocument}
          onDownloadBundle={handleDownloadBundle}
        />
      </div>

      {/* ================================================================= */}
      {/* PAGE 5 OF 5 — PRELIMINARY STRUCTURAL DESIGN BASIS & CHECK SHEET   */}
      {/* ================================================================= */}
      <div className="print-page-break">
        <StructuralCalcSheet
          input={{
            lengthM,
            widthM,
            gutterHeightM,
            ridgeHeightM: result.effectiveRidgeHeightM,
            roofShape: roofShapeMapped,
            effectiveBaySpacingM: result.effectiveBaySpacingM,
            numSpansWidth: result.numSpansWidth,
            spanWidthM: result.spanWidthM,
            roofSpanSurfaceLengthM: t.roofSpanArcOrSlopeM,
            purlinLinesPerSpan: Math.round(t.purlinLinesCount / Math.max(1, result.numSpansWidth)),
            foundationDepthM: t.pitDepthM,
            pierShape: t.pierShape,
            pierSizeM: t.pierLengthM,
            pitSizeM: t.pitLengthM,
            topVentHeightM: t.topVentHeightM,
            totalSteelWeightKg: t.installedSteelWeightKg,
            columnPipe: {
              name: t.columnPipeName,
              odMm: t.columnPipeOdMm,
              thicknessMm: t.columnPipeThicknessMm,
            },
            trussPipe: {
              name: t.trussPipeName,
              odMm: t.trussPipeOdMm,
              thicknessMm: t.trussPipeThicknessMm,
            },
            purlinPipe: {
              name: t.purlinPipeName,
              odMm: t.purlinPipeOdMm,
              thicknessMm: t.purlinPipeThicknessMm,
            },
            pipeMaterialType,
            district: derivedDistrict,
            localUnit: props.localUnit,
            siteLocality: props.siteLocality,
            hasSidewallCladding: result.hasJali,
          }}
          docNumber={pkg.docNumber}
          projectName={pkg.projectName}
          clientName={pkg.clientName}
          companyName={pkg.contractorName}
          sheetLabel="Page 5 of 5"
          localUnit={props.localUnit}
          siteLocality={props.siteLocality}
          storageKey={
            props.calcStorageKey ||
            `agent:${props.projectId || pkg.docNumber}:${derivedDistrict}`
          }
          onOverridesChange={handleOverridesChange}
        />
      </div>
    </div>
  );
}
