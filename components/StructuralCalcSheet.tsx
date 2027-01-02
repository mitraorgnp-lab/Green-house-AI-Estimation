"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  RotateCcw,
  Save,
  ShieldAlert,
} from "lucide-react";
import {
  buildStructuralCalcExportJson,
  clearStructuralOverrides,
  commitDraftNumber,
  extractHydratedSnowState,
  extractHydratedWindState,
  loadStructuralOverrides,
  MAX_SNOW_LOAD_KPA,
  MAX_WIND_SPEED_MS,
  MIN_SNOW_LOAD_KPA,
  MIN_WIND_SPEED_MS,
  parseDraftInRange,
  resolveSnowOverrideInput,
  resolveWindOverrideInput,
  saveStructuralOverrides,
  type StructuralOverrideState,
} from "@/lib/calc-overrides";
import {
  getLocalizedDisclaimers,
  translateDistrictName,
  translateStructuralCheck,
} from "@/lib/nepal-i18n";
import { toDevanagariDigits } from "@/lib/nepal-format";
import {
  getDefaultDistrictSeismicZoneZ,
  getDefaultDistrictSnowLoadKpa,
  getDefaultDistrictWindSpeedMs,
  getDefaultWindSpeedForSiteMs,
  getElevationSnowLoadKpa,
  runPreliminaryStructuralChecks,
  type Nbc105SoilType,
  type StructuralCheckInput,
  type StructuralCheckReport,
} from "@/lib/structural-check";
import { useLanguage } from "./LanguageProvider";
import { NumericInput } from "./NumericInput";

interface StructuralCalcSheetProps {
  input: StructuralCheckInput;
  docNumber: string;
  projectName: string;
  clientName: string;
  companyName: string;
  sheetLabel?: string;
  storageKey?: string;
  localUnit?: string;
  siteLocality?: string;
  onOverridesChange?: (
    state: StructuralOverrideState,
    report: StructuralCheckReport,
    isOverridden?: boolean
  ) => void;
}

