"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  Compass,
  Copy,
  Download,
  Droplets,
  Edit3,
  FileSpreadsheet,
  FileText,
  Image as ImageIcon,
  Info,
  Pin,
  Printer,
  RotateCcw,
  Save,
  Sparkles,
  Sprout,
  Wrench,
} from "lucide-react";
import { buildGreenhouseVisualPrompt, type VisualViewType } from "@/lib/ai-visuals";
import { buildOrderBoqCsv } from "@/lib/csv-export";
import { formatNPR, sqmToKatthaString, sqmToRopaniAanaString } from "@/lib/nepal-format";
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
}

type OutputTab = "bill" | "blueprint" | "ai-visuals";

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
}: OrderDetailViewProps) {
  const [order, setOrder] = useState(initialOrder);
  const [activeTab, setActiveTab] = useState<OutputTab>("bill");
  const [structureBoq, setStructureBoq] = useState(initialStructureBoq);
  const [coveringBoq, setCoveringBoq] = useState(initialCoveringBoq);
  const [dripBoq, setDripBoq] = useState(initialDripBoq);
  const [summary, setSummary] = useState(initialSummary);
  const [overrides, setOverrides] = useState<OverridesMap>(initialOverrides);
  const [visuals, setVisuals] = useState<OrderVisualDTO[]>(initialVisuals);

  // Override editing mode
  const [editOverridesMode, setEditOverridesMode] = useState(false);
  const [draftOverrides, setDraftOverrides] = useState<OverridesMap>(initialOverrides);
  const [savingPatch, setSavingPatch] = useState(false);

  // AI Visual Generator state
  const [viewType, setViewType] = useState<VisualViewType>("exterior-cutaway");
  const [generatingVisual, setGeneratingVisual] = useState(false);
  const [copiedPrompt, setCopiedPrompt] = useState(false);
  const [embedVisualInPrint, setEmbedVisualInPrint] = useState(true);
  const [toast, setToast] = useState<string | null>(null);

  const notify = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3500);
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
      }));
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
      "Manual line-item overrides saved and totals recalculated."
    );
    setEditOverridesMode(false);
  };

  const handleResetOverrides = async () => {
    await applyQuickPatch(
      { overrides: {} },
      "All manual overrides reset back to auto-calculated formula values."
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
    });

    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${order.quoteNumber}-${order.clientName.replace(/[^a-zA-Z0-9]/g, "_")}-BOQ.csv`;
    a.click();
    URL.revokeObjectURL(url);
    notify("Exported full BOQ & Detailed Estimate to Excel-ready CSV.");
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
        }),
      });
      if (!res.ok) throw new Error("Visual generation failed");
      const json = await res.json();
      const newVis: OrderVisualDTO = json.visual;
      setVisuals((prev) => [newVis, ...prev]);
      if (newVis.isSelected) {
        setOrder((prev) => ({ ...prev, selectedVisualId: newVis.id }));
      }
      notify(
        json.usedFallback
          ? "Generated Parametric Architectural Concept Visual (configure GEMINI_API_KEY or OPENAI_API_KEY for photorealistic AI)."
          : `Generated photorealistic AI visual via ${newVis.provider}!`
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

  return (
    <div className="space-y-6">
      {/* =================================================================== */}
      {/* TOP ACTION BAR (Hidden in Print/PDF) */}
      {/* =================================================================== */}
      <div className="no-print flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm lg:flex-row lg:items-center">
        <div className="flex flex-wrap items-center gap-3">
          <Link
            href="/workspace"
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Orders
          </Link>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-mono text-sm font-extrabold text-emerald-800">
                {order.quoteNumber}
              </span>
              {order.status === "Approved" ? (
                <span className="rounded-lg bg-amber-50 px-2.5 py-1 text-xs font-bold text-amber-900 ring-1 ring-amber-200" title="Legacy status only; engineering review is not recorded">
                  Legacy Approved · review not recorded
                </span>
              ) : (
                <select
                  value={order.status}
                  disabled={savingPatch}
                  onChange={(e) =>
                    applyQuickPatch(
                      { status: e.target.value },
                      `Order status updated to ${e.target.value}.`
                    )
                  }
                  className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-bold text-slate-800"
                >
                  <option value="Draft">Draft</option>
                  <option value="Quoted">Quoted</option>
                </select>
              )}
              <label className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-900 ring-1 ring-emerald-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={order.vatEnabled}
                  disabled={savingPatch}
                  onChange={(e) =>
                    applyQuickPatch(
                      { vatEnabled: e.target.checked },
                      e.target.checked
                        ? `VAT enabled at saved ${order.vatRatePercent}% rate.`
                        : "VAT disabled (Exempt mode)."
                    )
                  }
                  className="h-3.5 w-3.5 rounded text-emerald-700"
                />
                {order.vatRatePercent}% VAT
              </label>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              {order.clientName} • {order.clientDistrict} • {order.lengthM}m ×{" "}
              {order.widthM}m ({order.areaSqm} sq.m)
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href={`/orders/${order.id}/edit`}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <Wrench className="h-3.5 w-3.5" />
            Edit Specs
          </Link>
          <Link
            href={`/orders/${order.id}/report`}
            className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-900 hover:bg-emerald-100"
          >
            <FileText className="h-3.5 w-3.5" />
            Engineering Report
          </Link>

          <button
            type="button"
            onClick={() => {
              setActiveTab("bill");
              setDraftOverrides(overrides);
              setEditOverridesMode((m) => !m);
            }}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold transition ${
              editOverridesMode
                ? "bg-amber-500 text-white shadow-sm"
                : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
            }`}
          >
            <Edit3 className="h-3.5 w-3.5" />
            {editOverridesMode ? "Editing Line Rates..." : "Override Qty / Rates"}
          </button>

          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-800 hover:bg-emerald-100"
          >
            <FileSpreadsheet className="h-3.5 w-3.5" />
            Export Excel/CSV
          </button>

          <button
            type="button"
            onClick={handlePrintPdf}
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-800 px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-emerald-900"
          >
            <Printer className="h-3.5 w-3.5" />
            Print / Download PDF
          </button>
        </div>
      </div>

      {/* Toast Notification */}
      {toast && (
        <div className="no-print flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-semibold text-emerald-900">
          <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
          <span>{toast}</span>
        </div>
      )}

      {/* Output Mode Tabs (Hidden when printing) */}
      <div className="no-print flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-xl bg-slate-200/75 p-1">
          {(
            [
              { id: "bill", label: "Official Bill & BOQ", icon: FileText },
              {
                id: "blueprint",
                label: "Structural Blueprints (SVG)",
                icon: Compass,
              },
              {
                id: "ai-visuals",
                label: `AI Greenhouse Visuals (${visuals.length})`,
                icon: Sparkles,
              },
            ] as const
          ).map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setActiveTab(t.id)}
                className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-bold transition ${
                  activeTab === t.id
                    ? "bg-white text-emerald-900 shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {t.label}
              </button>
            );
          })}
        </div>

        {selectedVisual && activeTab === "bill" && (
          <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={embedVisualInPrint}
              onChange={(e) => setEmbedVisualInPrint(e.target.checked)}
              className="h-4 w-4 rounded text-emerald-700"
            />
            Embed pinned AI Visual on Quotation / PDF Header
          </label>
        )}
      </div>

      {/* Override Mode Save Banner */}
      {editOverridesMode && activeTab === "bill" && (
        <div className="no-print flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3">
          <div className="text-xs text-amber-900">
            <strong>Manual Line-Item Override Mode:</strong> Adjust any BOQ Quantity or Unit Rate below. Overridden lines are flagged with an{" "}
            <span className="rounded bg-amber-200 px-1.5 py-0.5 font-bold">Edited</span>{" "}
            badge before printing.
          </div>
          <div className="flex items-center gap-2">
            {summary.overriddenCount > 0 && (
              <button
                type="button"
                disabled={savingPatch}
                onClick={handleResetOverrides}
                className="inline-flex items-center gap-1 rounded-lg border border-amber-400 bg-white px-3 py-1.5 text-xs font-semibold text-amber-900 hover:bg-amber-100"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset All Auto
              </button>
            )}
            <button
              type="button"
              onClick={() => setEditOverridesMode(false)}
              className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={savingPatch}
              onClick={handleSaveOverrides}
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-emerald-800"
            >
              <Save className="h-3.5 w-3.5" />
              {savingPatch ? "Recalculating..." : "Save Overrides"}
            </button>
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* TAB 1: OFFICIAL A4 BILL / DETAILED ESTIMATE (Always visible in Print) */}
      {/* =================================================================== */}
      <div
        className={`${
          activeTab === "bill" ? "block" : "hidden print:block"
        } mx-auto max-w-[960px] rounded-2xl border border-slate-200 bg-white p-6 shadow-md sm:p-10 print-container`}
      >
        {/* Company Letterhead */}
        <div className="flex flex-col justify-between gap-4 border-b-2 border-emerald-800 pb-5 sm:flex-row sm:items-start">
          <div className="flex items-start gap-3.5">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-emerald-900 text-emerald-300">
              <Sprout className="h-7 w-7" />
            </div>
            <div>
              <h1 className="text-lg font-extrabold tracking-tight text-slate-950 sm:text-xl">
                {settings.companyName}
              </h1>
              <p className="text-xs font-medium text-emerald-800">
                {settings.companyTagline}
              </p>
              <p className="mt-1 text-xs text-slate-600">{settings.companyAddress}</p>
              <p className="text-xs text-slate-600">
                Tel: {settings.companyPhone} • Email: {settings.companyEmail}
              </p>
              <p className="mt-0.5 font-mono text-xs font-bold text-slate-800">
                PAN / VAT No.: {settings.companyPanVat}
              </p>
            </div>
          </div>

          <div className="sm:text-right shrink-0">
            <div className="inline-block rounded-lg bg-emerald-900 px-3 py-1 text-xs font-extrabold uppercase tracking-wider text-white">
              DETAILED ESTIMATE &amp; QUOTATION
            </div>
            <div className="mt-2 space-y-0.5 text-xs text-slate-700">
              <p>
                Quote No.:{" "}
                <strong className="font-mono text-slate-950">
                  {order.quoteNumber}
                </strong>
              </p>
              <p>
                Date:{" "}
                <strong>
                  {new Date(order.orderDate).toLocaleDateString("en-NP", {
                    year: "numeric",
                    month: "short",
                    day: "numeric",
                  })}
                </strong>
              </p>
              <p>
                Valid Until: <strong>{validUntilDate}</strong> ({order.validityDays} days)
              </p>
              <p>
                Status: <strong className="text-emerald-800">{order.status}</strong>
              </p>
            </div>
          </div>
        </div>

        {/* Optional Pinned AI Visual Cover Header */}
        {selectedVisual && embedVisualInPrint && (
          <div className="mt-5 overflow-hidden rounded-xl border border-slate-200 bg-slate-50 print-avoid-break">
            <img
              src={selectedVisual.imageUrl}
              alt={`Greenhouse architectural visual for ${order.clientName}`}
              className="max-h-64 w-full object-cover"
            />
            <div className="flex items-center justify-between bg-slate-900 px-4 py-1.5 text-[11px] text-slate-200">
              <span>
                Proposed Greenhouse Architectural Concept ({order.lengthM}m ×{" "}
                {order.widthM}m • {order.roofShape === "V" ? "V-Shape Gable" : "Curved Arch"} •{" "}
                {order.pipeMaterialType})
              </span>
              <span className="font-mono text-emerald-300">
                {selectedVisual.provider === "architectural-fallback"
                  ? "Parametric 3D Render"
                  : `AI Render (${selectedVisual.provider})`}
              </span>
            </div>
          </div>
        )}

        {/* Client & Greenhouse Specification Summary Grid */}
        <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 print-avoid-break">
          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 text-xs space-y-1">
            <h2 className="text-[11px] font-bold uppercase tracking-wider text-emerald-900 mb-2">
              Prepared For (Client Info)
            </h2>
            <p className="text-sm font-bold text-slate-950">{order.clientName}</p>
            <p className="text-slate-700">
              Site: {order.clientAddress}, {order.clientDistrict}, Nepal
            </p>
            <p className="text-slate-700">Contact: {order.clientPhone}</p>
            <p className="font-mono text-slate-800">
              Client PAN No.:{" "}
              <strong>{order.clientPanNo ? order.clientPanNo : "Individual / N/A"}</strong>
            </p>
            <p className="text-slate-700">
              Site / Field Context: <strong>{order.fieldType}</strong>
            </p>
          </div>

          <div className="rounded-xl border border-emerald-200 bg-emerald-50/40 p-4 text-xs space-y-1">
            <h2 className="text-[11px] font-bold uppercase tracking-wider text-emerald-900 mb-2">
              Greenhouse Technical Specification
            </h2>
            <div className="grid grid-cols-2 gap-x-3 gap-y-1">
              <p>
                Dimensions:{" "}
                <strong>
                  {order.lengthM}m × {order.widthM}m
                </strong>
              </p>
              <p>
                Total Area:{" "}
                <strong>
                  {order.areaSqm} m² ({geometry.areaSqft.toFixed(0)} ft²)
                </strong>
              </p>
              <p>
                Roof Shape:{" "}
                <strong>
                  {order.roofShape === "V" ? "V-Shape Gable" : "Curved Arch"}
                </strong>
              </p>
              <p>
                Heights:{" "}
                <strong>
                  Gutter {order.gutterHeightM}m / Ridge {order.ridgeHeightM}m
                </strong>
              </p>
              <p>
                Steel Type: <strong>{order.pipeMaterialType}</strong>
              </p>
              <p>
                Pillar Rule:{" "}
                <strong>
                  {geometry.effectiveBaySpacingM}m (≤ 3m) • {geometry.totalColumns} cols
                </strong>
              </p>
              <p className="col-span-2">
                Roof Film: <strong>{order.polymerName}</strong>
              </p>
              <p className="col-span-2">
                Sidewall Mesh: <strong>{order.meshName}</strong> • Drip:{" "}
                <strong>
                  {order.includeDrip
                    ? `Yes (${geometry.numDripBeds} beds × ${order.dripLinesPerBed} lines)`
                    : "Not Included"}
                </strong>
              </p>
            </div>
          </div>
        </div>

        {/* =============================================================== */}
        {/* SECTION 1: STRUCTURE BOQ TABLE */}
        {/* =============================================================== */}
        <div className="mt-6">
          <div className="mb-2 flex items-center justify-between">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-emerald-950">
              Section 1: Structure BOQ ({order.pipeMaterialType} • {geometry.numBaysLength}{" "}
              Bays × {geometry.numSpansWidth} Span{geometry.numSpansWidth > 1 ? "s" : ""})
            </h3>
            <span className="text-[11px] font-semibold text-slate-500">
              Est. Total Steel: {summary.totalSteelWeightKg} kg ({summary.totalStandardPipesPcs}{" "}
              × 6m pipes)
            </span>
          </div>

          <div className="overflow-x-auto rounded-xl border border-slate-200">
            <table className="w-full text-left text-xs">
              <thead className="bg-emerald-950 text-white text-[11px]">
                <tr>
                  <th className="px-2.5 py-2 w-8">#</th>
                  <th className="px-2.5 py-2">Structural Component</th>
                  <th className="px-2.5 py-2">Pipe Spec (MS/GI)</th>
                  <th className="px-2.5 py-2 text-right">Qty (m)</th>
                  <th className="px-2.5 py-2 text-right">6m Pipes</th>
                  <th className="px-2.5 py-2 text-right">Wt (kg)</th>
                  <th className="px-2.5 py-2 text-right">Rate (NPR)</th>
                  <th className="px-2.5 py-2 text-right">Amount (NPR)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {structureBoq.map((row, idx) => {
                  const qtyInUnit =
                    row.unit === "pcs"
                      ? row.pieces6m
                      : row.unit === "meter"
                        ? row.qtyMeters
                        : row.estimatedWeightKg;
                  return (
                    <tr
                      key={row.id}
                      className={row.isOverridden ? "bg-amber-50/60" : "bg-white"}
                    >
                      <td className="px-2.5 py-2 text-slate-500">{idx + 1}</td>
                      <td className="px-2.5 py-2">
                        <div className="font-semibold text-slate-900 flex items-center gap-1.5">
                          <span>{row.item}</span>
                          {row.isOverridden && (
                            <span className="rounded bg-amber-200 px-1.5 py-0.5 text-[10px] font-bold text-amber-900">
                              Edited
                            </span>
                          )}
                        </div>
                        <div className="text-[10px] text-slate-500">{row.formulaNote}</div>
                      </td>
                      <td className="px-2.5 py-2 text-slate-700">{row.pipeSpec}</td>
                      <td className="px-2.5 py-2 text-right tabular-nums text-slate-700">
                        {row.qtyMeters.toFixed(1)}
                      </td>
                      <td className="px-2.5 py-2 text-right tabular-nums font-semibold text-slate-900">
                        {editOverridesMode && row.unit === "pcs" ? (
                          <input
                            type="number"
                            className="w-16 rounded border border-amber-400 bg-white px-1.5 py-0.5 text-right text-xs"
                            defaultValue={draftOverrides[row.id]?.qty ?? qtyInUnit}
                            onChange={(e) =>
                              handleOverrideField(row.id, "qty", e.target.value)
                            }
                          />
                        ) : (
                          row.pieces6m
                        )}
                      </td>
                      <td className="px-2.5 py-2 text-right tabular-nums text-slate-700">
                        {row.estimatedWeightKg.toFixed(1)}
                      </td>
                      <td className="px-2.5 py-2 text-right tabular-nums text-slate-700 whitespace-nowrap">
                        {editOverridesMode ? (
                          <input
                            type="number"
                            className="w-20 rounded border border-amber-400 bg-white px-1.5 py-0.5 text-right text-xs"
                            defaultValue={draftOverrides[row.id]?.rateNPR ?? row.rateNPR}
                            onChange={(e) =>
                              handleOverrideField(row.id, "rateNPR", e.target.value)
                            }
                          />
                        ) : (
                          `${formatNPR(row.rateNPR, { decimals: 0, prefix: "" })}/${row.unit}`
                        )}
                      </td>
                      <td className="px-2.5 py-2 text-right font-bold tabular-nums text-slate-950 whitespace-nowrap">
                        {formatNPR(row.amountNPR, { decimals: 2, prefix: "" })}
                      </td>
                    </tr>
                  );
                })}
                <tr className="bg-slate-100 font-bold text-slate-900">
                  <td colSpan={4} className="px-2.5 py-2 text-right">
                    Section 1 Subtotal (Structure BOQ)
                  </td>
                  <td className="px-2.5 py-2 text-right tabular-nums">
                    {summary.totalStandardPipesPcs} pcs
                  </td>
                  <td className="px-2.5 py-2 text-right tabular-nums">
                    {summary.totalSteelWeightKg} kg
                  </td>
                  <td />
                  <td className="px-2.5 py-2 text-right tabular-nums text-emerald-900">
                    {formatNPR(summary.structureSubtotalNPR)}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        {/* =============================================================== */}
        {/* SECTION 2: COVERING & ACCESSORIES BOQ TABLE */}
        {/* =============================================================== */}
        <div className="mt-6">
          <h3 className="mb-2 text-xs font-extrabold uppercase tracking-wider text-emerald-950">
            Section 2: Covering Cladding (UV Polymer &amp; Mesh/जाली) &amp; Accessories BOQ
          </h3>
          <div className="overflow-x-auto rounded-xl border border-slate-200">
            <table className="w-full text-left text-xs">
              <thead className="bg-emerald-950 text-white text-[11px]">
                <tr>
                  <th className="px-2.5 py-2 w-8">#</th>
                  <th className="px-2.5 py-2">Item &amp; Specification</th>
                  <th className="px-2.5 py-2 text-center">Unit</th>
                  <th className="px-2.5 py-2 text-right">Qty</th>
                  <th className="px-2.5 py-2 text-right">Rate (NPR)</th>
                  <th className="px-2.5 py-2 text-right">Amount (NPR)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {coveringBoq.map((row, idx) => (
                  <tr
                    key={row.id}
                    className={row.isOverridden ? "bg-amber-50/60" : "bg-white"}
                  >
                    <td className="px-2.5 py-2 text-slate-500">{idx + 1}</td>
                    <td className="px-2.5 py-2">
                      <div className="font-semibold text-slate-900 flex items-center gap-1.5">
                        <span>{row.item}</span>
                        {row.isOverridden && (
                          <span className="rounded bg-amber-200 px-1.5 py-0.5 text-[10px] font-bold text-amber-900">
                            Edited
                          </span>
                        )}
                      </div>
                      <div className="text-[10px] text-slate-500">
                        {row.specification} • {row.formulaNote}
                      </div>
                    </td>
                    <td className="px-2.5 py-2 text-center text-slate-600">{row.unit}</td>
                    <td className="px-2.5 py-2 text-right tabular-nums font-semibold text-slate-900">
                      {editOverridesMode ? (
                        <input
                          type="number"
                          step="any"
                          className="w-20 rounded border border-amber-400 bg-white px-1.5 py-0.5 text-right text-xs"
                          defaultValue={draftOverrides[row.id]?.qty ?? row.qty}
                          onChange={(e) =>
                            handleOverrideField(row.id, "qty", e.target.value)
                          }
                        />
                      ) : (
                        row.qty
                      )}
                    </td>
                    <td className="px-2.5 py-2 text-right tabular-nums text-slate-700">
                      {editOverridesMode ? (
                        <input
                          type="number"
                          step="any"
                          className="w-20 rounded border border-amber-400 bg-white px-1.5 py-0.5 text-right text-xs"
                          defaultValue={draftOverrides[row.id]?.rateNPR ?? row.rateNPR}
                          onChange={(e) =>
                            handleOverrideField(row.id, "rateNPR", e.target.value)
                          }
                        />
                      ) : (
                        formatNPR(row.rateNPR, { decimals: 2, prefix: "" })
                      )}
                    </td>
                    <td className="px-2.5 py-2 text-right font-bold tabular-nums text-slate-950 whitespace-nowrap">
                      {formatNPR(row.amountNPR, { decimals: 2, prefix: "" })}
                    </td>
                  </tr>
                ))}
                <tr className="bg-slate-100 font-bold text-slate-900">
                  <td colSpan={5} className="px-2.5 py-2 text-right">
                    Section 2 Subtotal (Covering &amp; Accessories)
                  </td>
                  <td className="px-2.5 py-2 text-right tabular-nums text-emerald-900">
                    {formatNPR(summary.coveringSubtotalNPR)}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        {/* =============================================================== */}
        {/* SECTION 3: DRIP IRRIGATION BOQ TABLE (When Enabled) */}
        {/* =============================================================== */}
        {dripBoq.length > 0 && (
          <div className="mt-6">
            <div className="mb-2 flex items-center justify-between">
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-emerald-950 flex items-center gap-1.5">
                <Droplets className="h-3.5 w-3.5 text-sky-600" />
                Section 3: Drip Irrigation &amp; Fertigation BOQ
              </h3>
              <span className="text-[11px] font-semibold text-slate-500">
                {geometry.numDripBeds} Beds (@ {order.bedSpacingM}m) ×{" "}
                {order.dripLinesPerBed} lines/bed = {geometry.totalDripLines} laterals
              </span>
            </div>

            <div className="overflow-x-auto rounded-xl border border-slate-200">
              <table className="w-full text-left text-xs">
                <thead className="bg-sky-900 text-white text-[11px]">
                  <tr>
                    <th className="px-2.5 py-2 w-8">#</th>
                    <th className="px-2.5 py-2">Drip Component</th>
                    <th className="px-2.5 py-2 text-center">Unit</th>
                    <th className="px-2.5 py-2 text-right">Qty</th>
                    <th className="px-2.5 py-2 text-right">Rate (NPR)</th>
                    <th className="px-2.5 py-2 text-right">Amount (NPR)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {dripBoq.map((row, idx) => (
                    <tr
                      key={row.id}
                      className={row.isOverridden ? "bg-amber-50/60" : "bg-white"}
                    >
                      <td className="px-2.5 py-2 text-slate-500">{idx + 1}</td>
                      <td className="px-2.5 py-2">
                        <div className="font-semibold text-slate-900 flex items-center gap-1.5">
                          <span>{row.item}</span>
                          {row.isOverridden && (
                            <span className="rounded bg-amber-200 px-1.5 py-0.5 text-[10px] font-bold text-amber-900">
                              Edited
                            </span>
                          )}
                        </div>
                        <div className="text-[10px] text-slate-500">
                          {row.specification} • {row.formulaNote}
                        </div>
                      </td>
                      <td className="px-2.5 py-2 text-center text-slate-600">
                        {row.unit}
                      </td>
                      <td className="px-2.5 py-2 text-right tabular-nums font-semibold text-slate-900">
                        {editOverridesMode ? (
                          <input
                            type="number"
                            step="any"
                            className="w-20 rounded border border-amber-400 bg-white px-1.5 py-0.5 text-right text-xs"
                            defaultValue={draftOverrides[row.id]?.qty ?? row.qty}
                            onChange={(e) =>
                              handleOverrideField(row.id, "qty", e.target.value)
                            }
                          />
                        ) : (
                          row.qty
                        )}
                      </td>
                      <td className="px-2.5 py-2 text-right tabular-nums text-slate-700">
                        {editOverridesMode ? (
                          <input
                            type="number"
                            step="any"
                            className="w-20 rounded border border-amber-400 bg-white px-1.5 py-0.5 text-right text-xs"
                            defaultValue={draftOverrides[row.id]?.rateNPR ?? row.rateNPR}
                            onChange={(e) =>
                              handleOverrideField(row.id, "rateNPR", e.target.value)
                            }
                          />
                        ) : (
                          formatNPR(row.rateNPR, { decimals: 2, prefix: "" })
                        )}
                      </td>
                      <td className="px-2.5 py-2 text-right font-bold tabular-nums text-slate-950 whitespace-nowrap">
                        {formatNPR(row.amountNPR, { decimals: 2, prefix: "" })}
                      </td>
                    </tr>
                  ))}
                  <tr className="bg-slate-100 font-bold text-slate-900">
                    <td colSpan={5} className="px-2.5 py-2 text-right">
                      Section 3 Subtotal (Drip Irrigation)
                    </td>
                    <td className="px-2.5 py-2 text-right tabular-nums text-sky-900">
                      {formatNPR(summary.dripSubtotalNPR)}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* =============================================================== */}
        {/* FINANCIAL SUMMARY & TAX BLOCK */}
        {/* =============================================================== */}
        <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-12 print-avoid-break">
          {/* Left: Amount in Words, Area Breakdown & Notes */}
          <div className="sm:col-span-6 space-y-3">
            <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-4">
              <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-800">
                Grand Total in Words
              </div>
              <p className="mt-1 text-xs font-bold text-slate-900">
                {summary.amountInWords}
              </p>
              <div className="mt-2.5 flex flex-wrap gap-3 border-t border-emerald-200/70 pt-2 text-[11px] text-slate-700">
                <span>
                  Rate / sq.m:{" "}
                  <strong>{formatNPR(summary.costPerSqmNPR, { decimals: 2 })}</strong>
                </span>
                <span>
                  Rate / sq.ft:{" "}
                  <strong>{formatNPR(summary.costPerSqftNPR, { decimals: 2 })}</strong>
                </span>
                <span>
                  Land Equiv:{" "}
                  <strong>
                    {sqmToRopaniAanaString(order.areaSqm)} (
                    {sqmToKatthaString(order.areaSqm)})
                  </strong>
                </span>
              </div>
            </div>

            {order.notes && (
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs text-slate-700">
                <div className="font-bold text-slate-900 mb-1">
                  Project Notes &amp; Conditions
                </div>
                <p className="whitespace-pre-line">{order.notes}</p>
              </div>
            )}

            <div className="text-[10px] text-slate-500 space-y-0.5 leading-relaxed">
              <p>• Structural column spacing complies with ≤ 3.0m engineering rule.</p>
              <p>• Payment terms: 50% advance with PO, 40% on material delivery, 10% after commissioning.</p>
              <p>• Standard warranty applies per UV polymer &amp; galvanized steel specification.</p>
            </div>
          </div>

          {/* Right: Financial Summary Table */}
          <div className="sm:col-span-6">
            <div className="overflow-hidden rounded-xl border border-slate-300">
              <table className="w-full text-xs">
                <tbody className="divide-y divide-slate-200">
                  <tr>
                    <td className="px-3 py-2 text-slate-700">1. Structure BOQ Subtotal</td>
                    <td className="px-3 py-2 text-right font-semibold tabular-nums">
                      {formatNPR(summary.structureSubtotalNPR)}
                    </td>
                  </tr>
                  <tr>
                    <td className="px-3 py-2 text-slate-700">
                      2. Covering &amp; Accessories Subtotal
                    </td>
                    <td className="px-3 py-2 text-right font-semibold tabular-nums">
                      {formatNPR(summary.coveringSubtotalNPR)}
                    </td>
                  </tr>
                  <tr>
                    <td className="px-3 py-2 text-slate-700">
                      3. Drip Irrigation Subtotal
                    </td>
                    <td className="px-3 py-2 text-right font-semibold tabular-nums">
                      {formatNPR(summary.dripSubtotalNPR)}
                    </td>
                  </tr>
                  <tr>
                    <td className="px-3 py-2 text-slate-700">
                      <div>4. Labor / Installation</div>
                      <div className="text-[10px] text-slate-500">
                        {summary.laborDescription}
                      </div>
                    </td>
                    <td className="px-3 py-2 text-right font-semibold tabular-nums whitespace-nowrap">
                      {formatNPR(summary.laborCostNPR)}
                    </td>
                  </tr>
                  <tr>
                    <td className="px-3 py-2 text-slate-700">
                      <div>5a. Transportation</div>
                      <div className="text-[10px] text-slate-500">
                        {summary.transportDescription}
                      </div>
                    </td>
                    <td className="px-3 py-2 text-right font-semibold tabular-nums whitespace-nowrap">
                      {formatNPR(summary.transportCostNPR)}
                    </td>
                  </tr>
                  <tr>
                    <td className="px-3 py-2 text-slate-700">
                      <div>5b. Insurance</div>
                      <div className="text-[10px] text-slate-500">
                        {summary.insuranceDescription}
                      </div>
                    </td>
                    <td className="px-3 py-2 text-right font-semibold tabular-nums whitespace-nowrap">
                      {formatNPR(summary.insuranceCostNPR)}
                    </td>
                  </tr>
                  <tr className="bg-slate-50 font-bold">
                    <td className="px-3 py-2 text-slate-900">Sub-Total</td>
                    <td className="px-3 py-2 text-right tabular-nums">
                      {formatNPR(summary.subTotalNPR)}
                    </td>
                  </tr>
                  {summary.discountAmountNPR > 0 && (
                    <tr className="text-amber-800">
                      <td className="px-3 py-2">{summary.discountDescription}</td>
                      <td className="px-3 py-2 text-right font-semibold tabular-nums">
                        -{formatNPR(summary.discountAmountNPR)}
                      </td>
                    </tr>
                  )}
                  <tr className="bg-slate-50 font-semibold">
                    <td className="px-3 py-2 text-slate-900">Taxable Amount</td>
                    <td className="px-3 py-2 text-right tabular-nums">
                      {formatNPR(summary.taxableAmountNPR)}
                    </td>
                  </tr>
                  <tr>
                    <td className="px-3 py-2 text-slate-700">
                      VAT (
                      {summary.vatEnabled ? `${summary.vatRatePercent}%` : "Exempt / 0%"}
                      )
                    </td>
                    <td className="px-3 py-2 text-right font-semibold tabular-nums">
                      {formatNPR(summary.vatAmountNPR)}
                    </td>
                  </tr>
                  <tr className="bg-emerald-900 text-white text-sm font-extrabold">
                    <td className="px-3.5 py-3">GRAND TOTAL (NPR)</td>
                    <td className="px-3.5 py-3 text-right tabular-nums whitespace-nowrap">
                      {formatNPR(summary.grandTotalNPR)}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Official Signature Block */}
        <div className="mt-10 grid grid-cols-2 gap-8 border-t border-slate-200 pt-8 text-xs print-avoid-break">
          <div>
            <div className="h-10 border-b border-dashed border-slate-400 w-56" />
            <p className="mt-1.5 font-bold text-slate-900">
              Authorized Signatory &amp; Company Stamp
            </p>
            <p className="text-[11px] text-slate-500">{settings.companyName}</p>
          </div>
          <div className="text-right flex flex-col items-end">
            <div className="h-10 border-b border-dashed border-slate-400 w-56" />
            <p className="mt-1.5 font-bold text-slate-900">
              Client Acceptance &amp; Approval
            </p>
            <p className="text-[11px] text-slate-500">{order.clientName}</p>
          </div>
        </div>
      </div>

      {/* =================================================================== */}
      {/* TAB 2: PARAMETRIC STRUCTURAL BLUEPRINTS (INSTANT SVG) */}
      {/* =================================================================== */}
      {activeTab === "blueprint" && (
        <div className="no-print space-y-5">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-6">
            {[
              { label: "Footprint", val: `${order.lengthM}m × ${order.widthM}m` },
              { label: "Covered Area", val: `${order.areaSqm} sq.m` },
              {
                label: "Bay Spacing",
                val: `${geometry.effectiveBaySpacingM}m (${geometry.numBaysLength} bays)`,
              },
              {
                label: "Total Columns",
                val: `${geometry.totalColumns} (${geometry.numPillarLinesLength}×${geometry.numPillarLinesWidth})`,
              },
              {
                label: geometry.roofShape === "V" ? "Roof Rafters" : "Arch Span Arc",
                val: `${geometry.roofSpanSurfaceLengthM}m`,
              },
              {
                label: "Footing Depth",
                val: `${geometry.foundationDepthM}m (${order.fieldType.split(" ")[0]})`,
              },
            ].map((m) => (
              <div
                key={m.label}
                className="rounded-xl border border-slate-200 bg-white p-3.5 shadow-xs"
              >
                <div className="text-[11px] font-semibold text-slate-500">{m.label}</div>
                <div className="mt-1 text-sm font-extrabold text-slate-900">{m.val}</div>
              </div>
            ))}
          </div>

          <GreenhouseBlueprint
            geometry={geometry}
            pipeMaterialType={order.pipeMaterialType}
            sidewallVentHeightM={order.sidewallVentHeightM}
            apronHeightM={order.apronHeightM}
            includeDrip={order.includeDrip}
            dripLinesPerBed={order.dripLinesPerBed}
            bedSpacingM={order.bedSpacingM}
            mode="full"
          />
        </div>
      )}

      {/* =================================================================== */}
      {/* TAB 3: AI VISUALS STUDIO & PROPOSAL GALLERY */}
      {/* =================================================================== */}
      {activeTab === "ai-visuals" && (
        <div className="no-print grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
          {/* Left: Prompt Builder & Controls */}
          <div className="lg:col-span-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-4">
            <div className="flex items-center gap-2.5 border-b border-slate-100 pb-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-100 text-emerald-800">
                <Sparkles className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  AI Greenhouse Visual Generator
                </h2>
                <p className="text-xs text-slate-500">
                  Spec-accurate architectural render driven directly from order inputs
                </p>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-2">
                Camera Angle / View Mode
              </label>
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    { id: "exterior-cutaway", label: "Exterior Cutaway" },
                    { id: "interior-drip", label: "Interior Drip" },
                    { id: "aerial-site", label: "Aerial Drone" },
                  ] as const
                ).map((v) => (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() => setViewType(v.id)}
                    className={`rounded-xl border px-2.5 py-2 text-xs font-semibold transition ${
                      viewType === v.id
                        ? "border-emerald-600 bg-emerald-50 text-emerald-900"
                        : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                    }`}
                  >
                    {v.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="mb-1 flex items-center justify-between">
                <label className="text-xs font-semibold text-slate-700">
                  Auto-Constructed Architectural Prompt
                </label>
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard.writeText(liveAiPrompt);
                    setCopiedPrompt(true);
                    setTimeout(() => setCopiedPrompt(false), 2000);
                  }}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 hover:underline"
                >
                  {copiedPrompt ? (
                    <>
                      <Check className="h-3 w-3" /> Copied
                    </>
                  ) : (
                    <>
                      <Copy className="h-3 w-3" /> Copy Prompt
                    </>
                  )}
                </button>
              </div>
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs leading-relaxed text-slate-700">
                {liveAiPrompt}
              </div>
            </div>

            <button
              type="button"
              disabled={generatingVisual}
              onClick={handleGenerateVisual}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-700 px-4 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-emerald-800 disabled:opacity-60"
            >
              <Sparkles className="h-4 w-4" />
              {generatingVisual
                ? "Generating Greenhouse Visual..."
                : "Generate AI Greenhouse Visual"}
            </button>

            <div className="flex items-start gap-2 rounded-xl bg-sky-50 p-3 text-[11px] text-sky-900 ring-1 ring-sky-200">
              <Info className="h-4 w-4 shrink-0 text-sky-600 mt-0.5" />
              <div>
                <strong>Live AI Provider Support:</strong> Set{" "}
                <code className="rounded bg-white px-1 py-0.5 font-mono">
                  GEMINI_API_KEY
                </code>{" "}
                (Google Imagen 3) or{" "}
                <code className="rounded bg-white px-1 py-0.5 font-mono">
                  OPENAI_API_KEY
                </code>{" "}
                in <code className="font-mono">.env</code> for photorealistic renders. Without a key, a custom 3D isometric parametric architectural render is generated instantly.
              </div>
            </div>
          </div>

          {/* Right: Generated Visual Gallery */}
          <div className="lg:col-span-7 space-y-4">
            {visuals.length === 0 ? (
              <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center">
                <ImageIcon className="h-10 w-10 text-emerald-300 mb-3" />
                <h3 className="text-base font-bold text-slate-900">
                  No visuals generated for this quotation yet
                </h3>
                <p className="mt-1 max-w-md text-xs text-slate-500">
                  Click <strong>&quot;Generate AI Greenhouse Visual&quot;</strong> to produce a custom architectural illustration matched to this client&apos;s exact dimensions, roof shape, steel pipes, and Nepal landscape, then pin it directly onto the PDF quotation!
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {visuals.map((vis) => {
                  const isPinned =
                    order.selectedVisualId === vis.id ||
                    (!order.selectedVisualId && vis.isSelected);
                  return (
                    <div
                      key={vis.id}
                      className={`overflow-hidden rounded-2xl border bg-white shadow-sm transition ${
                        isPinned
                          ? "border-emerald-500 ring-2 ring-emerald-500/20"
                          : "border-slate-200"
                      }`}
                    >
                      <img
                        src={vis.imageUrl}
                        alt="Generated greenhouse visualization"
                        className="w-full max-h-[420px] object-cover bg-slate-100"
                      />
                      <div className="flex flex-wrap items-center justify-between gap-3 p-4">
                        <div className="space-y-0.5">
                          <div className="flex items-center gap-2">
                            <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-bold text-slate-700">
                              {vis.viewType}
                            </span>
                            <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-800">
                              {vis.provider === "architectural-fallback"
                                ? "Parametric Isometric Fallback"
                                : vis.provider}
                            </span>
                            {isPinned && (
                              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-700 px-2.5 py-0.5 text-[11px] font-bold text-white">
                                <Pin className="h-3 w-3" /> Pinned to PDF Bill
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-slate-500 line-clamp-2 max-w-xl">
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
                                  "Visual pinned to Official Quotation / PDF Header."
                                )
                              }
                              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800"
                            >
                              <Pin className="h-3.5 w-3.5" />
                              Pin to PDF Bill
                            </button>
                          )}
                          <a
                            href={vis.imageUrl}
                            download={`${order.quoteNumber}-${vis.viewType}.${vis.imageUrl.startsWith("data:image/svg") ? "svg" : "png"}`}
                            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                          >
                            <Download className="h-3.5 w-3.5" />
                            Download
                          </a>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
