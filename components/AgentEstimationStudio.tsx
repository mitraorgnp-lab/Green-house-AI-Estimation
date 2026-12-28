"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Check,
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
import {
  formatNPR,
  NEPAL_DISTRICTS,
  sqmToKatthaString,
  sqmToRopaniAanaString,
} from "@/lib/nepal-format";
import type { MasterCatalog, PipeMaterialType } from "@/lib/types";
import { AgentGreenhouseVisual } from "./AgentGreenhouseVisual";

interface AgentEstimationStudioProps {
  initialCatalog: MasterCatalog;
  databaseConnected: boolean;
}

const inputCls =
  "w-full rounded-xl border border-[#d2dccf] bg-[#fcfbf7] px-3.5 py-2.5 text-sm text-[#153d2b] placeholder:text-[#8d9a8e] transition focus:border-[#398052] focus:bg-white focus:outline-none";

const labelCls = "block text-xs font-bold text-[#3f5547] mb-1.5";

const LOCAL_RATES_KEY = "aagami_agent_admin_rates_v1";

export function AgentEstimationStudio({
  initialCatalog,
  databaseConnected,
}: AgentEstimationStudioProps) {
  const [catalog, setCatalog] = useState<MasterCatalog>(initialCatalog);
  const [showAdminDrawer, setShowAdminDrawer] = useState(false);
  const [savingAdmin, setSavingAdmin] = useState(false);
  const [adminToast, setAdminToast] = useState<string | null>(null);

  // Load local admin rate overrides when DB is not connected (preview deployments)
  useEffect(() => {
    if (databaseConnected) return;
    try {
      const saved = localStorage.getItem(LOCAL_RATES_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && parsed.settings) {
          setCatalog((prev) => ({
            ...prev,
            polymers: parsed.polymers ?? prev.polymers,
            meshes: parsed.meshes ?? prev.meshes,
            sensors: parsed.sensors ?? prev.sensors,
            settings: { ...prev.settings, ...parsed.settings },
          }));
        }
      }
    } catch {
      // ignore invalid storage
    }
  }, [databaseConnected]);

  // 1. Location, Area & Dams
  const [location, setLocation] = useState("Kavrepalanchok");
  const [siteLocality, setSiteLocality] = useState("");
  const [lengthM, setLengthM] = useState(24);
  const [widthM, setWidthM] = useState(8);
  const [gutterHeightM, setGutterHeightM] = useState(3.0);
  const [ridgeHeightM, setRidgeHeightM] = useState(4.5);
  const [columnSpacingM, setColumnSpacingM] = useState(3.0);
  const [damWidthM, setDamWidthM] = useState(
    initialCatalog.settings.defaultDamWidthM ?? 1.0
  );
  const [damGapCm, setDamGapCm] = useState(
    initialCatalog.settings.defaultDamGapCm ?? 40
  );

  // 2. Top Shape, Pipe & Polymer (Seal Polymer GSM vs UV Polymer micron)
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

  // 3. Jali / Insect Net (Optional: "NONE" or Mesh ID)
  const [jaliId, setJaliId] = useState<string>("NONE");
  const [sidewallNetHeightM, setSidewallNetHeightM] = useState(2.0);

  // 4. Irrigation, Motor, Auto Mixture & Multi-select Sensors
  const [includeIrrigation, setIncludeIrrigation] = useState(true);
  const [dripLinesPerDam, setDripLinesPerDam] = useState(2);
  const [includeMotor, setIncludeMotor] = useState(false);
  const [includeAutoMixture, setIncludeAutoMixture] = useState(false);
  const [selectedSensors, setSelectedSensors] = useState<SelectedSensorQty[]>([]);

  // 5. Lumpsum (लमसम्) & VAT
  const [lumpsumNPR, setLumpsumNPR] = useState(10000);
  const [lumpsumNote, setLumpsumNote] = useState(
    "Small irons, थाक्रा (stakes), binding wire & consumables"
  );
  const [includeVat, setIncludeVat] = useState(
    initialCatalog.settings.vatEnabledByDefault ?? true
  );

  // Sensor multi-select helpers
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

  // Quick Area preset helper
  const applyAreaPreset = (targetSqm: number) => {
    const w = targetSqm <= 120 ? 6 : targetSqm >= 400 ? 16 : 8;
    const l = Math.max(6, Math.round(targetSqm / w));
    setWidthM(w);
    setLengthM(l);
  };

  // Live automated calculation
  const result = useMemo(
    () =>
      calculateAgentEstimation(
        {
          location: siteLocality ? `${siteLocality}, ${location}` : location,
          lengthM,
          widthM,
          gutterHeightM,
          ridgeHeightM,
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
      location,
      siteLocality,
      lengthM,
      widthM,
      gutterHeightM,
      ridgeHeightM,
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

  // Admin quick default price update handler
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
        localStorage.setItem(LOCAL_RATES_KEY, JSON.stringify(catalog));
      }
      setAdminToast("Default admin rates saved.");
      setTimeout(() => setAdminToast(null), 3000);
      setShowAdminDrawer(false);
    } catch {
      setAdminToast("Saved locally for this session.");
      setTimeout(() => setAdminToast(null), 3000);
    } finally {
      setSavingAdmin(false);
    }
  };

  const displayLocation = siteLocality ? `${siteLocality}, ${location}` : location;

  return (
    <div className="space-y-8">
      {/* Editorial Header */}
      <div className="no-print flex flex-col justify-between gap-5 border-b border-[#dce4d8] pb-7 md:flex-row md:items-end">
        <div className="max-w-2xl">
          <p className="text-xs font-extrabold uppercase tracking-[0.2em] text-[#6c8b6c]">
            Field Agent Tool
          </p>
          <h1 className="mt-2.5 text-3xl font-extrabold tracking-tight text-[#153d2b] sm:text-4xl">
            Agent Estimation
          </h1>
          <p className="mt-2.5 text-sm leading-7 text-[#617263]">
            Quick field greenhouse estimator — enter location &amp; size to auto-calculate dams, pipes, M15 मसला, top polymer (GSM/micron), optional jali, sensors, lumpsum, and total installation price.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => setShowAdminDrawer((s) => !s)}
            className="inline-flex items-center gap-2 rounded-full border border-[#b9cbb9] bg-white/80 px-4 py-2.5 text-xs font-bold text-[#244b32] transition hover:bg-white"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            Admin Default Rates
          </button>
          <Link
            href="/master-data"
            className="inline-flex items-center gap-2 rounded-full border border-[#dce4d8] bg-[#f1f5ed] px-4 py-2.5 text-xs font-bold text-[#244b32] transition hover:bg-[#e4eddd]"
          >
            <Settings2 className="h-3.5 w-3.5" />
            Full Rate Master
          </Link>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 rounded-full bg-[#153d2b] px-5 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-[#287a50]"
          >
            <Printer className="h-3.5 w-3.5" />
            Print / PDF
          </button>
        </div>
      </div>

      {adminToast && (
        <div className="no-print rounded-2xl border border-[#c0d5bc] bg-[#e4eddd] px-5 py-3 text-xs font-bold text-[#153d2b]">
          {adminToast}
        </div>
      )}

      {/* Admin Quick Default Price Editor Panel */}
      {showAdminDrawer && (
        <section className="no-print rounded-[1.75rem] border border-[#cbd9c9] bg-[#f1f5ed] p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#dce4d8] pb-3.5">
            <div>
              <p className="text-[10px] font-extrabold uppercase tracking-[0.18em] text-[#6c8b6c]">
                Admin Controls
              </p>
              <h2 className="text-base font-extrabold text-[#153d2b]">
                Default Unit Rates &amp; Allowances (Area &amp; Qty Stay Automated)
              </h2>
            </div>
            <button
              type="button"
              onClick={() => setShowAdminDrawer(false)}
              className="text-xs font-bold text-[#506557] hover:text-[#153d2b]"
            >
              Close
            </button>
          </div>

          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
            <div>
              <label className={labelCls}>M15 मसला / Footing</label>
              <input
                type="number"
                value={catalog.settings.m15RatePerFootingNPR ?? 650}
                onChange={(e) =>
                  setCatalog((prev) => ({
                    ...prev,
                    settings: {
                      ...prev.settings,
                      m15RatePerFootingNPR: Number(e.target.value),
                    },
                  }))
                }
                className="w-full rounded-xl border border-[#cbd9c9] bg-white px-3 py-2 text-sm font-bold tabular-nums"
              />
            </div>
            <div>
              <label className={labelCls}>Install Rate / m²</label>
              <input
                type="number"
                value={catalog.settings.laborRateNPR}
                onChange={(e) =>
                  setCatalog((prev) => ({
                    ...prev,
                    settings: {
                      ...prev.settings,
                      laborRateNPR: Number(e.target.value),
                    },
                  }))
                }
                className="w-full rounded-xl border border-[#cbd9c9] bg-white px-3 py-2 text-sm font-bold tabular-nums"
              />
            </div>
            <div>
              <label className={labelCls}>Polymer Extra %</label>
              <input
                type="number"
                step="1"
                value={catalog.settings.polymerExtraAllowancePct ?? 12}
                onChange={(e) =>
                  setCatalog((prev) => ({
                    ...prev,
                    settings: {
                      ...prev.settings,
                      polymerExtraAllowancePct: Number(e.target.value),
                    },
                  }))
                }
                className="w-full rounded-xl border border-[#cbd9c9] bg-white px-3 py-2 text-sm font-bold tabular-nums"
              />
            </div>
            <div>
              <label className={labelCls}>Motor Pump (NPR)</label>
              <input
                type="number"
                value={catalog.settings.motorPumpRateNPR ?? 18500}
                onChange={(e) =>
                  setCatalog((prev) => ({
                    ...prev,
                    settings: {
                      ...prev.settings,
                      motorPumpRateNPR: Number(e.target.value),
                    },
                  }))
                }
                className="w-full rounded-xl border border-[#cbd9c9] bg-white px-3 py-2 text-sm font-bold tabular-nums"
              />
            </div>
            <div>
              <label className={labelCls}>Auto Mixture (NPR)</label>
              <input
                type="number"
                value={catalog.settings.autoMixtureRateNPR ?? 24000}
                onChange={(e) =>
                  setCatalog((prev) => ({
                    ...prev,
                    settings: {
                      ...prev.settings,
                      autoMixtureRateNPR: Number(e.target.value),
                    },
                  }))
                }
                className="w-full rounded-xl border border-[#cbd9c9] bg-white px-3 py-2 text-sm font-bold tabular-nums"
              />
            </div>
            <div className="flex items-end">
              <button
                type="button"
                disabled={savingAdmin}
                onClick={handleSaveAdminQuickRates}
                className="w-full rounded-full bg-[#153d2b] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#287a50] disabled:opacity-60"
              >
                {savingAdmin ? "Saving..." : "Save Defaults"}
              </button>
            </div>
          </div>
        </section>
      )}

      {/* Main Split Workspace */}
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 items-start">
        {/* LEFT COLUMN: Field Agent Inputs (Hidden when printing clean estimate sheet) */}
        <div className="no-print lg:col-span-7 space-y-6">
          {/* =============================================================== */}
          {/* 01 · LOCATION, AREA, DAMS & GAPS + PIPES & M15 मसला */}
          {/* =============================================================== */}
          <section className="rounded-[1.75rem] border border-[#e0e7dc] bg-white/85 p-6 shadow-sm sm:p-7 space-y-6">
            <div className="flex flex-wrap items-end justify-between gap-3 border-b border-[#e5ebe0] pb-4">
              <div>
                <span className="text-[11px] font-extrabold uppercase tracking-[0.18em] text-[#6c8b6c]">
                  01 · Site, Area &amp; Dams
                </span>
                <h2 className="mt-1 text-lg font-extrabold text-[#153d2b]">
                  Location, Dimensions &amp; Dam Layout (ड्याङ)
                </h2>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {[100, 200, 300, 500].map((sqm) => (
                  <button
                    key={sqm}
                    type="button"
                    onClick={() => applyAreaPreset(sqm)}
                    className="rounded-full border border-[#dce4d8] bg-[#f6f4ec] px-3 py-1 text-[11px] font-bold text-[#244b32] hover:bg-[#e4eddd]"
                  >
                    {sqm} m²
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className={labelCls}>District / Location</label>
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
              <div>
                <label className={labelCls}>Site Locality / Village (Optional)</label>
                <input
                  type="text"
                  placeholder="e.g. Panchkhal-04, Tamaghat"
                  value={siteLocality}
                  onChange={(e) => setSiteLocality(e.target.value)}
                  className={inputCls}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
              <div>
                <label className={labelCls}>Length (m)</label>
                <input
                  type="number"
                  min={4}
                  step="0.5"
                  value={lengthM}
                  onChange={(e) => setLengthM(Number(e.target.value))}
                  className={`${inputCls} font-bold tabular-nums`}
                />
              </div>
              <div>
                <label className={labelCls}>Width (m)</label>
                <input
                  type="number"
                  min={3}
                  step="0.5"
                  value={widthM}
                  onChange={(e) => setWidthM(Number(e.target.value))}
                  className={`${inputCls} font-bold tabular-nums`}
                />
              </div>
              <div>
                <label className={labelCls}>Gutter Ht (m)</label>
                <input
                  type="number"
                  min={2}
                  step="0.1"
                  value={gutterHeightM}
                  onChange={(e) => setGutterHeightM(Number(e.target.value))}
                  className={`${inputCls} tabular-nums`}
                />
              </div>
              <div>
                <label className={labelCls}>Ridge Ht (m)</label>
                <input
                  type="number"
                  min={2.6}
                  step="0.1"
                  value={ridgeHeightM}
                  onChange={(e) => setRidgeHeightM(Number(e.target.value))}
                  className={`${inputCls} tabular-nums`}
                />
              </div>
            </div>

            {/* Automated Area + Pipe + M15 Strip */}
            <div className="grid grid-cols-2 gap-3 rounded-2xl border border-[#dce4d8] bg-[#f8f7f1] p-4 sm:grid-cols-4">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-[#6c8b6c]">
                  Total Area
                </p>
                <p className="mt-1 text-base font-extrabold text-[#153d2b] tabular-nums">
                  {result.areaSqm} m²
                </p>
                <p className="text-[11px] text-[#718073]">
                  {sqmToRopaniAanaString(result.areaSqm)}
                </p>
              </div>
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-[#6c8b6c]">
                  Pipes ({pipeMaterialType})
                </p>
                <p className="mt-1 text-base font-extrabold text-[#153d2b] tabular-nums">
                  {result.totalPipes6mPcs} pcs
                </p>
                <p className="text-[11px] text-[#718073]">
                  {result.totalColumns} cols · {result.totalPipeLengthM}m
                </p>
              </div>
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-[#6c8b6c]">
                  M15 मसला
                </p>
                <p className="mt-1 text-base font-extrabold text-[#153d2b] tabular-nums">
                  {result.m15FootingsCount} pits
                </p>
                <p className="text-[11px] text-[#718073]">
                  {result.m15ConcreteVolumeM3} m³ · ~{result.m15CementBags} bags
                </p>
              </div>
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-[#6c8b6c]">
                  Kattha Equiv
                </p>
                <p className="mt-1 text-base font-extrabold text-[#153d2b] tabular-nums">
                  {sqmToKatthaString(result.areaSqm)}
                </p>
                <p className="text-[11px] text-[#718073]">
                  {result.areaSqft.toFixed(0)} ft²
                </p>
              </div>
            </div>

            {/* Dams (1m default) & Gap (40cm default) Auto-Calculator */}
            <div className="rounded-2xl border border-[#cbd9c9] bg-[#f1f5ed] p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-xs font-extrabold text-[#153d2b]">
                    Dams (Raised Beds / ड्याङ) &amp; Pathway Gap
                  </p>
                  <p className="text-xs text-[#617263]">
                    Default 1.0m dam width &amp; 40 cm gap — adjust either to recalculate dams instantly
                  </p>
                </div>
                <span className="rounded-full bg-[#153d2b] px-4 py-1.5 text-sm font-extrabold text-[#d7edc9] tabular-nums">
                  {result.numDams} Dams
                </span>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label className={labelCls}>Dam Width (m)</label>
                  <input
                    type="number"
                    min={0.5}
                    max={2.5}
                    step="0.1"
                    value={damWidthM}
                    onChange={(e) => setDamWidthM(Number(e.target.value))}
                    className="w-full rounded-xl border border-[#cbd9c9] bg-white px-3.5 py-2 text-sm font-bold tabular-nums"
                  />
                </div>
                <div>
                  <label className={labelCls}>Gap Between Dams (cm)</label>
                  <input
                    type="number"
                    min={20}
                    max={120}
                    step="5"
                    value={damGapCm}
                    onChange={(e) => setDamGapCm(Number(e.target.value))}
                    className="w-full rounded-xl border border-[#cbd9c9] bg-white px-3.5 py-2 text-sm font-bold tabular-nums"
                  />
                </div>
                <div>
                  <label className={labelCls}>Pipe Spacing (≤ 3.0m)</label>
                  <select
                    value={columnSpacingM}
                    onChange={(e) => setColumnSpacingM(Number(e.target.value))}
                    className="w-full rounded-xl border border-[#cbd9c9] bg-white px-3 py-2 text-sm font-bold"
                  >
                    <option value={2.0}>2.0m (Windy)</option>
                    <option value={2.5}>2.5m (Reinforced)</option>
                    <option value={3.0}>3.0m (Standard)</option>
                  </select>
                </div>
              </div>

              {/* Visual Dam & Gap Cross-Bar */}
              <div className="rounded-xl bg-white/90 p-3 border border-[#dce4d8]">
                <div className="flex items-center gap-1.5 overflow-hidden">
                  {Array.from({ length: Math.min(result.numDams, 10) }, (_, idx) => (
                    <React.Fragment key={idx}>
                      <div className="flex-1 rounded-md bg-[#7a6149] py-2 text-center text-[10px] font-bold text-white min-w-[36px]">
                        D{idx + 1} ({damWidthM}m)
                      </div>
                      {idx < Math.min(result.numDams, 10) - 1 && (
                        <div className="shrink-0 text-[9px] font-bold text-[#617263] px-0.5">
                          {damGapCm}cm
                        </div>
                      )}
                    </React.Fragment>
                  ))}
                </div>
                <p className="mt-2 text-[11px] text-[#617263]">
                  Each dam runs <strong>{result.damLengthM}m</strong> long · Net crop bed area{" "}
                  <strong className="text-[#153d2b]">
                    {result.totalDamAreaSqm} m² ({result.effectivePlantingPct}% of floor)
                  </strong>
                </p>
              </div>
            </div>
          </section>

          {/* =============================================================== */}
          {/* 02 · TOP SHAPE (CURVE vs INVERSE V) & POLYMER (SEAL GSM / UV MICRON) */}
          {/* =============================================================== */}
          <section className="rounded-[1.75rem] border border-[#e0e7dc] bg-white/85 p-6 shadow-sm sm:p-7 space-y-6">
            <div className="border-b border-[#e5ebe0] pb-4">
              <span className="text-[11px] font-extrabold uppercase tracking-[0.18em] text-[#6c8b6c]">
                02 · Roof Structure &amp; Top Polymer
              </span>
              <h2 className="mt-1 text-lg font-extrabold text-[#153d2b]">
                Top Shape (Curve or Inverse V) &amp; Polymer Cover
              </h2>
            </div>

            {/* Curve vs Inverse V + GI vs MS Pipe */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {(
                [
                  {
                    id: "Curve",
                    title: "Curve Top (Arch Tunnel)",
                    desc: "Smooth curved hoops — ideal rain run-off & diffused daylight.",
                  },
                  {
                    id: "InverseV",
                    title: "Inverse V Top (Gable /\\)",
                    desc: "Sharp pitched inverse-V roof with tie beam & ridge king post.",
                  },
                ] as const
              ).map((opt) => {
                const active = topShape === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setTopShape(opt.id)}
                    className={`flex items-start gap-3.5 rounded-2xl border p-4 text-left transition ${
                      active
                        ? "border-[#153d2b] bg-[#eaf1e6]"
                        : "border-[#e0e7dc] bg-[#fcfbf7] hover:border-[#b6cdb6]"
                    }`}
                  >
                    <svg
                      viewBox="0 0 76 52"
                      className="h-11 w-14 shrink-0 rounded-xl border border-[#dce4d8] bg-white p-1"
                    >
                      {opt.id === "InverseV" ? (
                        <path
                          d="M 8 44 L 8 24 L 38 6 L 68 24 L 68 44"
                          fill="none"
                          stroke={active ? "#153d2b" : "#617263"}
                          strokeWidth="3.2"
                          strokeLinejoin="round"
                        />
                      ) : (
                        <path
                          d="M 8 44 L 8 26 Q 38 -2 68 26 L 68 44"
                          fill="none"
                          stroke={active ? "#153d2b" : "#617263"}
                          strokeWidth="3.2"
                          strokeLinejoin="round"
                        />
                      )}
                    </svg>
                    <div className="flex-1">
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-extrabold text-[#153d2b]">
                          {opt.title}
                        </span>
                        {active && <Check className="h-4 w-4 text-[#287a50]" />}
                      </div>
                      <p className="mt-1 text-xs leading-5 text-[#617263]">
                        {opt.desc}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Steel Pipe Material Choice */}
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-[#f8f7f1] px-4 py-3 border border-[#e0e7dc]">
              <span className="text-xs font-extrabold text-[#153d2b]">
                Structure Pipe Material
              </span>
              <div className="flex gap-2">
                {(["GI Pipe", "MS Pipe"] as const).map((mat) => (
                  <button
                    key={mat}
                    type="button"
                    onClick={() => setPipeMaterialType(mat)}
                    className={`rounded-full px-4 py-1.5 text-xs font-bold transition ${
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

            {/* Automated Polymer Area Readout (incl. Bending & Tightening) */}
            <div className="rounded-2xl border border-[#cbd9c9] bg-[#f1f5ed] p-4 space-y-3">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <span className="text-xs font-extrabold text-[#153d2b]">
                  Auto-Calculated Polymer Top Area
                </span>
                <span className="text-lg font-extrabold text-[#287a50] tabular-nums">
                  {result.totalPolymerAreaSqm} sq.m
                </span>
              </div>
              <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-[#506557]">
                <span>
                  Net top surface: <strong>{result.netPolymerAreaSqm} m²</strong>
                </span>
                <span>·</span>
                <span>
                  Extra for bending, tightening &amp; overlap:{" "}
                  <strong className="text-[#153d2b]">
                    +{result.extraBendingTighteningSqm} m²
                  </strong>
                </span>
              </div>
            </div>

            {/* Polymer Category Switcher: Seal Polymer (GSM) vs UV Polymer (micron) */}
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="text-xs font-extrabold text-[#153d2b]">
                  Select Polymer Type &amp; Unit
                </label>
                <div className="inline-flex rounded-full border border-[#dce4d8] bg-[#f6f4ec] p-1">
                  {(
                    [
                      { id: "UV Polymer", label: "UV Polymer (micron)" },
                      { id: "Seal Polymer", label: "Seal Polymer (GSM)" },
                    ] as const
                  ).map((fam) => (
                    <button
                      key={fam.id}
                      type="button"
                      onClick={() => handlePolymerFamilyChange(fam.id)}
                      className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                        polymerFamily === fam.id
                          ? "bg-[#153d2b] text-white"
                          : "text-[#506557] hover:text-[#153d2b]"
                      }`}
                    >
                      {fam.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {familyPolymers.map((poly) => {
                  const active = polymerId === poly.id;
                  const unitLabel = `${poly.specValue ?? poly.thicknessMicron} ${poly.specUnit || (polymerFamily === "Seal Polymer" ? "GSM" : "micron")}`;
                  return (
                    <button
                      key={poly.id}
                      type="button"
                      onClick={() => setPolymerId(poly.id)}
                      className={`rounded-2xl border p-3.5 text-left transition ${
                        active
                          ? "border-[#153d2b] bg-[#eaf1e6]"
                          : "border-[#e0e7dc] bg-[#fcfbf7] hover:border-[#b6cdb6]"
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <span className="text-xs font-extrabold text-[#153d2b]">
                          {poly.name}
                        </span>
                        <span className="shrink-0 rounded-full bg-white px-2 py-0.5 font-mono text-[10px] font-bold text-[#398052] border border-[#dce4d8]">
                          {unitLabel}
                        </span>
                      </div>
                      <div className="mt-2 flex items-center justify-between text-xs">
                        <span className="text-[#617263]">
                          {formatNPR(poly.ratePerSqmNPR, { decimals: 0 })}/sq.m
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

          {/* =============================================================== */}
          {/* 03 · JALI / MESH TYPE (OPTIONAL — NONE OR OTHERS) */}
          {/* =============================================================== */}
          <section className="rounded-[1.75rem] border border-[#e0e7dc] bg-white/85 p-6 shadow-sm sm:p-7 space-y-5">
            <div className="flex flex-wrap items-end justify-between gap-3 border-b border-[#e5ebe0] pb-4">
              <div>
                <span className="text-[11px] font-extrabold uppercase tracking-[0.18em] text-[#6c8b6c]">
                  03 · Jali / Insect Net (Optional)
                </span>
                <h2 className="mt-1 text-lg font-extrabold text-[#153d2b]">
                  Sidewall &amp; Gable Jali (जाली)
                </h2>
              </div>
              {result.hasJali && (
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-[#506557]">
                    Side Net Ht (m)
                  </span>
                  <input
                    type="number"
                    min={0.5}
                    max={gutterHeightM}
                    step="0.2"
                    value={sidewallNetHeightM}
                    onChange={(e) => setSidewallNetHeightM(Number(e.target.value))}
                    className="w-20 rounded-xl border border-[#cbd9c9] bg-[#fcfbf7] px-2.5 py-1.5 text-xs font-bold tabular-nums"
                  />
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {/* Explicit NONE option */}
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
                  <span className="text-xs font-extrabold text-[#153d2b]">
                    None (No Jali / Open Sides)
                  </span>
                  {jaliId === "NONE" && <Check className="h-4 w-4 text-[#287a50]" />}
                </div>
                <p className="mt-1 text-[11px] text-[#617263]">
                  Not compulsory — 0 sq.m · NPR 0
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
                      <span className="text-xs font-extrabold text-[#153d2b]">
                        {mesh.name}
                      </span>
                      {active && <Check className="h-4 w-4 text-[#287a50]" />}
                    </div>
                    <p className="mt-1 text-[11px] text-[#617263]">
                      {mesh.meshCategory} · {formatNPR(mesh.ratePerSqmNPR, { decimals: 0 })}/sq.m
                    </p>
                  </button>
                );
              })}
            </div>

            {result.hasJali && (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-[#f1f5ed] px-4 py-3 text-xs text-[#244b32] border border-[#dce4d8]">
                <span>
                  Calculated Jali Area: <strong>{result.jaliAreaSqm} sq.m</strong> (sidewalls + gables + 8% overlap)
                </span>
                <strong className="text-sm text-[#153d2b] tabular-nums">
                  {formatNPR(result.jaliCostNPR, { decimals: 0 })}
                </strong>
              </div>
            )}
          </section>

          {/* =============================================================== */}
          {/* 04 · IRRIGATION, MOTOR, AUTO MIXTURE & MULTI-SELECT SENSORS */}
          {/* =============================================================== */}
          <section className="rounded-[1.75rem] border border-[#e0e7dc] bg-white/85 p-6 shadow-sm sm:p-7 space-y-6">
            <div className="border-b border-[#e5ebe0] pb-4">
              <span className="text-[11px] font-extrabold uppercase tracking-[0.18em] text-[#6c8b6c]">
                04 · Irrigation, Automation &amp; Sensors
              </span>
              <h2 className="mt-1 text-lg font-extrabold text-[#153d2b]">
                Irrigation, Motor, Auto Mixture &amp; Multi-Select Sensors
              </h2>
            </div>

            {/* Irrigation / Motor / Auto Mixture Toggles */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <label className="flex flex-col justify-between rounded-2xl border border-[#dce4d8] bg-[#f8f7f1] p-4 cursor-pointer">
                <div className="flex items-start justify-between gap-2">
                  <span className="text-xs font-extrabold text-[#153d2b]">
                    Drip Irrigation
                  </span>
                  <input
                    type="checkbox"
                    checked={includeIrrigation}
                    onChange={(e) => setIncludeIrrigation(e.target.checked)}
                    className="h-4 w-4 rounded accent-[#153d2b]"
                  />
                </div>
                <p className="mt-2 text-[11px] text-[#617263]">
                  {includeIrrigation
                    ? `${result.numDams} dams (${result.dripLateralMeters}m)`
                    : "Not included"}
                </p>
                {includeIrrigation && (
                  <div className="mt-2 flex items-center justify-between text-[11px] font-bold text-[#287a50]">
                    <span>Lines/dam:</span>
                    <select
                      value={dripLinesPerDam}
                      onChange={(e) => setDripLinesPerDam(Number(e.target.value))}
                      className="rounded-lg border border-[#cbd9c9] bg-white px-2 py-0.5 text-xs text-[#153d2b]"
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
                  <span className="text-xs font-extrabold text-[#153d2b]">
                    Water Motor
                  </span>
                  <input
                    type="checkbox"
                    checked={includeMotor}
                    onChange={(e) => setIncludeMotor(e.target.checked)}
                    className="h-4 w-4 rounded accent-[#153d2b]"
                  />
                </div>
                <p className="mt-2 text-[11px] text-[#617263]">
                  1 HP Irrigation Pump
                </p>
                <p className="mt-2 text-xs font-extrabold text-[#153d2b] tabular-nums">
                  {formatNPR(catalog.settings.motorPumpRateNPR ?? 18500, {
                    decimals: 0,
                  })}
                </p>
              </label>

              <label className="flex flex-col justify-between rounded-2xl border border-[#dce4d8] bg-[#f8f7f1] p-4 cursor-pointer">
                <div className="flex items-start justify-between gap-2">
                  <span className="text-xs font-extrabold text-[#153d2b]">
                    Auto Mixture
                  </span>
                  <input
                    type="checkbox"
                    checked={includeAutoMixture}
                    onChange={(e) => setIncludeAutoMixture(e.target.checked)}
                    className="h-4 w-4 rounded accent-[#153d2b]"
                  />
                </div>
                <p className="mt-2 text-[11px] text-[#617263]">
                  Auto fertilizer dosing unit
                </p>
                <p className="mt-2 text-xs font-extrabold text-[#153d2b] tabular-nums">
                  {formatNPR(catalog.settings.autoMixtureRateNPR ?? 24000, {
                    decimals: 0,
                  })}
                </p>
              </label>
            </div>

            {/* Multi-select Sensors */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <label className="text-xs font-extrabold text-[#153d2b]">
                  Sensors Needed (Choose Multiple Items)
                </label>
                {result.sensorsSubtotalNPR > 0 && (
                  <span className="text-xs font-extrabold text-[#287a50] tabular-nums">
                    Sensors: {formatNPR(result.sensorsSubtotalNPR, { decimals: 0 })}
                  </span>
                )}
              </div>

              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {sensorList.map((sensor) => {
                  const qty = getSensorQty(sensor.id);
                  const selected = qty > 0;
                  return (
                    <div
                      key={sensor.id}
                      className={`rounded-2xl border p-3.5 transition ${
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
                          <div className="text-xs font-extrabold text-[#153d2b]">
                            {sensor.name}
                          </div>
                          <div className="mt-0.5 text-[11px] text-[#617263]">
                            {sensor.category} ·{" "}
                            {formatNPR(sensor.rateNPR, { decimals: 0 })}/{sensor.unit}
                          </div>
                        </button>

                        {selected ? (
                          <div className="flex items-center gap-1 rounded-full bg-white px-1.5 py-0.5 border border-[#cbd9c9]">
                            <button
                              type="button"
                              onClick={() => setSensorQty(sensor.id, qty - 1)}
                              className="rounded-full p-1 text-[#506557] hover:bg-[#f1f5ed]"
                              aria-label="Decrease sensor quantity"
                            >
                              <Minus className="h-3 w-3" />
                            </button>
                            <span className="min-w-[18px] text-center text-xs font-extrabold text-[#153d2b] tabular-nums">
                              {qty}
                            </span>
                            <button
                              type="button"
                              onClick={() => setSensorQty(sensor.id, qty + 1)}
                              className="rounded-full p-1 text-[#506557] hover:bg-[#f1f5ed]"
                              aria-label="Increase sensor quantity"
                            >
                              <Plus className="h-3 w-3" />
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => toggleSensor(sensor.id)}
                            className="rounded-full border border-[#cbd9c9] bg-white px-3 py-1 text-[11px] font-bold text-[#244b32] hover:bg-[#153d2b] hover:text-white"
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

          {/* =============================================================== */}
          {/* 05 · LUMPSUM / लमसम् (SMALL ITEMS WITHOUT FULL DETAILS) */}
          {/* =============================================================== */}
          <section className="rounded-[1.75rem] border border-[#e0e7dc] bg-white/85 p-6 shadow-sm sm:p-7 space-y-5">
            <div className="flex flex-wrap items-end justify-between gap-2 border-b border-[#e5ebe0] pb-4">
              <div>
                <span className="text-[11px] font-extrabold uppercase tracking-[0.18em] text-[#6c8b6c]">
                  05 · Lumpsum &amp; Tax
                </span>
                <h2 className="mt-1 text-lg font-extrabold text-[#153d2b]">
                  Lumpsum / लमसम् (Small Irons, थाक्रा &amp; Misc)
                </h2>
              </div>
              <div className="flex gap-1.5">
                {[0, 5000, 10000, 20000].map((amt) => (
                  <button
                    key={amt}
                    type="button"
                    onClick={() => setLumpsumNPR(amt)}
                    className="rounded-full border border-[#dce4d8] bg-[#f6f4ec] px-3 py-1 text-[11px] font-bold text-[#244b32] hover:bg-[#e4eddd]"
                  >
                    {amt === 0 ? "Clear" : `+${(amt / 1000).toFixed(0)}k`}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className={labelCls}>Lumpsum Amount (NPR)</label>
                <input
                  type="number"
                  min={0}
                  step="500"
                  value={lumpsumNPR}
                  onChange={(e) => setLumpsumNPR(Number(e.target.value))}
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

            <label className="flex items-center justify-between rounded-2xl border border-[#cbd9c9] bg-[#eaf1e6] px-4 py-3.5 cursor-pointer">
              <div>
                <span className="block text-sm font-extrabold text-[#153d2b]">
                  Include 13% Nepal VAT
                </span>
                <span className="text-xs text-[#506557]">
                  Toggle OFF for VAT-exempt farmer estimates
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

        {/* RIGHT COLUMN: Code-Designed Visual + Total Installation Price Sheet */}
        <aside className="lg:col-span-5 lg:sticky lg:top-[96px] space-y-6 print-container">
          {/* Code-Designed Greenhouse Illustration */}
          <div className="rounded-[1.75rem] border border-[#e0e7dc] bg-white/90 p-5 shadow-sm print-avoid-break">
            <AgentGreenhouseVisual
              location={displayLocation}
              lengthM={lengthM}
              widthM={widthM}
              gutterHeightM={gutterHeightM}
              ridgeHeightM={ridgeHeightM}
              pipeMaterialType={pipeMaterialType}
              includeIrrigation={includeIrrigation}
              dripLinesPerDam={dripLinesPerDam}
              includeMotor={includeMotor}
              includeAutoMixture={includeAutoMixture}
              result={result}
            />
          </div>

          {/* Complete Installation Price Breakdown Ledger */}
          <div className="rounded-[1.75rem] bg-[#153d2b] p-6 text-white shadow-xl shadow-[#153d2b]/10 space-y-5 print-avoid-break">
            <div className="flex items-baseline justify-between border-b border-white/15 pb-3.5">
              <div>
                <p className="text-[10px] font-extrabold uppercase tracking-[0.2em] text-[#a9cba5]">
                  Installation Estimate · {displayLocation}
                </p>
                <h3 className="mt-1 text-lg font-extrabold text-white">
                  Total Installation Cost
                </h3>
              </div>
              <span className="rounded-full bg-white/10 px-3 py-1 text-xs font-bold text-[#d7edc9] tabular-nums">
                {result.areaSqm} m²
              </span>
            </div>

            <div className="space-y-2.5 text-xs">
              {result.lineItems.map((line) => (
                <div
                  key={line.id}
                  className="flex items-start justify-between gap-3 border-b border-white/10 pb-2"
                >
                  <div className="min-w-0">
                    <p className="font-bold text-white">{line.label}</p>
                    <p className="text-[11px] text-[#b4c7b6] leading-4 mt-0.5">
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
                <span className="text-[11px] font-extrabold uppercase tracking-[0.16em]">
                  Total Installation Price
                </span>
                <span className="text-2xl font-extrabold tracking-tight tabular-nums">
                  {formatNPR(result.grandTotalNPR, { decimals: 0 })}
                </span>
              </div>
              <div className="mt-1.5 flex items-center justify-between text-xs font-semibold text-[#28563a]">
                <span>
                  {formatNPR(result.costPerSqmNPR, { decimals: 0 })}/m²
                </span>
                <span>
                  {formatNPR(result.costPerSqftNPR, { decimals: 0 })}/ft²
                </span>
              </div>
              <p className="mt-2.5 border-t border-[#153d2b]/15 pt-2 text-[11px] leading-5 text-[#244b32]">
                {result.amountInWords}
              </p>
            </div>

            <div className="no-print flex items-center justify-between pt-1 text-[11px] text-[#a9cba5]">
              <span>All areas, dams &amp; pipes auto-calculated</span>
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
                className="inline-flex items-center gap-1 font-bold text-white hover:underline"
              >
                <RotateCcw className="h-3 w-3" /> Reset
              </button>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
