"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Check,
  ClipboardList,
  FileText,
  Minus,
  Plus,
  Printer,
  RotateCcw,
  Settings2,
  SlidersHorizontal,
} from "lucide-react";
import {
  calculateAgentEstimation,
  type AgentTopShape,
  type SelectedSensorQty,
} from "@/lib/agent-calculator";
import { loadLocalCatalog, saveLocalCatalog } from "@/lib/local-store";
import {
  formatNPR,
  NEPAL_DISTRICTS,
  sqmToKatthaString,
  sqmToRopaniAanaString,
} from "@/lib/nepal-format";
import type { MasterCatalog, PipeMaterialType } from "@/lib/types";
import { AgentGreenhouseVisual } from "./AgentGreenhouseVisual";
import { EngineeringEstimate3Page } from "./EngineeringEstimate3Page";
import { NumericInput } from "./NumericInput";

interface AgentEstimationStudioProps {
  initialCatalog: MasterCatalog;
  databaseConnected: boolean;
}

const inputCls =
  "w-full rounded-xl border border-[#c7d3c4] bg-[#fcfbf7] px-4 py-3 text-base text-[#153d2b] placeholder:text-[#7f8f81] transition focus:border-[#287a50] focus:bg-white focus:outline-none";

const labelCls = "block text-sm font-bold text-[#2c4234] mb-1.5";

function PanBoxes({ pan }: { pan?: string }) {
  const digits = (pan || "").trim().slice(0, 9).padEnd(9, " ").split("");
  return (
    <span className="inline-flex items-center">
      {digits.map((ch, i) => (
        <span
          key={i}
          className="inline-flex h-6 w-5 items-center justify-center border border-[#1b2821] -ml-[1px] first:ml-0 bg-white font-mono text-xs font-bold text-[#111815]"
        >
          {ch.trim()}
        </span>
      ))}
    </span>
  );
}