export function StructuralCalcSheet({
  input,
  docNumber,
  projectName,
  clientName,
  companyName,
  sheetLabel = "Sheet 5 of 5",
  storageKey,
  localUnit,
  siteLocality,
  onOverridesChange,
}: StructuralCalcSheetProps) {
  const { lang, isNe, tr } = useLanguage();
  const effectiveStorageKey = storageKey || docNumber;
  const resolvedLocalUnit = localUnit !== undefined ? localUnit : input.localUnit;
  const resolvedLocality = siteLocality ?? input.siteLocality;

  const defaultWind = getDefaultDistrictWindSpeedMs(input.district);
  const defaultSeismicZ =
    resolvedLocalUnit !== undefined
      ? getDefaultDistrictSeismicZoneZ(input.district, resolvedLocalUnit)
      : getDefaultDistrictSeismicZoneZ(input.district, resolvedLocality);
  const defaultSnow = getDefaultDistrictSnowLoadKpa(input.district);
  const defaultCropLL =
    input.cropLiveLoadKpa ?? (input.fieldType === "Nursery / Seedling" ? 0.15 : 0.25);

  const [manualWindSpeedMs, setManualWindSpeedMs] = useState<number | null>(
    typeof input.basicWindSpeedMs === "number" && Number.isFinite(input.basicWindSpeedMs)
      ? Math.max(20, input.basicWindSpeedMs)
      : null
  );
  const [terrainCategory, setTerrainCategory] = useState<1 | 2 | 3>(
    input.terrainCategory ?? 2
  );
  const [soilBearingKpa, setSoilBearingKpa] = useState<number>(
    input.soilBearingKpa ?? 100
  );
  const [soilSkinFrictionKpa, setSoilSkinFrictionKpa] = useState<number>(
    input.soilSkinFrictionKpa ?? 10
  );
  const [cropLiveLoadKpa, setCropLiveLoadKpa] = useState<number>(defaultCropLL);
  const [steelFyMpa, setSteelFyMpa] = useState<number>(input.steelFyMpa ?? 210);
  const [seismicZoneZ, setSeismicZoneZ] = useState<number>(
    input.seismicZoneZ ?? defaultSeismicZ
  );
  const [manualSnowLoadKpa, setManualSnowLoadKpa] = useState<number | null>(
    typeof input.snowLoadKpa === "number" && Number.isFinite(input.snowLoadKpa)
      ? Math.max(0, input.snowLoadKpa)
      : null
  );
  const [boltDiameterMm, setBoltDiameterMm] = useState<10 | 12 | 16>(
    input.boltDiameterMm ?? 10
  );
  const [boltsPerJoint, setBoltsPerJoint] = useState<number>(
    input.boltsPerJoint ?? 2
  );
  const [weldLegMm, setWeldLegMm] = useState<number>(input.weldLegMm ?? 3);
  const [soilType, setSoilType] = useState<Nbc105SoilType>(input.soilType ?? "C");
  const [importanceFactorI, setImportanceFactorI] = useState<number>(
    input.importanceFactorI ?? 1.0
  );
  const [ductilityFactorRmu, setDuctilityFactorRmu] = useState<number>(
    input.ductilityFactorRmu ?? 2.0
  );
  const [siteElevationM, setSiteElevationM] = useState<string>(
    input.siteElevationM ? String(input.siteElevationM) : ""
  );
  const [cropLoadOnPurlins, setCropLoadOnPurlins] = useState<boolean>(
    Boolean(input.cropLoadOnPurlins)
  );

  // Revision & reviewer metadata — strictly blank by default (never fabricate NEC IDs)
  const [revision, setRevision] = useState<string>("Rev. 00 (Preliminary)");
  const [revisionNote, setRevisionNote] = useState<string>("");
  const [preparedBy, setPreparedBy] = useState<string>("");
  const [checkedBy, setCheckedBy] = useState<string>("");
  const [necRegNo, setNecRegNo] = useState<string>("");

  const [hydrated, setHydrated] = useState<boolean>(false);
  const [savedLocally, setSavedLocally] = useState<boolean>(false);
  const [hasLocalChanges, setHasLocalChanges] = useState<boolean>(false);
  const hydratedKeyRef = useRef<string | null>(null);

  // Hydrate persisted overrides per storage key; reset to site defaults when key changes
  useEffect(() => {
    if (hydratedKeyRef.current === effectiveStorageKey) return;
    hydratedKeyRef.current = effectiveStorageKey;
    const saved = loadStructuralOverrides(effectiveStorageKey);
    if (saved) {
      const hydratedSnow = extractHydratedSnowState({
        saved,
        defaultSnowKpa: defaultSnow,
        inputSnowKpa: input.snowLoadKpa,
        inputElevationM: input.siteElevationM,
      });
      const hydratedManualWind = extractHydratedWindState({
        saved,
        defaultWindSpeedMs: getDefaultWindSpeedForSiteMs(
          input.district,
          hydratedSnow.siteElevationM ? Number(hydratedSnow.siteElevationM) : undefined
        ),
        inputWindSpeedMs: input.basicWindSpeedMs,
        siteElevationM: hydratedSnow.siteElevationM,
      });
      setManualWindSpeedMs(hydratedManualWind);
      setTerrainCategory(
        saved.terrainCategory === 1 || saved.terrainCategory === 2 || saved.terrainCategory === 3
          ? saved.terrainCategory
          : (input.terrainCategory ?? 2)
      );
      setSoilBearingKpa(typeof saved.soilBearingKpa === "number" ? saved.soilBearingKpa : (input.soilBearingKpa ?? 100));
      setSoilSkinFrictionKpa(typeof saved.soilSkinFrictionKpa === "number" ? saved.soilSkinFrictionKpa : (input.soilSkinFrictionKpa ?? 10));
      setCropLiveLoadKpa(typeof saved.cropLiveLoadKpa === "number" ? saved.cropLiveLoadKpa : defaultCropLL);
      setSteelFyMpa(typeof saved.steelFyMpa === "number" ? saved.steelFyMpa : (input.steelFyMpa ?? 210));
      setSeismicZoneZ(typeof saved.seismicZoneZ === "number" ? saved.seismicZoneZ : (input.seismicZoneZ ?? defaultSeismicZ));
      setManualSnowLoadKpa(hydratedSnow.manualSnowLoadKpa);
      setBoltDiameterMm(
        saved.boltDiameterMm === 10 || saved.boltDiameterMm === 12 || saved.boltDiameterMm === 16
          ? saved.boltDiameterMm
          : (input.boltDiameterMm ?? 10)
      );
      setBoltsPerJoint(typeof saved.boltsPerJoint === "number" ? saved.boltsPerJoint : (input.boltsPerJoint ?? 2));
      setWeldLegMm(typeof saved.weldLegMm === "number" ? saved.weldLegMm : (input.weldLegMm ?? 3));
      setSoilType(
        saved.soilType === "A" || saved.soilType === "B" || saved.soilType === "C" || saved.soilType === "D"
          ? saved.soilType
          : (input.soilType ?? "C")
      );
      setImportanceFactorI(
        typeof saved.importanceFactorI === "number" ? saved.importanceFactorI : (input.importanceFactorI ?? 1.0)
      );
      setDuctilityFactorRmu(
        typeof saved.ductilityFactorRmu === "number" ? saved.ductilityFactorRmu : (input.ductilityFactorRmu ?? 2.0)
      );
      setSiteElevationM(hydratedSnow.siteElevationM);
      setCropLoadOnPurlins(
        typeof saved.cropLoadOnPurlins === "boolean" ? saved.cropLoadOnPurlins : Boolean(input.cropLoadOnPurlins)
      );
      setRevision(typeof saved.revision === "string" ? saved.revision : "Rev. 00 (Preliminary)");
      setRevisionNote(typeof saved.revisionNote === "string" ? saved.revisionNote : "");
      setPreparedBy(typeof saved.preparedBy === "string" ? saved.preparedBy : "");
      setCheckedBy(typeof saved.checkedBy === "string" ? saved.checkedBy : "");
      setNecRegNo(typeof saved.necRegNo === "string" ? saved.necRegNo : "");
      setSavedLocally(true);
      setHasLocalChanges(false);
    } else {
      setManualWindSpeedMs(
        typeof input.basicWindSpeedMs === "number" && Number.isFinite(input.basicWindSpeedMs)
          ? Math.max(20, input.basicWindSpeedMs)
          : null
      );
      setTerrainCategory(input.terrainCategory ?? 2);
      setSoilBearingKpa(input.soilBearingKpa ?? 100);
      setSoilSkinFrictionKpa(input.soilSkinFrictionKpa ?? 10);
      setCropLiveLoadKpa(defaultCropLL);
      setSteelFyMpa(input.steelFyMpa ?? 210);
      setSeismicZoneZ(input.seismicZoneZ ?? defaultSeismicZ);
      setManualSnowLoadKpa(
        typeof input.snowLoadKpa === "number" && Number.isFinite(input.snowLoadKpa)
          ? Math.max(0, input.snowLoadKpa)
          : null
      );
      setBoltDiameterMm(input.boltDiameterMm ?? 10);
      setBoltsPerJoint(input.boltsPerJoint ?? 2);
      setWeldLegMm(input.weldLegMm ?? 3);
      setSoilType(input.soilType ?? "C");
      setImportanceFactorI(input.importanceFactorI ?? 1.0);
      setDuctilityFactorRmu(input.ductilityFactorRmu ?? 2.0);
      setSiteElevationM(input.siteElevationM ? String(input.siteElevationM) : "");
      setCropLoadOnPurlins(Boolean(input.cropLoadOnPurlins));
      setRevision("Rev. 00 (Preliminary)");
      setRevisionNote("");
      setPreparedBy("");
      setCheckedBy("");
      setNecRegNo("");
      setSavedLocally(false);
      setHasLocalChanges(false);
    }
    setHydrated(true);
  }, [
    effectiveStorageKey,
    defaultWind,
    defaultSeismicZ,
    defaultSnow,
    defaultCropLL,
    input.basicWindSpeedMs,
    input.terrainCategory,
    input.soilBearingKpa,
    input.soilSkinFrictionKpa,
    input.steelFyMpa,
    input.seismicZoneZ,
    input.snowLoadKpa,
    input.boltDiameterMm,
    input.boltsPerJoint,
    input.weldLegMm,
  ]);

  const { parsedElevationM, effectiveSnowLoadKpa, snowLoadOverride } = useMemo(
    () =>
      resolveSnowOverrideInput({
        manualSnowLoadKpa,
        siteElevationM,
        defaultSnowKpa: defaultSnow,
        getElevationSnowKpa: getElevationSnowLoadKpa,
      }),
    [manualSnowLoadKpa, siteElevationM, defaultSnow]
  );

  const { effectiveWindSpeedMs, windSpeedOverride } = useMemo(
    () =>
      resolveWindOverrideInput({
        manualWindSpeedMs,
        siteElevationM,
        district: input.district,
        getSiteWindSpeedMs: getDefaultWindSpeedForSiteMs,
      }),
    [manualWindSpeedMs, siteElevationM, input.district]
  );

  // Draft-text states so typing multi-digit values like "47" or "55" never clamps mid-keystroke
  const [windDraft, setWindDraft] = useState<string>(String(effectiveWindSpeedMs));
  const [windFocused, setWindFocused] = useState<boolean>(false);
  const [snowDraft, setSnowDraft] = useState<string>(String(effectiveSnowLoadKpa));
  const [snowFocused, setSnowFocused] = useState<boolean>(false);

  useEffect(() => {
    if (!windFocused) {
      setWindDraft(String(effectiveWindSpeedMs));
    }
  }, [effectiveWindSpeedMs, windFocused]);

  useEffect(() => {
    if (!snowFocused) {
      setSnowDraft(String(effectiveSnowLoadKpa));
    }
  }, [effectiveSnowLoadKpa, snowFocused]);

  const overrideState: StructuralOverrideState = useMemo(
    () => ({
      windSpeedMs: effectiveWindSpeedMs,
      windSpeedManual: manualWindSpeedMs !== null,
      terrainCategory,
      soilBearingKpa,
      soilSkinFrictionKpa,
      cropLiveLoadKpa,
      steelFyMpa,
      seismicZoneZ,
      snowLoadKpa: effectiveSnowLoadKpa,
      snowLoadManual: manualSnowLoadKpa !== null,
      boltDiameterMm,
      boltsPerJoint,
      weldLegMm,
      soilType,
      importanceFactorI,
      ductilityFactorRmu,
      siteElevationM: parsedElevationM ?? null,
      cropLoadOnPurlins,
      revision,
      revisionNote,
      preparedBy,
      checkedBy,
      necRegNo,
      updatedAt: new Date().toISOString(),
    }),
    [
      effectiveWindSpeedMs,
      manualWindSpeedMs,
      terrainCategory,
      soilBearingKpa,
      soilSkinFrictionKpa,
      cropLiveLoadKpa,
      steelFyMpa,
      seismicZoneZ,
      effectiveSnowLoadKpa,
      manualSnowLoadKpa,
      boltDiameterMm,
      boltsPerJoint,
      weldLegMm,
      soilType,
      importanceFactorI,
      ductilityFactorRmu,
      parsedElevationM,
      cropLoadOnPurlins,
      revision,
      revisionNote,
      preparedBy,
      checkedBy,
      necRegNo,
    ]
  );

  const report = useMemo(
    () =>
      runPreliminaryStructuralChecks({
        ...input,
        localUnit: resolvedLocalUnit,
        siteLocality: resolvedLocality,
        basicWindSpeedMs: windSpeedOverride,
        terrainCategory,
        soilBearingKpa,
        soilSkinFrictionKpa,
        cropLiveLoadKpa,
        steelFyMpa,
        seismicZoneZ,
        soilType,
        importanceFactorI,
        ductilityFactorRmu,
        snowLoadKpa: snowLoadOverride,
        siteElevationM: parsedElevationM,
        cropLoadOnPurlins,
        boltDiameterMm,
        boltsPerJoint,
        weldLegMm,
      }),
    [
      input,
      resolvedLocalUnit,
      resolvedLocality,
      windSpeedOverride,
      terrainCategory,
      soilBearingKpa,
      soilSkinFrictionKpa,
      cropLiveLoadKpa,
      steelFyMpa,
      seismicZoneZ,
      soilType,
      importanceFactorI,
      ductilityFactorRmu,
      snowLoadOverride,
      parsedElevationM,
      cropLoadOnPurlins,
      boltDiameterMm,
      boltsPerJoint,
      weldLegMm,
    ]
  );

  // Keep defaults in sync if site/location changes while no local overrides are active
  useEffect(() => {
    if (!hydrated || hasLocalChanges || savedLocally) return;
    setManualWindSpeedMs(
      typeof input.basicWindSpeedMs === "number" && Number.isFinite(input.basicWindSpeedMs)
        ? Math.max(20, input.basicWindSpeedMs)
        : null
    );
    setSeismicZoneZ(input.seismicZoneZ ?? defaultSeismicZ);
    setManualSnowLoadKpa(
      typeof input.snowLoadKpa === "number" && Number.isFinite(input.snowLoadKpa)
        ? Math.max(0, input.snowLoadKpa)
        : null
    );
    setCropLiveLoadKpa(defaultCropLL);
  }, [
    hydrated,
    hasLocalChanges,
    savedLocally,
    input.basicWindSpeedMs,
    input.seismicZoneZ,
    input.snowLoadKpa,
    defaultWind,
    defaultSeismicZ,
    defaultSnow,
    defaultCropLL,
  ]);

  // Persist changes locally only after user edits; always notify parent once hydrated
  useEffect(() => {
    if (!hydrated) return;
    if (hasLocalChanges) {
      const ok = saveStructuralOverrides(effectiveStorageKey, overrideState);
      if (ok) setSavedLocally(true);
    }
    onOverridesChange?.(overrideState, report, hasLocalChanges || savedLocally);
    // Intentionally omit onOverridesChange identity churn if parent recreates it
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hydrated, hasLocalChanges, savedLocally, effectiveStorageKey, overrideState, report]);

  const handleResetDefaults = () => {
    clearStructuralOverrides(effectiveStorageKey);
    setWindFocused(false);
    setSnowFocused(false);
    setManualWindSpeedMs(
      typeof input.basicWindSpeedMs === "number" && Number.isFinite(input.basicWindSpeedMs)
        ? Math.min(MAX_WIND_SPEED_MS, Math.max(MIN_WIND_SPEED_MS, input.basicWindSpeedMs))
        : null
    );
    setTerrainCategory(input.terrainCategory ?? 2);
    setSoilBearingKpa(input.soilBearingKpa ?? 100);
    setSoilSkinFrictionKpa(input.soilSkinFrictionKpa ?? 10);
    setCropLiveLoadKpa(defaultCropLL);
    setSteelFyMpa(input.steelFyMpa ?? 210);
    setSeismicZoneZ(input.seismicZoneZ ?? defaultSeismicZ);
    setManualSnowLoadKpa(
      typeof input.snowLoadKpa === "number" && Number.isFinite(input.snowLoadKpa)
        ? Math.min(MAX_SNOW_LOAD_KPA, Math.max(MIN_SNOW_LOAD_KPA, input.snowLoadKpa))
        : null
    );
    setBoltDiameterMm(input.boltDiameterMm ?? 10);
    setBoltsPerJoint(input.boltsPerJoint ?? 2);
    setWeldLegMm(input.weldLegMm ?? 3);
    setSoilType(input.soilType ?? "C");
    setImportanceFactorI(input.importanceFactorI ?? 1.0);
    setDuctilityFactorRmu(input.ductilityFactorRmu ?? 2.0);
    setSiteElevationM(input.siteElevationM ? String(input.siteElevationM) : "");
    setCropLoadOnPurlins(Boolean(input.cropLoadOnPurlins));
    setRevision("Rev. 00 (Preliminary)");
    setRevisionNote("");
    setPreparedBy("");
    setCheckedBy("");
    setNecRegNo("");
    setHasLocalChanges(false);
    setSavedLocally(false);
  };

  const handleExportJson = () => {
    const json = buildStructuralCalcExportJson({
      docNumber,
      projectName,
      clientName,
      companyName,
      overrides: overrideState,
      report,
    });
    const blob = new Blob([json], { type: "application/json;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${docNumber.replace(/[^a-zA-Z0-9_-]/g, "_")}-structural-calc.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const overallPass = report.overallStatus === "PRELIMINARY_PASS";
  const localizedDisclaimers = getLocalizedDisclaimers(report.disclaimers, lang);

  return (
    <article className="paper-bill-sheet p-4 sm:p-6 print-container space-y-3.5">
      {/* Header */}
      <div className="border-b-2 border-[#153d2b] pb-2">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0 flex-1">
            <p className="text-[9.5px] font-bold uppercase tracking-[0.12em] text-[#355c3d]">
              {tr(
                "Preliminary Structural Calculations · NBC 104 / NBC 105:2025 / NBC 106 / IS 875 / IS 800:2007 / IS 456:2000",
                "प्रारम्भिक संरचनात्मक गणना · NBC 104 / NBC 105:2025 / NBC 106 / IS 875 / IS 800:2007 / IS 456:2000"
              )}
            </p>
            <h2 className="text-base font-black uppercase tracking-tight text-[#111815]">
              {tr("Structural Design Basis & Load Check Sheet", "संरचनात्मक डिजाइन आधार तथा भार जाँच पाना")}
            </h2>
            <p className="text-[10.5px] text-[#37473e]">
              {projectName} · {tr("Client:", "ग्राहक:")} {clientName} · {docNumber} · <strong>{revision}</strong>
              {revisionNote.trim() ? ` — ${revisionNote.trim()}` : ""}
            </p>
          </div>
          <div className="flex shrink-0 flex-col items-end gap-1">
            <span className="text-[10px] font-mono font-bold text-[#153d2b]">
              {sheetLabel}
            </span>
            <span
              className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[10px] font-extrabold uppercase ${
                overallPass
                  ? "border-[#16a34a] bg-[#dcfce7] text-[#14532d]"
                  : "border-[#d97706] bg-[#fef3c7] text-[#92400e]"
              }`}
            >
              {overallPass ? (
                <CheckCircle2 className="h-3 w-3" />
              ) : (
                <AlertTriangle className="h-3 w-3" />
              )}
              {overallPass
                ? tr(
                    `Preliminary Pass (${report.passedCount}/${report.checks.length})`,
                    `प्रारम्भिक पास (${toDevanagariDigits(report.passedCount)}/${toDevanagariDigits(report.checks.length)})`
                  )
                : report.reviewCount === 0 && report.basis.windElevationConflict
                  ? tr(
                      "Review Required (NBC 104 Wind Conflict)",
                      "जाँच आवश्यक (NBC 104 हावा द्वन्द्व)"
                    )
                  : report.basis.windElevationConflict
                    ? tr(
                        `Review Required (${report.reviewCount} flagged + Wind Conflict)`,
                        `जाँच आवश्यक (${toDevanagariDigits(report.reviewCount)} बुँदा + हावा द्वन्द्व)`
                      )
                    : tr(
                        `Review Required (${report.reviewCount} flagged)`,
                        `जाँच आवश्यक (${toDevanagariDigits(report.reviewCount)} बुँदा)`
                      )}
            </span>
          </div>
        </div>
      </div>

      {/* Screen-only Engineer Parameter Overrides & Revision Metadata */}
      <div className="no-print rounded-xl border border-[#dce4d8] bg-[#f4f8f4] p-3 text-xs space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-extrabold uppercase tracking-[0.08em] text-[#153d2b]">
              {tr("Engineer Overrides & Revision Controls", "इन्जिनियर ओभरराइड र संस्करण नियन्त्रण")}
            </span>
            {savedLocally && (
              <span className="inline-flex items-center gap-1 rounded-full bg-[#e4f2e6] px-2 py-0.5 text-[9.5px] font-bold text-[#14532d]">
                <Save className="h-2.5 w-2.5" />
                {tr("Saved locally", "सुरक्षित गरियो")}
              </span>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={handleResetDefaults}
              className="inline-flex items-center gap-1 rounded-full border border-[#c7d3c4] bg-white px-2.5 py-1 text-[10px] font-bold text-[#355c3d] hover:bg-[#edf3ec]"
            >
              <RotateCcw className="h-3 w-3" />
              {tr("Reset Defaults", "डिफल्ट रिसेट")}
            </button>
            <button
              type="button"
              onClick={handleExportJson}
              className="inline-flex items-center gap-1 rounded-full border border-[#153d2b] bg-white px-2.5 py-1 text-[10px] font-bold text-[#153d2b] hover:bg-[#e4f2e6]"
            >
              <Download className="h-3 w-3" />
              {tr("Export Calc .JSON", "गणना .JSON डाउनलोड")}
            </button>
          </div>
        </div>

        {/* Row 1: Wind, Terrain, Soil, Crop LL, Steel fy */}
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-5">
          <label className="space-y-1">
            <span className="flex items-center justify-between gap-1 text-[10px] font-bold uppercase text-[#355c3d]">
              <span>Wind Vb (m/s)</span>
              {manualWindSpeedMs !== null && (
                <button
                  type="button"
                  onClick={() => {
                    setHasLocalChanges(true);
                    setWindFocused(false);
                    setManualWindSpeedMs(null);
                  }}
                  className="rounded bg-[#dce9d5] px-1.5 py-0.2 text-[9px] font-bold normal-case text-[#153d2b] hover:bg-[#c7dec0]"
                >
                  Auto
                </button>
              )}
            </span>
            <input
              type="text"
              inputMode="decimal"
              value={windDraft}
              onFocus={() => setWindFocused(true)}
              onChange={(e) => {
                const raw = e.target.value;
                if (raw !== "" && !/^\d*\.?\d*$/.test(raw)) return;
                setWindDraft(raw);
                const parsed = parseDraftInRange(raw, MIN_WIND_SPEED_MS, MAX_WIND_SPEED_MS);
                if (parsed !== null) {
                  setHasLocalChanges(true);
                  setManualWindSpeedMs(parsed);
                }
              }}
              onBlur={() => {
                setWindFocused(false);
                const committed = commitDraftNumber(
                  windDraft,
                  MIN_WIND_SPEED_MS,
                  MAX_WIND_SPEED_MS
                );
                setHasLocalChanges(true);
                if (committed === null) {
                  setManualWindSpeedMs(null);
                  const autoVal = getDefaultWindSpeedForSiteMs(
                    input.district,
                    parsedElevationM
                  );
                  setWindDraft(String(autoVal));
                } else {
                  setManualWindSpeedMs(committed);
                  setWindDraft(String(committed));
                }
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  (e.currentTarget as HTMLInputElement).blur();
                }
              }}
              className="w-full rounded-lg border border-[#c7d3c4] bg-white px-2.5 py-1 text-xs font-bold tabular-nums"
            />
          </label>
          <label className="space-y-1">
            <span className="block text-[10px] font-bold uppercase text-[#355c3d]">
              Terrain Cat.
            </span>
            <select
              value={terrainCategory}
              onChange={(e) => { setHasLocalChanges(true); setTerrainCategory(Number(e.target.value) as 1 | 2 | 3); }}
              className="w-full rounded-lg border border-[#c7d3c4] bg-white px-2 py-1 text-xs font-bold"
            >
              <option value={1}>Cat 1 (Open/Ridge)</option>
              <option value={2}>Cat 2 (Scattered)</option>
              <option value={3}>Cat 3 (Sheltered)</option>
            </select>
          </label>
          <label className="space-y-1">
            <span className="block text-[10px] font-bold uppercase text-[#355c3d]">
              Soil qa (kPa)
            </span>
            <NumericInput
              min={25}
              max={400}
              allowDecimal={false}
              fallbackValue={100}
              value={soilBearingKpa}
              onValueChange={(next) => {
                setHasLocalChanges(true);
                setSoilBearingKpa(next);
              }}
              className="w-full rounded-lg border border-[#c7d3c4] bg-white px-2.5 py-1 text-xs font-bold tabular-nums"
            />
          </label>
          <label className="space-y-1">
            <span className="block text-[10px] font-bold uppercase text-[#355c3d]">
              Crop LL (kPa)
            </span>
            <NumericInput
              min={0}
              max={1.5}
              fallbackValue={defaultCropLL}
              value={cropLiveLoadKpa}
              onValueChange={(next) => {
                setHasLocalChanges(true);
                setCropLiveLoadKpa(next);
              }}
              className="w-full rounded-lg border border-[#c7d3c4] bg-white px-2.5 py-1 text-xs font-bold tabular-nums"
            />
          </label>
          <label className="space-y-1">
            <span className="block text-[10px] font-bold uppercase text-[#355c3d]">
              Steel fy (MPa)
            </span>
            <select
              value={steelFyMpa}
              onChange={(e) => { setHasLocalChanges(true); setSteelFyMpa(Number(e.target.value)); }}
              className="w-full rounded-lg border border-[#c7d3c4] bg-white px-2 py-1 text-xs font-bold"
            >
              <option value={210}>YSt-210 (210 MPa)</option>
              <option value={240}>YSt-240 (240 MPa)</option>
              <option value={250}>E250 (250 MPa)</option>
              <option value={310}>YSt-310 (310 MPa)</option>
            </select>
          </label>
        </div>

        {/* Row 2: Seismic Zone Z, Snow S0, Skin Friction, Bolt Size, Bolts/Joint, Revision */}
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-6">
          <label className="space-y-1">
            <span className="block text-[10px] font-bold uppercase text-[#355c3d]">
              Seismic Z
            </span>
            <select
              value={seismicZoneZ}
              onChange={(e) => { setHasLocalChanges(true); setSeismicZoneZ(Number(e.target.value)); }}
              className="w-full rounded-lg border border-[#c7d3c4] bg-white px-2 py-1 text-xs font-bold tabular-nums"
            >
              <option value={0.25}>0.25 (Low)</option>
              <option value={0.3}>0.30 (East/Lower)</option>
              <option value={0.35}>0.35 (High/Hill)</option>
              <option value={0.4}>0.40 (Very High)</option>
            </select>
          </label>
          <label className="space-y-1">
            <span className="flex items-center justify-between gap-1 text-[10px] font-bold uppercase text-[#355c3d]">
              <span>Snow S0 (kPa)</span>
              {manualSnowLoadKpa !== null && (
                <button
                  type="button"
                  onClick={() => {
                    setHasLocalChanges(true);
                    setSnowFocused(false);
                    setManualSnowLoadKpa(null);
                  }}
                  className="rounded bg-[#dce9d5] px-1.5 py-0.2 text-[9px] font-bold normal-case text-[#153d2b] hover:bg-[#c7dec0]"
                >
                  Auto
                </button>
              )}
            </span>
            <input
              type="text"
              inputMode="decimal"
              value={snowDraft}
              onFocus={() => setSnowFocused(true)}
              onChange={(e) => {
                const raw = e.target.value;
                if (raw !== "" && !/^\d*\.?\d*$/.test(raw)) return;
                setSnowDraft(raw);
                const parsed = parseDraftInRange(raw, MIN_SNOW_LOAD_KPA, MAX_SNOW_LOAD_KPA);
                if (parsed !== null) {
                  setHasLocalChanges(true);
                  setManualSnowLoadKpa(parsed);
                }
              }}
              onBlur={() => {
                setSnowFocused(false);
                const committed = commitDraftNumber(
                  snowDraft,
                  MIN_SNOW_LOAD_KPA,
                  MAX_SNOW_LOAD_KPA
                );
                setHasLocalChanges(true);
                if (committed === null) {
                  setManualSnowLoadKpa(null);
                  const autoSnow =
                    parsedElevationM !== undefined
                      ? getElevationSnowLoadKpa(parsedElevationM)
                      : defaultSnow;
                  setSnowDraft(String(autoSnow));
                } else {
                  setManualSnowLoadKpa(committed);
                  setSnowDraft(String(committed));
                }
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  (e.currentTarget as HTMLInputElement).blur();
                }
              }}
              className="w-full rounded-lg border border-[#c7d3c4] bg-white px-2.5 py-1 text-xs font-bold tabular-nums"
            />
          </label>
          <label className="space-y-1">
            <span className="block text-[10px] font-bold uppercase text-[#355c3d]">
              Skin fs (kPa)
            </span>
            <NumericInput
              min={0}
              max={50}
              fallbackValue={10}
              value={soilSkinFrictionKpa}
              onValueChange={(next) => {
                setHasLocalChanges(true);
                setSoilSkinFrictionKpa(next);
              }}
              className="w-full rounded-lg border border-[#c7d3c4] bg-white px-2.5 py-1 text-xs font-bold tabular-nums"
            />
          </label>
          <label className="space-y-1">
            <span className="block text-[10px] font-bold uppercase text-[#355c3d]">
              Eave Bolt Size
            </span>
            <select
              value={boltDiameterMm}
              onChange={(e) => { setHasLocalChanges(true); setBoltDiameterMm(Number(e.target.value) as 10 | 12 | 16); }}
              className="w-full rounded-lg border border-[#c7d3c4] bg-white px-2 py-1 text-xs font-bold"
            >
              <option value={10}>M10 (Gr 4.6)</option>
              <option value={12}>M12 (Gr 4.6)</option>
              <option value={16}>M16 (Gr 4.6)</option>
            </select>
          </label>
          <label className="space-y-1">
            <span className="block text-[10px] font-bold uppercase text-[#355c3d]">
              Bolts / Joint
            </span>
            <NumericInput
              min={1}
              max={8}
              allowDecimal={false}
              fallbackValue={2}
              value={boltsPerJoint}
              onValueChange={(next) => {
                setHasLocalChanges(true);
                setBoltsPerJoint(next);
              }}
              className="w-full rounded-lg border border-[#c7d3c4] bg-white px-2.5 py-1 text-xs font-bold tabular-nums"
            />
          </label>
          <label className="space-y-1">
            <span className="block text-[10px] font-bold uppercase text-[#355c3d]">
              Revision
            </span>
            <input
              type="text"
              value={revision}
              onChange={(e) => { setHasLocalChanges(true); setRevision(e.target.value); }}
              placeholder="Rev. 00 (Preliminary)"
              className="w-full rounded-lg border border-[#c7d3c4] bg-white px-2.5 py-1 text-xs font-bold"
            />
          </label>
        </div>

        {/* Row 2b: NBC 105:2025 Spectral / Ductility, NBC 106 Elevation & Purlin Load Path */}
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-5 border-t border-[#dce4d8] pt-2">
          <label className="space-y-1">
            <span className="block text-[10px] font-bold uppercase text-[#355c3d]">
              NBC 105 Soil Class
            </span>
            <select
              value={soilType}
              onChange={(e) => { setHasLocalChanges(true); setSoilType(e.target.value as Nbc105SoilType); }}
              className="w-full rounded-lg border border-[#c7d3c4] bg-white px-2 py-1 text-xs font-bold"
            >
              <option value="A">Type A (Rock)</option>
              <option value="B">Type B (Medium)</option>
              <option value="C">Type C (Soft)</option>
              <option value="D">Type D (Very Soft)</option>
            </select>
          </label>
          <label className="space-y-1">
            <span className="block text-[10px] font-bold uppercase text-[#355c3d]">
              Importance I
            </span>
            <select
              value={importanceFactorI}
              onChange={(e) => { setHasLocalChanges(true); setImportanceFactorI(Number(e.target.value)); }}
              className="w-full rounded-lg border border-[#c7d3c4] bg-white px-2 py-1 text-xs font-bold"
            >
              <option value={1.0}>1.00 (Ordinary)</option>
              <option value={1.25}>1.25 (High-Value)</option>
            </select>
          </label>
          <label className="space-y-1">
            <span className="block text-[10px] font-bold uppercase text-[#355c3d]">
              Ductility Rμ
            </span>
            <select
              value={ductilityFactorRmu}
              onChange={(e) => { setHasLocalChanges(true); setDuctilityFactorRmu(Number(e.target.value)); }}
              className="w-full rounded-lg border border-[#c7d3c4] bg-white px-2 py-1 text-xs font-bold"
            >
              <option value={2.0}>2.0 (Light Steel)</option>
              <option value={3.0}>3.0 (Ductile Moment)</option>
            </select>
          </label>
          <label className="space-y-1">
            <span className="block text-[10px] font-bold uppercase text-[#355c3d]">
              Site Elev. (m a.s.l.)
            </span>
            <input
              type="number"
              min={50}
              max={5500}
              value={siteElevationM}
              placeholder="Optional"
              onChange={(e) => {
                setHasLocalChanges(true);
                setSiteElevationM(e.target.value);
              }}
              className="w-full rounded-lg border border-[#c7d3c4] bg-white px-2.5 py-1 text-xs font-bold tabular-nums"
            />
          </label>
          <label className="flex items-end gap-2 pb-1 text-[10px] font-bold text-[#355c3d] cursor-pointer">
            <input
              type="checkbox"
              checked={cropLoadOnPurlins}
              onChange={(e) => { setHasLocalChanges(true); setCropLoadOnPurlins(e.target.checked); }}
              className="h-3.5 w-3.5 accent-[#153d2b]"
            />
            <span>Crop LL on purlins</span>
          </label>
        </div>

        {/* Row 3: Reviewer & Revision Metadata (blank by default) */}
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-4 border-t border-[#dce4d8] pt-2">
          <label className="space-y-1">
            <span className="block text-[10px] font-bold uppercase text-[#355c3d]">
              Prepared By
            </span>
            <input
              type="text"
              value={preparedBy}
              onChange={(e) => { setHasLocalChanges(true); setPreparedBy(e.target.value); }}
              placeholder="Leave blank for signature"
              className="w-full rounded-lg border border-[#c7d3c4] bg-white px-2.5 py-1 text-xs"
            />
          </label>
          <label className="space-y-1">
            <span className="block text-[10px] font-bold uppercase text-[#355c3d]">
              Checked By (NEC Eng.)
            </span>
            <input
              type="text"
              value={checkedBy}
              onChange={(e) => { setHasLocalChanges(true); setCheckedBy(e.target.value); }}
              placeholder="Leave blank for stamp"
              className="w-full rounded-lg border border-[#c7d3c4] bg-white px-2.5 py-1 text-xs"
            />
          </label>
          <label className="space-y-1">
            <span className="block text-[10px] font-bold uppercase text-[#355c3d]">
              NEC Reg. No.
            </span>
            <input
              type="text"
              value={necRegNo}
              onChange={(e) => { setHasLocalChanges(true); setNecRegNo(e.target.value); }}
              placeholder="Optional"
              className="w-full rounded-lg border border-[#c7d3c4] bg-white px-2.5 py-1 text-xs font-mono"
            />
          </label>
          <label className="space-y-1">
            <span className="block text-[10px] font-bold uppercase text-[#355c3d]">
              Revision Note
            </span>
            <input
              type="text"
              value={revisionNote}
              onChange={(e) => { setHasLocalChanges(true); setRevisionNote(e.target.value); }}
              placeholder="e.g. Revised for site wind check"
              className="w-full rounded-lg border border-[#c7d3c4] bg-white px-2.5 py-1 text-xs"
            />
          </label>
        </div>
      </div>

      {report.fabrication?.requiresConnectionReview && (
        <div className="rounded-lg border border-[#c59a54] bg-[#fff9ec] px-3 py-2 text-[11px] leading-relaxed print-avoid-break">
          <strong>{tr("Stock joints — connection review required", "स्टक पाइपको जोड — प्राविधिक जाँच आवश्यक")}</strong>
          <p>{isNe
            ? `${toDevanagariDigits(report.fabrication.overlengthMemberCount)} सदस्य / रन छानिएको स्टक लम्बाइभन्दा लामा छन्। कम्तीमा ${toDevanagariDigits(report.fabrication.minimumJointCount)} जोड आवश्यक छन्। बीचको जोड वा किङ पोस्ट मात्र पर्याप्त भएको प्रमाण होइन। काट्ने विवरणले जोडको क्षमता प्रमाणित गर्दैन।`
            : `${report.fabrication.overlengthMemberCount} members/runs exceed the selected stock lengths. At least ${report.fabrication.minimumJointCount} stock joints require engineered details. A centre joint or king post does not establish adequate support. The eave connection check does not validate these splices.`}</p>
        </div>
      )}

      {report.basis.windElevationConflict && (
        <div className="flex items-start gap-2 rounded-lg border border-[#d97706] bg-[#fffbeb] px-3 py-2 text-[10.5px] leading-snug text-[#92400e] print-avoid-break">
          <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          <div>
            <strong>
              {tr("Unresolved NBC 104 Wind Conflict — Review Required:", "असङ्गत NBC 104 हावा भार — जाँच आवश्यक:")}
            </strong>{" "}
            {isNe
              ? `साइट उचाइ ${toDevanagariDigits(report.basis.siteElevationM ?? 0)} मि. (> ३,००० मि.) उच्च पहाडी हावा क्षेत्र (५५ मि./से.) मा पर्छ, तर Vb = ${toDevanagariDigits(report.basis.basicWindSpeedMs)} मि./से. राखिएको छ। सबै ८ जाँच पास देखिए पनि यो द्वन्द्व समाधान नभएसम्म प्राविधिक जाँच आवश्यक रहन्छ।`
              : `Site elevation ${report.basis.siteElevationM} m a.s.l. (> 3,000 m) falls in Nepal's higher mountain wind zone (55 m/s), but basic wind speed is set to ${report.basis.basicWindSpeedMs} m/s. Engineering review is required until this conflict is resolved, even when all 8 check ratios are within limit.`}
          </div>
        </div>
      )}

      {/* 1. Design Basis & Factored Load Summary */}
      <div className="print-avoid-break">
        <h3 className="mb-1 text-[10.5px] font-extrabold uppercase tracking-[0.06em] text-[#153d2b]">
          {tr("1. Site Design Basis & Load Summary (SI Units)", "१. साइट डिजाइन आधार र भार सारांश (SI एकाइ)")}
        </h3>
        <table className="paper-bill-table text-[10px]">
          <tbody>
            <tr>
              <td className="bg-[#eef6f0] px-2 py-1 font-bold w-[22%]">{tr("District / Exposure", "जिल्ला / अवस्था")}</td>
              <td className="px-2 py-1 w-[28%]">
                {translateDistrictName(report.basis.district, lang)} ({report.basis.fieldType})
              </td>
              <td className="bg-[#eef6f0] px-2 py-1 font-bold w-[22%]">Design Wind Vz</td>
              <td className="px-2 py-1 font-mono w-[28%]">
                Vb={report.basis.basicWindSpeedMs} × k1={report.basis.riskFactorK1} × k2={report.basis.terrainFactorK2} × k3={report.basis.topographyK3} = <strong>{report.basis.designWindSpeedMs} m/s</strong>
                <div className={`font-sans text-[8.5px] ${report.basis.windElevationConflict ? "font-bold text-[#b45309]" : "text-[#415b4a]"}`}>
                  {report.basis.windElevationConflict
                    ? `Conflict: Elevation ${report.basis.siteElevationM} m > 3,000 m (NBC 104 mountain zone 55 m/s) — verify Vb!`
                    : report.basis.windSource === "elevation_mountain_zone"
                      ? `NBC 104 mountain zone (> 3,000 m a.s.l. · upgraded from ${defaultWind} m/s district baseline)`
                      : report.basis.windSource === "engineer_override"
                        ? "Manual engineer override"
                        : "District baseline"}
                </div>
              </td>
            </tr>
            <tr>
              <td className="bg-[#eef6f0] px-2 py-1 font-bold">Wind Pressure pz</td>
              <td className="px-2 py-1 font-mono">
                0.6×Vz² = <strong>{report.basis.designWindPressureKpa} kPa</strong> (Uplift {report.loads.windRoofUpliftKpa} kPa)
              </td>
              <td className="bg-[#eef6f0] px-2 py-1 font-bold">Gravity Loads</td>
              <td className="px-2 py-1 font-mono">
                DL={report.loads.deadLoadKpa} kPa · Crop LL={report.loads.cropLiveLoadKpa} kPa
              </td>
            </tr>
            <tr>
              <td className="bg-[#eef6f0] px-2 py-1 font-bold">Seismic (NBC 105:2025)</td>
              <td className="px-2 py-1 font-mono">
                Z={report.basis.seismicZoneZ.toFixed(2)} · Soil {report.basis.soilType} · Ch={report.basis.spectralShapeCh} · Cd={report.basis.seismicCoeffCd} · Vb=<strong>{report.loads.seismicBaseShearKn} kN</strong>
                <div className="font-sans text-[8.5px] text-[#415b4a]">
                  T={report.basis.fundamentalPeriodS}s · I={report.basis.importanceFactorI} · Rμ={report.basis.ductilityFactorRmu} · Ωu={report.basis.overstrengthFactorOmegau} ·{" "}
                  {report.basis.seismicSource === "engineer_override"
                    ? "Engineer override"
                    : report.basis.seismicSource === "exact_local_unit" && report.basis.seismicMatchedUnit
                      ? report.basis.seismicMatchedUnit
                      : report.basis.seismicSource === "district_max_conservative"
                        ? "District max (conservative — select Palika)"
                        : "Default screening"}
                </div>
              </td>
              <td className="bg-[#eef6f0] px-2 py-1 font-bold">Snow (NBC 106 / IS 875)</td>
              <td className="px-2 py-1 font-mono">
                S0={report.basis.snowLoadKpa} kPa · μ={report.basis.snowShapeFactor} · S_roof=<strong>{report.loads.roofSnowLoadKpa} kPa</strong>
                <div className="font-sans text-[8.5px] text-[#415b4a]">
                  {report.basis.snowSource === "engineer_override"
                    ? report.basis.siteElevationM
                      ? `Manual engineer override · Elevation: ${report.basis.siteElevationM} m a.s.l.`
                      : "Manual engineer override"
                    : report.basis.snowSource === "elevation_screening" && report.basis.siteElevationM
                      ? `Elevation: ${report.basis.siteElevationM} m a.s.l. (elevation screening)`
                      : "District baseline"}
                </div>
              </td>
            </tr>
            <tr>
              <td className="bg-[#eef6f0] px-2 py-1 font-bold">Steel / Foundation</td>
              <td className="px-2 py-1 font-mono">
                {report.basis.pipeMaterialType} (fy={report.basis.steelFyMpa} MPa) · Pier{" "}
                {report.basis.pierShape === "circular"
                  ? `Ø${report.basis.pierSizeM.toFixed(2)}m`
                  : `${report.basis.pierSizeM.toFixed(2)}m sq.`}
                ×{report.basis.foundationDepthM.toFixed(2)}m
              </td>
              <td className="bg-[#eef6f0] px-2 py-1 font-bold">Connection &amp; Soil</td>
              <td className="px-2 py-1 font-mono">
                {report.basis.boltsPerJoint}×M{report.basis.boltDiameterMm}, {report.basis.weldLegMm}mm weld · qa={report.basis.soilBearingKpa} kPa
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      {/* 1b. Nepal Government NCPVS 2081 Annex 3 Reference Comparison */}
      <div className="print-avoid-break">
        <h3 className="mb-1 text-[10.5px] font-extrabold uppercase tracking-[0.06em] text-[#153d2b]">
          {tr(
            "1b. Reference Comparison vs. Nepal Govt. NCPVS 2081 Annex 3 (NVGH)",
            "१ख. नेपाल सरकारी NCPVS २०८१ (Annex 3) सन्दर्भ तुलना"
          )}
        </h3>
        <table className="paper-bill-table text-[9.5px]">
          <thead>
            <tr className="bg-[#e7f3eb] text-[#111815]">
              <th className="px-2 py-1 text-left">{tr("Component", "अंग")}</th>
              <th className="px-2 py-1 text-left">{tr("Current Design", "हालको डिजाइन")}</th>
              <th className="px-2 py-1 text-left">{tr("Govt. Reference (NCPVS 2081)", "सरकारी मापदण्ड (NCPVS २०८१)")}</th>
              <th className="px-2 py-1 text-center w-24">{tr("Alignment", "अवस्था")}</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td className="px-2 py-1 font-semibold">{tr("Main Column", "मुख्य पिलर")}</td>
              <td className="px-2 py-1 font-mono">{report.sections.column.odMm} × {report.sections.column.thicknessMm} mm</td>
              <td className="px-2 py-1 font-mono">76 × 2.0 mm</td>
              <td className="px-2 py-1 text-center font-bold">
                {report.sections.column.odMm >= 75 ? (
                  <span className="text-[#14532d]">{tr("Matches", "मिलेको")}</span>
                ) : (
                  <span className="text-[#92400e]">{tr("Lighter", "हलुका")}</span>
                )}
              </td>
            </tr>
            <tr>
              <td className="px-2 py-1 font-semibold">{tr("Top Purlin", "टप पर्लिन")}</td>
              <td className="px-2 py-1 font-mono">{report.sections.purlin.odMm} × {report.sections.purlin.thicknessMm} mm</td>
              <td className="px-2 py-1 font-mono">48 × 2.0 mm</td>
              <td className="px-2 py-1 text-center font-bold">
                {report.sections.purlin.odMm >= 48 ? (
                  <span className="text-[#14532d]">{tr("Matches", "मिलेको")}</span>
                ) : (
                  <span className="text-[#92400e]">{tr("Lighter", "हलुका")}</span>
                )}
              </td>
            </tr>
            <tr>
              <td className="px-2 py-1 font-semibold">{tr("Bottom Chord", "बटम कर्ड")}</td>
              <td className="px-2 py-1 font-mono">{report.sections.bottomChord.odMm} × {report.sections.bottomChord.thicknessMm} mm</td>
              <td className="px-2 py-1 font-mono">60 × 2.0 mm</td>
              <td className="px-2 py-1 text-center font-bold">
                {report.sections.bottomChord.odMm >= 60 && report.sections.bottomChord.thicknessMm >= 2.0 ? (
                  <span className="text-[#14532d]">{tr("Matches", "मिलेको")}</span>
                ) : (
                  <span className="text-[#92400e]">{tr("Lighter", "हलुका")}</span>
                )}
              </td>
            </tr>
            <tr>
              <td className="px-2 py-1 font-semibold">{tr("Cross Bracing", "क्रस ब्रेसिङ")}</td>
              <td className="px-2 py-1 font-mono">{report.sections.bracing.odMm} × {report.sections.bracing.thicknessMm} mm</td>
              <td className="px-2 py-1 font-mono">33 × 2.0 mm</td>
              <td className="px-2 py-1 text-center font-bold">
                {report.sections.bracing.odMm >= 33 && report.sections.bracing.thicknessMm >= 2.0 ? (
                  <span className="text-[#14532d]">{tr("Matches", "मिलेको")}</span>
                ) : (
                  <span className="text-[#92400e]">{tr("Lighter", "हलुका")}</span>
                )}
              </td>
            </tr>
            <tr>
              <td className="px-2 py-1 font-semibold">{tr("Foundation Pier", "मसला जग")}</td>
              <td className="px-2 py-1 font-mono">
                {report.basis.pierShape === "circular"
                  ? `Ø${Math.round(report.basis.pierSizeM * 100)} cm × ${Math.round(report.basis.foundationDepthM * 100)} cm`
                  : `${Math.round(report.basis.pierSizeM * 100)}×${Math.round(report.basis.pierSizeM * 100)}×${Math.round(report.basis.foundationDepthM * 100)} cm`}
              </td>
              <td className="px-2 py-1 font-mono">Ø45 cm × 75–100 cm</td>
              <td className="px-2 py-1 text-center font-bold">
                {report.basis.pierShape === "circular" &&
                report.basis.pierSizeM >= 0.44 &&
                report.basis.foundationDepthM >= 0.75 ? (
                  <span className="text-[#14532d]">{tr("Matches", "मिलेको")}</span>
                ) : (
                  <span className="text-[#92400e]">{tr("Smaller", "सानो")}</span>
                )}
              </td>
            </tr>
            <tr>
              <td className="px-2 py-1 font-semibold">{tr("Top Ridge Vent", "माथिल्लो भेन्ट")}</td>
              <td className="px-2 py-1 font-mono">
                {report.basis.topVentHeightM > 0
                  ? `${report.basis.topVentHeightM.toFixed(2)} m`
                  : tr("Not included", "नराखिएको")}
              </td>
              <td className="px-2 py-1 font-mono">0.80–1.00 m</td>
              <td className="px-2 py-1 text-center font-bold">
                {report.basis.topVentHeightM >= 0.8 ? (
                  <span className="text-[#14532d]">{tr("Matches", "मिलेको")}</span>
                ) : (
                  <span className="text-[#92400e]">{tr("Excluded", "छैन")}</span>
                )}
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      {/* 2. CHS Section Properties */}
      <div className="print-avoid-break">
        <h3 className="mb-1 text-[10.5px] font-extrabold uppercase tracking-[0.06em] text-[#153d2b]">
          2. Hollow Circular Tube Section Properties (IS 1161 / IS 800 Table 2)
        </h3>
        <table className="paper-bill-table text-[9.5px]">
          <thead>
            <tr className="bg-[#153d2b] text-white print:bg-[#e7f3eb] print:text-[#111815]">
              <th className="px-2 py-1 text-left">Tag / Member</th>
              <th className="px-1.5 py-1 text-right">OD × t (mm)</th>
              <th className="px-1.5 py-1 text-right">Area (mm²)</th>
              <th className="px-1.5 py-1 text-right">I (mm⁴)</th>
              <th className="px-1.5 py-1 text-right">Ze (mm³)</th>
              <th className="px-1.5 py-1 text-right">Zp (mm³)</th>
              <th className="px-1.5 py-1 text-right">r (mm)</th>
              <th className="px-2 py-1 text-center">Class (D/t)</th>
            </tr>
          </thead>
          <tbody>
            {(
              [
                ["C1 Column", report.sections.column],
                ["R1 Arch / Rafter", report.sections.truss],
                ["P1 Purlin", report.sections.purlin],
              ] as const
            ).map(([label, s]) => (
              <tr key={label}>
                <td className="px-2 py-1 font-semibold">
                  {label} — <span className="font-normal text-[#415b4a]">{s.name}</span>
                </td>
                <td className="px-1.5 py-1 text-right font-mono tabular-nums">
                  {s.odMm} × {s.thicknessMm}
                </td>
                <td className="px-1.5 py-1 text-right font-mono tabular-nums">{s.areaMm2}</td>
                <td className="px-1.5 py-1 text-right font-mono tabular-nums">
                  {s.momentOfInertiaMm4.toLocaleString()}
                </td>
                <td className="px-1.5 py-1 text-right font-mono tabular-nums">
                  {s.elasticModulusMm3.toLocaleString()}
                </td>
                <td className="px-1.5 py-1 text-right font-mono tabular-nums">
                  {s.plasticModulusMm3.toLocaleString()}
                </td>
                <td className="px-1.5 py-1 text-right font-mono tabular-nums">
                  {s.radiusOfGyrationMm}
                </td>
                <td className="px-2 py-1 text-center font-mono text-[9px]">
                  {s.sectionClass} ({s.dtRatio})
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* 3. Member, Seismic, Snow, Foundation & Connection Adequacy Checks */}
      <div className="print-avoid-break">
        <h3 className="mb-1 text-[10.5px] font-extrabold uppercase tracking-[0.06em] text-[#153d2b]">
          {tr(
            "3. Preliminary Adequacy Checks (Demand vs. Capacity — 8 Checks)",
            "३. प्रारम्भिक पर्याप्तता जाँच (माग र क्षमता — ८ जाँच)"
          )}
        </h3>
        <table className="paper-bill-table text-[9.5px]">
          <thead>
            <tr className="bg-[#153d2b] text-white print:bg-[#e7f3eb] print:text-[#111815]">
              <th className="px-1.5 py-1 text-center w-14">{tr("Check", "कोड")}</th>
              <th className="px-2 py-1 text-left">{tr("Description & Standard", "विवरण र मापदण्ड")}</th>
              <th className="px-2 py-1 text-left">{tr("Demand", "माग")}</th>
              <th className="px-2 py-1 text-left">{tr("Capacity", "क्षमता")}</th>
              <th className="px-1.5 py-1 text-center w-18">{tr("Ratio / Limit", "अनुपात / सीमा")}</th>
              <th className="px-1.5 py-1 text-center w-22">{tr("Status", "अवस्था")}</th>
            </tr>
          </thead>
          <tbody>
            {report.checks.map((chk) => {
              const loc = translateStructuralCheck(chk, lang);
              return (
                <tr key={chk.id} className={chk.status === "REVIEW_REQUIRED" ? "bg-[#fffbeb]" : ""}>
                  <td className="px-1.5 py-1.5 text-center font-mono font-bold text-[#153d2b]">
                    {chk.code}
                  </td>
                  <td className="px-2 py-1.5 leading-snug">
                    <div className="font-bold text-[#111815]">{loc.title}</div>
                    <div className="font-mono text-[8.5px] text-[#415b4a]">
                      {chk.standardRef} · {chk.formula}
                    </div>
                    {loc.recommendation && (
                      <div className="mt-0.5 text-[8.5px] font-semibold text-[#92400e]">
                        {tr("Action:", "सुझाव:")} {loc.recommendation}
                      </div>
                    )}
                  </td>
                  <td className="px-2 py-1.5 font-mono text-[9px]">{chk.demandLabel}</td>
                  <td className="px-2 py-1.5 font-mono text-[9px]">{chk.capacityLabel}</td>
                  <td className="px-1.5 py-1.5 text-center font-mono tabular-nums">
                    <strong className="text-[#111815]">
                      {chk.ratioKind === "FS" ? `FS ${chk.ratio}` : chk.ratio.toFixed(2)}
                    </strong>
                    <div className="text-[8px] text-[#526356]">{chk.limitLabel}</div>
                  </td>
                  <td className="px-1.5 py-1.5 text-center">
                    <span
                      className={`inline-block rounded px-1.5 py-0.5 text-[8px] font-extrabold uppercase ${
                        chk.status === "PASS"
                          ? "bg-[#dcfce7] text-[#14532d]"
                          : "bg-[#fef3c7] text-[#92400e]"
                      }`}
                    >
                      {loc.statusLabel}
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* 4. Mandatory Engineering Disclaimer & Stamp Block */}
      <div className="rounded border border-[#b45309] bg-[#fffbeb] p-2.5 text-[9px] leading-snug text-[#78350f] print-avoid-break">
        <div className="flex items-start gap-1.5">
          <ShieldAlert className="h-3.5 w-3.5 shrink-0 text-[#b45309] mt-0.5" />
          <div className="space-y-0.5">
            <strong className="uppercase tracking-[0.06em]">
              {tr("Mandatory Engineering Review Notice:", "अनिवार्य इन्जिनियरिङ जाँच सूचना:")}
            </strong>
            {localizedDisclaimers.map((d, i) => (
              <p key={i}>• {d}</p>
            ))}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-3 text-[9.5px] print-avoid-break">
        <div className="border border-[#2b3830] p-2 space-y-1.5">
          <p className="font-extrabold text-[#111815]">{tr("Calculation Prepared By", "गणना तयार पार्ने")}</p>
          <p className="text-[8.5px] text-[#415b4a]">{companyName}</p>
          <div className="pt-4 border-b border-dotted border-[#1b2821]" />
          <p className="text-[8.5px] text-[#37473e]">
            {preparedBy.trim() ? preparedBy.trim() : tr("Name / Signature / Date", "नाम / दस्तखत / मिति")}
          </p>
        </div>
        <div className="border border-[#2b3830] p-2 space-y-1.5">
          <p className="font-extrabold text-[#111815]">{tr("Checked By (Civil / Structural)", "जाँच गर्ने (सिभिल / स्ट्रक्चरल)")}</p>
          <p className="text-[8.5px] text-[#415b4a]">{tr("NEC-Registered Engineer", "NEC दर्ता प्राप्त इन्जिनियर")}</p>
          <div className="pt-4 border-b border-dotted border-[#1b2821]" />
          <p className="text-[8.5px] text-[#37473e]">
            {checkedBy.trim() || necRegNo.trim()
              ? `${checkedBy.trim() || "________"}${necRegNo.trim() ? ` · NEC: ${necRegNo.trim()}` : ""}`
              : tr("Name / NEC Reg. No. / Date", "नाम / NEC दर्ता नं. / मिति")}
          </p>
        </div>
        <div className="border border-[#2b3830] p-2 space-y-1.5">
          <p className="font-extrabold text-[#111815]">{tr("Stamped & Approved By", "छाप र स्वीकृत गर्ने")}</p>
          <p className="text-[8.5px] text-[#415b4a]">{tr("Client / Local Authority", "ग्राहक / स्थानीय तह")}</p>
          <div className="pt-4 border-b border-dotted border-[#1b2821]" />
          <p className="text-[8.5px] text-[#37473e]">{tr("Name / Stamp / Date", "नाम / छाप / मिति")}</p>
        </div>
      </div>
    </article>
  );
}
