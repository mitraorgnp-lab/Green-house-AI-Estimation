"use client";

import React, { useCallback, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  Copy,
  Download,
  Edit3,
  FileSpreadsheet,
  Image as ImageIcon,
  Info,
  Pin,
  Printer,
  RotateCcw,
  Save,
  Sparkles,
  Wrench,
} from "lucide-react";
import { buildGreenhouseVisualPrompt, type VisualViewType } from "@/lib/ai-visuals";
import {
  parsePipeOdThickness,
  type BlueprintInput,
  type BlueprintMember,
  type BlueprintTitleMeta,
} from "@/lib/blueprint-geometry";
import {
  buildStructuralCalcExportJson,
  type StructuralOverrideState,
} from "@/lib/calc-overrides";
import { buildOrderBoqCsv } from "@/lib/csv-export";
import { buildGreenhouseDxf } from "@/lib/dxf-export";
import {
  addLocalOrderVisual,
  loadLocalCatalog,
  patchLocalOrder,
} from "@/lib/local-store";
import {
  amountInNepaliWordsDevanagari,
  formatDateLocalized,
  formatNPRLocalized,
  sqmToKatthaLocalized,
  sqmToRopaniAanaLocalized,
  toDevanagariDigits,
} from "@/lib/nepal-format";
import {
  translateBoqLineTitle,
  translateCatalogItemName,
  translateCompanyAddress,
  translateCompanyName,
  translateDistrictName,
  translateFieldType,
  translateOpeningHours,
  translateOrderStatus,
  translatePipeMaterial,
  translateRoofShape,
  translateUnit,
} from "@/lib/nepal-i18n";
import { useLanguage } from "./LanguageProvider";
import type { StructuralCheckReport } from "@/lib/structural-check";
import {
  buildEngineerHandoffReadme,
  buildZipArchive,
  type ZipEntry,
} from "@/lib/zip-export";
import type {
  CompanySettingsDTO,
  EstimateSummary,
  OrderVisualDTO,
  OverridesMap,
  RoofShape,
  StandardBoqItem,
  StructuralGeometry,
  StructureBoqItem,
} from "@/lib/types";
import { GreenhouseBlueprint } from "./GreenhouseBlueprint";
import { StructuralCalcSheet } from "./StructuralCalcSheet";

interface OrderViewModel {
  id: string;
  quoteNumber: string;
  status: string;
  clientName: string;
  clientPanNo: string | null;
  clientPhone: string;
  clientAddress: string;
  clientDistrict: string;
  orderDate: string;
  validityDays: number;
  fieldType: string;
  lengthM: number;
  widthM: number;
  areaSqm: number;
  gutterHeightM: number;
  ridgeHeightM: number;
  roofShape: RoofShape;
  columnSpacingM: number;
  pipeMaterialType: string;
  polymerName: string;
  meshName: string;
  sidewallVentHeightM: number;
  apronHeightM: number;
  includeDrip: boolean;
  bedSpacingM: number;
  dripLinesPerBed: number;
  vatEnabled: boolean;
  vatRatePercent: number;
  notes: string | null;
  selectedVisualId: string | null;
}

interface OrderDetailViewProps {
  order: OrderViewModel;
  settings: CompanySettingsDTO;
  geometry: StructuralGeometry;
  initialStructureBoq: StructureBoqItem[];
  initialCoveringBoq: StandardBoqItem[];
  initialDripBoq: StandardBoqItem[];
  initialSummary: EstimateSummary;
  initialOverrides: OverridesMap;
  initialVisuals: OrderVisualDTO[];
  databaseConnected?: boolean;
}

type OutputTab = "bill" | "blueprint" | "ai-visuals";

function PanDigitBoxes({ pan }: { pan?: string | null }) {
  const digits = (pan || "").trim().slice(0, 9).padEnd(9, " ").split("");
  return (
    <span className="inline-flex items-center">
      {digits.map((ch, idx) => (
        <span
          key={idx}
          className="inline-flex h-6 w-5 items-center justify-center border border-[#1b2821] -ml-[1px] first:ml-0 bg-white font-mono text-xs font-bold text-[#111815]"
        >
          {ch.trim()}
        </span>
      ))}
    </span>
  );
}