export function AgentEstimationStudio({
  initialCatalog,
  databaseConnected,
}: AgentEstimationStudioProps) {
  const [catalog, setCatalog] = useState<MasterCatalog>(initialCatalog);
  const [viewMode, setViewMode] = useState<
    "estimator" | "paper-bill" | "eng-estimate"
  >("estimator");
  const [visualTab, setVisualTab] = useState<"3d" | "photo">("3d");
  const [captured3DSnapshot, setCaptured3DSnapshot] = useState<string | null>(null);
  const [showAdminDrawer, setShowAdminDrawer] = useState(false);
  const [savingAdmin, setSavingAdmin] = useState(false);
  const [adminToast, setAdminToast] = useState<string | null>(null);

  useEffect(() => {
    if (databaseConnected) return;
    setCatalog(loadLocalCatalog(initialCatalog));
  }, [databaseConnected, initialCatalog]);

  // Customer & Site Details (Practical for immediate field paper bill)
  const [customerName, setCustomerName] = useState("");
  const [customerPan, setCustomerPan] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [location, setLocation] = useState("Kaski");
  const [siteLocality, setSiteLocality] = useState("Pokhara-17, Birauta");
  const [billRemarks, setBillRemarks] = useState(
    "50% advance with order confirmation, 40% upon material delivery at site, 10% after completion. Civil pit digging & power supply by client."
  );

  // Dimensions & Dams
  const [lengthM, setLengthM] = useState(24);
  const [widthM, setWidthM] = useState(8);
  const [gutterHeightM, setGutterHeightM] = useState(3.0);
  const [useSlope45, setUseSlope45] = useState(true);
  const [ridgeHeightM, setRidgeHeightM] = useState(4.66);
  const [columnSpacingM, setColumnSpacingM] = useState(3.0);
  const [damWidthM, setDamWidthM] = useState(
    initialCatalog.settings.defaultDamWidthM ?? 1.0
  );
  const [damGapCm, setDamGapCm] = useState(
    initialCatalog.settings.defaultDamGapCm ?? 40
  );

  // Top Shape, Pipe & Polymer
  const [topShape, setTopShape] = useState<AgentTopShape>("Curve");
  const [pipeMaterialType, setPipeMaterialType] =
    useState<PipeMaterialType>("GI Pipe");
  const [polymerFamily, setPolymerFamily] = useState<"UV Polymer" | "Seal Polymer">(
    "UV Polymer"
  );

  const familyPolymers = useMemo(
    () =>
      catalog.polymers.filter((p) => {
        const cat =
          p.polymerCategory ||
          (p.specUnit === "GSM" ? "Seal Polymer" : "UV Polymer");
        return cat === polymerFamily && p.isActive;
      }),
    [catalog.polymers, polymerFamily]
  );

  const [polymerId, setPolymerId] = useState(
    initialCatalog.polymers.find((p) => p.polymerCategory !== "Seal Polymer")?.id ??
      initialCatalog.polymers[0]?.id ??
      ""
  );

  const handlePolymerFamilyChange = (family: "UV Polymer" | "Seal Polymer") => {
    setPolymerFamily(family);
    const first = catalog.polymers.find((p) => {
      const cat =
        p.polymerCategory ||
        (p.specUnit === "GSM" ? "Seal Polymer" : "UV Polymer");
      return cat === family && p.isActive;
    });
    if (first) setPolymerId(first.id);
  };

  // Jali / Mesh
  const [jaliId, setJaliId] = useState<string>("NONE");
  const [sidewallNetHeightM, setSidewallNetHeightM] = useState(2.0);

  // Irrigation, Motor, Auto Mixture & Sensors
  const [includeIrrigation, setIncludeIrrigation] = useState(true);
  const [dripLinesPerDam, setDripLinesPerDam] = useState(2);
  const [includeMotor, setIncludeMotor] = useState(false);
  const [includeAutoMixture, setIncludeAutoMixture] = useState(false);
  const [selectedSensors, setSelectedSensors] = useState<SelectedSensorQty[]>([]);

  // Lumpsum & VAT
  const [lumpsumNPR, setLumpsumNPR] = useState(10000);
  const [lumpsumNote, setLumpsumNote] = useState(
    "Small irons, थाक्रा (stakes), binding wire & consumables"
  );
  const [includeVat, setIncludeVat] = useState(
    initialCatalog.settings.vatEnabledByDefault ?? true
  );

  const sensorList = catalog.sensors ?? [];
  const getSensorQty = (id: string) =>
    selectedSensors.find((s) => s.sensorId === id)?.qty ?? 0;

  const toggleSensor = (id: string) => {
    setSelectedSensors((prev) => {
      const exists = prev.find((s) => s.sensorId === id);
      if (exists) return prev.filter((s) => s.sensorId !== id);
      return [...prev, { sensorId: id, qty: 1 }];
    });
  };

  const setSensorQty = (id: string, nextQty: number) => {
    if (nextQty <= 0) {
      setSelectedSensors((prev) => prev.filter((s) => s.sensorId !== id));
      return;
    }
    setSelectedSensors((prev) => {
      const exists = prev.find((s) => s.sensorId === id);
      if (exists) {
        return prev.map((s) => (s.sensorId === id ? { ...s, qty: nextQty } : s));
      }
      return [...prev, { sensorId: id, qty: nextQty }];
    });
  };

  const applyAreaPreset = (targetSqm: number) => {
    const w = targetSqm <= 120 ? 6 : targetSqm >= 400 ? 16 : 8;
    const l = Math.max(6, Math.round(targetSqm / w));
    setWidthM(w);
    setLengthM(l);
  };

  const displayLocation = siteLocality ? `${siteLocality}, ${location}` : location;

  const result = useMemo(
    () =>
      calculateAgentEstimation(
        {
          location: displayLocation,
          lengthM,
          widthM,
          gutterHeightM,
          ridgeHeightM,
          roofSlopeDeg: useSlope45 ? 45 : undefined,
          columnSpacingM,
          damWidthM,
          damGapCm,
          topShape,
          pipeMaterialType,
          polymerId,
          jaliId,
          sidewallNetHeightM,
          includeIrrigation,
          dripLinesPerDam,
          includeMotor,
          includeAutoMixture,
          selectedSensors,
          lumpsumNPR,
          lumpsumNote,
          includeVat,
        },
        catalog
      ),
    [
      displayLocation,
      lengthM,
      widthM,
      gutterHeightM,
      ridgeHeightM,
      useSlope45,
      columnSpacingM,
      damWidthM,
      damGapCm,
      topShape,
      pipeMaterialType,
      polymerId,
      jaliId,
      sidewallNetHeightM,
      includeIrrigation,
      dripLinesPerDam,
      includeMotor,
      includeAutoMixture,
      selectedSensors,
      lumpsumNPR,
      lumpsumNote,
      includeVat,
      catalog,
    ]
  );

  const handleSaveAdminQuickRates = async () => {
    setSavingAdmin(true);
    try {
      if (databaseConnected) {
        await fetch("/api/settings", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(catalog.settings),
        });
      } else {
        saveLocalCatalog(catalog);
      }
      setAdminToast("Default admin rates updated.");
      setTimeout(() => setAdminToast(null), 3000);
      setShowAdminDrawer(false);
    } catch {
      setAdminToast("Saved locally for this session.");
      setTimeout(() => setAdminToast(null), 3000);
    } finally {
      setSavingAdmin(false);
    }
  };

  const handlePrintPaperBill = () => {
    setViewMode("paper-bill");
    setTimeout(() => window.print(), 140);
  };

  const handlePrintEngEstimate = () => {
    setViewMode("eng-estimate");
    setTimeout(() => window.print(), 140);
  };

  const todayStr = new Date().toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
  const openingHours =
    catalog.settings.companyOpeningHours ||
    "Sunday to Friday, 7 am to 8 pm · Closed on Saturday";

  return (
    <div className="space-y-8">
      {/* Editorial Header */}
      <div className="no-print flex flex-col justify-between gap-5 border-b border-[#dce4d8] pb-7 lg:flex-row lg:items-end">
        <div className="max-w-2xl">
          <p className="text-xs font-extrabold uppercase tracking-[0.2em] text-[#5c785e]">
            Field Agent Estimator
          </p>
          <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-[#153d2b] sm:text-4xl">
            Agent Greenhouse Estimation
          </h1>
          <p className="mt-2.5 text-base leading-7 text-[#526356]">
            Enter site size to auto-calculate dams (ड्याङ), steel pipes, M15 मसला piers, polymer cover (GSM/micron), jali, sensors, lumpsum, and print an official Aagami paper bill.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <div className="flex flex-wrap items-center gap-1 rounded-2xl border border-[#c7d3c4] bg-white p-1 sm:inline-flex sm:rounded-full">
            <button
              type="button"
              onClick={() => setViewMode("estimator")}
              className={`rounded-full px-3 py-1.5 text-xs font-bold transition sm:px-4 sm:py-2 sm:text-sm ${
                viewMode === "estimator"
                  ? "bg-[#153d2b] text-white"
                  : "text-[#506557] hover:text-[#153d2b]"
              }`}
            >
              Estimator &amp; 3D
            </button>
            <button
              type="button"
              onClick={() => setViewMode("paper-bill")}
              className={`inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-bold transition sm:gap-1.5 sm:px-4 sm:py-2 sm:text-sm ${
                viewMode === "paper-bill"
                  ? "bg-[#153d2b] text-white"
                  : "text-[#506557] hover:text-[#153d2b]"
              }`}
            >
              <FileText className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
              Paper Bill
            </button>
            <button
              type="button"
              onClick={() => setViewMode("eng-estimate")}
              className={`inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-bold transition sm:gap-1.5 sm:px-4 sm:py-2 sm:text-sm ${
                viewMode === "eng-estimate"
                  ? "bg-[#153d2b] text-white"
                  : "text-[#506557] hover:text-[#153d2b]"
              }`}
            >
              <ClipboardList className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
              3-Page Eng. Estimate
            </button>
          </div>

          <button
            type="button"
            onClick={() => setShowAdminDrawer((s) => !s)}
            className="inline-flex items-center gap-2 rounded-full border border-[#b9cbb9] bg-white px-4 py-2.5 text-sm font-bold text-[#244b32] transition hover:bg-[#f1f5ed]"
          >
            <SlidersHorizontal className="h-4 w-4" />
            Default Rates
          </button>

          <Link
            href="/master-data"
            className="inline-flex items-center gap-2 rounded-full border border-[#dce4d8] bg-[#f1f5ed] px-4 py-2.5 text-sm font-bold text-[#244b32] transition hover:bg-[#e4eddd]"
          >
            <Settings2 className="h-4 w-4" />
            Rate Master
          </Link>

          <button
            type="button"
            onClick={handlePrintPaperBill}
            className="inline-flex items-center gap-2 rounded-full bg-[#153d2b] px-5 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-[#287a50]"
          >
            <Printer className="h-4 w-4" />
            Print Bill
          </button>
        </div>
      </div>

      {adminToast && (
        <div className="no-print rounded-2xl border border-[#c0d5bc] bg-[#e4eddd] px-5 py-3.5 text-sm font-bold text-[#153d2b]">
          {adminToast}
        </div>
      )}

      {/* Admin Quick Default Price Editor Panel */}
      {showAdminDrawer && (
        <section className="no-print rounded-[1.75rem] border border-[#cbd9c9] bg-[#f1f5ed] p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#dce4d8] pb-3.5">
            <div>
              <p className="text-xs font-extrabold uppercase tracking-[0.16em] text-[#5c785e]">
                Admin Controls
              </p>
              <h2 className="text-lg font-extrabold text-[#153d2b]">
                Default Unit Rates &amp; Allowances
              </h2>
            </div>
            <button
              type="button"
              onClick={() => setShowAdminDrawer(false)}
              className="text-sm font-bold text-[#506557] hover:text-[#153d2b]"
            >
              Close
            </button>
          </div>

          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
            <div>
              <label className={labelCls}>M15 मसला / Pier</label>
              <NumericInput
                min={0}
                value={catalog.settings.m15RatePerFootingNPR ?? 650}
                onValueChange={(val) =>
                  setCatalog((prev) => ({
                    ...prev,
                    settings: {
                      ...prev.settings,
                      m15RatePerFootingNPR: val,
                    },
                  }))
                }
                className="w-full rounded-xl border border-[#cbd9c9] bg-white px-3.5 py-2.5 text-base font-bold tabular-nums"
              />
            </div>
            <div>
              <label className={labelCls}>Install / m²</label>
              <NumericInput
                min={0}
                value={catalog.settings.laborRateNPR}
                onValueChange={(val) =>
                  setCatalog((prev) => ({
                    ...prev,
                    settings: {
                      ...prev.settings,
                      laborRateNPR: val,
                    },
                  }))
                }
                className="w-full rounded-xl border border-[#cbd9c9] bg-white px-3.5 py-2.5 text-base font-bold tabular-nums"
              />
            </div>
            <div>
              <label className={labelCls}>Polymer Extra %</label>
              <NumericInput
                min={0}
                max={40}
                value={catalog.settings.polymerExtraAllowancePct ?? 12}
                onValueChange={(val) =>
                  setCatalog((prev) => ({
                    ...prev,
                    settings: {
                      ...prev.settings,
                      polymerExtraAllowancePct: val,
                    },
                  }))
                }
                className="w-full rounded-xl border border-[#cbd9c9] bg-white px-3.5 py-2.5 text-base font-bold tabular-nums"
              />
            </div>
            <div>
              <label className={labelCls}>Motor (NPR)</label>
              <NumericInput
                min={0}
                value={catalog.settings.motorPumpRateNPR ?? 18500}
                onValueChange={(val) =>
                  setCatalog((prev) => ({
                    ...prev,
                    settings: {
                      ...prev.settings,
                      motorPumpRateNPR: val,
                    },
                  }))
                }
                className="w-full rounded-xl border border-[#cbd9c9] bg-white px-3.5 py-2.5 text-base font-bold tabular-nums"
              />
            </div>
            <div>
              <label className={labelCls}>Auto Mix (NPR)</label>
              <NumericInput
                min={0}
                value={catalog.settings.autoMixtureRateNPR ?? 24000}
                onValueChange={(val) =>
                  setCatalog((prev) => ({
                    ...prev,
                    settings: {
                      ...prev.settings,
                      autoMixtureRateNPR: val,
                    },
                  }))
                }
                className="w-full rounded-xl border border-[#cbd9c9] bg-white px-3.5 py-2.5 text-base font-bold tabular-nums"
              />
            </div>
            <div className="flex items-end">
              <button
                type="button"
                disabled={savingAdmin}
                onClick={handleSaveAdminQuickRates}
                className="w-full rounded-full bg-[#153d2b] px-4 py-3 text-sm font-bold text-white hover:bg-[#287a50] disabled:opacity-60"
              >
                {savingAdmin ? "Saving..." : "Save Defaults"}
              </button>
            </div>
          </div>
        </section>
      )}

      {/* ================================================================= */}
      {/* VIEW 1: INTERACTIVE FIELD ESTIMATOR + REALISTIC 3D RENDER */}
      {/* ================================================================= */}
      {viewMode === "estimator" && (
        <div className="no-print grid grid-cols-1 gap-8 lg:grid-cols-12 items-start">
          {/* LEFT COLUMN: Field Agent Inputs */}
          <div className="lg:col-span-7 space-y-6">
            {/* 01 · LOCATION, CUSTOMER, AREA & DAMS */}
            <section className="rounded-[1.75rem] border border-[#e0e7dc] bg-white/90 p-6 shadow-sm sm:p-7 space-y-6">
              <div className="flex flex-wrap items-end justify-between gap-3 border-b border-[#e5ebe0] pb-4">
                <div>
                  <span className="text-xs font-extrabold uppercase tracking-[0.16em] text-[#5c785e]">
                    01 · Site, Area &amp; Dams
                  </span>
                  <h2 className="mt-1 text-xl font-extrabold text-[#153d2b]">
                    Location, Size &amp; Dam Layout (ड्याङ)
                  </h2>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {[100, 200, 300, 500].map((sqm) => (
                    <button
                      key={sqm}
                      type="button"
                      onClick={() => applyAreaPreset(sqm)}
                      className="rounded-full border border-[#c7d3c4] bg-[#f6f4ec] px-3.5 py-1 text-xs font-bold text-[#153d2b] hover:bg-[#e4eddd]"
                    >
                      {sqm} m²
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className={labelCls}>Customer / Farm Name (for Bill)</label>
                  <input
                    type="text"
                    placeholder="e.g. Gandaki Krishi Farm"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className={labelCls}>Customer PAN No. (Optional · 9 Digits)</label>
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={9}
                    placeholder="Optional 9-digit PAN"
                    value={customerPan}
                    onChange={(e) =>
                      setCustomerPan(e.target.value.replace(/\D/g, "").slice(0, 9))
                    }
                    className={`${inputCls} font-mono`}
                  />
                </div>
                <div>
                  <label className={labelCls}>Customer Phone (Optional)</label>
                  <input
                    type="text"
                    placeholder="e.g. 98560-XXXXX"
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className={labelCls}>District (All 77 Nepal Districts)</label>
                  <select
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    className={inputCls}
                  >
                    {NEPAL_DISTRICTS.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <label className={labelCls}>
                    Municipality / Ward / Tole (Write in text)
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Pokhara-17, Birauta Tole / Gaupalika-04"
                    value={siteLocality}
                    onChange={(e) => setSiteLocality(e.target.value)}
                    className={inputCls}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                <div>
                  <label className={labelCls}>Length (m)</label>
                  <NumericInput
                    min={4}
                    max={150}
                    fallbackValue={24}
                    value={lengthM}
                    onValueChange={setLengthM}
                    className={`${inputCls} font-bold tabular-nums`}
                  />
                </div>
                <div>
                  <label className={labelCls}>Width (m)</label>
                  <NumericInput
                    min={3}
                    max={60}
                    fallbackValue={8}
                    value={widthM}
                    onValueChange={setWidthM}
                    className={`${inputCls} font-bold tabular-nums`}
                  />
                </div>
                <div>
                  <label className={labelCls}>Gutter Ht (m)</label>
                  <NumericInput
                    min={2}
                    max={8}
                    fallbackValue={3.0}
                    value={gutterHeightM}
                    onValueChange={setGutterHeightM}
                    className={`${inputCls} tabular-nums`}
                  />
                </div>
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-sm font-bold text-[#2c4234]">
                      Ridge Ht (m)
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        setUseSlope45((prev) => {
                          const next = !prev;
                          if (!next) setRidgeHeightM(result.effectiveRidgeHeightM);
                          return next;
                        });
                      }}
                      className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold transition ${
                        useSlope45
                          ? "bg-[#153d2b] text-[#d7edc9]"
                          : "border border-[#b9cbb9] bg-white text-[#355c3d]"
                      }`}
                    >
                      {useSlope45 ? "45° Auto" : "Custom"}
                    </button>
                  </div>
                  {useSlope45 ? (
                    <div className="flex h-[50px] items-center justify-between rounded-xl border border-[#b9cbb9] bg-[#eef5ea] px-3.5 text-base font-extrabold text-[#153d2b] tabular-nums">
                      <span>{result.effectiveRidgeHeightM}m</span>
                      <span className="text-[11px] font-bold text-[#355c3d]">45°</span>
                    </div>
                  ) : (
                    <NumericInput
                      min={2.6}
                      max={12}
                      fallbackValue={result.effectiveRidgeHeightM}
                      value={ridgeHeightM}
                      onValueChange={setRidgeHeightM}
                      className={`${inputCls} tabular-nums`}
                    />
                  )}
                </div>
              </div>

              {/* 45° Roof Slope Calculation Banner */}
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#cfe0cd] bg-[#eff5ec] px-4 py-2.5 text-xs text-[#244b32]">
                <span>
                  <strong>Roof Slope ({result.roofSlopeDeg}°):</strong>{" "}
                  {topShape === "InverseV" ? "Triangular Inverse-V" : "Curved Arch"} rise{" "}
                  <strong>{result.roofRiseM}m</strong> → Ridge{" "}
                  <strong>{result.effectiveRidgeHeightM}m</strong> · Roof span surface{" "}
                  <strong>{result.roofSurfaceWidthM}m</strong> (drives pipes, polymer &amp; jali)
                </span>
                {!useSlope45 && (
                  <button
                    type="button"
                    onClick={() => setUseSlope45(true)}
                    className="rounded-full bg-[#153d2b] px-3 py-1 text-[11px] font-bold text-white"
                  >
                    Lock 45° Slope
                  </button>
                )}
              </div>

              {/* Automated Area + Pipe + M15 Strip */}
              <div className="grid grid-cols-2 gap-3 rounded-2xl border border-[#dce4d8] bg-[#f8f7f1] p-4 sm:grid-cols-4">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-[#5c785e]">
                    Total Area
                  </p>
                  <p className="mt-1 text-lg font-extrabold text-[#153d2b] tabular-nums">
                    {result.areaSqm} m²
                  </p>
                  <p className="text-xs text-[#526356]">
                    {sqmToRopaniAanaString(result.areaSqm)}
                  </p>
                </div>
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-[#5c785e]">
                    Pipes ({pipeMaterialType})
                  </p>
                  <p className="mt-1 text-lg font-extrabold text-[#153d2b] tabular-nums">
                    {result.totalPipes6mPcs} pcs
                  </p>
                  <p className="text-xs text-[#526356]">
                    {result.totalColumns} cols · {result.totalPipeLengthM}m
                  </p>
                </div>
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-[#5c785e]">
                    M15 मसला
                  </p>
                  <p className="mt-1 text-lg font-extrabold text-[#153d2b] tabular-nums">
                    {result.m15FootingsCount} piers
                  </p>
                  <p className="text-xs text-[#526356]">
                    {result.m15ConcreteVolumeM3} m³ (~{result.m15CementBags} bags)
                  </p>
                </div>
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-[#5c785e]">
                    Terai Unit
                  </p>
                  <p className="mt-1 text-lg font-extrabold text-[#153d2b] tabular-nums">
                    {sqmToKatthaString(result.areaSqm)}
                  </p>
                  <p className="text-xs text-[#526356]">
                    {result.areaSqft.toFixed(0)} ft²
                  </p>
                </div>
              </div>

              {/* Dams (1m default) & Gap (40cm default) Auto-Calculator */}
              <div className="rounded-2xl border border-[#cbd9c9] bg-[#f1f5ed] p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-base font-extrabold text-[#153d2b]">
                      Dams (Raised Beds / ड्याङ) &amp; Walkway Gap
                    </p>
                    <p className="text-sm text-[#526356]">
                      Default 1.0m dam width &amp; 40 cm gap — change either to update dam count live
                    </p>
                  </div>
                  <span className="rounded-full bg-[#153d2b] px-4 py-1.5 text-base font-extrabold text-[#d7edc9] tabular-nums">
                    {result.numDams} Dams
                  </span>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <div>
                    <label className={labelCls}>Dam Width (m)</label>
                    <NumericInput
                      min={0.5}
                      max={2.5}
                      fallbackValue={1.0}
                      value={damWidthM}
                      onValueChange={setDamWidthM}
                      className="w-full rounded-xl border border-[#cbd9c9] bg-white px-4 py-2.5 text-base font-bold tabular-nums"
                    />
                  </div>
                  <div>
                    <label className={labelCls}>Gap Between Dams (cm)</label>
                    <NumericInput
                      min={20}
                      max={120}
                      allowDecimal={false}
                      fallbackValue={40}
                      value={damGapCm}
                      onValueChange={setDamGapCm}
                      className="w-full rounded-xl border border-[#cbd9c9] bg-white px-4 py-2.5 text-base font-bold tabular-nums"
                    />
                  </div>
                  <div>
                    <label className={labelCls}>Bay Spacing (≤ 3.0m)</label>
                    <select
                      value={columnSpacingM}
                      onChange={(e) => setColumnSpacingM(Number(e.target.value))}
                      className="w-full rounded-xl border border-[#cbd9c9] bg-white px-3.5 py-2.5 text-base font-bold"
                    >
                      <option value={2.0}>2.0m (High Wind)</option>
                      <option value={2.5}>2.5m (Reinforced)</option>
                      <option value={3.0}>3.0m (Standard)</option>
                    </select>
                  </div>
                </div>

                <div className="rounded-xl bg-white p-3.5 border border-[#dce4d8] space-y-3">
                  <div className="overflow-hidden rounded-xl border border-[#dce4d8]">
                    <img
                      src="/images/interior-dams-drip.jpg"
                      alt="Raised soil dams with 40cm walkways and 16mm drip irrigation laterals"
                      className="h-36 w-full object-cover"
                    />
                  </div>
                  <div className="flex items-center gap-1.5 overflow-hidden">
                    {Array.from({ length: Math.min(result.numDams, 9) }, (_, idx) => (
                      <React.Fragment key={idx}>
                        <div className="flex-1 rounded-md bg-[#6b523c] py-2 text-center text-xs font-bold text-white min-w-[40px]">
                          D{idx + 1} ({damWidthM}m)
                        </div>
                        {idx < Math.min(result.numDams, 9) - 1 && (
                          <div className="shrink-0 text-xs font-bold text-[#526356] px-0.5">
                            {damGapCm}cm
                          </div>
                        )}
                      </React.Fragment>
                    ))}
                  </div>
                  <p className="text-sm text-[#526356]">
                    Dam length: <strong>{result.damLengthM}m</strong> · Net planting bed area:{" "}
                    <strong className="text-[#153d2b]">
                      {result.totalDamAreaSqm} m² ({result.effectivePlantingPct}% utilization)
                    </strong>
                  </p>
                </div>
              </div>
            </section>

            {/* 02 · TOP SHAPE & POLYMER */}
            <section className="rounded-[1.75rem] border border-[#e0e7dc] bg-white/90 p-6 shadow-sm sm:p-7 space-y-6">
              <div className="border-b border-[#e5ebe0] pb-4">
                <span className="text-xs font-extrabold uppercase tracking-[0.16em] text-[#5c785e]">
                  02 · Roof Structure &amp; Polymer Cover
                </span>
                <h2 className="mt-1 text-xl font-extrabold text-[#153d2b]">
                  Top Shape (Curve or Inverse V) &amp; Polymer Type
                </h2>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {(
                  [
                    {
                      id: "Curve",
                      image: "/images/roof-curve.jpg",
                      title: "Curve Top (Arch Tunnel)",
                      desc: "Bent circular arch hoops — smooth wind flow & taut film tension.",
                    },
                    {
                      id: "InverseV",
                      image: "/images/roof-inverse-v.jpg",
                      title: "Inverse V Top (Gable /\\)",
                      desc: "Pitched straight-rafter truss with horizontal tie chord & king post.",
                    },
                  ] as const
                ).map((opt) => {
                  const active = topShape === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setTopShape(opt.id)}
                      className={`overflow-hidden rounded-2xl border text-left transition ${
                        active
                          ? "border-[#153d2b] bg-[#eaf1e6] ring-2 ring-[#153d2b]/20"
                          : "border-[#dce4d8] bg-[#fcfbf7] hover:border-[#b6cdb6]"
                      }`}
                    >
                      <div className="relative aspect-[16/9] w-full overflow-hidden bg-[#dce4d8]">
                        <img
                          src={opt.image}
                          alt={opt.title}
                          className="h-full w-full object-cover"
                        />
                        {active && (
                          <span className="absolute right-2.5 top-2.5 inline-flex items-center gap-1 rounded-full bg-[#153d2b] px-2.5 py-1 text-xs font-bold text-[#d7edc9]">
                            <Check className="h-3.5 w-3.5" /> Selected
                          </span>
                        )}
                      </div>
                      <div className="p-4">
                        <span className="block text-base font-extrabold text-[#153d2b]">
                          {opt.title}
                        </span>
                        <p className="mt-1 text-sm leading-5 text-[#526356]">
                          {opt.desc}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-[#f8f7f1] px-4 py-3.5 border border-[#e0e7dc]">
                <span className="text-sm font-extrabold text-[#153d2b]">
                  Steel Pipe Material
                </span>
                <div className="flex gap-2">
                  {(["GI Pipe", "MS Pipe"] as const).map((mat) => (
                    <button
                      key={mat}
                      type="button"
                      onClick={() => setPipeMaterialType(mat)}
                      className={`rounded-full px-4 py-1.5 text-sm font-bold transition ${
                        pipeMaterialType === mat
                          ? "bg-[#153d2b] text-white"
                          : "bg-white text-[#506557] border border-[#dce4d8]"
                      }`}
                    >
                      {mat}
                    </button>
                  ))}
                </div>
              </div>

              {/* Automated Polymer Area Readout */}
              <div className="rounded-2xl border border-[#cbd9c9] bg-[#f1f5ed] p-4 space-y-2">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <span className="text-sm font-extrabold text-[#153d2b]">
                    Required Polymer Top Cover Area
                  </span>
                  <span className="text-xl font-extrabold text-[#287a50] tabular-nums">
                    {result.totalPolymerAreaSqm} sq.m
                  </span>
                </div>
                <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-[#506557]">
                  <span>
                    Net roof cover: <strong>{result.netPolymerAreaSqm} m²</strong>
                  </span>
                  <span>·</span>
                  <span>
                    Bending &amp; C-profile tightening extra:{" "}
                    <strong className="text-[#153d2b]">
                      +{result.extraBendingTighteningSqm} m²
                    </strong>
                  </span>
                </div>
              </div>

              {/* Polymer Family Switcher with Real Material Swatch Photos */}
              <div className="space-y-3.5">
                <label className="block text-sm font-extrabold text-[#153d2b]">
                  Polymer Category &amp; Unit
                </label>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {(
                    [
                      {
                        id: "UV Polymer",
                        image: "/images/polymer-uv.jpg",
                        label: "UV Polymer (micron)",
                        sub: "Clear / diffused 5-layer film locked in C-profile",
                      },
                      {
                        id: "Seal Polymer",
                        image: "/images/polymer-seal.jpg",
                        label: "Seal Polymer (GSM)",
                        sub: "Cross-laminated Silpaulin woven heavy sheet",
                      },
                    ] as const
                  ).map((fam) => {
                    const active = polymerFamily === fam.id;
                    return (
                      <button
                        key={fam.id}
                        type="button"
                        onClick={() => handlePolymerFamilyChange(fam.id)}
                        className={`flex items-center gap-3.5 rounded-2xl border p-2.5 text-left transition ${
                          active
                            ? "border-[#153d2b] bg-[#eaf1e6]"
                            : "border-[#dce4d8] bg-[#fcfbf7] hover:border-[#b6cdb6]"
                        }`}
                      >
                        <img
                          src={fam.image}
                          alt={fam.label}
                          className="h-16 w-24 shrink-0 rounded-xl object-cover"
                        />
                        <div className="min-w-0 flex-1 pr-1">
                          <span className="block text-sm font-extrabold text-[#153d2b]">
                            {fam.label}
                          </span>
                          <span className="mt-0.5 block text-xs leading-4 text-[#526356]">
                            {fam.sub}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {familyPolymers.map((poly) => {
                    const active = polymerId === poly.id;
                    const unitLabel = `${poly.specValue ?? poly.thicknessMicron} ${poly.specUnit || (polymerFamily === "Seal Polymer" ? "GSM" : "micron")}`;
                    return (
                      <button
                        key={poly.id}
                        type="button"
                        onClick={() => setPolymerId(poly.id)}
                        className={`rounded-2xl border p-4 text-left transition ${
                          active
                            ? "border-[#153d2b] bg-[#eaf1e6]"
                            : "border-[#e0e7dc] bg-[#fcfbf7] hover:border-[#b6cdb6]"
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <span className="text-sm font-extrabold text-[#153d2b]">
                            {poly.name}
                          </span>
                          <span className="shrink-0 rounded-full bg-white px-2.5 py-0.5 font-mono text-xs font-bold text-[#287a50] border border-[#dce4d8]">
                            {unitLabel}
                          </span>
                        </div>
                        <div className="mt-2.5 flex items-center justify-between text-sm">
                          <span className="text-[#526356]">
                            {formatNPR(poly.ratePerSqmNPR, { decimals: 0 })}/m²
                          </span>
                          <span className="font-extrabold text-[#153d2b] tabular-nums">
                            {formatNPR(
                              result.totalPolymerAreaSqm * poly.ratePerSqmNPR,
                              { decimals: 0 }
                            )}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </section>

            {/* 03 · JALI / MESH TYPE */}
            <section className="rounded-[1.75rem] border border-[#e0e7dc] bg-white/90 p-6 shadow-sm sm:p-7 space-y-5">
              <div className="flex flex-wrap items-end justify-between gap-3 border-b border-[#e5ebe0] pb-4">
                <div>
                  <span className="text-xs font-extrabold uppercase tracking-[0.16em] text-[#5c785e]">
                    03 · Sidewall Jali (Optional)
                  </span>
                  <h2 className="mt-1 text-xl font-extrabold text-[#153d2b]">
                    Insect &amp; Shade Net (जाली)
                  </h2>
                </div>
                {result.hasJali && (
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold text-[#506557]">
                      Side Net Ht (m)
                    </span>
                    <NumericInput
                      min={0.5}
                      max={gutterHeightM}
                      fallbackValue={2.0}
                      value={sidewallNetHeightM}
                      onValueChange={setSidewallNetHeightM}
                      className="w-24 rounded-xl border border-[#cbd9c9] bg-[#fcfbf7] px-3 py-2 text-sm font-bold tabular-nums"
                    />
                  </div>
                )}
              </div>

              <div className="overflow-hidden rounded-2xl border border-[#dce4d8]">
                <img
                  src="/images/jali-mesh.jpg"
                  alt="40-Mesh UV Insect Net with bottom apron and manual roll-up crank handle"
                  className="h-36 w-full object-cover"
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={() => setJaliId("NONE")}
                  className={`rounded-2xl border p-4 text-left transition ${
                    jaliId === "NONE"
                      ? "border-[#153d2b] bg-[#eaf1e6]"
                      : "border-[#e0e7dc] bg-[#fcfbf7] hover:border-[#b6cdb6]"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-extrabold text-[#153d2b]">
                      None (Open Sides / No Jali)
                    </span>
                    {jaliId === "NONE" && <Check className="h-5 w-5 text-[#287a50]" />}
                  </div>
                  <p className="mt-1 text-xs text-[#526356]">
                    Optional — 0 sq.m · NPR 0
                  </p>
                </button>

                {catalog.meshes.map((mesh) => {
                  const active = jaliId === mesh.id;
                  return (
                    <button
                      key={mesh.id}
                      type="button"
                      onClick={() => setJaliId(mesh.id)}
                      className={`rounded-2xl border p-4 text-left transition ${
                        active
                          ? "border-[#153d2b] bg-[#eaf1e6]"
                          : "border-[#e0e7dc] bg-[#fcfbf7] hover:border-[#b6cdb6]"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-extrabold text-[#153d2b]">
                          {mesh.name}
                        </span>
                        {active && <Check className="h-5 w-5 text-[#287a50]" />}
                      </div>
                      <p className="mt-1 text-xs text-[#526356]">
                        {mesh.meshCategory} · {formatNPR(mesh.ratePerSqmNPR, { decimals: 0 })}/m²
                      </p>
                    </button>
                  );
                })}
              </div>

              {result.hasJali && (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-[#f1f5ed] px-4 py-3.5 text-sm text-[#244b32] border border-[#dce4d8]">
                  <span>
                    Calculated Jali Area: <strong>{result.jaliAreaSqm} sq.m</strong>
                  </span>
                  <strong className="text-base text-[#153d2b] tabular-nums">
                    {formatNPR(result.jaliCostNPR, { decimals: 0 })}
                  </strong>
                </div>
              )}
            </section>

            {/* 04 · IRRIGATION, MOTOR, AUTO MIXTURE & MULTI-SELECT SENSORS */}
            <section className="rounded-[1.75rem] border border-[#e0e7dc] bg-white/90 p-6 shadow-sm sm:p-7 space-y-6">
              <div className="border-b border-[#e5ebe0] pb-4">
                <span className="text-xs font-extrabold uppercase tracking-[0.16em] text-[#5c785e]">
                  04 · Irrigation, Equipment &amp; Sensors
                </span>
                <h2 className="mt-1 text-xl font-extrabold text-[#153d2b]">
                  Drip, Motor, Auto Mixture &amp; Multi-Select Sensors
                </h2>
              </div>

              <div className="overflow-hidden rounded-2xl border border-[#dce4d8]">
                <img
                  src="/images/sensors-automixture.jpg"
                  alt="Irrigation 1HP motor pump, disc filter, Venturi auto-mixture dosing barrel and climate sensor"
                  className="h-40 w-full object-cover"
                />
              </div>

              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
                <label className="flex flex-col justify-between rounded-2xl border border-[#dce4d8] bg-[#f8f7f1] p-4 cursor-pointer">
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-sm font-extrabold text-[#153d2b]">
                      Drip Irrigation
                    </span>
                    <input
                      type="checkbox"
                      checked={includeIrrigation}
                      onChange={(e) => setIncludeIrrigation(e.target.checked)}
                      className="h-5 w-5 rounded accent-[#153d2b]"
                    />
                  </div>
                  <p className="mt-2 text-xs text-[#526356]">
                    {includeIrrigation
                      ? `${result.numDams} dams (${result.dripLateralMeters}m)`
                      : "Excluded"}
                  </p>
                  {includeIrrigation && (
                    <div className="mt-2 flex items-center justify-between text-xs font-bold text-[#287a50]">
                      <span>Lines/dam:</span>
                      <select
                        value={dripLinesPerDam}
                        onChange={(e) => setDripLinesPerDam(Number(e.target.value))}
                        className="rounded-lg border border-[#cbd9c9] bg-white px-2 py-1 text-sm text-[#153d2b]"
                      >
                        <option value={1}>1</option>
                        <option value={2}>2</option>
                        <option value={3}>3</option>
                      </select>
                    </div>
                  )}
                </label>

                <label className="flex flex-col justify-between rounded-2xl border border-[#dce4d8] bg-[#f8f7f1] p-4 cursor-pointer">
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-sm font-extrabold text-[#153d2b]">
                      Water Motor
                    </span>
                    <input
                      type="checkbox"
                      checked={includeMotor}
                      onChange={(e) => setIncludeMotor(e.target.checked)}
                      className="h-5 w-5 rounded accent-[#153d2b]"
                    />
                  </div>
                  <p className="mt-2 text-xs text-[#526356]">1 HP Pump Set</p>
                  <p className="mt-2 text-sm font-extrabold text-[#153d2b] tabular-nums">
                    {formatNPR(catalog.settings.motorPumpRateNPR ?? 18500, {
                      decimals: 0,
                    })}
                  </p>
                </label>

                <label className="flex flex-col justify-between rounded-2xl border border-[#dce4d8] bg-[#f8f7f1] p-4 cursor-pointer">
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-sm font-extrabold text-[#153d2b]">
                      Auto Mixture
                    </span>
                    <input
                      type="checkbox"
                      checked={includeAutoMixture}
                      onChange={(e) => setIncludeAutoMixture(e.target.checked)}
                      className="h-5 w-5 rounded accent-[#153d2b]"
                    />
                  </div>
                  <p className="mt-2 text-xs text-[#526356]">Auto Nutrient Dosing</p>
                  <p className="mt-2 text-sm font-extrabold text-[#153d2b] tabular-nums">
                    {formatNPR(catalog.settings.autoMixtureRateNPR ?? 24000, {
                      decimals: 0,
                    })}
                  </p>
                </label>
              </div>

              {/* Multi-Select Sensors */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <label className="text-sm font-extrabold text-[#153d2b]">
                    Sensors (Select Any Combination)
                  </label>
                  {result.sensorsSubtotalNPR > 0 && (
                    <span className="text-sm font-extrabold text-[#287a50] tabular-nums">
                      Sensors: {formatNPR(result.sensorsSubtotalNPR, { decimals: 0 })}
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {sensorList.map((sensor) => {
                    const qty = getSensorQty(sensor.id);
                    const selected = qty > 0;
                    return (
                      <div
                        key={sensor.id}
                        className={`rounded-2xl border p-4 transition ${
                          selected
                            ? "border-[#153d2b] bg-[#eaf1e6]"
                            : "border-[#e0e7dc] bg-[#fcfbf7] hover:border-[#b6cdb6]"
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <button
                            type="button"
                            onClick={() => toggleSensor(sensor.id)}
                            className="flex-1 text-left"
                          >
                            <div className="text-sm font-extrabold text-[#153d2b]">
                              {sensor.name}
                            </div>
                            <div className="mt-0.5 text-xs text-[#526356]">
                              {sensor.category} ·{" "}
                              {formatNPR(sensor.rateNPR, { decimals: 0 })}/{sensor.unit}
                            </div>
                          </button>

                          {selected ? (
                            <div className="flex items-center gap-1 rounded-full bg-white px-2 py-1 border border-[#cbd9c9]">
                              <button
                                type="button"
                                onClick={() => setSensorQty(sensor.id, qty - 1)}
                                className="rounded-full p-1 text-[#506557] hover:bg-[#f1f5ed]"
                                aria-label="Decrease sensor quantity"
                              >
                                <Minus className="h-3.5 w-3.5" />
                              </button>
                              <span className="min-w-[20px] text-center text-sm font-extrabold text-[#153d2b] tabular-nums">
                                {qty}
                              </span>
                              <button
                                type="button"
                                onClick={() => setSensorQty(sensor.id, qty + 1)}
                                className="rounded-full p-1 text-[#506557] hover:bg-[#f1f5ed]"
                                aria-label="Increase sensor quantity"
                              >
                                <Plus className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => toggleSensor(sensor.id)}
                              className="rounded-full border border-[#cbd9c9] bg-white px-3.5 py-1.5 text-xs font-bold text-[#244b32] hover:bg-[#153d2b] hover:text-white"
                            >
                              + Add
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </section>

            {/* 05 · LUMPSUM / लमसम् & VAT */}
            <section className="rounded-[1.75rem] border border-[#e0e7dc] bg-white/90 p-6 shadow-sm sm:p-7 space-y-5">
              <div className="flex flex-wrap items-end justify-between gap-2 border-b border-[#e5ebe0] pb-4">
                <div>
                  <span className="text-xs font-extrabold uppercase tracking-[0.16em] text-[#5c785e]">
                    05 · Lumpsum &amp; Tax
                  </span>
                  <h2 className="mt-1 text-xl font-extrabold text-[#153d2b]">
                    Lumpsum / लमसम् (Small Irons, थाक्रा &amp; Misc)
                  </h2>
                </div>
                <div className="flex gap-1.5">
                  {[0, 5000, 10000, 20000].map((amt) => (
                    <button
                      key={amt}
                      type="button"
                      onClick={() => setLumpsumNPR(amt)}
                      className="rounded-full border border-[#c7d3c4] bg-[#f6f4ec] px-3.5 py-1 text-xs font-bold text-[#153d2b] hover:bg-[#e4eddd]"
                    >
                      {amt === 0 ? "Clear" : `+${(amt / 1000).toFixed(0)}k`}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className={labelCls}>Lumpsum Amount (NPR)</label>
                  <NumericInput
                    min={0}
                    allowDecimal={false}
                    fallbackValue={0}
                    value={lumpsumNPR}
                    onValueChange={setLumpsumNPR}
                    className={`${inputCls} font-extrabold tabular-nums`}
                  />
                </div>
                <div>
                  <label className={labelCls}>Short Note (Optional)</label>
                  <input
                    type="text"
                    placeholder="Small irons, थाक्रा, ropes, nails..."
                    value={lumpsumNote}
                    onChange={(e) => setLumpsumNote(e.target.value)}
                    className={inputCls}
                  />
                </div>
              </div>

              <div className="space-y-2.5">
                <label className={labelCls}>
                  Bill Remarks / कैफियत (Printed on Official Paper Bill)
                </label>
                <textarea
                  rows={3}
                  placeholder="Write payment schedule, delivery terms, site conditions, or special notes..."
                  value={billRemarks}
                  onChange={(e) => setBillRemarks(e.target.value)}
                  className={inputCls}
                />
                <div className="flex flex-wrap gap-1.5">
                  {[
                    "50% advance, 40% on delivery, 10% on completion.",
                    "Civil pit digging & electricity by client.",
                    "Transport outside Pokhara Valley extra as actual.",
                    "1-year workmanship warranty on steel structure.",
                  ].map((snippet) => (
                    <button
                      key={snippet}
                      type="button"
                      onClick={() =>
                        setBillRemarks((prev) =>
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

              <label className="flex items-center justify-between rounded-2xl border border-[#cbd9c9] bg-[#eaf1e6] px-5 py-4 cursor-pointer">
                <div>
                  <span className="block text-base font-extrabold text-[#153d2b]">
                    Include 13% Nepal VAT
                  </span>
                  <span className="text-sm text-[#506557]">
                    Uncheck for VAT-exempt farmer estimates
                  </span>
                </div>
                <input
                  type="checkbox"
                  checked={includeVat}
                  onChange={(e) => setIncludeVat(e.target.checked)}
                  className="h-5 w-5 rounded accent-[#153d2b]"
                />
              </label>
            </section>
          </div>

          {/* RIGHT COLUMN: Realistic 3D View / Real Photo + Total Installation Ledger */}
          <aside className="lg:col-span-5 lg:sticky lg:top-[92px] space-y-6">
            <div className="rounded-[1.75rem] border border-[#e0e7dc] bg-white/95 p-5 shadow-sm space-y-4">
              <div className="flex items-center gap-1.5 rounded-full border border-[#dce4d8] bg-[#f6f4ec] p-1">
                <button
                  type="button"
                  onClick={() => setVisualTab("3d")}
                  className={`flex-1 rounded-full px-3.5 py-2 text-xs font-bold transition ${
                    visualTab === "3d"
                      ? "bg-[#153d2b] text-white"
                      : "text-[#506557] hover:text-[#153d2b]"
                  }`}
                >
                  Live 3D Structural Model
                </button>
                <button
                  type="button"
                  onClick={() => setVisualTab("photo")}
                  className={`flex-1 rounded-full px-3.5 py-2 text-xs font-bold transition ${
                    visualTab === "photo"
                      ? "bg-[#153d2b] text-white"
                      : "text-[#506557] hover:text-[#153d2b]"
                  }`}
                >
                  Real Reference Photos
                </button>
              </div>

              {visualTab === "3d" ? (
                <AgentGreenhouseVisual
                  location={displayLocation}
                  lengthM={lengthM}
                  widthM={widthM}
                  gutterHeightM={gutterHeightM}
                  ridgeHeightM={result.effectiveRidgeHeightM}
                  pipeMaterialType={pipeMaterialType}
                  includeIrrigation={includeIrrigation}
                  dripLinesPerDam={dripLinesPerDam}
                  includeMotor={includeMotor}
                  includeAutoMixture={includeAutoMixture}
                  result={result}
                  onSnapshotReady={setCaptured3DSnapshot}
                />
              ) : (
                <div className="space-y-3">
                  <div className="overflow-hidden rounded-2xl border border-[#dce4d8]">
                    <img
                      src={
                        topShape === "InverseV"
                          ? "/images/roof-inverse-v.jpg"
                          : "/images/roof-curve.jpg"
                      }
                      alt={
                        topShape === "InverseV"
                          ? "Inverse-V Gable Greenhouse Reference"
                          : "Curved Arch Greenhouse Reference"
                      }
                      className="aspect-[16/10] w-full object-cover"
                    />
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    <img
                      src="/images/interior-dams-drip.jpg"
                      alt="Dams & Drip"
                      className="aspect-[16/10] w-full rounded-xl border border-[#dce4d8] object-cover"
                    />
                    <img
                      src={
                        polymerFamily === "Seal Polymer"
                          ? "/images/polymer-seal.jpg"
                          : "/images/polymer-uv.jpg"
                      }
                      alt="Polymer Cover"
                      className="aspect-[16/10] w-full rounded-xl border border-[#dce4d8] object-cover"
                    />
                    <img
                      src="/images/sensors-automixture.jpg"
                      alt="Headworks & Sensors"
                      className="aspect-[16/10] w-full rounded-xl border border-[#dce4d8] object-cover"
                    />
                  </div>
                  <p className="text-xs font-semibold text-[#526356]">
                    Showing real Pokhara reference for{" "}
                    <strong className="text-[#153d2b]">
                      {topShape === "InverseV" ? "Inverse-V Truss" : "Curve Arch"}
                    </strong>{" "}
                    +{" "}
                    <strong className="text-[#153d2b]">
                      {result.polymerCategory} ({result.polymerSpecLabel})
                    </strong>
                  </p>
                </div>
              )}
            </div>

            <div className="rounded-[1.75rem] bg-[#153d2b] p-6 text-white shadow-xl shadow-[#153d2b]/10 space-y-5">
              <div className="flex items-baseline justify-between border-b border-white/15 pb-3.5">
                <div>
                  <p className="text-xs font-extrabold uppercase tracking-[0.18em] text-[#a9cba5]">
                    {displayLocation}
                  </p>
                  <h3 className="mt-1 text-xl font-extrabold text-white">
                    Total Installation Cost
                  </h3>
                </div>
                <span className="rounded-full bg-white/10 px-3.5 py-1 text-sm font-bold text-[#d7edc9] tabular-nums">
                  {result.areaSqm} m²
                </span>
              </div>

              <div className="space-y-3 text-sm">
                {result.lineItems.map((line) => (
                  <div
                    key={line.id}
                    className="flex items-start justify-between gap-3 border-b border-white/10 pb-2.5"
                  >
                    <div className="min-w-0">
                      <p className="font-bold text-white">{line.label}</p>
                      <p className="text-xs text-[#b8cbb9] leading-5 mt-0.5">
                        {line.qtyLabel} · {line.detail}
                      </p>
                    </div>
                    <span className="shrink-0 font-extrabold text-[#e4eddd] tabular-nums">
                      {formatNPR(line.amountNPR, { decimals: 0 })}
                    </span>
                  </div>
                ))}

                <div className="flex justify-between pt-1 font-semibold text-white">
                  <span>Sub-Total</span>
                  <span className="tabular-nums">
                    {formatNPR(result.subTotalNPR, { decimals: 0 })}
                  </span>
                </div>

                <div className="flex justify-between text-[#c2d2c3]">
                  <span>
                    VAT ({result.vatEnabled ? `${result.vatRatePercent}%` : "Exempt"})
                  </span>
                  <span className="tabular-nums">
                    {formatNPR(result.vatAmountNPR, { decimals: 0 })}
                  </span>
                </div>
              </div>

              <div className="rounded-2xl bg-[#d7edc9] p-4 text-[#153d2b]">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-xs font-extrabold uppercase tracking-[0.14em]">
                    Total Price
                  </span>
                  <span className="text-2xl font-extrabold tracking-tight tabular-nums">
                    {formatNPR(result.grandTotalNPR, { decimals: 0 })}
                  </span>
                </div>
                <div className="mt-1.5 flex items-center justify-between text-sm font-bold text-[#28563a]">
                  <span>
                    {formatNPR(result.costPerSqmNPR, { decimals: 0 })}/m²
                  </span>
                  <span>
                    {formatNPR(result.costPerSqftNPR, { decimals: 0 })}/ft²
                  </span>
                </div>
                <p className="mt-2.5 border-t border-[#153d2b]/15 pt-2 text-xs leading-5 text-[#244b32]">
                  {result.amountInWords}
                </p>
              </div>

              <div className="flex items-center justify-between gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => setViewMode("paper-bill")}
                  className="flex-1 rounded-full bg-white px-4 py-2.5 text-sm font-extrabold text-[#153d2b] transition hover:bg-[#e4eddd]"
                >
                  Open Paper Bill
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setLengthM(24);
                    setWidthM(8);
                    setDamWidthM(1.0);
                    setDamGapCm(40);
                    setTopShape("Curve");
                    setJaliId("NONE");
                    setSelectedSensors([]);
                    setLumpsumNPR(10000);
                    setIncludeMotor(false);
                    setIncludeAutoMixture(false);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-full border border-white/25 px-4 py-2.5 text-xs font-bold text-white hover:bg-white/10"
                >
                  <RotateCcw className="h-3.5 w-3.5" /> Reset
                </button>
              </div>
            </div>
          </aside>
        </div>
      )}

      {/* ================================================================= */}
      {/* VIEW 2: AUTHENTIC AAGAMI AGRICULTURE SUPPLIERS PAPER BILL */}
      {/* (Always rendered on print!) */}
      {/* ================================================================= */}
      {/* Quick Remarks Editor Bar above Paper Bill (Hidden on Print) */}
      {viewMode === "paper-bill" && (
        <div className="no-print mx-auto max-w-[860px] rounded-2xl border border-[#dce4d8] bg-white/95 p-4 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
            <label className="text-sm font-extrabold text-[#153d2b]">
              Remarks / कैफियत (Updates live on the printable paper bill below)
            </label>
            <button
              type="button"
              onClick={() => setBillRemarks("")}
              className="text-xs font-bold text-[#617263] hover:text-[#991b1b]"
            >
              Clear (leave blank lines for pen)
            </button>
          </div>
          <textarea
            rows={2}
            value={billRemarks}
            onChange={(e) => setBillRemarks(e.target.value)}
            placeholder="Add special payment terms, delivery instructions, warranty or site remarks..."
            className={inputCls}
          />
        </div>
      )}

      <div
        className={`${
          viewMode === "paper-bill"
            ? "block"
            : viewMode === "estimator"
              ? "hidden print:block"
              : "hidden"
        } mx-auto max-w-[860px] paper-bill-sheet p-3 sm:p-5 print-container`}
      >
        <div className="border-2 border-[#1b2821] p-1 print:p-0.5">
          <div className="border border-[#1b2821] p-4 sm:p-7 print:p-3">
            {/* Top Utility Row */}
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold text-[#2c3a32] print:text-[10px]">
              <div>Tel: {catalog.settings.companyPhone}</div>
              <div className="rounded border border-[#1b2821] px-2.5 py-0.5 text-[10.5px] font-extrabold uppercase tracking-[0.16em] text-[#111815] print:text-[9.5px]">
                Estimate / Quotation Bill
              </div>
              <div className="flex items-center gap-1.5">
                <span className="font-bold">Company PAN:</span>
                <PanBoxes pan={catalog.settings.companyPanVat} />
              </div>
            </div>

            {/* Real Company Letterhead */}
            <div className="mt-3 border-b-4 border-double border-[#1b2821] pb-3 text-center print:mt-1.5 print:pb-1.5">
              <h2 className="font-serif text-2xl font-black uppercase tracking-[0.06em] text-[#111815] sm:text-3xl print:text-xl">
                {catalog.settings.companyName}
              </h2>
              <p className="mt-0.5 text-sm font-bold text-[#1f2e26] print:text-[11px]">
                {catalog.settings.companyAddress}
              </p>
              <p className="mt-0.5 text-xs font-medium text-[#37473e] print:text-[10px]">
                Phone: <strong>{catalog.settings.companyPhone}</strong> &nbsp;|&nbsp; Email:{" "}
                <strong>{catalog.settings.companyEmail}</strong> &nbsp;|&nbsp; {openingHours}
              </p>
            </div>

            {/* Meta & Customer Ruled Lines */}
            <div className="mt-3 flex flex-wrap items-baseline justify-between gap-3 text-sm print:mt-1.5 print:text-[11px]">
              <div>
                <span className="font-bold text-[#111815]">Estimate Ref.: </span>
                <span className="border-b border-dotted border-[#4a5a51] px-2 font-mono font-bold">
                  AG-{new Date().getFullYear()}-{lengthM}X{widthM}
                </span>
              </div>
              <div>
                <span className="font-bold text-[#111815]">Date: </span>
                <span className="border-b border-dotted border-[#4a5a51] px-2 font-semibold">
                  {todayStr}
                </span>
              </div>
            </div>

            <div className="mt-2.5 space-y-2 text-sm print:mt-1.5 print:space-y-1 print:text-[11px]">
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-12">
                <div className="flex items-baseline gap-2 sm:col-span-7">
                  <span className="shrink-0 font-bold text-[#111815]">
                    M/s (Customer / Farm):
                  </span>
                  <div className="flex-1 border-b border-dotted border-[#4a5a51] px-1.5 font-bold text-[#111815]">
                    {customerName.trim() || "Cash / Walk-in Greenhouse Estimate"}
                  </div>
                </div>
                <div className="flex items-center gap-1.5 sm:col-span-5 sm:justify-end">
                  <span className="shrink-0 font-bold text-[#111815]">Buyer&apos;s PAN:</span>
                  <PanBoxes pan={customerPan} />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-2 sm:grid-cols-12">
                <div className="flex items-baseline gap-2 sm:col-span-8">
                  <span className="shrink-0 font-bold text-[#111815]">Site Location (Tole / District):</span>
                  <div className="flex-1 border-b border-dotted border-[#4a5a51] px-1.5">
                    {displayLocation}, Nepal
                  </div>
                </div>
                <div className="flex items-baseline gap-2 sm:col-span-4">
                  <span className="shrink-0 font-bold text-[#111815]">Contact:</span>
                  <div className="flex-1 border-b border-dotted border-[#4a5a51] px-1.5 font-mono">
                    {customerPhone.trim() || "—"}
                  </div>
                </div>
              </div>
            </div>

            {/* Greenhouse Spec Summary Box */}
            <div className="mt-3 border border-[#2b3830] bg-[#f7f5ec] px-3 py-1.5 text-xs text-[#18221d] print:mt-1.5 print:py-1 print:text-[10px]">
              <strong>Spec:</strong>{" "}
              <strong>
                {lengthM}m × {widthM}m ({result.areaSqm} m²)
              </strong>{" "}
              | Top:{" "}
              <strong>
                {topShape === "InverseV" ? "Inverse-V" : "Curved Arch"} ({result.roofSlopeDeg}° slope, Ridge {result.effectiveRidgeHeightM}m)
              </strong>{" "}
              | Frame: <strong>{pipeMaterialType}</strong> | Dams:{" "}
              <strong>
                {result.numDams} ({damWidthM}m / {damGapCm}cm gap)
              </strong>
            </div>

            {/* Compact Single-Page A4 Paper Bill Ledger Table */}
            <div className="mt-3 overflow-x-auto print:mt-1.5">
              <table className="paper-bill-table text-xs sm:text-[12.5px] print:text-[10px]">
                <thead>
                  <tr className="bg-[#eae7da] font-bold text-[#111815]">
                    <th className="px-1.5 py-1.5 text-center w-8 print:py-1">S.N.</th>
                    <th className="px-2.5 py-1.5 text-left print:py-1">
                      Particulars / Material &amp; Installation Details
                    </th>
                    <th className="px-2 py-1.5 text-center w-24 print:py-1">Qty / Area</th>
                    <th className="px-2 py-1.5 text-right w-24 print:py-1">Rate</th>
                    <th className="px-2.5 py-1.5 text-right w-28 print:py-1">Amount (Rs.)</th>
                  </tr>
                </thead>
                <tbody>
                  {result.lineItems.map((item, idx) => (
                    <tr key={item.id}>
                      <td className="px-1.5 py-1.5 text-center tabular-nums print:py-1">
                        {idx + 1}
                      </td>
                      <td className="px-2.5 py-1.5 print:py-1">
                        <div className="font-bold text-[#111815] leading-snug">{item.label}</div>
                        <div className="text-[11px] text-[#4a5a51] print:hidden">{item.detail}</div>
                      </td>
                      <td className="px-2 py-1.5 text-center font-semibold tabular-nums print:py-1">
                        {item.qtyLabel}
                      </td>
                      <td className="px-2 py-1.5 text-right tabular-nums print:py-1">
                        {item.unitRateLabel}
                      </td>
                      <td className="px-2.5 py-1.5 text-right font-bold tabular-nums print:py-1">
                        {formatNPR(item.amountNPR, { decimals: 2, prefix: "" })}
                      </td>
                    </tr>
                  ))}

                  <tr>
                    <td
                      colSpan={3}
                      rowSpan={3}
                      className="p-2.5 align-top bg-[#fcfbf6] print:p-1.5"
                    >
                      <div className="text-xs space-y-1.5 print:text-[9.5px] print:space-y-1">
                        <div>
                          <span className="font-bold uppercase text-[#111815]">
                            In Words:{" "}
                          </span>
                          <span className="border-b border-dotted border-[#4a5a51] font-semibold italic">
                            {result.amountInWords}
                          </span>
                        </div>
                        <div className="text-[11px] text-[#2c3a32] print:text-[9.5px]">
                          <strong>Unit Cost:</strong>{" "}
                          {formatNPR(result.costPerSqmNPR)}/sq.m ({formatNPR(result.costPerSqftNPR)}/sq.ft) · Validity: 30 days
                        </div>
                      </div>
                    </td>
                    <td className="px-2 py-1.5 text-right font-bold print:py-1">Sub-Total</td>
                    <td className="px-2.5 py-1.5 text-right font-bold tabular-nums print:py-1">
                      {formatNPR(result.subTotalNPR, { decimals: 2, prefix: "" })}
                    </td>
                  </tr>
                  <tr>
                    <td className="px-2 py-1.5 text-right font-semibold print:py-1">
                      VAT ({result.vatEnabled ? `${result.vatRatePercent}%` : "0%"})
                    </td>
                    <td className="px-2.5 py-1.5 text-right font-semibold tabular-nums print:py-1">
                      {formatNPR(result.vatAmountNPR, { decimals: 2, prefix: "" })}
                    </td>
                  </tr>
                  <tr className="bg-[#eae7da] text-sm font-black text-[#111815] print:text-[11px]">
                    <td className="px-2 py-2 text-right print:py-1">GRAND TOTAL (NPR)</td>
                    <td className="px-2.5 py-2 text-right tabular-nums underline decoration-double print:py-1">
                      {formatNPR(result.grandTotalNPR, { decimals: 2, prefix: "" })}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            {/* Official Ruled Remarks / कैफियत Block */}
            <div className="mt-3 border border-[#2b3830] bg-[#fcfbf6] px-3 py-2 text-xs text-[#18221d] print:mt-2 print:py-1 print:text-[9.5px] print-avoid-break">
              <p className="font-extrabold uppercase tracking-[0.08em] text-[#111815]">
                Remarks / कैफियत:
              </p>
              {billRemarks.trim() ? (
                <p className="mt-0.5 whitespace-pre-line leading-snug text-[#1f2e26]">
                  {billRemarks.trim()}
                </p>
              ) : (
                <div className="mt-1.5 space-y-2 pb-0.5">
                  <div className="border-b border-dotted border-[#4a5a51]" />
                  <div className="border-b border-dotted border-[#4a5a51]" />
                </div>
              )}
            </div>

            {/* Compact Single-Page A4 Stamp & Signatures */}
            <div className="mt-6 grid grid-cols-3 items-end gap-4 pt-2 text-xs text-[#18221d] print:mt-3 print:pt-1 print:text-[10px] print-avoid-break">
              <div>
                <div className="w-40 border-b border-dotted border-[#1b2821]" />
                <p className="mt-1 font-bold">Customer&apos;s Signature</p>
              </div>
              <div className="flex justify-center">
                <div className="flex h-14 w-14 items-center justify-center rounded-full border border-dashed border-[#8a948a] text-center text-[8.5px] font-semibold uppercase leading-tight text-[#718073] print:h-11 print:w-11">
                  Official
                  <br />
                  Stamp
                </div>
              </div>
              <div className="flex flex-col items-end text-right">
                <div className="w-44 border-b border-dotted border-[#1b2821]" />
                <p className="mt-1 font-bold">
                  For: {catalog.settings.companyName}
                </p>
                <p className="text-[10.5px] text-[#4a5a51] print:text-[9px]">Authorized Signatory</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ================================================================= */}
      {/* VIEW 3: 3-PAGE ENGINEERING ESTIMATE, MEASUREMENT BOOK & VISUAL    */}
      {/* ================================================================= */}
      {viewMode === "eng-estimate" && (
        <EngineeringEstimate3Page
          customerName={customerName}
          customerPan={customerPan}
          customerPhone={customerPhone}
          location={displayLocation}
          lengthM={lengthM}
          widthM={widthM}
          gutterHeightM={gutterHeightM}
          ridgeHeightM={result.effectiveRidgeHeightM}
          columnSpacingM={columnSpacingM}
          pipeMaterialType={pipeMaterialType}
          sidewallNetHeightM={sidewallNetHeightM}
          includeIrrigation={includeIrrigation}
          dripLinesPerDam={dripLinesPerDam}
          includeMotor={includeMotor}
          includeAutoMixture={includeAutoMixture}
          lumpsumNote={lumpsumNote}
          billRemarks={billRemarks}
          settings={catalog.settings}
          result={result}
          captured3DSnapshot={captured3DSnapshot}
          onPrintDocument={handlePrintEngEstimate}
        />
      )}
    </div>
  );
}
