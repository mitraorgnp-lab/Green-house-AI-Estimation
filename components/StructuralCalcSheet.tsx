"use client";

import React, { useMemo, useState } from "react";
import { AlertTriangle, CheckCircle2 } from "lucide-react";
import {
  getDefaultDistrictWindSpeedMs,
  runPreliminaryStructuralChecks,
  type StructuralCheckInput,
} from "@/lib/structural-check";

interface StructuralCalcSheetProps {
  input: StructuralCheckInput;
  docNumber: string;
  projectName: string;
  clientName: string;
  companyName: string;
  sheetLabel?: string;
}

export function StructuralCalcSheet({
  input,
  docNumber,
  projectName,
  clientName,
  companyName,
  sheetLabel = "Sheet 5 of 5",
}: StructuralCalcSheetProps) {
  // Interactive engineer overrides (screen-only controls)
  const defaultWind = getDefaultDistrictWindSpeedMs(input.district);
  const [windSpeedMs, setWindSpeedMs] = useState<number>(
    input.basicWindSpeedMs ?? defaultWind
  );
  const [terrainCategory, setTerrainCategory] = useState<1 | 2 | 3>(
    input.terrainCategory ?? 2
  );
  const [soilBearingKpa, setSoilBearingKpa] = useState<number>(
    input.soilBearingKpa ?? 100
  );
  const [cropLiveLoadKpa, setCropLiveLoadKpa] = useState<number>(
    input.cropLiveLoadKpa ?? (input.fieldType === "Nursery / Seedling" ? 0.15 : 0.25)
  );
  const [steelFyMpa, setSteelFyMpa] = useState<number>(input.steelFyMpa ?? 210);

  const report = useMemo(
    () =>
      runPreliminaryStructuralChecks({
        ...input,
        basicWindSpeedMs: windSpeedMs,
        terrainCategory,
        soilBearingKpa,
        cropLiveLoadKpa,
        steelFyMpa,
      }),
    [input, windSpeedMs, terrainCategory, soilBearingKpa, cropLiveLoadKpa, steelFyMpa]
  );

  const overallPass = report.overallStatus === "PRELIMINARY_PASS";

  return (
    <article className="paper-bill-sheet p-4 sm:p-6 print-container space-y-3.5">
      {/* Header */}
      <div className="border-b-2 border-[#153d2b] pb-2">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <p className="text-[9.5px] font-bold uppercase tracking-[0.12em] text-[#355c3d]">
              Preliminary Structural Calculations · IS 875 / IS 800:2007 / IS 456:2000 / NBC
            </p>
            <h2 className="text-base font-black uppercase tracking-tight text-[#111815]">
              Structural Design Basis &amp; Load Check Sheet
            </h2>
            <p className="text-[10.5px] text-[#37473e]">
              {projectName} · Client: {clientName} · {docNumber}
            </p>
          </div>
          <div className="flex flex-col items-end gap-1">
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
                ? `Preliminary Pass (${report.passedCount}/${report.checks.length})`
                : `Review Required (${report.reviewCount} flagged)`}
            </span>
          </div>
        </div>
      </div>

      {/* Screen-only Engineer Parameter Overrides */}
      <div className="no-print grid grid-cols-2 gap-2.5 rounded-xl border border-[#dce4d8] bg-[#f4f8f4] p-3 text-xs sm:grid-cols-5">
        <label className="space-y-1">
          <span className="block text-[10px] font-bold uppercase text-[#355c3d]">
            Wind Vb (m/s)
          </span>
          <input
            type="number"
            min={20}
            max={70}
            value={windSpeedMs}
            onChange={(e) => setWindSpeedMs(Number(e.target.value) || defaultWind)}
            className="w-full rounded-lg border border-[#c7d3c4] bg-white px-2.5 py-1 text-xs font-bold tabular-nums"
          />
        </label>
        <label className="space-y-1">
          <span className="block text-[10px] font-bold uppercase text-[#355c3d]">
            Terrain Cat.
          </span>
          <select
            value={terrainCategory}
            onChange={(e) => setTerrainCategory(Number(e.target.value) as 1 | 2 | 3)}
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
          <input
            type="number"
            min={25}
            max={400}
            value={soilBearingKpa}
            onChange={(e) => setSoilBearingKpa(Number(e.target.value) || 100)}
            className="w-full rounded-lg border border-[#c7d3c4] bg-white px-2.5 py-1 text-xs font-bold tabular-nums"
          />
        </label>
        <label className="space-y-1">
          <span className="block text-[10px] font-bold uppercase text-[#355c3d]">
            Crop LL (kPa)
          </span>
          <input
            type="number"
            step="0.05"
            min={0}
            max={1.5}
            value={cropLiveLoadKpa}
            onChange={(e) => setCropLiveLoadKpa(Math.max(0, Number(e.target.value) || 0))}
            className="w-full rounded-lg border border-[#c7d3c4] bg-white px-2.5 py-1 text-xs font-bold tabular-nums"
          />
        </label>
        <label className="space-y-1">
          <span className="block text-[10px] font-bold uppercase text-[#355c3d]">
            Steel fy (MPa)
          </span>
          <select
            value={steelFyMpa}
            onChange={(e) => setSteelFyMpa(Number(e.target.value))}
            className="w-full rounded-lg border border-[#c7d3c4] bg-white px-2 py-1 text-xs font-bold"
          >
            <option value={210}>YSt-210 (210 MPa)</option>
            <option value={240}>YSt-240 (240 MPa)</option>
            <option value={250}>E250 (250 MPa)</option>
            <option value={310}>YSt-310 (310 MPa)</option>
          </select>
        </label>
      </div>

    </article>
  );
}