export function OrderDetailView({
  order: initialOrder,
  settings,
  geometry,
  initialStructureBoq,
  initialCoveringBoq,
  initialDripBoq,
  initialSummary,
  initialOverrides,
  initialVisuals,
  databaseConnected = true,
}: OrderDetailViewProps) {
  const { lang, isNe, tr } = useLanguage();
  const [order, setOrder] = useState(initialOrder);
  const [activeTab, setActiveTab] = useState<OutputTab>("bill");
  const [structureBoq, setStructureBoq] = useState(initialStructureBoq);
  const [coveringBoq, setCoveringBoq] = useState(initialCoveringBoq);
  const [dripBoq, setDripBoq] = useState(initialDripBoq);
  const [summary, setSummary] = useState(initialSummary);
  const [overrides, setOverrides] = useState<OverridesMap>(initialOverrides);
  const [visuals, setVisuals] = useState<OrderVisualDTO[]>(initialVisuals);

  const [editOverridesMode, setEditOverridesMode] = useState(false);
  const [draftOverrides, setDraftOverrides] = useState<OverridesMap>(initialOverrides);
  const [remarksDraft, setRemarksDraft] = useState(initialOrder.notes ?? "");
  const [savingPatch, setSavingPatch] = useState(false);

  const [viewType, setViewType] = useState<VisualViewType>("exterior-cutaway");
  const [generatingVisual, setGeneratingVisual] = useState(false);
  const [copiedPrompt, setCopiedPrompt] = useState(false);
  const [embedVisualInPrint, setEmbedVisualInPrint] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const blueprintContainerRef = useRef<HTMLDivElement | null>(null);
  const [calcSync, setCalcSync] = useState<{
    overrides: StructuralOverrideState;
    report: StructuralCheckReport;
  } | null>(null);
  const handleOverridesChange = useCallback(
    (overrides: StructuralOverrideState, report: StructuralCheckReport) => {
      setCalcSync({ overrides, report });
    },
    []
  );

  const notify = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3500);
  };

  const blueprintMembers: BlueprintMember[] = useMemo(() => {
    const isGI = order.pipeMaterialType === "GI Pipe";
    const std = isGI ? "IS 1161 / NS (Hot-Dip GI)" : "IS 1161 / NS (Painted MS)";
    const col = structureBoq.find((i) => i.id === "struct-columns");
    const arch = structureBoq.find((i) => i.id === "struct-roof-arches");
    const tie = structureBoq.find((i) => i.id === "struct-truss-ties");
    const purlin = structureBoq.find((i) => i.id === "struct-purlins");
    const brace = structureBoq.find((i) => i.id === "struct-bracing");
    const door = structureBoq.find((i) => i.id === "struct-door-frame");
    const colDim = parsePipeOdThickness(col?.pipeSpec ?? "", 60.3, 2.0);
    const archDim = parsePipeOdThickness(arch?.pipeSpec ?? "", 48.3, 2.0);
    const purlinDim = parsePipeOdThickness(purlin?.pipeSpec ?? "", 33.7, 2.0);
    const braceDim = parsePipeOdThickness(brace?.pipeSpec ?? "", 33.7, 2.0);
    const doorDim = parsePipeOdThickness(door?.pipeSpec ?? "", 40.0, 2.0);
    return [
      { tag: "C1", role: "Main Column", spec: col?.pipeSpec ?? `${order.pipeMaterialType} 60.3×2.0mm`, odMm: colDim.odMm, thicknessMm: colDim.thicknessMm, material: order.pipeMaterialType, standard: std },
      { tag: "R1", role: "Arch / Rafter", spec: arch?.pipeSpec ?? `${order.pipeMaterialType} 48.3×2.0mm`, odMm: archDim.odMm, thicknessMm: archDim.thicknessMm, material: order.pipeMaterialType, standard: std },
      { tag: "T1", role: "Tie Chord / King Post", spec: tie?.pipeSpec ?? arch?.pipeSpec ?? `${order.pipeMaterialType} 48.3×2.0mm`, odMm: archDim.odMm, thicknessMm: archDim.thicknessMm, material: order.pipeMaterialType, standard: std },
      { tag: "P1", role: "Longitudinal Purlin", spec: purlin?.pipeSpec ?? `${order.pipeMaterialType} 33.7×2.0mm`, odMm: purlinDim.odMm, thicknessMm: purlinDim.thicknessMm, material: order.pipeMaterialType, standard: std },
      { tag: "B1", role: "Wind Bracing", spec: brace?.pipeSpec ?? `${order.pipeMaterialType} 33.7×2.0mm`, odMm: braceDim.odMm, thicknessMm: braceDim.thicknessMm, material: order.pipeMaterialType, standard: std },
      { tag: "D1", role: "Door Frame", spec: door?.pipeSpec ?? `${order.pipeMaterialType} 40×2.0mm`, odMm: doorDim.odMm, thicknessMm: doorDim.thicknessMm, material: order.pipeMaterialType, standard: std },
    ];
  }, [structureBoq, order.pipeMaterialType]);

  const blueprintMeta: BlueprintTitleMeta = useMemo(
    () => ({
      docNumber: order.quoteNumber,
      revision: calcSync?.overrides.revision || "Rev. 00 (Preliminary)",
      revisionNote: calcSync?.overrides.revisionNote || undefined,
      date: new Date(order.orderDate).toLocaleDateString("en-GB", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      }),
      projectName: `${order.lengthM}m × ${order.widthM}m ${order.roofShape === "V" ? "V-Shape Gable" : "Curved Arch"} Greenhouse`,
      clientName: order.clientName,
      siteLocation: order.clientAddress,
      district: order.clientDistrict,
      companyName: settings.companyName,
      companyAddress: settings.companyAddress,
      companyPhone: settings.companyPhone,
      fieldType: order.fieldType,
      preparedBy: calcSync?.overrides.preparedBy || undefined,
      checkedBy: calcSync?.overrides.checkedBy || undefined,
      necRegNo: calcSync?.overrides.necRegNo || undefined,
    }),
    [order, settings, calcSync]
  );

  const handleDownloadEngineeringBundle = () => {
    const baseName = order.quoteNumber.replace(/[^a-zA-Z0-9_-]/g, "_");
    const bpInput: BlueprintInput = {
      lengthM: order.lengthM,
      widthM: order.widthM,
      gutterHeightM: order.gutterHeightM,
      ridgeHeightM: order.ridgeHeightM,
      roofShape: order.roofShape,
      numBaysLength: geometry.numBaysLength,
      effectiveBaySpacingM: geometry.effectiveBaySpacingM,
      numSpansWidth: geometry.numSpansWidth,
      spanWidthM: geometry.spanWidthM,
      foundationDepthM: geometry.foundationDepthM,
      pitSizeM: 0.45,
      pierSizeM: 0.3,
      pipeMaterialType: order.pipeMaterialType,
      apronHeightM: order.apronHeightM,
      sidewallVentHeightM: order.sidewallVentHeightM,
      hasJali: Boolean(order.meshName),
      polymerName: order.polymerName,
      meshName: order.meshName,
      includeDrip: order.includeDrip,
      numBeds: geometry.numDripBeds,
      bedWidthM: Math.max(0.6, order.bedSpacingM - 0.35),
      walkwayGapM: 0.4,
      dripLinesPerBed: order.dripLinesPerBed,
      members: blueprintMembers,
      meta: blueprintMeta,
    };

    const entries: ZipEntry[] = [
      { name: `${baseName}-blueprint.dxf`, content: buildGreenhouseDxf(bpInput) },
    ];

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
      name: `${baseName}-boq.csv`,
      content: buildOrderBoqCsv({
        quoteNumber: order.quoteNumber,
        companyName: settings.companyName,
        clientName: order.clientName,
        clientPanNo: order.clientPanNo,
        clientAddress: order.clientAddress,
        clientDistrict: order.clientDistrict,
        dimensionsLabel: `${order.lengthM}m × ${order.widthM}m (${order.areaSqm} m²)`,
        structureBoq,
        coveringBoq,
        dripBoq,
        summary,
      }),
    });

    if (calcSync) {
      entries.push({
        name: `${baseName}-structural-calc.json`,
        content: buildStructuralCalcExportJson({
          docNumber: order.quoteNumber,
          projectName: blueprintMeta.projectName,
          clientName: order.clientName,
          companyName: settings.companyName,
          overrides: calcSync.overrides,
          report: calcSync.report,
        }),
      });
    }

    const fileList = [...entries.map((e) => e.name), "README.txt"];
    entries.push({
      name: "README.txt",
      content: buildEngineerHandoffReadme({
        docNumber: order.quoteNumber,
        projectName: blueprintMeta.projectName,
        clientName: order.clientName,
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
    notify("Downloaded engineering handoff bundle (.zip)");
  };

  const selectedVisual = useMemo(
    () =>
      visuals.find((v) => v.id === order.selectedVisualId) ??
      visuals.find((v) => v.isSelected) ??
      visuals[0] ??
      null,
    [visuals, order.selectedVisualId]
  );

  const liveAiPrompt = useMemo(
    () =>
      buildGreenhouseVisualPrompt({
        quoteNumber: order.quoteNumber,
        clientName: order.clientName,
        clientDistrict: order.clientDistrict,
        fieldType: order.fieldType,
        lengthM: order.lengthM,
        widthM: order.widthM,
        areaSqm: order.areaSqm,
        gutterHeightM: order.gutterHeightM,
        ridgeHeightM: order.ridgeHeightM,
        roofShape: order.roofShape,
        columnSpacingM: geometry.effectiveBaySpacingM,
        numBaysLength: geometry.numBaysLength,
        numSpansWidth: geometry.numSpansWidth,
        pipeMaterialType: order.pipeMaterialType,
        polymerName: order.polymerName,
        meshName: order.meshName,
        includeDrip: order.includeDrip,
        numDripBeds: geometry.numDripBeds,
        dripLinesPerBed: order.dripLinesPerBed,
        viewType,
      }),
    [order, geometry, viewType]
  );

  const applyQuickPatch = async (payload: Record<string, unknown>, message: string) => {
    setSavingPatch(true);
    try {
      if (!databaseConnected) {
        const updated = patchLocalOrder(
          order.id,
          {
            status: payload.status as "Draft" | "Quoted" | "Approved" | undefined,
            vatEnabled:
              typeof payload.vatEnabled === "boolean" ? payload.vatEnabled : undefined,
            overrides: payload.overrides as OverridesMap | undefined,
            selectedVisualId:
              payload.selectedVisualId !== undefined
                ? (payload.selectedVisualId as string | null)
                : undefined,
            notes:
              "notes" in payload ? (payload.notes as string | null) : undefined,
          },
          loadLocalCatalog()
        );
        if (!updated) throw new Error("Local update failed");
        setOrder((prev) => ({
          ...prev,
          status: updated.status,
          vatEnabled: updated.vatEnabled,
          selectedVisualId: updated.selectedVisualId,
          notes: updated.notes,
        }));
        setRemarksDraft(updated.notes ?? "");
        setStructureBoq(updated.structureBoq);
        setCoveringBoq(updated.coveringBoq);
        setDripBoq(updated.dripBoq);
        setSummary(updated.summary);
        setOverrides(updated.overrides);
        setDraftOverrides(updated.overrides);
        setVisuals(updated.visuals);
        notify(message);
        return;
      }

      const res = await fetch(`/api/orders/${order.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ _patchMode: "quick", ...payload }),
      });
      if (!res.ok) throw new Error("Update failed");
      const updated = await res.json();
      setOrder((prev) => ({
        ...prev,
        status: updated.status,
        vatEnabled: updated.vatEnabled,
        selectedVisualId: updated.selectedVisualId,
        notes: updated.notes ?? null,
      }));
      setRemarksDraft(updated.notes ?? "");
      setStructureBoq(JSON.parse(updated.structureBoqJson || "[]"));
      setCoveringBoq(JSON.parse(updated.coveringBoqJson || "[]"));
      setDripBoq(JSON.parse(updated.dripBoqJson || "[]"));
      setSummary(JSON.parse(updated.summaryJson));
      const parsedOverrides = JSON.parse(updated.overridesJson || "{}");
      setOverrides(parsedOverrides);
      setDraftOverrides(parsedOverrides);
      if (updated.visuals) {
        setVisuals(updated.visuals);
      }
      notify(message);
    } finally {
      setSavingPatch(false);
    }
  };

  const handleOverrideField = (
    lineId: string,
    field: "qty" | "rateNPR",
    rawVal: string
  ) => {
    setDraftOverrides((prev) => {
      const current = { ...(prev[lineId] || {}) };
      if (rawVal === "") {
        delete current[field];
      } else {
        const num = Number(rawVal);
        if (Number.isFinite(num) && num >= 0) {
          current[field] = num;
        }
      }
      const next = { ...prev };
      if (current.qty === undefined && current.rateNPR === undefined) {
        delete next[lineId];
      } else {
        next[lineId] = current;
      }
      return next;
    });
  };

  const handleSaveOverrides = async () => {
    await applyQuickPatch(
      { overrides: draftOverrides },
      "Manual overrides saved and bill totals recalculated."
    );
    setEditOverridesMode(false);
  };

  const handleResetOverrides = async () => {
    await applyQuickPatch(
      { overrides: {} },
      "All overrides cleared back to standard rates."
    );
    setEditOverridesMode(false);
  };

  const handleExportCsv = () => {
    const csv = buildOrderBoqCsv({
      quoteNumber: order.quoteNumber,
      companyName: settings.companyName,
      clientName: order.clientName,
      clientPanNo: order.clientPanNo,
      clientAddress: order.clientAddress,
      clientDistrict: order.clientDistrict,
      dimensionsLabel: `${order.lengthM}m × ${order.widthM}m (${order.areaSqm} sq.m) | ${order.roofShape === "V" ? "V-Shape" : "Curve"} | ${order.pipeMaterialType} | Spacing <= ${geometry.effectiveBaySpacingM}m`,
      structureBoq,
      coveringBoq,
      dripBoq,
      summary,
      lang,
    });

    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${order.quoteNumber}-${order.clientName.replace(/[^a-zA-Z0-9]/g, "_")}-BOQ.csv`;
    a.click();
    URL.revokeObjectURL(url);
    notify("Exported full BOQ to Excel-ready CSV.");
  };

  const handlePrintPdf = () => {
    setActiveTab("bill");
    setTimeout(() => window.print(), 120);
  };

  const handleGenerateVisual = async () => {
    setGeneratingVisual(true);
    try {
      const res = await fetch("/api/generate-visual", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          orderId: order.id,
          viewType,
          customPrompt: liveAiPrompt,
          stateless: !databaseConnected,
          orderSpec: !databaseConnected
            ? {
                quoteNumber: order.quoteNumber,
                clientName: order.clientName,
                clientDistrict: order.clientDistrict,
                fieldType: order.fieldType,
                lengthM: order.lengthM,
                widthM: order.widthM,
                areaSqm: order.areaSqm,
                gutterHeightM: order.gutterHeightM,
                ridgeHeightM: order.ridgeHeightM,
                roofShape: order.roofShape,
                columnSpacingM: geometry.effectiveBaySpacingM,
                numBaysLength: geometry.numBaysLength,
                numSpansWidth: geometry.numSpansWidth,
                pipeMaterialType: order.pipeMaterialType,
                polymerName: order.polymerName,
                meshName: order.meshName,
                includeDrip: order.includeDrip,
                numDripBeds: geometry.numDripBeds,
                dripLinesPerBed: order.dripLinesPerBed,
                viewType,
              }
            : undefined,
        }),
      });
      if (!res.ok) throw new Error("Visual generation failed");
      const json = await res.json();
      const newVis: OrderVisualDTO = json.visual;
      if (!databaseConnected) {
        const updated = addLocalOrderVisual(order.id, newVis, loadLocalCatalog());
        if (updated) {
          setVisuals(updated.visuals);
          setOrder((prev) => ({ ...prev, selectedVisualId: updated.selectedVisualId }));
        } else {
          setVisuals((prev) => [newVis, ...prev]);
        }
      } else {
        setVisuals((prev) => [newVis, ...prev]);
        if (newVis.isSelected) {
          setOrder((prev) => ({ ...prev, selectedVisualId: newVis.id }));
        }
      }
      notify(
        json.usedFallback
          ? "Generated parametric concept illustration."
          : `Generated visual via ${newVis.provider}.`
      );
    } catch {
      notify("Could not generate visual right now.");
    } finally {
      setGeneratingVisual(false);
    }
  };

  const validUntilDate = useMemo(() => {
    const d = new Date(order.orderDate);
    d.setDate(d.getDate() + order.validityDays);
    return d.toLocaleDateString("en-NP", {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  }, [order.orderDate, order.validityDays]);

  const openingHours =
    settings.companyOpeningHours ||
    "Sunday to Friday, 7 am to 8 pm · Closed on Saturday";

  // Running serial number across the unified paper ledger
  let serialNo = 0;

  return (
    <div className="space-y-6">
      {/* Floating Control Toolbar (Hidden in Print) */}
      <div className="no-print flex flex-col justify-between gap-4 rounded-[1.5rem] border border-[#e0e7dc] bg-white/90 px-6 py-4 shadow-sm lg:flex-row lg:items-center">
        <div className="flex flex-wrap items-center gap-3">
          <Link
            href="/workspace"
            className="inline-flex items-center gap-1.5 rounded-full border border-[#dce4d8] bg-[#f6f4ec] px-4 py-2 text-sm font-bold text-[#244b32] transition hover:bg-[#e4eddd]"
          >
            <ArrowLeft className="h-4 w-4" />
            Orders
          </Link>
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="font-mono text-base font-extrabold text-[#153d2b]">
                {order.quoteNumber}
              </span>
              <select
                value={order.status}
                disabled={savingPatch}
                onChange={(e) =>
                  applyQuickPatch(
                    { status: e.target.value },
                    `Status changed to ${e.target.value}.`
                  )
                }
                className="rounded-full border border-[#d2dccf] bg-[#f1f5ed] px-3.5 py-1 text-sm font-bold text-[#153d2b]"
              >
                <option value="Draft">Draft</option>
                <option value="Quoted">Quoted</option>
                <option value="Approved">Approved</option>
              </select>
              <label className="inline-flex items-center gap-2 rounded-full border border-[#d2dccf] bg-[#f8f7f1] px-3.5 py-1 text-sm font-bold text-[#244b32] cursor-pointer">
                <input
                  type="checkbox"
                  checked={order.vatEnabled}
                  disabled={savingPatch}
                  onChange={(e) =>
                    applyQuickPatch(
                      { vatEnabled: e.target.checked },
                      e.target.checked
                        ? "13% Nepal VAT enabled."
                        : "VAT set to Exempt."
                    )
                  }
                  className="h-4 w-4 rounded accent-[#153d2b]"
                />
                13% VAT
              </label>
            </div>
            <p className="mt-0.5 text-sm text-[#617263]">
              {order.clientName} · {order.clientDistrict} · {order.lengthM}m ×{" "}
              {order.widthM}m ({order.areaSqm} m²)
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            href={`/orders/${order.id}/edit`}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#cbd9c9] bg-white px-4 py-2 text-sm font-bold text-[#244b32] transition hover:bg-[#f1f5ed]"
          >
            <Wrench className="h-4 w-4" />
            Edit Specs
          </Link>

          <button
            type="button"
            onClick={() => {
              setActiveTab("bill");
              setDraftOverrides(overrides);
              setEditOverridesMode((m) => !m);
            }}
            className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-sm font-bold transition ${
              editOverridesMode
                ? "bg-[#926018] text-white"
                : "border border-[#cbd9c9] bg-white text-[#244b32] hover:bg-[#f1f5ed]"
            }`}
          >
            <Edit3 className="h-4 w-4" />
            {editOverridesMode ? "Editing Rates" : "Override Rates"}
          </button>

          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#cbd9c9] bg-[#f1f5ed] px-4 py-2 text-sm font-bold text-[#153d2b] transition hover:bg-[#e4eddd]"
          >
            <FileSpreadsheet className="h-4 w-4" />
            CSV
          </button>

          <button
            type="button"
            onClick={handlePrintPdf}
            className="inline-flex items-center gap-2 rounded-full bg-[#153d2b] px-5 py-2 text-sm font-bold text-white shadow-sm transition hover:bg-[#287a50]"
          >
            <Printer className="h-4 w-4" />
            Print Paper Bill
          </button>
        </div>
      </div>

      {toast && (
        <div className="no-print flex items-center gap-2 rounded-2xl border border-[#c0d5bc] bg-[#e4eddd] px-5 py-3 text-sm font-bold text-[#153d2b]">
          <CheckCircle2 className="h-4 w-4 text-[#287a50] shrink-0" />
          <span>{toast}</span>
        </div>
      )}

      {/* Output Tab Bar */}
      <div className="no-print flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-full border border-[#dce4d8] bg-white/85 p-1">
          {(
            [
              { id: "bill", label: tr("Paper Bill (Quotation)", "कागजी बिल (कोटेशन)") },
              { id: "blueprint", label: tr("Structural Blueprints", "संरचनात्मक नक्सा") },
              { id: "ai-visuals", label: isNe ? `प्रम्प्ट र दृश्य (${toDevanagariDigits(visuals.length)})` : `Prompts & Visuals (${visuals.length})` },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveTab(t.id)}
              className={`rounded-full px-5 py-2 text-sm font-bold transition ${
                activeTab === t.id
                  ? "bg-[#153d2b] text-white"
                  : "text-[#506557] hover:text-[#153d2b]"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {selectedVisual && activeTab === "bill" && (
          <label className="inline-flex items-center gap-2 text-sm font-semibold text-[#506557] cursor-pointer">
            <input
              type="checkbox"
              checked={embedVisualInPrint}
              onChange={(e) => setEmbedVisualInPrint(e.target.checked)}
              className="h-4 w-4 rounded accent-[#153d2b]"
            />
            Attach visual above bill table
          </label>
        )}
      </div>

      {/* Override Mode Save Banner */}
      {editOverridesMode && activeTab === "bill" && (
        <div className="no-print flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#e3d2a3] bg-[#fbf6e7] px-5 py-4">
          <p className="text-sm text-[#5b4a24]">
            <strong>Manual Override Mode:</strong> Edit any quantity or rate directly on the paper bill below, then click Save.
          </p>
          <div className="flex items-center gap-2">
            {summary.overriddenCount > 0 && (
              <button
                type="button"
                disabled={savingPatch}
                onClick={handleResetOverrides}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#d6be80] bg-white px-4 py-1.5 text-sm font-bold text-[#5b4a24]"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset Auto
              </button>
            )}
            <button
              type="button"
              onClick={() => setEditOverridesMode(false)}
              className="rounded-full border border-[#cbd9c9] bg-white px-4 py-1.5 text-sm font-bold text-[#506557]"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={savingPatch}
              onClick={handleSaveOverrides}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#153d2b] px-5 py-1.5 text-sm font-bold text-white hover:bg-[#287a50]"
            >
              <Save className="h-4 w-4" />
              {savingPatch ? "Saving..." : "Save Overrides"}
            </button>
          </div>
        </div>
      )}

      {/* Quick Remarks Editor Strip above Official Paper Bill (Hidden on Print) */}
      {activeTab === "bill" && (
        <div className="no-print mx-auto max-w-[880px] rounded-2xl border border-[#dce4d8] bg-white/95 p-4 shadow-sm space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label className="text-sm font-extrabold text-[#153d2b]">
              Bill Remarks / कैफियत (Printed on Paper Bill)
            </label>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setRemarksDraft("")}
                className="text-xs font-bold text-[#617263] hover:text-[#991b1b]"
              >
                Clear
              </button>
              <button
                type="button"
                disabled={savingPatch}
                onClick={() =>
                  applyQuickPatch(
                    { notes: remarksDraft.trim() || null },
                    "Bill remarks updated."
                  )
                }
                className="inline-flex items-center gap-1.5 rounded-full bg-[#153d2b] px-4 py-1.5 text-xs font-bold text-white transition hover:bg-[#287a50] disabled:opacity-60"
              >
                <Save className="h-3.5 w-3.5" />
                Save Remarks
              </button>
            </div>
          </div>
          <textarea
            rows={2}
            value={remarksDraft}
            onChange={(e) => setRemarksDraft(e.target.value)}
            placeholder="Type special remarks, delivery schedule, payment terms, or site notes (printed live on the bill below)..."
            className="w-full rounded-xl border border-[#c7d3c4] bg-[#fcfbf7] px-3.5 py-2.5 text-sm text-[#153d2b] placeholder:text-[#7f8f81] focus:border-[#287a50] focus:bg-white focus:outline-none"
          />
          <div className="flex flex-wrap gap-1.5">
            {[
              "50% advance, 40% on material delivery, 10% on completion.",
              "Civil pit digging & site electricity by client.",
              "Transport outside Pokhara Valley extra as actual.",
            ].map((snippet) => (
              <button
                key={snippet}
                type="button"
                onClick={() =>
                  setRemarksDraft((prev) =>
                    prev.includes(snippet)
                      ? prev
                      : prev.trim()
                        ? `${prev.trim()} ${snippet}`
                        : snippet
                  )
                }
                className="rounded-full border border-[#c7d3c4] bg-[#f6f4ec] px-3 py-1 text-xs font-semibold text-[#244b32] transition hover:bg-[#e4eddd]"
              >
                + {snippet.slice(0, 34)}…
              </button>
            ))}
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* TAB 1: AUTHENTIC NEPALI PHYSICAL PAPER BILL */}
      {/* ================================================================= */}
      <div
        className={`${
          activeTab === "bill"
            ? "block"
            : activeTab === "blueprint"
              ? "hidden"
              : "hidden print:block"
        } mx-auto max-w-[880px] paper-bill-sheet p-3 sm:p-5 print-container`}
      >
        {/* Classic Double-Frame Paper Border */}
        <div className="border-2 border-[#1b2821] p-1">
          <div className="border border-[#1b2821] p-5 sm:p-8">
            {/* Top Utility Row: Tel + PAN/VAT Boxes */}
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold text-[#2c3a32]">
              <div>{tr("Tel:", "फोन:")} {isNe ? toDevanagariDigits(settings.companyPhone) : settings.companyPhone}</div>
              <div className="rounded border border-[#1b2821] px-3 py-0.5 text-[11px] font-extrabold uppercase tracking-[0.18em] text-[#111815]">
                {tr("Quotation / Estimate Bill", "कोटेशन / अनुमानित बिल")}
              </div>
              <div className="flex items-center gap-1.5">
                <span className="font-bold">{tr("PAN/VAT:", "प्यान/भ्याट:")}</span>
                <PanDigitBoxes pan={settings.companyPanVat} />
              </div>
            </div>

            {/* Traditional Centered Nepali Supplier Letterhead */}
            <div className="mt-4 border-b-4 border-double border-[#1b2821] pb-4 text-center">
              <h1 className="font-serif text-2xl font-black uppercase tracking-[0.06em] text-[#111815] sm:text-3xl">
                {translateCompanyName(settings.companyName, lang)}
              </h1>
              <p className="mt-1 text-sm font-bold text-[#1f2e26]">
                {translateCompanyAddress(settings.companyAddress, lang)}
              </p>
              <p className="mt-0.5 text-xs font-medium text-[#37473e]">
                {tr("Phone:", "फोन:")} <strong>{isNe ? toDevanagariDigits(settings.companyPhone) : settings.companyPhone}</strong> &nbsp;|&nbsp; {tr("Email:", "इमेल:")}{" "}
                <strong>{settings.companyEmail}</strong>
              </p>
              <p className="mt-0.5 text-xs text-[#4a5a51]">
                {tr("Opening Hours:", "खुल्ने समय:")} {translateOpeningHours(openingHours, lang)}
              </p>
            </div>

            {/* Bill No & Date Strip */}
            <div className="mt-4 flex flex-wrap items-baseline justify-between gap-4 text-sm">
              <div className="flex items-baseline gap-2">
                <span className="font-bold text-[#111815]">{tr("Bill / Quote No.:", "बिल / कोटेशन नं.:")}</span>
                <span className="border-b border-dotted border-[#4a5a51] px-2 font-mono font-extrabold text-[#153d2b]">
                  {order.quoteNumber}
                </span>
              </div>
              <div className="flex flex-wrap items-baseline gap-5">
                <div>
                  <span className="font-bold text-[#111815]">{tr("Date: ", "मिति: ")}</span>
                  <span className="border-b border-dotted border-[#4a5a51] px-2 font-semibold">
                    {formatDateLocalized(order.orderDate, lang)}
                  </span>
                </div>
                <div>
                  <span className="font-bold text-[#111815]">{tr("Valid Until: ", "मान्य मिति: ")}</span>
                  <span className="border-b border-dotted border-[#4a5a51] px-2 font-semibold">
                    {isNe ? toDevanagariDigits(order.validityDays) + " दिन" : validUntilDate}
                  </span>
                </div>
              </div>
            </div>

            {/* Ruled Customer Details Block */}
            <div className="mt-4 space-y-2.5 text-sm">
              <div className="flex items-baseline gap-2">
                <span className="shrink-0 font-bold text-[#111815]">
                  {tr("M/s (Customer / Farm):", "श्री (ग्राहक / फार्म):")}
                </span>
                <div className="flex-1 border-b border-dotted border-[#4a5a51] px-2 font-bold text-[#111815]">
                  {order.clientName}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-12">
                <div className="flex items-baseline gap-2 sm:col-span-7">
                  <span className="shrink-0 font-bold text-[#111815]">{tr("Address:", "ठेगाना:")}</span>
                  <div className="flex-1 border-b border-dotted border-[#4a5a51] px-2 text-[#1f2e26]">
                    {order.clientAddress}, {translateDistrictName(order.clientDistrict, lang)}, {tr("Nepal", "नेपाल")}
                  </div>
                </div>
                <div className="flex items-baseline gap-2 sm:col-span-5">
                  <span className="shrink-0 font-bold text-[#111815]">{tr("Phone:", "फोन:")}</span>
                  <div className="flex-1 border-b border-dotted border-[#4a5a51] px-2 font-mono text-[#1f2e26]">
                    {order.clientPhone}
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-0.5">
                <div className="flex items-center gap-2">
                  <span className="font-bold text-[#111815]">{tr("Buyer's PAN:", "खरिदकर्ताको प्यान:")}</span>
                  <PanDigitBoxes pan={order.clientPanNo} />
                </div>
                <div className="text-xs font-semibold text-[#2c3a32]">
                  {tr("Site Context:", "जग्गा प्रकार:")} <strong>{translateFieldType(order.fieldType, lang)}</strong> ·{" "}
                  <strong>{translateOrderStatus(order.status, lang)}</strong>
                </div>
              </div>
            </div>

            {/* Technical Spec Box */}
            <div className="mt-4 border border-[#2b3830] bg-[#f7f5ec] px-3.5 py-2 text-xs text-[#18221d]">
              <strong>{tr("Greenhouse Specification:", "ग्रीनहाउस विवरण:")}</strong> {tr("Size", "नाप")}{" "}
              <strong>
                {isNe
                  ? `${toDevanagariDigits(order.lengthM)} मि. × ${toDevanagariDigits(order.widthM)} मि. (${toDevanagariDigits(order.areaSqm)} व.मि. / ${toDevanagariDigits(geometry.areaSqft.toFixed(0))} व.फि.)`
                  : `${order.lengthM}m × ${order.widthM}m (${order.areaSqm} sq.m / ${geometry.areaSqft.toFixed(0)} sq.ft)`}
              </strong>{" "}
              &nbsp;|&nbsp; {tr("Top:", "छानो:")}{" "}
              <strong>{translateRoofShape(order.roofShape, lang)}</strong>{" "}
              ({tr("Gutter", "गटर")} {isNe ? `${toDevanagariDigits(order.gutterHeightM)} मि.` : `${order.gutterHeightM}m`}, {tr("Ridge", "डाँडा")} {isNe ? `${toDevanagariDigits(order.ridgeHeightM)} मि.` : `${order.ridgeHeightM}m`}) &nbsp;|&nbsp;
              {tr("Frame:", "फ्रेम:")} <strong>{translatePipeMaterial(order.pipeMaterialType, lang)}</strong> &nbsp;|&nbsp; {tr("Cover:", "पोलिमर:")}{" "}
              <strong>{translateCatalogItemName(order.polymerName, lang)}</strong>
            </div>

            {/* Optional Attached Visual */}
            {selectedVisual && embedVisualInPrint && (
              <div className="mt-4 border border-[#2b3830] p-2 print-avoid-break">
                <img
                  src={selectedVisual.imageUrl}
                  alt={`Greenhouse visual for ${order.clientName}`}
                  className="max-h-56 w-full object-cover"
                />
              </div>
            )}

            {/* ============================================================= */}
            {/* CLASSIC RULED LEDGER TABLE */}
            {/* ============================================================= */}
            <div className="mt-4 overflow-x-auto">
              <table className="paper-bill-table text-xs sm:text-[13px]">
                <thead>
                  <tr className="bg-[#eae7da] text-[#111815] font-bold">
                    <th className="px-2 py-2 text-center w-10">{tr("S.N.", "सि.नं.")}</th>
                    <th className="px-3 py-2 text-left">
                      {tr("Particulars / Material & Work Description", "विवरण (सामग्री तथा काम)")}
                    </th>
                    <th className="px-2 py-2 text-center w-16">{tr("Unit", "इकाइ")}</th>
                    <th className="px-2.5 py-2 text-right w-20">{tr("Qty", "परिमाण")}</th>
                    <th className="px-2.5 py-2 text-right w-28">{tr("Rate (Rs.)", "दर (रू.)")}</th>
                    <th className="px-3 py-2 text-right w-32">{tr("Amount (Rs.)", "रकम (रू.)")}</th>
                  </tr>
                </thead>
                <tbody>
                  {/* Section A Header */}
                  <tr className="bg-[#f4f2e8] font-bold text-[#153d2b]">
                    <td colSpan={6} className="px-3 py-1.5">
                      {isNe
                        ? `क. स्टिल पाइप संरचना (${translatePipeMaterial(order.pipeMaterialType, lang)} · ${toDevanagariDigits(summary.totalStandardPipesPcs)} थान / ${toDevanagariDigits(summary.totalSteelWeightKg)} के.जी.)`
                        : `A. Structure Steel Pipes (${order.pipeMaterialType} · ${summary.totalStandardPipesPcs} pcs / ${summary.totalSteelWeightKg} kg)`}
                    </td>
                  </tr>
                  {structureBoq.map((row) => {
                    serialNo += 1;
                    const qtyInUnit =
                      row.unit === "pcs"
                        ? row.pieces6m
                        : row.unit === "meter"
                          ? row.qtyMeters
                          : row.estimatedWeightKg;
                    return (
                      <tr
                        key={row.id}
                        className={row.isOverridden ? "bg-[#fff8e1]" : ""}
                      >
                        <td className="px-2 py-1.5 text-center tabular-nums">
                          {isNe ? toDevanagariDigits(serialNo) : serialNo}
                        </td>
                        <td className="px-3 py-1.5">
                          <div className="font-semibold text-[#111815]">
                            {translateBoqLineTitle(row.id, row.item, lang)}
                            {row.isOverridden ? " *" : ""}
                          </div>
                          <div className="text-[11px] text-[#4a5a51]">
                            {translateCatalogItemName(row.pipeSpec, lang)} — {isNe ? `${toDevanagariDigits(row.qtyMeters.toFixed(1))} मि. (${toDevanagariDigits(row.estimatedWeightKg.toFixed(1))} के.जी.)` : `${row.qtyMeters.toFixed(1)}m (${row.estimatedWeightKg.toFixed(1)} kg)`}
                          </div>
                        </td>
                        <td className="px-2 py-1.5 text-center">{translateUnit(row.unit, lang)}</td>
                        <td className="px-2.5 py-1.5 text-right tabular-nums font-semibold">
                          {editOverridesMode ? (
                            <input
                              type="number"
                              step="any"
                              className="w-16 border border-[#8a6820] bg-white px-1.5 py-0.5 text-right text-xs"
                              defaultValue={draftOverrides[row.id]?.qty ?? qtyInUnit}
                              onChange={(e) =>
                                handleOverrideField(row.id, "qty", e.target.value)
                              }
                            />
                          ) : (
                            isNe ? toDevanagariDigits(qtyInUnit) : qtyInUnit
                          )}
                        </td>
                        <td className="px-2.5 py-1.5 text-right tabular-nums">
                          {editOverridesMode ? (
                            <input
                              type="number"
                              step="any"
                              className="w-20 border border-[#8a6820] bg-white px-1.5 py-0.5 text-right text-xs"
                              defaultValue={draftOverrides[row.id]?.rateNPR ?? row.rateNPR}
                              onChange={(e) =>
                                handleOverrideField(row.id, "rateNPR", e.target.value)
                              }
                            />
                          ) : (
                            formatNPRLocalized(row.rateNPR, lang, { decimals: 2, prefix: "" })
                          )}
                        </td>
                        <td className="px-3 py-1.5 text-right font-bold tabular-nums">
                          {formatNPRLocalized(row.amountNPR, lang, { decimals: 2, prefix: "" })}
                        </td>
                      </tr>
                    );
                  })}

                  {/* Section B Header */}
                  <tr className="bg-[#f4f2e8] font-bold text-[#153d2b]">
                    <td colSpan={6} className="px-3 py-1.5">
                      {tr("B. Polymer Cladding, Sidewall Jali, Hardware & Footing Concrete", "ख. पोलिमर, साइडवाल जाली, हार्डवेयर र M15 मसला जग")}
                    </td>
                  </tr>
                  {coveringBoq.map((row) => {
                    serialNo += 1;
                    return (
                      <tr
                        key={row.id}
                        className={row.isOverridden ? "bg-[#fff8e1]" : ""}
                      >
                        <td className="px-2 py-1.5 text-center tabular-nums">
                          {isNe ? toDevanagariDigits(serialNo) : serialNo}
                        </td>
                        <td className="px-3 py-1.5">
                          <div className="font-semibold text-[#111815]">
                            {translateBoqLineTitle(row.id, row.item, lang)}
                            {row.isOverridden ? " *" : ""}
                          </div>
                          <div className="text-[11px] text-[#4a5a51]">
                            {translateCatalogItemName(row.specification, lang)}
                          </div>
                        </td>
                        <td className="px-2 py-1.5 text-center">{translateUnit(row.unit, lang)}</td>
                        <td className="px-2.5 py-1.5 text-right tabular-nums font-semibold">
                          {editOverridesMode ? (
                            <input
                              type="number"
                              step="any"
                              className="w-16 border border-[#8a6820] bg-white px-1.5 py-0.5 text-right text-xs"
                              defaultValue={draftOverrides[row.id]?.qty ?? row.qty}
                              onChange={(e) =>
                                handleOverrideField(row.id, "qty", e.target.value)
                              }
                            />
                          ) : (
                            isNe ? toDevanagariDigits(row.qty) : row.qty
                          )}
                        </td>
                        <td className="px-2.5 py-1.5 text-right tabular-nums">
                          {editOverridesMode ? (
                            <input
                              type="number"
                              step="any"
                              className="w-20 border border-[#8a6820] bg-white px-1.5 py-0.5 text-right text-xs"
                              defaultValue={draftOverrides[row.id]?.rateNPR ?? row.rateNPR}
                              onChange={(e) =>
                                handleOverrideField(row.id, "rateNPR", e.target.value)
                              }
                            />
                          ) : (
                            formatNPRLocalized(row.rateNPR, lang, { decimals: 2, prefix: "" })
                          )}
                        </td>
                        <td className="px-3 py-1.5 text-right font-bold tabular-nums">
                          {formatNPRLocalized(row.amountNPR, lang, { decimals: 2, prefix: "" })}
                        </td>
                      </tr>
                    );
                  })}

                  {/* Section C: Drip Irrigation */}
                  {dripBoq.length > 0 && (
                    <>
                      <tr className="bg-[#f4f2e8] font-bold text-[#153d2b]">
                        <td colSpan={6} className="px-3 py-1.5">
                          {isNe
                            ? `ग. थोपा सिँचाइ तथा फर्टिगेसन (${toDevanagariDigits(geometry.numDripBeds)} ड्याङ × ${toDevanagariDigits(order.dripLinesPerBed)} लाइन)`
                            : `C. Drip Irrigation & Fertigation (${geometry.numDripBeds} Beds × ${order.dripLinesPerBed} Laterals)`}
                        </td>
                      </tr>
                      {dripBoq.map((row) => {
                        serialNo += 1;
                        return (
                          <tr
                            key={row.id}
                            className={row.isOverridden ? "bg-[#fff8e1]" : ""}
                          >
                            <td className="px-2 py-1.5 text-center tabular-nums">
                              {isNe ? toDevanagariDigits(serialNo) : serialNo}
                            </td>
                            <td className="px-3 py-1.5">
                              <div className="font-semibold text-[#111815]">
                                {translateBoqLineTitle(row.id, row.item, lang)}
                                {row.isOverridden ? " *" : ""}
                              </div>
                              <div className="text-[11px] text-[#4a5a51]">
                                {translateCatalogItemName(row.specification, lang)}
                              </div>
                            </td>
                            <td className="px-2 py-1.5 text-center">{translateUnit(row.unit, lang)}</td>
                            <td className="px-2.5 py-1.5 text-right tabular-nums font-semibold">
                              {editOverridesMode ? (
                                <input
                                  type="number"
                                  step="any"
                                  className="w-16 border border-[#8a6820] bg-white px-1.5 py-0.5 text-right text-xs"
                                  defaultValue={draftOverrides[row.id]?.qty ?? row.qty}
                                  onChange={(e) =>
                                    handleOverrideField(row.id, "qty", e.target.value)
                                  }
                                />
                              ) : (
                                isNe ? toDevanagariDigits(row.qty) : row.qty
                              )}
                            </td>
                            <td className="px-2.5 py-1.5 text-right tabular-nums">
                              {editOverridesMode ? (
                                <input
                                  type="number"
                                  step="any"
                                  className="w-20 border border-[#8a6820] bg-white px-1.5 py-0.5 text-right text-xs"
                                  defaultValue={
                                    draftOverrides[row.id]?.rateNPR ?? row.rateNPR
                                  }
                                  onChange={(e) =>
                                    handleOverrideField(row.id, "rateNPR", e.target.value)
                                  }
                                />
                              ) : (
                                formatNPRLocalized(row.rateNPR, lang, { decimals: 2, prefix: "" })
                              )}
                            </td>
                            <td className="px-3 py-1.5 text-right font-bold tabular-nums">
                              {formatNPRLocalized(row.amountNPR, lang, { decimals: 2, prefix: "" })}
                            </td>
                          </tr>
                        );
                      })}
                    </>
                  )}

                  {/* Section D: Installation, Transport & Insurance */}
                  <tr className="bg-[#f4f2e8] font-bold text-[#153d2b]">
                    <td colSpan={6} className="px-3 py-1.5">
                      {tr("D. Fabrication, Erection & Logistics", "घ. फिटिङ, जडान ज्याला र ढुवानी")}
                    </td>
                  </tr>
                  <tr>
                    <td className="px-2 py-1.5 text-center tabular-nums">
                      {isNe ? toDevanagariDigits(serialNo + 1) : serialNo + 1}
                    </td>
                    <td className="px-3 py-1.5">
                      <div className="font-semibold text-[#111815]">
                        {tr("Site Fabrication, Erection & Installation", "साइट निर्माण, वेल्डिङ र जडान ज्याला")}
                      </div>
                      <div className="text-[11px] text-[#4a5a51]">
                        {summary.laborDescription}
                      </div>
                    </td>
                    <td className="px-2 py-1.5 text-center">{translateUnit("job", lang)}</td>
                    <td className="px-2.5 py-1.5 text-right tabular-nums">{isNe ? "१" : "1"}</td>
                    <td className="px-2.5 py-1.5 text-right tabular-nums">
                      {formatNPRLocalized(summary.laborCostNPR, lang, { decimals: 2, prefix: "" })}
                    </td>
                    <td className="px-3 py-1.5 text-right font-bold tabular-nums">
                      {formatNPRLocalized(summary.laborCostNPR, lang, { decimals: 2, prefix: "" })}
                    </td>
                  </tr>
                  {summary.transportCostNPR > 0 && (
                    <tr>
                      <td className="px-2 py-1.5 text-center tabular-nums">
                        {isNe ? toDevanagariDigits(serialNo + 2) : serialNo + 2}
                      </td>
                      <td className="px-3 py-1.5">
                        <div className="font-semibold text-[#111815]">
                          {tr("Transportation & Site Delivery", "ढुवानी र साइट डेलिभरी")}
                        </div>
                        <div className="text-[11px] text-[#4a5a51]">
                          {summary.transportDescription}
                        </div>
                      </td>
                      <td className="px-2 py-1.5 text-center">{translateUnit("trip", lang)}</td>
                      <td className="px-2.5 py-1.5 text-right tabular-nums">{isNe ? "१" : "1"}</td>
                      <td className="px-2.5 py-1.5 text-right tabular-nums">
                        {formatNPRLocalized(summary.transportCostNPR, lang, { decimals: 2, prefix: "" })}
                      </td>
                      <td className="px-3 py-1.5 text-right font-bold tabular-nums">
                        {formatNPRLocalized(summary.transportCostNPR, lang, { decimals: 2, prefix: "" })}
                      </td>
                    </tr>
                  )}
                  {summary.insuranceCostNPR > 0 && (
                    <tr>
                      <td className="px-2 py-1.5 text-center tabular-nums">
                        {isNe
                          ? toDevanagariDigits(serialNo + (summary.transportCostNPR > 0 ? 3 : 2))
                          : serialNo + (summary.transportCostNPR > 0 ? 3 : 2)}
                      </td>
                      <td className="px-3 py-1.5">
                        <div className="font-semibold text-[#111815]">
                          {tr("Transit & Erection Insurance", "ढुवानी तथा जडान बीमा")}
                        </div>
                        <div className="text-[11px] text-[#4a5a51]">
                          {summary.insuranceDescription}
                        </div>
                      </td>
                      <td className="px-2 py-1.5 text-center">{translateUnit("lot", lang)}</td>
                      <td className="px-2.5 py-1.5 text-right tabular-nums">{isNe ? "१" : "1"}</td>
                      <td className="px-2.5 py-1.5 text-right tabular-nums">
                        {formatNPRLocalized(summary.insuranceCostNPR, lang, { decimals: 2, prefix: "" })}
                      </td>
                      <td className="px-3 py-1.5 text-right font-bold tabular-nums">
                        {formatNPRLocalized(summary.insuranceCostNPR, lang, { decimals: 2, prefix: "" })}
                      </td>
                    </tr>
                  )}

                  {/* Attached Bottom Ledger Summary Block */}
                  <tr>
                    <td
                      colSpan={4}
                      rowSpan={summary.discountAmountNPR > 0 ? 5 : 4}
                      className="p-3 align-top bg-[#fcfbf6]"
                    >
                      <div className="text-xs space-y-2">
                        <div>
                          <span className="font-bold uppercase text-[#111815]">
                            {tr("In Words: ", "अक्षरेपी: ")}
                          </span>
                          <span className="border-b border-dotted border-[#4a5a51] font-semibold italic text-[#111815]">
                            {isNe ? amountInNepaliWordsDevanagari(summary.grandTotalNPR) : summary.amountInWords}
                          </span>
                        </div>
                        <div className="pt-1 text-[11.5px] text-[#2c3a32]">
                          <strong>{tr("Unit Rate:", "प्रति एकाइ दर:")}</strong>{" "}
                          {formatNPRLocalized(summary.costPerSqmNPR, lang)}/{tr("sq.m", "व.मि.")}
                          &nbsp;({formatNPRLocalized(summary.costPerSqftNPR, lang)}/{tr("sq.ft", "व.फि.")}) &nbsp;·&nbsp;{" "}
                          {sqmToRopaniAanaLocalized(order.areaSqm, lang)} /{" "}
                          {sqmToKatthaLocalized(order.areaSqm, lang)}
                        </div>
                        <div className="pt-1 text-[11px] text-[#4a5a51] space-y-0.5">
                          <p>{tr("1. Payment: 50% advance, 40% on material delivery, 10% on completion.", "१. भुक्तानी: ५०% पेश्की, ४०% सामान पुग्दा, १०% काम सकिएपछि।")}</p>
                          <p>{tr("2. Goods once fabricated to custom size are non-returnable.", "२. अर्डरअनुसार कटिङ/निर्माण गरिएको सामान फिर्ता हुँदैन।")}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-2.5 py-1.5 text-right font-bold">{tr("Sub-Total", "जम्मा")}</td>
                    <td className="px-3 py-1.5 text-right font-bold tabular-nums">
                      {formatNPRLocalized(summary.subTotalNPR, lang, { decimals: 2, prefix: "" })}
                    </td>
                  </tr>
                  {summary.discountAmountNPR > 0 && (
                    <tr>
                      <td className="px-2.5 py-1.5 text-right font-semibold text-[#7a5415]">
                        {tr("Discount", "छुट")}
                      </td>
                      <td className="px-3 py-1.5 text-right font-semibold tabular-nums text-[#7a5415]">
                        -{formatNPRLocalized(summary.discountAmountNPR, lang, { decimals: 2, prefix: "" })}
                      </td>
                    </tr>
                  )}
                  <tr>
                    <td className="px-2.5 py-1.5 text-right font-semibold">
                      {tr("Taxable Amount", "करयोग्य रकम")}
                    </td>
                    <td className="px-3 py-1.5 text-right font-semibold tabular-nums">
                      {formatNPRLocalized(summary.taxableAmountNPR, lang, { decimals: 2, prefix: "" })}
                    </td>
                  </tr>
                  <tr>
                    <td className="px-2.5 py-1.5 text-right font-semibold">
                      {isNe
                        ? `भ्याट (${summary.vatEnabled ? `${toDevanagariDigits(summary.vatRatePercent)}%` : "०%"})`
                        : `VAT (${summary.vatEnabled ? `${summary.vatRatePercent}%` : "0%"})`}
                    </td>
                    <td className="px-3 py-1.5 text-right font-semibold tabular-nums">
                      {formatNPRLocalized(summary.vatAmountNPR, lang, { decimals: 2, prefix: "" })}
                    </td>
                  </tr>
                  <tr className="bg-[#eae7da] text-sm font-black text-[#111815]">
                    <td className="px-2.5 py-2.5 text-right">{tr("GRAND TOTAL (NPR)", "कुल जम्मा (रू.)")}</td>
                    <td className="px-3 py-2.5 text-right tabular-nums underline decoration-double">
                      {formatNPRLocalized(summary.grandTotalNPR, lang, { decimals: 2, prefix: "" })}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            {/* Official Ruled Remarks / कैफियत Block */}
            <div className="mt-5 border border-[#2b3830] bg-[#fcfbf6] px-3.5 py-2.5 text-xs text-[#18221d] print-avoid-break">
              <p className="font-extrabold uppercase tracking-[0.08em] text-[#111815]">
                {tr("Remarks / कैफियत:", "कैफियत / शर्तहरू:")}
              </p>
              {(remarksDraft || order.notes || "").trim() ? (
                <p className="mt-1 whitespace-pre-line leading-5 text-[#1f2e26]">
                  {(remarksDraft || order.notes || "").trim()}
                </p>
              ) : (
                <div className="mt-2 space-y-3 pb-1">
                  <div className="border-b border-dotted border-[#4a5a51]" />
                  <div className="border-b border-dotted border-[#4a5a51]" />
                </div>
              )}
            </div>

            {/* Traditional Paper Bill Stamp & Signature Footer */}
            <div className="mt-9 grid grid-cols-3 items-end gap-4 pt-4 text-xs text-[#18221d] print-avoid-break">
              <div>
                <div className="w-44 border-b border-dotted border-[#1b2821]" />
                <p className="mt-1.5 font-bold">{tr("Customer's Signature", "ग्राहकको दस्तखत")}</p>
              </div>

              <div className="flex justify-center">
                <div className="flex h-16 w-16 items-center justify-center rounded-full border border-dashed border-[#8a948a] text-center text-[9px] font-semibold uppercase leading-tight text-[#718073]">
                  {isNe ? (
                    <>
                      आधिकारिक
                      <br />
                      छाप
                    </>
                  ) : (
                    <>
                      Official
                      <br />
                      Stamp
                    </>
                  )}
                </div>
              </div>

              <div className="flex flex-col items-end text-right">
                <div className="w-48 border-b border-dotted border-[#1b2821]" />
                <p className="mt-1.5 font-bold">{tr("For:", "तर्फ़बाट:")} {translateCompanyName(settings.companyName, lang)}</p>
                <p className="text-[11px] text-[#4a5a51]">{tr("Authorized Signatory", "अधिकृत दस्तखत")}</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ================================================================= */}
      {/* TAB 2: ENGINEER-READY BLUEPRINTS, DXF EXPORT & STRUCTURAL CALCS   */}
      {/* ================================================================= */}
      {activeTab === "blueprint" && (
        <div className="space-y-6 print-container">
          <div className="no-print grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-6">
            {[
              { label: "Footprint", val: `${order.lengthM}m × ${order.widthM}m` },
              { label: "Area", val: `${order.areaSqm} m²` },
              {
                label: "Bay Spacing",
                val: `${geometry.effectiveBaySpacingM}m (${geometry.numBaysLength} bays)`,
              },
              {
                label: "Columns",
                val: `${geometry.totalColumns} (${geometry.numPillarLinesLength}×${geometry.numPillarLinesWidth})`,
              },
              {
                label: geometry.roofShape === "V" ? "Rafter Span" : "Arch Length",
                val: `${geometry.roofSpanSurfaceLengthM}m`,
              },
              {
                label: "Footing Depth",
                val: `${geometry.foundationDepthM}m`,
              },
            ].map((m) => (
              <div
                key={m.label}
                className="rounded-2xl border border-[#e0e7dc] bg-[#f1f5ed] p-4"
              >
                <div className="text-xs font-bold uppercase tracking-[0.12em] text-[#5c785e]">
                  {m.label}
                </div>
                <div className="mt-1 text-base font-extrabold text-[#153d2b]">
                  {m.val}
                </div>
              </div>
            ))}
          </div>

          <div ref={blueprintContainerRef}>
            <GreenhouseBlueprint
              geometry={geometry}
              pipeMaterialType={order.pipeMaterialType}
              sidewallVentHeightM={order.sidewallVentHeightM}
              apronHeightM={order.apronHeightM}
              includeDrip={order.includeDrip}
              dripLinesPerBed={order.dripLinesPerBed}
              bedSpacingM={order.bedSpacingM}
              mode="full"
              blueprintMeta={blueprintMeta}
              members={blueprintMembers}
              hasJali={Boolean(order.meshName)}
              polymerName={order.polymerName}
              meshName={order.meshName}
              sheetLabel="Sheet 1 of 2"
              onPrintBlueprints={() => window.print()}
              onDownloadBundle={handleDownloadEngineeringBundle}
            />
          </div>

          <div className="print-page-break">
            <StructuralCalcSheet
              input={{
                lengthM: order.lengthM,
                widthM: order.widthM,
                gutterHeightM: order.gutterHeightM,
                ridgeHeightM: order.ridgeHeightM,
                roofShape: order.roofShape,
                effectiveBaySpacingM: geometry.effectiveBaySpacingM,
                numSpansWidth: geometry.numSpansWidth,
                spanWidthM: geometry.spanWidthM,
                roofSpanSurfaceLengthM: geometry.roofSpanSurfaceLengthM,
                purlinLinesPerSpan: Math.round(
                  (geometry.numSpansWidth + (geometry.numSpansWidth + 1) + geometry.numSpansWidth * 2) /
                    Math.max(1, geometry.numSpansWidth)
                ),
                foundationDepthM: geometry.foundationDepthM,
                totalSteelWeightKg: summary.installedSteelWeightKg ?? summary.totalSteelWeightKg,
                columnPipe: {
                  name: blueprintMembers[0].spec,
                  odMm: blueprintMembers[0].odMm ?? 60.3,
                  thicknessMm: blueprintMembers[0].thicknessMm ?? 2.0,
                },
                trussPipe: {
                  name: blueprintMembers[1].spec,
                  odMm: blueprintMembers[1].odMm ?? 48.3,
                  thicknessMm: blueprintMembers[1].thicknessMm ?? 2.0,
                },
                purlinPipe: {
                  name: blueprintMembers[3].spec,
                  odMm: blueprintMembers[3].odMm ?? 33.7,
                  thicknessMm: blueprintMembers[3].thicknessMm ?? 2.0,
                },
                pipeMaterialType: order.pipeMaterialType,
                district: order.clientDistrict,
                siteLocality: order.clientAddress,
                fieldType: order.fieldType,
                hasSidewallCladding: Boolean(order.meshName),
              }}
              docNumber={order.quoteNumber}
              projectName={blueprintMeta.projectName}
              clientName={order.clientName}
              companyName={settings.companyName}
              sheetLabel="Sheet 2 of 2"
              siteLocality={order.clientAddress}
              storageKey={`order:${order.id}`}
              onOverridesChange={handleOverridesChange}
            />
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* TAB 3: PROMPTS & CONCEPT VISUALS STUDIO */}
      {/* ================================================================= */}
      {activeTab === "ai-visuals" && (
        <div className="no-print grid grid-cols-1 gap-7 lg:grid-cols-12 items-start">
          <div className="lg:col-span-5 rounded-[1.75rem] border border-[#e0e7dc] bg-white/90 p-6 shadow-sm space-y-5">
            <div className="border-b border-[#e5ebe0] pb-4">
              <span className="text-xs font-extrabold uppercase tracking-[0.16em] text-[#6c8b6c]">
                Image Prompt Builder
              </span>
              <h2 className="mt-1 text-xl font-extrabold text-[#153d2b]">
                Copy Prompt or Generate Visual
              </h2>
              <p className="mt-1 text-sm text-[#617263]">
                Tailored to this client&apos;s exact greenhouse specs in {order.clientDistrict}.
              </p>
            </div>

            <div>
              <label className="block text-sm font-bold text-[#3f5547] mb-2">
                Camera View
              </label>
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    { id: "exterior-cutaway", label: "Exterior" },
                    { id: "interior-drip", label: "Interior" },
                    { id: "aerial-site", label: "Aerial" },
                  ] as const
                ).map((v) => (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() => setViewType(v.id)}
                    className={`rounded-full border px-3 py-2 text-sm font-bold transition ${
                      viewType === v.id
                        ? "border-[#153d2b] bg-[#153d2b] text-white"
                        : "border-[#dce4d8] bg-[#fcfbf7] text-[#506557] hover:bg-[#f1f5ed]"
                    }`}
                  >
                    {v.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <label className="text-sm font-bold text-[#3f5547]">
                  Ready-to-Use Prompt
                </label>
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard.writeText(liveAiPrompt);
                    setCopiedPrompt(true);
                    setTimeout(() => setCopiedPrompt(false), 2000);
                  }}
                  className="inline-flex items-center gap-1 text-sm font-bold text-[#287a50] hover:underline"
                >
                  {copiedPrompt ? (
                    <>
                      <Check className="h-4 w-4" /> Copied
                    </>
                  ) : (
                    <>
                      <Copy className="h-4 w-4" /> Copy Prompt
                    </>
                  )}
                </button>
              </div>
              <div className="rounded-2xl border border-[#dce4d8] bg-[#f8f7f1] p-4 text-sm leading-6 text-[#37473e]">
                {liveAiPrompt}
              </div>
            </div>

            <button
              type="button"
              disabled={generatingVisual}
              onClick={handleGenerateVisual}
              className="flex w-full items-center justify-center gap-2 rounded-full bg-[#153d2b] px-5 py-3.5 text-sm font-bold text-white shadow-md shadow-[#153d2b]/10 transition hover:bg-[#287a50] disabled:opacity-60"
            >
              <Sparkles className="h-4 w-4" />
              {generatingVisual ? "Generating..." : "Generate Concept Visual"}
            </button>

            <div className="flex items-start gap-2.5 rounded-2xl bg-[#f1f5ed] p-4 text-xs leading-5 text-[#506557] border border-[#dce4d8]">
              <Info className="h-4 w-4 shrink-0 text-[#398052] mt-0.5" />
              <div>
                Copy the prompt above into your preferred image tool, or click{" "}
                <strong>Generate Concept Visual</strong> to attach an instant
                architectural preview to this quotation.
              </div>
            </div>
          </div>

          <div className="lg:col-span-7 space-y-5">
            {visuals.length === 0 ? (
              <div className="flex flex-col items-center justify-center rounded-[1.75rem] border border-dashed border-[#c4d2c0] bg-white/80 px-6 py-20 text-center">
                <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#eaf1e6] text-[#398052]">
                  <ImageIcon className="h-6 w-6" />
                </span>
                <h3 className="mt-5 text-lg font-extrabold text-[#153d2b]">
                  No visuals attached yet
                </h3>
                <p className="mt-2 max-w-md text-sm leading-6 text-[#617263]">
                  Copy the prompt on the left or generate a concept visual to attach to this quotation.
                </p>
              </div>
            ) : (
              visuals.map((vis) => {
                const isPinned =
                  order.selectedVisualId === vis.id ||
                  (!order.selectedVisualId && vis.isSelected);
                return (
                  <div
                    key={vis.id}
                    className={`overflow-hidden rounded-[1.75rem] border bg-white shadow-sm transition ${
                      isPinned
                        ? "border-[#153d2b] ring-2 ring-[#153d2b]/15"
                        : "border-[#e0e7dc]"
                    }`}
                  >
                    <img
                      src={vis.imageUrl}
                      alt="Generated greenhouse visualization"
                      className="w-full max-h-[420px] object-cover bg-[#f1f5ed]"
                    />
                    <div className="flex flex-wrap items-center justify-between gap-3 p-5">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="rounded-full bg-[#f1f5ed] px-3 py-0.5 text-xs font-bold text-[#244b32]">
                            {vis.viewType}
                          </span>
                          {isPinned && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-[#153d2b] px-3 py-0.5 text-xs font-bold text-[#d7edc9]">
                              <Pin className="h-3 w-3" /> Selected
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-[#617263] line-clamp-2 max-w-xl">
                          {vis.prompt}
                        </p>
                      </div>

                      <div className="flex items-center gap-2">
                        {!isPinned && (
                          <button
                            type="button"
                            disabled={savingPatch}
                            onClick={() =>
                              applyQuickPatch(
                                { selectedVisualId: vis.id },
                                "Visual selected for quotation."
                              )
                            }
                            className="inline-flex items-center gap-1.5 rounded-full bg-[#153d2b] px-4 py-2 text-xs font-bold text-white hover:bg-[#287a50]"
                          >
                            <Pin className="h-3.5 w-3.5" />
                            Select
                          </button>
                        )}
                        <a
                          href={vis.imageUrl}
                          download={`${order.quoteNumber}-${vis.viewType}.${vis.imageUrl.startsWith("data:image/svg") ? "svg" : "png"}`}
                          className="inline-flex items-center gap-1.5 rounded-full border border-[#cbd9c9] px-4 py-2 text-xs font-bold text-[#244b32] hover:bg-[#f1f5ed]"
                        >
                          <Download className="h-3.5 w-3.5" />
                          Save
                        </a>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
