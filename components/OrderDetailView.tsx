"use client";

import React, { useMemo, useState } from "react";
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

  const [editOverridesMode, setEditOverridesMode] = useState(false);
  const [draftOverrides, setDraftOverrides] = useState<OverridesMap>(initialOverrides);
  const [savingPatch, setSavingPatch] = useState(false);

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
      "Manual overrides saved and totals recalculated."
    );
    setEditOverridesMode(false);
  };

  const handleResetOverrides = async () => {
    await applyQuickPatch(
      { overrides: {} },
      "All overrides cleared back to formula defaults."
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
          ? "Generated parametric 3D concept illustration (add GEMINI_API_KEY or OPENAI_API_KEY for photorealistic renders)."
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

  return (
    <div className="space-y-6">
      {/* Calm Floating Toolbar (Hidden in Print) */}
      <div className="no-print flex flex-col justify-between gap-4 rounded-[1.5rem] border border-[#e0e7dc] bg-white/85 px-5 py-4 shadow-sm lg:flex-row lg:items-center">
        <div className="flex flex-wrap items-center gap-3">
          <Link
            href="/workspace"
            className="inline-flex items-center gap-1.5 rounded-full border border-[#dce4d8] bg-[#f6f4ec] px-3.5 py-2 text-xs font-bold text-[#244b32] transition hover:bg-[#e4eddd]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Orders
          </Link>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-sm font-extrabold text-[#153d2b]">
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
                className="rounded-full border border-[#d2dccf] bg-[#f1f5ed] px-3 py-1 text-xs font-bold text-[#153d2b]"
              >
                <option value="Draft">Draft</option>
                <option value="Quoted">Quoted</option>
                <option value="Approved">Approved</option>
              </select>
              <label className="inline-flex items-center gap-1.5 rounded-full border border-[#d2dccf] bg-[#f8f7f1] px-3 py-1 text-xs font-bold text-[#244b32] cursor-pointer">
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
                  className="h-3.5 w-3.5 rounded accent-[#153d2b]"
                />
                13% VAT
              </label>
            </div>
            <p className="mt-0.5 text-xs text-[#68766a]">
              {order.clientName} · {order.clientDistrict} · {order.lengthM}m ×{" "}
              {order.widthM}m ({order.areaSqm} m²)
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href={`/orders/${order.id}/edit`}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#cbd9c9] bg-white px-3.5 py-2 text-xs font-bold text-[#244b32] transition hover:bg-[#f1f5ed]"
          >
            <Wrench className="h-3.5 w-3.5" />
            Edit Specs
          </Link>

          <button
            type="button"
            onClick={() => {
              setActiveTab("bill");
              setDraftOverrides(overrides);
              setEditOverridesMode((m) => !m);
            }}
            className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-bold transition ${
              editOverridesMode
                ? "bg-[#926018] text-white"
                : "border border-[#cbd9c9] bg-white text-[#244b32] hover:bg-[#f1f5ed]"
            }`}
          >
            <Edit3 className="h-3.5 w-3.5" />
            {editOverridesMode ? "Editing Rates" : "Override Rates"}
          </button>

          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#cbd9c9] bg-[#f1f5ed] px-3.5 py-2 text-xs font-bold text-[#153d2b] transition hover:bg-[#e4eddd]"
          >
            <FileSpreadsheet className="h-3.5 w-3.5" />
            CSV
          </button>

          <button
            type="button"
            onClick={handlePrintPdf}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#153d2b] px-5 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-[#287a50]"
          >
            <Printer className="h-3.5 w-3.5" />
            Print / PDF
          </button>
        </div>
      </div>

      {/* Toast */}
      {toast && (
        <div className="no-print flex items-center gap-2 rounded-2xl border border-[#c0d5bc] bg-[#e4eddd] px-4 py-3 text-xs font-bold text-[#153d2b]">
          <CheckCircle2 className="h-4 w-4 text-[#287a50] shrink-0" />
          <span>{toast}</span>
        </div>
      )}

      {/* Output Tab Bar */}
      <div className="no-print flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-full border border-[#dce4d8] bg-white/80 p-1">
          {(
            [
              { id: "bill", label: "Official Bill & BOQ" },
              { id: "blueprint", label: "Structural Blueprints" },
              { id: "ai-visuals", label: `Concept Visuals (${visuals.length})` },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveTab(t.id)}
              className={`rounded-full px-4 py-2 text-xs font-bold transition ${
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
          <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#506557] cursor-pointer">
            <input
              type="checkbox"
              checked={embedVisualInPrint}
              onChange={(e) => setEmbedVisualInPrint(e.target.checked)}
              className="h-4 w-4 rounded accent-[#153d2b]"
            />
            Include pinned visual on quotation header
          </label>
        )}
      </div>

      {/* Override Mode Banner */}
      {editOverridesMode && activeTab === "bill" && (
        <div className="no-print flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#e3d2a3] bg-[#fbf6e7] px-5 py-3.5">
          <p className="text-xs text-[#5b4a24]">
            <strong>Manual Override Mode:</strong> Adjust any quantity or unit rate directly in the tables below, then save to recalculate totals.
          </p>
          <div className="flex items-center gap-2">
            {summary.overriddenCount > 0 && (
              <button
                type="button"
                disabled={savingPatch}
                onClick={handleResetOverrides}
                className="inline-flex items-center gap-1 rounded-full border border-[#d6be80] bg-white px-3.5 py-1.5 text-xs font-bold text-[#5b4a24]"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset Auto
              </button>
            )}
            <button
              type="button"
              onClick={() => setEditOverridesMode(false)}
              className="rounded-full border border-[#cbd9c9] bg-white px-3.5 py-1.5 text-xs font-bold text-[#506557]"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={savingPatch}
              onClick={handleSaveOverrides}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#153d2b] px-4 py-1.5 text-xs font-bold text-white hover:bg-[#287a50]"
            >
              <Save className="h-3.5 w-3.5" />
              {savingPatch ? "Saving..." : "Save Overrides"}
            </button>
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* TAB 1: OFFICIAL A4 BILL / DETAILED ESTIMATE */}
      {/* ================================================================= */}
      <div
        className={`${
          activeTab === "bill" ? "block" : "hidden print:block"
        } mx-auto max-w-[960px] rounded-[1.75rem] border border-[#dce4d8] bg-white p-6 shadow-xl shadow-[#153d2b]/[0.04] sm:p-11 print-container`}
      >
        {/* Letterhead */}
        <div className="flex flex-col justify-between gap-5 border-b-2 border-[#153d2b] pb-6 sm:flex-row sm:items-start">
          <div className="flex items-start gap-4">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#153d2b] text-[#d7edc9]">
              <Sprout className="h-6 w-6" />
            </div>
            <div>
              <h1 className="text-lg font-extrabold tracking-tight text-[#153d2b] sm:text-xl">
                {settings.companyName}
              </h1>
              <p className="text-xs font-semibold text-[#398052]">
                {settings.companyTagline}
              </p>
              <p className="mt-1.5 text-xs text-[#617263]">{settings.companyAddress}</p>
              <p className="text-xs text-[#617263]">
                Tel: {settings.companyPhone} · {settings.companyEmail}
              </p>
              <p className="mt-0.5 font-mono text-xs font-bold text-[#20352a]">
                PAN / VAT No.: {settings.companyPanVat}
              </p>
            </div>
          </div>

          <div className="sm:text-right shrink-0">
            <span className="inline-block rounded-full bg-[#153d2b] px-4 py-1.5 text-[11px] font-extrabold uppercase tracking-[0.14em] text-[#d7edc9]">
              Detailed Estimate &amp; Quotation
            </span>
            <div className="mt-3 space-y-1 text-xs text-[#506557]">
              <p>
                Quote No.{" "}
                <strong className="font-mono text-[#153d2b]">{order.quoteNumber}</strong>
              </p>
              <p>
                Date{" "}
                <strong className="text-[#153d2b]">
                  {new Date(order.orderDate).toLocaleDateString("en-NP", {
                    year: "numeric",
                    month: "short",
                    day: "numeric",
                  })}
                </strong>
              </p>
              <p>
                Valid Until <strong className="text-[#153d2b]">{validUntilDate}</strong>
              </p>
            </div>
          </div>
        </div>

        {/* Pinned Visual Banner */}
        {selectedVisual && embedVisualInPrint && (
          <div className="mt-6 overflow-hidden rounded-2xl border border-[#dce4d8] bg-[#f6f4ec] print-avoid-break">
            <img
              src={selectedVisual.imageUrl}
              alt={`Greenhouse concept for ${order.clientName}`}
              className="max-h-64 w-full object-cover"
            />
            <div className="flex items-center justify-between bg-[#153d2b] px-4 py-2 text-[11px] text-[#d7edc9]">
              <span>
                Proposed Greenhouse Concept ({order.lengthM}m × {order.widthM}m ·{" "}
                {order.roofShape === "V" ? "V-Shape Gable" : "Curved Arch"} ·{" "}
                {order.pipeMaterialType})
              </span>
              <span className="font-mono text-[#a9cba5]">
                {selectedVisual.provider === "architectural-fallback"
                  ? "Parametric Concept"
                  : selectedVisual.provider}
              </span>
            </div>
          </div>
        )}

        {/* Client & Technical Spec Cards */}
        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 print-avoid-break">
          <div className="rounded-2xl border border-[#e0e7dc] bg-[#f8f7f1] p-5 text-xs space-y-1.5">
            <h2 className="text-[10px] font-extrabold uppercase tracking-[0.18em] text-[#6c8b6c] mb-2">
              Prepared For
            </h2>
            <p className="text-sm font-extrabold text-[#153d2b]">{order.clientName}</p>
            <p className="text-[#506557]">
              {order.clientAddress}, {order.clientDistrict}, Nepal
            </p>
            <p className="text-[#506557]">Phone: {order.clientPhone}</p>
            <p className="font-mono text-[#20352a]">
              PAN No.: <strong>{order.clientPanNo || "Individual / N/A"}</strong>
            </p>
            <p className="text-[#506557]">
              Site Type: <strong className="text-[#153d2b]">{order.fieldType}</strong>
            </p>
          </div>

          <div className="rounded-2xl border border-[#dce4d8] bg-[#f1f5ed] p-5 text-xs space-y-1.5">
            <h2 className="text-[10px] font-extrabold uppercase tracking-[0.18em] text-[#6c8b6c] mb-2">
              Greenhouse Specification
            </h2>
            <div className="grid grid-cols-2 gap-x-3 gap-y-1.5 text-[#506557]">
              <p>
                Size:{" "}
                <strong className="text-[#153d2b]">
                  {order.lengthM}m × {order.widthM}m
                </strong>
              </p>
              <p>
                Area:{" "}
                <strong className="text-[#153d2b]">
                  {order.areaSqm} m² ({geometry.areaSqft.toFixed(0)} ft²)
                </strong>
              </p>
              <p>
                Roof:{" "}
                <strong className="text-[#153d2b]">
                  {order.roofShape === "V" ? "V-Shape Gable" : "Curved Arch"}
                </strong>
              </p>
              <p>
                Height:{" "}
                <strong className="text-[#153d2b]">
                  {order.gutterHeightM}m / {order.ridgeHeightM}m
                </strong>
              </p>
              <p>
                Steel: <strong className="text-[#153d2b]">{order.pipeMaterialType}</strong>
              </p>
              <p>
                Spacing:{" "}
                <strong className="text-[#153d2b]">
                  {geometry.effectiveBaySpacingM}m ({geometry.totalColumns} cols)
                </strong>
              </p>
              <p className="col-span-2">
                Roof Film: <strong className="text-[#153d2b]">{order.polymerName}</strong>
              </p>
              <p className="col-span-2">
                Mesh: <strong className="text-[#153d2b]">{order.meshName}</strong> · Drip:{" "}
                <strong className="text-[#153d2b]">
                  {order.includeDrip
                    ? `${geometry.numDripBeds} beds × ${order.dripLinesPerBed} lines`
                    : "Not included"}
                </strong>
              </p>
            </div>
          </div>
        </div>

        {/* SECTION 1: STRUCTURE BOQ */}
        <div className="mt-7">
          <div className="mb-2.5 flex items-baseline justify-between">
            <h3 className="text-xs font-extrabold uppercase tracking-[0.14em] text-[#153d2b]">
              01 · Structure BOQ ({order.pipeMaterialType} · {geometry.numBaysLength} Bays)
            </h3>
            <span className="text-[11px] font-semibold text-[#68766a] tabular-nums">
              {summary.totalStandardPipesPcs} pipes · {summary.totalSteelWeightKg} kg
            </span>
          </div>

          <div className="overflow-x-auto rounded-2xl border border-[#dce4d8]">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#153d2b] text-[#e4eddd] text-[11px]">
                <tr>
                  <th className="px-3 py-2.5 w-8">#</th>
                  <th className="px-3 py-2.5">Component</th>
                  <th className="px-3 py-2.5">Pipe Spec</th>
                  <th className="px-3 py-2.5 text-right">Qty (m)</th>
                  <th className="px-3 py-2.5 text-right">6m Pcs</th>
                  <th className="px-3 py-2.5 text-right">Wt (kg)</th>
                  <th className="px-3 py-2.5 text-right">Rate (NPR)</th>
                  <th className="px-3 py-2.5 text-right">Amount (NPR)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#e8ede4]">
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
                      className={row.isOverridden ? "bg-[#fbf6e7]" : "bg-white"}
                    >
                      <td className="px-3 py-2.5 text-[#718073]">{idx + 1}</td>
                      <td className="px-3 py-2.5">
                        <div className="font-bold text-[#153d2b] flex items-center gap-1.5">
                          <span>{row.item}</span>
                          {row.isOverridden && (
                            <span className="rounded-full bg-[#f3d99a] px-2 py-0.5 text-[10px] font-bold text-[#5b4a24]">
                              Edited
                            </span>
                          )}
                        </div>
                        <div className="text-[10px] text-[#718073]">{row.formulaNote}</div>
                      </td>
                      <td className="px-3 py-2.5 text-[#506557]">{row.pipeSpec}</td>
                      <td className="px-3 py-2.5 text-right tabular-nums text-[#506557]">
                        {row.qtyMeters.toFixed(1)}
                      </td>
                      <td className="px-3 py-2.5 text-right tabular-nums font-bold text-[#153d2b]">
                        {editOverridesMode && row.unit === "pcs" ? (
                          <input
                            type="number"
                            className="w-16 rounded-lg border border-[#c6a355] bg-white px-2 py-0.5 text-right text-xs"
                            defaultValue={draftOverrides[row.id]?.qty ?? qtyInUnit}
                            onChange={(e) =>
                              handleOverrideField(row.id, "qty", e.target.value)
                            }
                          />
                        ) : (
                          row.pieces6m
                        )}
                      </td>
                      <td className="px-3 py-2.5 text-right tabular-nums text-[#506557]">
                        {row.estimatedWeightKg.toFixed(1)}
                      </td>
                      <td className="px-3 py-2.5 text-right tabular-nums text-[#506557] whitespace-nowrap">
                        {editOverridesMode ? (
                          <input
                            type="number"
                            className="w-20 rounded-lg border border-[#c6a355] bg-white px-2 py-0.5 text-right text-xs"
                            defaultValue={draftOverrides[row.id]?.rateNPR ?? row.rateNPR}
                            onChange={(e) =>
                              handleOverrideField(row.id, "rateNPR", e.target.value)
                            }
                          />
                        ) : (
                          `${formatNPR(row.rateNPR, { decimals: 0, prefix: "" })}/${row.unit}`
                        )}
                      </td>
                      <td className="px-3 py-2.5 text-right font-extrabold tabular-nums text-[#153d2b] whitespace-nowrap">
                        {formatNPR(row.amountNPR, { decimals: 2, prefix: "" })}
                      </td>
                    </tr>
                  );
                })}
                <tr className="bg-[#f1f5ed] font-extrabold text-[#153d2b]">
                  <td colSpan={4} className="px-3 py-2.5 text-right">
                    Structure BOQ Subtotal
                  </td>
                  <td className="px-3 py-2.5 text-right tabular-nums">
                    {summary.totalStandardPipesPcs} pcs
                  </td>
                  <td className="px-3 py-2.5 text-right tabular-nums">
                    {summary.totalSteelWeightKg} kg
                  </td>
                  <td />
                  <td className="px-3 py-2.5 text-right tabular-nums text-[#287a50]">
                    {formatNPR(summary.structureSubtotalNPR)}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        {/* SECTION 2: COVERING & ACCESSORIES BOQ */}
        <div className="mt-7">
          <h3 className="mb-2.5 text-xs font-extrabold uppercase tracking-[0.14em] text-[#153d2b]">
            02 · Covering Cladding &amp; Accessories BOQ
          </h3>
          <div className="overflow-x-auto rounded-2xl border border-[#dce4d8]">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#153d2b] text-[#e4eddd] text-[11px]">
                <tr>
                  <th className="px-3 py-2.5 w-8">#</th>
                  <th className="px-3 py-2.5">Item &amp; Specification</th>
                  <th className="px-3 py-2.5 text-center">Unit</th>
                  <th className="px-3 py-2.5 text-right">Qty</th>
                  <th className="px-3 py-2.5 text-right">Rate (NPR)</th>
                  <th className="px-3 py-2.5 text-right">Amount (NPR)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#e8ede4]">
                {coveringBoq.map((row, idx) => (
                  <tr
                    key={row.id}
                    className={row.isOverridden ? "bg-[#fbf6e7]" : "bg-white"}
                  >
                    <td className="px-3 py-2.5 text-[#718073]">{idx + 1}</td>
                    <td className="px-3 py-2.5">
                      <div className="font-bold text-[#153d2b] flex items-center gap-1.5">
                        <span>{row.item}</span>
                        {row.isOverridden && (
                          <span className="rounded-full bg-[#f3d99a] px-2 py-0.5 text-[10px] font-bold text-[#5b4a24]">
                            Edited
                          </span>
                        )}
                      </div>
                      <div className="text-[10px] text-[#718073]">
                        {row.specification} · {row.formulaNote}
                      </div>
                    </td>
                    <td className="px-3 py-2.5 text-center text-[#506557]">{row.unit}</td>
                    <td className="px-3 py-2.5 text-right tabular-nums font-bold text-[#153d2b]">
                      {editOverridesMode ? (
                        <input
                          type="number"
                          step="any"
                          className="w-20 rounded-lg border border-[#c6a355] bg-white px-2 py-0.5 text-right text-xs"
                          defaultValue={draftOverrides[row.id]?.qty ?? row.qty}
                          onChange={(e) =>
                            handleOverrideField(row.id, "qty", e.target.value)
                          }
                        />
                      ) : (
                        row.qty
                      )}
                    </td>
                    <td className="px-3 py-2.5 text-right tabular-nums text-[#506557]">
                      {editOverridesMode ? (
                        <input
                          type="number"
                          step="any"
                          className="w-20 rounded-lg border border-[#c6a355] bg-white px-2 py-0.5 text-right text-xs"
                          defaultValue={draftOverrides[row.id]?.rateNPR ?? row.rateNPR}
                          onChange={(e) =>
                            handleOverrideField(row.id, "rateNPR", e.target.value)
                          }
                        />
                      ) : (
                        formatNPR(row.rateNPR, { decimals: 2, prefix: "" })
                      )}
                    </td>
                    <td className="px-3 py-2.5 text-right font-extrabold tabular-nums text-[#153d2b] whitespace-nowrap">
                      {formatNPR(row.amountNPR, { decimals: 2, prefix: "" })}
                    </td>
                  </tr>
                ))}
                <tr className="bg-[#f1f5ed] font-extrabold text-[#153d2b]">
                  <td colSpan={5} className="px-3 py-2.5 text-right">
                    Covering &amp; Accessories Subtotal
                  </td>
                  <td className="px-3 py-2.5 text-right tabular-nums text-[#287a50]">
                    {formatNPR(summary.coveringSubtotalNPR)}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        {/* SECTION 3: DRIP IRRIGATION BOQ */}
        {dripBoq.length > 0 && (
          <div className="mt-7">
            <div className="mb-2.5 flex items-baseline justify-between">
              <h3 className="text-xs font-extrabold uppercase tracking-[0.14em] text-[#153d2b]">
                03 · Drip Irrigation &amp; Fertigation BOQ
              </h3>
              <span className="text-[11px] font-semibold text-[#68766a]">
                {geometry.numDripBeds} Beds (@ {order.bedSpacingM}m) ×{" "}
                {order.dripLinesPerBed} lines = {geometry.totalDripLines} laterals
              </span>
            </div>

            <div className="overflow-x-auto rounded-2xl border border-[#dce4d8]">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#244b32] text-[#e4eddd] text-[11px]">
                  <tr>
                    <th className="px-3 py-2.5 w-8">#</th>
                    <th className="px-3 py-2.5">Drip Component</th>
                    <th className="px-3 py-2.5 text-center">Unit</th>
                    <th className="px-3 py-2.5 text-right">Qty</th>
                    <th className="px-3 py-2.5 text-right">Rate (NPR)</th>
                    <th className="px-3 py-2.5 text-right">Amount (NPR)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#e8ede4]">
                  {dripBoq.map((row, idx) => (
                    <tr
                      key={row.id}
                      className={row.isOverridden ? "bg-[#fbf6e7]" : "bg-white"}
                    >
                      <td className="px-3 py-2.5 text-[#718073]">{idx + 1}</td>
                      <td className="px-3 py-2.5">
                        <div className="font-bold text-[#153d2b] flex items-center gap-1.5">
                          <span>{row.item}</span>
                          {row.isOverridden && (
                            <span className="rounded-full bg-[#f3d99a] px-2 py-0.5 text-[10px] font-bold text-[#5b4a24]">
                              Edited
                            </span>
                          )}
                        </div>
                        <div className="text-[10px] text-[#718073]">
                          {row.specification} · {row.formulaNote}
                        </div>
                      </td>
                      <td className="px-3 py-2.5 text-center text-[#506557]">
                        {row.unit}
                      </td>
                      <td className="px-3 py-2.5 text-right tabular-nums font-bold text-[#153d2b]">
                        {editOverridesMode ? (
                          <input
                            type="number"
                            step="any"
                            className="w-20 rounded-lg border border-[#c6a355] bg-white px-2 py-0.5 text-right text-xs"
                            defaultValue={draftOverrides[row.id]?.qty ?? row.qty}
                            onChange={(e) =>
                              handleOverrideField(row.id, "qty", e.target.value)
                            }
                          />
                        ) : (
                          row.qty
                        )}
                      </td>
                      <td className="px-3 py-2.5 text-right tabular-nums text-[#506557]">
                        {editOverridesMode ? (
                          <input
                            type="number"
                            step="any"
                            className="w-20 rounded-lg border border-[#c6a355] bg-white px-2 py-0.5 text-right text-xs"
                            defaultValue={draftOverrides[row.id]?.rateNPR ?? row.rateNPR}
                            onChange={(e) =>
                              handleOverrideField(row.id, "rateNPR", e.target.value)
                            }
                          />
                        ) : (
                          formatNPR(row.rateNPR, { decimals: 2, prefix: "" })
                        )}
                      </td>
                      <td className="px-3 py-2.5 text-right font-extrabold tabular-nums text-[#153d2b] whitespace-nowrap">
                        {formatNPR(row.amountNPR, { decimals: 2, prefix: "" })}
                      </td>
                    </tr>
                  ))}
                  <tr className="bg-[#f1f5ed] font-extrabold text-[#153d2b]">
                    <td colSpan={5} className="px-3 py-2.5 text-right">
                      Drip Irrigation Subtotal
                    </td>
                    <td className="px-3 py-2.5 text-right tabular-nums text-[#287a50]">
                      {formatNPR(summary.dripSubtotalNPR)}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* FINANCIAL SUMMARY & TERMS */}
        <div className="mt-7 grid grid-cols-1 gap-6 sm:grid-cols-12 print-avoid-break">
          <div className="sm:col-span-6 space-y-3.5">
            <div className="rounded-2xl border border-[#dce4d8] bg-[#f1f5ed] p-4">
              <div className="text-[10px] font-extrabold uppercase tracking-[0.16em] text-[#6c8b6c]">
                Amount in Words
              </div>
              <p className="mt-1.5 text-xs font-extrabold leading-5 text-[#153d2b]">
                {summary.amountInWords}
              </p>
              <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 border-t border-[#dce4d8] pt-2.5 text-[11px] text-[#506557]">
                <span>
                  Per m²:{" "}
                  <strong className="text-[#153d2b]">
                    {formatNPR(summary.costPerSqmNPR)}
                  </strong>
                </span>
                <span>
                  Per ft²:{" "}
                  <strong className="text-[#153d2b]">
                    {formatNPR(summary.costPerSqftNPR)}
                  </strong>
                </span>
                <span>
                  Land:{" "}
                  <strong className="text-[#153d2b]">
                    {sqmToRopaniAanaString(order.areaSqm)} (
                    {sqmToKatthaString(order.areaSqm)})
                  </strong>
                </span>
              </div>
            </div>

            {order.notes && (
              <div className="rounded-2xl border border-[#e0e7dc] bg-[#f8f7f1] p-4 text-xs text-[#506557]">
                <div className="font-extrabold text-[#153d2b] mb-1">
                  Project Notes &amp; Conditions
                </div>
                <p className="whitespace-pre-line leading-5">{order.notes}</p>
              </div>
            )}

            <div className="text-[10.5px] text-[#68766a] space-y-1 leading-relaxed">
              <p>· Column bay spacing conforms strictly to ≤ 3.0m structural rule.</p>
              <p>· Payment terms: 50% advance, 40% upon material delivery, 10% on handover.</p>
              <p>· Manufacturer warranty applies to UV polymer film &amp; galvanized framing.</p>
            </div>
          </div>

          <div className="sm:col-span-6">
            <div className="overflow-hidden rounded-2xl border border-[#cbd9c9]">
              <table className="w-full text-xs">
                <tbody className="divide-y divide-[#e5ebe0]">
                  <tr>
                    <td className="px-3.5 py-2.5 text-[#506557]">1. Structure BOQ</td>
                    <td className="px-3.5 py-2.5 text-right font-bold tabular-nums text-[#153d2b]">
                      {formatNPR(summary.structureSubtotalNPR)}
                    </td>
                  </tr>
                  <tr>
                    <td className="px-3.5 py-2.5 text-[#506557]">
                      2. Covering &amp; Accessories
                    </td>
                    <td className="px-3.5 py-2.5 text-right font-bold tabular-nums text-[#153d2b]">
                      {formatNPR(summary.coveringSubtotalNPR)}
                    </td>
                  </tr>
                  <tr>
                    <td className="px-3.5 py-2.5 text-[#506557]">3. Drip Irrigation</td>
                    <td className="px-3.5 py-2.5 text-right font-bold tabular-nums text-[#153d2b]">
                      {formatNPR(summary.dripSubtotalNPR)}
                    </td>
                  </tr>
                  <tr>
                    <td className="px-3.5 py-2.5 text-[#506557]">
                      <div>4. Labor &amp; Installation</div>
                      <div className="text-[10px] text-[#718073]">
                        {summary.laborDescription}
                      </div>
                    </td>
                    <td className="px-3.5 py-2.5 text-right font-bold tabular-nums text-[#153d2b] whitespace-nowrap">
                      {formatNPR(summary.laborCostNPR)}
                    </td>
                  </tr>
                  <tr>
                    <td className="px-3.5 py-2.5 text-[#506557]">
                      <div>5a. Transportation</div>
                      <div className="text-[10px] text-[#718073]">
                        {summary.transportDescription}
                      </div>
                    </td>
                    <td className="px-3.5 py-2.5 text-right font-bold tabular-nums text-[#153d2b] whitespace-nowrap">
                      {formatNPR(summary.transportCostNPR)}
                    </td>
                  </tr>
                  <tr>
                    <td className="px-3.5 py-2.5 text-[#506557]">
                      <div>5b. Insurance</div>
                      <div className="text-[10px] text-[#718073]">
                        {summary.insuranceDescription}
                      </div>
                    </td>
                    <td className="px-3.5 py-2.5 text-right font-bold tabular-nums text-[#153d2b] whitespace-nowrap">
                      {formatNPR(summary.insuranceCostNPR)}
                    </td>
                  </tr>
                  <tr className="bg-[#f8f7f1] font-bold">
                    <td className="px-3.5 py-2.5 text-[#153d2b]">Sub-Total</td>
                    <td className="px-3.5 py-2.5 text-right tabular-nums text-[#153d2b]">
                      {formatNPR(summary.subTotalNPR)}
                    </td>
                  </tr>
                  {summary.discountAmountNPR > 0 && (
                    <tr className="text-[#8a6820]">
                      <td className="px-3.5 py-2.5">{summary.discountDescription}</td>
                      <td className="px-3.5 py-2.5 text-right font-bold tabular-nums">
                        -{formatNPR(summary.discountAmountNPR)}
                      </td>
                    </tr>
                  )}
                  <tr className="bg-[#f8f7f1] font-semibold">
                    <td className="px-3.5 py-2.5 text-[#153d2b]">Taxable Amount</td>
                    <td className="px-3.5 py-2.5 text-right tabular-nums text-[#153d2b]">
                      {formatNPR(summary.taxableAmountNPR)}
                    </td>
                  </tr>
                  <tr>
                    <td className="px-3.5 py-2.5 text-[#506557]">
                      VAT (
                      {summary.vatEnabled ? `${summary.vatRatePercent}%` : "Exempt / 0%"}
                      )
                    </td>
                    <td className="px-3.5 py-2.5 text-right font-bold tabular-nums text-[#153d2b]">
                      {formatNPR(summary.vatAmountNPR)}
                    </td>
                  </tr>
                  <tr className="bg-[#153d2b] text-white text-sm font-extrabold">
                    <td className="px-4 py-3.5">GRAND TOTAL (NPR)</td>
                    <td className="px-4 py-3.5 text-right tabular-nums text-[#d7edc9] whitespace-nowrap">
                      {formatNPR(summary.grandTotalNPR)}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Signature Block */}
        <div className="mt-10 grid grid-cols-2 gap-8 border-t border-[#e0e7dc] pt-8 text-xs print-avoid-break">
          <div>
            <div className="h-10 border-b border-dashed border-[#a5b2a3] w-56" />
            <p className="mt-2 font-extrabold text-[#153d2b]">
              Authorized Signatory &amp; Stamp
            </p>
            <p className="text-[11px] text-[#718073]">{settings.companyName}</p>
          </div>
          <div className="text-right flex flex-col items-end">
            <div className="h-10 border-b border-dashed border-[#a5b2a3] w-56" />
            <p className="mt-2 font-extrabold text-[#153d2b]">
              Client Acceptance &amp; Approval
            </p>
            <p className="text-[11px] text-[#718073]">{order.clientName}</p>
          </div>
        </div>
      </div>

      {/* ================================================================= */}
      {/* TAB 2: STRUCTURAL BLUEPRINTS */}
      {/* ================================================================= */}
      {activeTab === "blueprint" && (
        <div className="no-print space-y-6">
          <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-6">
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
                <div className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#6c8b6c]">
                  {m.label}
                </div>
                <div className="mt-1.5 text-sm font-extrabold text-[#153d2b]">
                  {m.val}
                </div>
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

      {/* ================================================================= */}
      {/* TAB 3: CONCEPT VISUALS STUDIO */}
      {/* ================================================================= */}
      {activeTab === "ai-visuals" && (
        <div className="no-print grid grid-cols-1 gap-7 lg:grid-cols-12 items-start">
          <div className="lg:col-span-5 rounded-[1.75rem] border border-[#e0e7dc] bg-white/85 p-6 shadow-sm space-y-5">
            <div className="border-b border-[#e5ebe0] pb-4">
              <span className="text-[11px] font-extrabold uppercase tracking-[0.18em] text-[#6c8b6c]">
                Architectural Studio
              </span>
              <h2 className="mt-1 text-lg font-extrabold text-[#153d2b]">
                Generate Greenhouse Visual
              </h2>
              <p className="mt-1 text-xs text-[#68766a]">
                Prompt and render stay synced to this quotation&apos;s exact specs.
              </p>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#3f5547] mb-2">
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
                    className={`rounded-full border px-3 py-2 text-xs font-bold transition ${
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
                <label className="text-xs font-bold text-[#3f5547]">
                  Architectural Prompt
                </label>
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard.writeText(liveAiPrompt);
                    setCopiedPrompt(true);
                    setTimeout(() => setCopiedPrompt(false), 2000);
                  }}
                  className="inline-flex items-center gap-1 text-xs font-bold text-[#287a50] hover:underline"
                >
                  {copiedPrompt ? (
                    <>
                      <Check className="h-3.5 w-3.5" /> Copied
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" /> Copy
                    </>
                  )}
                </button>
              </div>
              <div className="rounded-2xl border border-[#dce4d8] bg-[#f8f7f1] p-4 text-xs leading-6 text-[#506557]">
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
              {generatingVisual
                ? "Generating Concept..."
                : "Generate Greenhouse Visual"}
            </button>

            <div className="flex items-start gap-2.5 rounded-2xl bg-[#f1f5ed] p-4 text-xs leading-5 text-[#506557] border border-[#dce4d8]">
              <Info className="h-4 w-4 shrink-0 text-[#398052] mt-0.5" />
              <div>
                Set <code className="font-mono font-bold text-[#153d2b]">GEMINI_API_KEY</code> or{" "}
                <code className="font-mono font-bold text-[#153d2b]">OPENAI_API_KEY</code> in{" "}
                <code className="font-mono">.env</code> for photorealistic AI renders. Otherwise, an instant parametric architectural concept is created automatically.
              </div>
            </div>
          </div>

          <div className="lg:col-span-7 space-y-5">
            {visuals.length === 0 ? (
              <div className="flex flex-col items-center justify-center rounded-[1.75rem] border border-dashed border-[#c4d2c0] bg-white/75 px-6 py-20 text-center">
                <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#eaf1e6] text-[#398052]">
                  <ImageIcon className="h-6 w-6" />
                </span>
                <h3 className="mt-5 text-base font-extrabold text-[#153d2b]">
                  No concept visuals yet
                </h3>
                <p className="mt-2 max-w-md text-xs leading-6 text-[#68766a]">
                  Generate an architectural concept matched to {order.lengthM}m ×{" "}
                  {order.widthM}m ({order.roofShape === "V" ? "V-Shape" : "Curved Arch"}) and pin it directly onto the client&apos;s printed quotation.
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
                          <span className="rounded-full bg-[#f1f5ed] px-3 py-0.5 text-[11px] font-bold text-[#244b32]">
                            {vis.viewType}
                          </span>
                          <span className="text-[11px] font-semibold text-[#68766a]">
                            {vis.provider === "architectural-fallback"
                              ? "Parametric Isometric"
                              : vis.provider}
                          </span>
                          {isPinned && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-[#153d2b] px-3 py-0.5 text-[11px] font-bold text-[#d7edc9]">
                              <Pin className="h-3 w-3" /> Pinned to Bill
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-[#718073] line-clamp-2 max-w-xl">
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
                                "Visual pinned to quotation header."
                              )
                            }
                            className="inline-flex items-center gap-1.5 rounded-full bg-[#153d2b] px-4 py-2 text-xs font-bold text-white hover:bg-[#287a50]"
                          >
                            <Pin className="h-3.5 w-3.5" />
                            Pin to Bill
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
