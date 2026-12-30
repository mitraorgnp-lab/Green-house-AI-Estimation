"use client";

import React, { useMemo, useState } from "react";
import { AlertTriangle, CheckCircle2, ShieldAlert } from "lucide-react";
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

      {/* 1. Design Basis & Factored Load Summary */}
      <div className="print-avoid-break">
        <h3 className="mb-1 text-[10.5px] font-extrabold uppercase tracking-[0.06em] text-[#153d2b]">
          1. Site Design Basis &amp; Load Summary (SI Units)
        </h3>
        <table className="paper-bill-table text-[10px]">
          <tbody>
            <tr>
              <td className="bg-[#eef6f0] px-2 py-1 font-bold w-[22%]">District / Exposure</td>
              <td className="px-2 py-1 w-[28%]">
                {report.basis.district} ({report.basis.fieldType})
              </td>
              <td className="bg-[#eef6f0] px-2 py-1 font-bold w-[22%]">Design Wind Vz</td>
              <td className="px-2 py-1 font-mono w-[28%]">
                Vb={report.basis.basicWindSpeedMs} × k1={report.basis.riskFactorK1} × k2={report.basis.terrainFactorK2} × k3={report.basis.topographyK3} = <strong>{report.basis.designWindSpeedMs} m/s</strong>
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
              <td className="bg-[#eef6f0] px-2 py-1 font-bold">Steel / Foundation</td>
              <td className="px-2 py-1 font-mono">
                {report.basis.pipeMaterialType} (fy={report.basis.steelFyMpa} MPa) · Pier {report.basis.pierSizeM.toFixed(2)}²×{report.basis.foundationDepthM.toFixed(2)}m
              </td>
              <td className="bg-[#eef6f0] px-2 py-1 font-bold">Soil &amp; Tributary</td>
              <td className="px-2 py-1 font-mono">
                qa={report.basis.soilBearingKpa} kPa · Atrib={report.loads.tributaryAreaM2} m² · {report.basis.hasSidewallCladding ? "Enclosed/Jali" : "Open Sides"}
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

      {/* 3. Member & Foundation Adequacy Checks */}
      <div className="print-avoid-break">
        <h3 className="mb-1 text-[10.5px] font-extrabold uppercase tracking-[0.06em] text-[#153d2b]">
          3. Preliminary Adequacy Checks (Demand vs. Capacity)
        </h3>
        <table className="paper-bill-table text-[9.5px]">
          <thead>
            <tr className="bg-[#153d2b] text-white print:bg-[#e7f3eb] print:text-[#111815]">
              <th className="px-1.5 py-1 text-center w-14">Check</th>
              <th className="px-2 py-1 text-left">Description &amp; Standard</th>
              <th className="px-2 py-1 text-left">Demand</th>
              <th className="px-2 py-1 text-left">Capacity</th>
              <th className="px-1.5 py-1 text-center w-18">Ratio / Limit</th>
              <th className="px-1.5 py-1 text-center w-22">Status</th>
            </tr>
          </thead>
          <tbody>
            {report.checks.map((chk) => (
              <tr key={chk.id} className={chk.status === "REVIEW_REQUIRED" ? "bg-[#fffbeb]" : ""}>
                <td className="px-1.5 py-1.5 text-center font-mono font-bold text-[#153d2b]">
                  {chk.code}
                </td>
                <td className="px-2 py-1.5 leading-snug">
                  <div className="font-bold text-[#111815]">{chk.title}</div>
                  <div className="font-mono text-[8.5px] text-[#415b4a]">
                    {chk.standardRef} · {chk.formula}
                  </div>
                  {chk.recommendation && (
                    <div className="mt-0.5 text-[8.5px] font-semibold text-[#92400e]">
                      Action: {chk.recommendation}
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
                    {chk.status === "PASS" ? "PRELIM PASS" : "REVIEW REQ."}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* 4. Mandatory Engineering Disclaimer & Stamp Block */}
      <div className="rounded border border-[#b45309] bg-[#fffbeb] p-2.5 text-[9px] leading-snug text-[#78350f] print-avoid-break">
        <div className="flex items-start gap-1.5">
          <ShieldAlert className="h-3.5 w-3.5 shrink-0 text-[#b45309] mt-0.5" />
          <div className="space-y-0.5">
            <strong className="uppercase tracking-[0.06em]">
              Mandatory Engineering Review Notice:
            </strong>
            {report.disclaimers.map((d, i) => (
              <p key={i}>• {d}</p>
            ))}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-3 text-[9.5px] print-avoid-break">
        {[
          { role: "Calculation Prepared By", sub: companyName },
          { role: "Checked By (Civil / Structural)", sub: "NEC-Registered Engineer" },
          { role: "Stamped & Approved By", sub: "Client / Local Authority" },
        ].map((sig) => (
          <div key={sig.role} className="border border-[#2b3830] p-2 space-y-1.5">
            <p className="font-extrabold text-[#111815]">{sig.role}</p>
            <p className="text-[8.5px] text-[#415b4a]">{sig.sub}</p>
            <div className="pt-4 border-b border-dotted border-[#1b2821]" />
            <p className="text-[8.5px] text-[#37473e]">Name / NEC Reg. No. / Date</p>
          </div>
        ))}
      </div>
    </article>
  );
}
