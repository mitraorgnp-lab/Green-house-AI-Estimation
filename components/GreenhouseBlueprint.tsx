"use client";

import React, { useMemo, useRef, useState } from "react";
import { Download, FileCode2, FolderArchive, Printer } from "lucide-react";
import {
  computeBlueprintPlanLayout,
  computeExactRoofPoints,
  pickStandardScale,
  type BlueprintInput,
  type BlueprintMember,
  type BlueprintTitleMeta,
} from "@/lib/blueprint-geometry";
import { buildGreenhouseDxf } from "@/lib/dxf-export";
import { toDevanagariDigits } from "@/lib/nepal-format";
import { translateCatalogItemName, translatePipeMaterial } from "@/lib/nepal-i18n";
import type { StructuralGeometry } from "@/lib/types";
import { useLanguage } from "./LanguageProvider";

interface GreenhouseBlueprintProps {
  geometry: StructuralGeometry;
  pipeMaterialType: string;
  sidewallVentHeightM: number;
  apronHeightM: number;
  includeDrip: boolean;
  dripLinesPerBed: number;
  bedSpacingM: number;
  mode?: "compact" | "full";
  // Optional CAD metadata & member schedule (full engineer-ready package)
  blueprintMeta?: BlueprintTitleMeta;
  members?: BlueprintMember[];
  bedWidthM?: number;
  walkwayGapM?: number;
  hasJali?: boolean;
  polymerName?: string;
  meshName?: string;
  pitSizeM?: number;
  pierSizeM?: number;
  pierShape?: "square" | "circular";
  topVentHeightM?: number;
  hasArchWebStruts?: boolean;
  sheetLabel?: string;
  onPrintBlueprints?: () => void;
  onDownloadBundle?: () => void;
}

type DrawingTab = "cross-section" | "side-elevation" | "floor-plan";

function buildDefaultMembers(pipeMaterialType: string): BlueprintMember[] {
  const isGI = pipeMaterialType === "GI Pipe";
  const std = isGI ? "IS 1161 / NS (Hot-Dip GI)" : "IS 1161 / NS (Painted MS)";
  return [
    { tag: "C1", role: "Main Column", spec: `${pipeMaterialType} 60.3mm OD × 2.5mm`, odMm: 60.3, thicknessMm: 2.5, material: pipeMaterialType, standard: std },
    { tag: "R1", role: "Arch / Rafter", spec: `${pipeMaterialType} 48.3mm OD × 2.0mm`, odMm: 48.3, thicknessMm: 2.0, material: pipeMaterialType, standard: std },
    { tag: "T1", role: "Tie Chord / King Post", spec: `${pipeMaterialType} 48.3mm OD × 2.0mm`, odMm: 48.3, thicknessMm: 2.0, material: pipeMaterialType, standard: std },
    { tag: "P1", role: "Longitudinal Purlin", spec: `${pipeMaterialType} 33.7mm OD × 1.8mm`, odMm: 33.7, thicknessMm: 1.8, material: pipeMaterialType, standard: std },
    { tag: "B1", role: "Wind Bracing", spec: `${pipeMaterialType} 26.9mm OD × 1.6mm`, odMm: 26.9, thicknessMm: 1.6, material: pipeMaterialType, standard: std },
    { tag: "D1", role: "Door Frame", spec: `${pipeMaterialType} 40×40mm × 1.8mm`, odMm: 40.0, thicknessMm: 1.8, material: pipeMaterialType, standard: std },
  ];
}

function GridBubble({ cx, cy, label, r = 9 }: { cx: number; cy: number; label: string; r?: number }) {
  return (
    <g>
      <circle cx={cx} cy={cy} r={r} fill="#ffffff" stroke="#153d2b" strokeWidth={1.1} />
      <text
        x={cx}
        y={cy + 3.2}
        textAnchor="middle"
        fontSize="8.5"
        fontWeight="700"
        fill="#153d2b"
        fontFamily="monospace"
      >
        {label}
      </text>
    </g>
  );
}

function ScaleBar({
  x,
  y,
  pxPerM,
  scaleLabel,
}: {
  x: number;
  y: number;
  pxPerM: number;
  scaleLabel: string;
}) {
  const barMeters = pxPerM * 5 <= 110 ? 5 : pxPerM * 2 <= 110 ? 2 : 1;
  const segPx = Math.max(18, barMeters * pxPerM);
  const halfPx = segPx / 2;
  return (
    <g>
      <rect x={x} y={y} width={halfPx} height={4.5} fill="#153d2b" stroke="#153d2b" strokeWidth={0.7} />
      <rect x={x + halfPx} y={y} width={halfPx} height={4.5} fill="#ffffff" stroke="#153d2b" strokeWidth={0.7} />
      <text x={x} y={y + 13} fontSize="7.5" fill="#153d2b" fontFamily="monospace">0</text>
      <text x={x + segPx} y={y + 13} textAnchor="end" fontSize="7.5" fill="#153d2b" fontFamily="monospace">
        {barMeters}m
      </text>
      <text x={x + segPx + 8} y={y + 5} fontSize="7.5" fontWeight="700" fill="#153d2b" fontFamily="monospace">
        SCALE {scaleLabel}
      </text>
    </g>
  );
}

export function GreenhouseBlueprint({
  geometry,
  pipeMaterialType,
  sidewallVentHeightM,
  apronHeightM,
  includeDrip,
  dripLinesPerBed,
  bedSpacingM,
  mode = "compact",
  blueprintMeta,
  members: customMembers,
  bedWidthM,
  walkwayGapM,
  hasJali = true,
  polymerName = "200 Micron UV Polymer Film",
  meshName = "40-Mesh UV Insect Net",
  pitSizeM = 0.45,
  pierSizeM = 0.3,
  pierShape = "square",
  topVentHeightM = 0,
  hasArchWebStruts = false,
  sheetLabel = "Sheet 1 of 1",
  onPrintBlueprints,
  onDownloadBundle,
}: GreenhouseBlueprintProps) {
  const { lang, isNe, tr } = useLanguage();
  const [activeTab, setActiveTab] = useState<DrawingTab>("cross-section");
  const crossRef = useRef<SVGSVGElement | null>(null);
  const sideRef = useRef<SVGSVGElement | null>(null);
  const planRef = useRef<SVGSVGElement | null>(null);
  const detailsRef = useRef<SVGSVGElement | null>(null);

  const isGI = pipeMaterialType === "GI Pipe";
  const steelColor = isGI ? "#153d2b" : "#1f2e26";
  const steelAccent = isGI ? "#287a50" : "#506557";

  const members = useMemo(
    () => (customMembers && customMembers.length > 0 ? customMembers : buildDefaultMembers(pipeMaterialType)),
    [customMembers, pipeMaterialType]
  );

  const meta: BlueprintTitleMeta = useMemo(
    () =>
      blueprintMeta ?? {
        docNumber: `AAG-DRG-${new Date().getFullYear()}-${Math.round(geometry.lengthM)}X${Math.round(geometry.widthM)}-01`,
        revision: "Rev. 00 (Preliminary)",
        date: new Date().toLocaleDateString("en-GB", {
          day: "2-digit",
          month: "short",
          year: "numeric",
        }),
        projectName: `${geometry.lengthM}m × ${geometry.widthM}m ${geometry.roofShape === "V" ? "V-Shape Gable" : "Curved Arch"} Agricultural Greenhouse`,
        clientName: "[To be filled — Client Name]",
        siteLocation: "Nepal",
        district: "Kaski",
        companyName: "Aagami Agriculture Suppliers",
        companyAddress: "Birauta, Pokhara-17, Kaski, Nepal",
        companyPhone: "061-455304",
        fieldType: "Open Plain Field",
      },
    [blueprintMeta, geometry.lengthM, geometry.widthM, geometry.roofShape]
  );

  const bpInput: BlueprintInput = useMemo(
    () => ({
      lengthM: geometry.lengthM,
      widthM: geometry.widthM,
      gutterHeightM: geometry.gutterHeightM,
      ridgeHeightM: geometry.ridgeHeightM,
      roofShape: geometry.roofShape,
      numBaysLength: geometry.numBaysLength,
      effectiveBaySpacingM: geometry.effectiveBaySpacingM,
      numSpansWidth: geometry.numSpansWidth,
      spanWidthM: geometry.spanWidthM,
      foundationDepthM: geometry.foundationDepthM,
      pitSizeM,
      pierSizeM,
      pierShape,
      topVentHeightM,
      hasArchWebStruts,
      pipeMaterialType,
      apronHeightM,
      sidewallVentHeightM,
      hasJali,
      polymerName,
      meshName,
      includeDrip,
      numBeds: geometry.numDripBeds,
      bedWidthM: bedWidthM ?? Math.max(0.6, bedSpacingM - 0.35),
      walkwayGapM: walkwayGapM ?? 0.4,
      dripLinesPerBed,
      members,
      meta,
    }),
    [
      geometry,
      pitSizeM,
      pierSizeM,
      pierShape,
      topVentHeightM,
      hasArchWebStruts,
      pipeMaterialType,
      apronHeightM,
      sidewallVentHeightM,
      hasJali,
      polymerName,
      meshName,
      includeDrip,
      bedWidthM,
      walkwayGapM,
      bedSpacingM,
      dripLinesPerBed,
      members,
      meta,
    ]
  );

  const plan = useMemo(() => computeBlueprintPlanLayout(bpInput), [bpInput]);

  const downloadSvg = (ref: React.RefObject<SVGSVGElement | null>, filename: string) => {
    if (!ref.current) return;
    const serializer = new XMLSerializer();
    const svgStr = serializer.serializeToString(ref.current);
    const blob = new Blob([svgStr], { type: "image/svg+xml;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  const downloadDxf = () => {
    const dxfContent = buildGreenhouseDxf(bpInput);
    const blob = new Blob([dxfContent], { type: "application/dxf;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${meta.docNumber.replace(/[^a-zA-Z0-9_-]/g, "_")}-blueprint.dxf`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // =========================================================================
  // 1. SECTION A-A: FRONT CROSS-SECTION (EXACT CIRCULAR ARC + UNIFORM SCALE)
  // =========================================================================
  const renderCrossSection = () => {
    const W = 720;
    const H = 370;
    // Assume 1 SVG unit ~ 0.35mm on A4 print box for clean ISO metric scale label
    const totalWorldH = geometry.ridgeHeightM + geometry.foundationDepthM + 0.5;
    const scale = pickStandardScale(geometry.widthM + 1.5, totalWorldH, 195, 82);
    const fitPxPerM = Math.min(480 / Math.max(geometry.widthM, 4), 178 / totalWorldH);
    const pxPerM = Math.min(fitPxPerM, scale.mmPerMeter * 2.55);

    const drawW = geometry.widthM * pxPerM;
    const startX = (W - drawW) / 2;
    const groundY = 266;
    const gutterY = groundY - geometry.gutterHeightM * pxPerM;
    const ridgeY = groundY - geometry.ridgeHeightM * pxPerM;
    const footPx = geometry.foundationDepthM * pxPerM;
    const pierPx = Math.max(6, pierSizeM * pxPerM);
    const pitPx = Math.max(9, pitSizeM * pxPerM);
    const apronPx = Math.min(apronHeightM, geometry.gutterHeightM) * pxPerM;
    const ventPx = Math.min(sidewallVentHeightM, Math.max(0, geometry.gutterHeightM - apronHeightM)) * pxPerM;
    const spanPx = drawW / geometry.numSpansWidth;

    const toX = (m: number) => startX + m * pxPerM;
    const toY = (m: number) => groundY - m * pxPerM;

    return (
      <svg
        ref={crossRef}
        data-blueprint-view="section-AA"
        viewBox={`0 0 ${W} ${H}`}
        className="w-full h-auto rounded-lg border border-[#2b3830] bg-[#ffffff]"
      >
        <defs>
          <pattern id="bpGridSec" width="20" height="20" patternUnits="userSpaceOnUse">
            <path d="M 20 0 L 0 0 0 20" fill="none" stroke="#f0f4f1" strokeWidth="0.8" />
          </pattern>
          <pattern id="soilHatchSec" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <line x1="0" y1="0" x2="0" y2="7" stroke="#c5d0c8" strokeWidth="0.9" />
          </pattern>
        </defs>
        <rect width={W} height={H} fill="url(#bpGridSec)" />

        {/* Drawing Title */}
        <text x={16} y={22} fontSize="11" fontWeight="800" fill="#153d2b" letterSpacing="0.4">
          SECTION A–A · FRONT CROSS-SECTION ({geometry.roofShape === "V" ? "V-SHAPE GABLE TRUSS" : "EXACT CIRCULAR ARCH"})
        </text>
        <text x={16} y={36} fontSize="9" fill="#415b4a" fontFamily="monospace">
          {geometry.numSpansWidth} Span(s) × {geometry.spanWidthM.toFixed(2)}m ·{" "}
          {geometry.roofShape === "V"
            ? `Slope ${geometry.roofSlopeAngleDeg ?? Math.round((Math.atan2(geometry.archRiseM, geometry.spanWidthM / 2) * 180) / Math.PI)}° · Rafter ${geometry.roofSpanSurfaceLengthM}m`
            : `True Circular Arc ${geometry.roofSpanSurfaceLengthM}m · R=${geometry.archRadiusM ?? "calc"}m`}{" "}
          · Uniform Scale {scale.label}
        </text>

        {/* Ground Hatch & ±0.00 Level */}
        <rect x={16} y={groundY} width={W - 32} height={H - groundY - 40} fill="url(#soilHatchSec)" opacity={0.55} />
        <line x1={16} y1={groundY} x2={W - 16} y2={groundY} stroke="#1b2821" strokeWidth={1.6} />
        <text x={22} y={groundY - 4} fontSize="7.5" fontWeight="700" fill="#153d2b" fontFamily="monospace">
          GL ±0.00m
        </text>

        {/* Grid Axis Lines & Bubbles (A, B, C...) */}
        {plan.widthAxes.map((ax) => {
          const cx = toX(ax.xM);
          return (
            <g key={ax.label}>
              <line x1={cx} y1={56} x2={cx} y2={groundY + footPx + 12} stroke="#8ba092" strokeWidth={0.7} strokeDasharray="5 3" />
              <GridBubble cx={cx} cy={52} label={ax.label} r={8.5} />
            </g>
          );
        })}

        {/* Exact Roof Spans, Chords, Purlins & Valley Gutters */}
        {Array.from({ length: geometry.numSpansWidth }, (_, idx) => {
          const centerM = (idx + 0.5) * geometry.spanWidthM;
          const pts = computeExactRoofPoints(
            geometry.spanWidthM,
            geometry.gutterHeightM,
            geometry.ridgeHeightM,
            geometry.roofShape,
            28
          );
          const roofPath = pts
            .map(([dx, y], i) => `${i === 0 ? "M" : "L"} ${toX(centerM + dx).toFixed(1)} ${toY(y).toFixed(1)}`)
            .join(" ");
          const x1 = startX + idx * spanPx;
          const x2 = x1 + spanPx;
          const xm = (x1 + x2) / 2;

          // Purlin markers along roof curve (ridge, 2 quarter points)
          const quarterLeft = pts[Math.floor(pts.length / 4)];
          const quarterRight = pts[Math.floor((pts.length * 3) / 4)];

          return (
            <g key={idx}>
              <path d={`${roofPath} L ${x2} ${gutterY} L ${x1} ${gutterY} Z`} fill="rgba(220, 237, 224, 0.28)" />
              <path d={roofPath} fill="none" stroke={steelColor} strokeWidth={2.4} strokeLinejoin="round" />
              <path d={roofPath} fill="none" stroke="#16a34a" strokeWidth={0.9} strokeDasharray="4 2" transform="translate(0,-3)" />
              {/* Tie chord & King post */}
              <line x1={x1} y1={gutterY} x2={x2} y2={gutterY} stroke={steelColor} strokeWidth={1.6} />
              <line x1={xm} y1={gutterY} x2={xm} y2={ridgeY} stroke={steelColor} strokeWidth={1.4} />
              {geometry.roofShape === "V" && (
                <>
                  <line x1={xm} y1={gutterY} x2={(x1 + xm) / 2} y2={(gutterY + ridgeY) / 2} stroke={steelColor} strokeWidth={1.1} />
                  <line x1={xm} y1={gutterY} x2={(x2 + xm) / 2} y2={(gutterY + ridgeY) / 2} stroke={steelColor} strokeWidth={1.1} />
                </>
              )}
              {geometry.roofShape === "Curve" && hasArchWebStruts && (
                <>
                  <line x1={xm} y1={gutterY} x2={toX(centerM + quarterLeft[0])} y2={toY(quarterLeft[1])} stroke={steelColor} strokeWidth={1.1} />
                  <line x1={xm} y1={gutterY} x2={toX(centerM + quarterRight[0])} y2={toY(quarterRight[1])} stroke={steelColor} strokeWidth={1.1} />
                </>
              )}
              {/* Purlin circles */}
              {[quarterLeft, [0, geometry.ridgeHeightM] as [number, number], quarterRight].map(([dx, py], pi) => (
                <circle key={pi} cx={toX(centerM + dx)} cy={toY(py)} r={2.2} fill="#ffffff" stroke="#153d2b" strokeWidth={1} />
              ))}
              {idx === 0 && (
                <>
                  <text x={xm - 12} y={ridgeY - 6} fontSize="7.5" fontWeight="700" fill="#153d2b" fontFamily="monospace">
                    R1
                  </text>
                  <text x={xm + 6} y={(gutterY + ridgeY) / 2 + 4} fontSize="7" fill="#355c3d" fontFamily="monospace">
                    T1
                  </text>
                  <text x={toX(centerM + quarterLeft[0]) - 12} y={toY(quarterLeft[1]) - 5} fontSize="7" fill="#355c3d" fontFamily="monospace">
                    P1
                  </text>
                </>
              )}
              {geometry.numSpansWidth > 1 && (
                <text x={xm} y={gutterY + 13} textAnchor="middle" fontSize="8" fill="#415b4a" fontWeight="700">
                  S{idx + 1}: {geometry.spanWidthM.toFixed(2)}m
                </text>
              )}
            </g>
          );
        })}

        {/* Columns, Scaled Pits, Piers & Multi-Span Valley Gutters */}
        {plan.widthAxes.map((ax, idx) => {
          const cx = toX(ax.xM);
          const isInternal = idx > 0 && idx < plan.widthAxes.length - 1;
          return (
            <g key={ax.label}>
              {/* Excavation Pit (dashed) */}
              <rect
                x={cx - pitPx / 2}
                y={groundY}
                width={pitPx}
                height={Math.max(12, footPx)}
                fill="none"
                stroke="#64748b"
                strokeWidth={0.9}
                strokeDasharray="3 2"
              />
              {/* M15 Concrete Pier */}
              <rect
                x={cx - pierPx / 2}
                y={groundY - 2}
                width={pierPx}
                height={Math.max(14, footPx + 2)}
                fill="#d5ddd8"
                stroke="#2b3830"
                strokeWidth={1.1}
              />
              {pierShape === "circular" && (
                <line
                  x1={cx}
                  y1={groundY - 5}
                  x2={cx}
                  y2={groundY + Math.max(14, footPx + 4)}
                  stroke="#64748b"
                  strokeWidth={0.6}
                  strokeDasharray="3 2"
                />
              )}
              {/* Column Shaft */}
              <line x1={cx} y1={groundY + Math.max(10, footPx - 3)} x2={cx} y2={gutterY} stroke={steelColor} strokeWidth={2.8} />
              <circle cx={cx} cy={gutterY} r={2.5} fill={steelAccent} />
              {isInternal && (
                <g>
                  <path d={`M ${cx - 6} ${gutterY - 2} L ${cx - 4} ${gutterY + 4} L ${cx + 4} ${gutterY + 4} L ${cx + 6} ${gutterY - 2}`} fill="#dbeafe" stroke="#1d4ed8" strokeWidth={1.2} />
                  <text x={cx} y={gutterY + 23} textAnchor="middle" fontSize="6.5" fontWeight="700" fill="#1d4ed8" fontFamily="monospace">
                    G1 GUTTER
                  </text>
                </g>
              )}
              {idx === 0 && (
                <text x={cx - 8} y={(groundY + gutterY) / 2} textAnchor="end" fontSize="7.5" fontWeight="700" fill="#153d2b" fontFamily="monospace">
                  C1
                </text>
              )}
            </g>
          );
        })}

        {/* Perimeter Apron & Sidewall Jali */}
        <rect x={startX - 4} y={groundY - apronPx} width={4} height={apronPx} fill="#9aa89b" />
        <rect x={startX + drawW} y={groundY - apronPx} width={4} height={apronPx} fill="#9aa89b" />
        {hasJali && (
          <>
            <rect x={startX - 4} y={groundY - apronPx - ventPx} width={4} height={ventPx} fill="#16a34a" opacity={0.65} />
            <rect x={startX + drawW} y={groundY - apronPx - ventPx} width={4} height={ventPx} fill="#16a34a" opacity={0.65} />
          </>
        )}

        {/* Dimension Chains */}
        <line x1={startX - 24} y1={groundY} x2={startX - 24} y2={gutterY} stroke="#153d2b" strokeWidth={1} />
        <line x1={startX - 28} y1={groundY} x2={startX - 20} y2={groundY} stroke="#153d2b" strokeWidth={1} />
        <line x1={startX - 28} y1={gutterY} x2={startX - 20} y2={gutterY} stroke="#153d2b" strokeWidth={1} />
        <text x={startX - 31} y={(groundY + gutterY) / 2 + 3} textAnchor="end" fontSize="8.5" fontWeight="700" fill="#153d2b" fontFamily="monospace">
          Gutter {geometry.gutterHeightM.toFixed(2)}m
        </text>

        <line x1={startX + drawW + 24} y1={groundY} x2={startX + drawW + 24} y2={ridgeY} stroke="#153d2b" strokeWidth={1} />
        <line x1={startX + drawW + 20} y1={groundY} x2={startX + drawW + 28} y2={groundY} stroke="#153d2b" strokeWidth={1} />
        <line x1={startX + drawW + 20} y1={ridgeY} x2={startX + drawW + 28} y2={ridgeY} stroke="#153d2b" strokeWidth={1} />
        <text x={startX + drawW + 31} y={(groundY + ridgeY) / 2 + 3} fontSize="8.5" fontWeight="700" fill="#153d2b" fontFamily="monospace">
          Ridge {geometry.ridgeHeightM.toFixed(2)}m
        </text>

        <text x={startX + drawW + 14} y={groundY + Math.max(14, footPx)} fontSize="7.5" fill="#415b4a" fontFamily="monospace">
          {pierShape === "circular"
            ? `Pier Ø${pierSizeM.toFixed(2)}m × ${geometry.foundationDepthM.toFixed(2)}m cyl. (Pit ${pitSizeM.toFixed(2)}²)`
            : `Pier ${pierSizeM.toFixed(2)}² × ${geometry.foundationDepthM.toFixed(2)}m (Pit ${pitSizeM.toFixed(2)}²)`}
        </text>

        {/* Bottom Width Dimension */}
        <line x1={startX} y1={H - 42} x2={startX + drawW} y2={H - 42} stroke="#153d2b" strokeWidth={1.1} />
        <line x1={startX} y1={H - 47} x2={startX} y2={H - 37} stroke="#153d2b" strokeWidth={1.1} />
        <line x1={startX + drawW} y1={H - 47} x2={startX + drawW} y2={H - 37} stroke="#153d2b" strokeWidth={1.1} />
        <rect x={W / 2 - 48} y={H - 50} width={96} height={14} fill="#ffffff" />
        <text x={W / 2} y={H - 40} textAnchor="middle" fontSize="9" fontWeight="800" fill="#153d2b" fontFamily="monospace">
          WIDTH {geometry.widthM.toFixed(2)}m
        </text>

        <ScaleBar x={20} y={H - 22} pxPerM={pxPerM} scaleLabel={scale.label} />
      </svg>
    );
  };

  // =========================================================================
  // 2. ELEVATION B-B: SIDE ELEVATION (STRICTLY UNIFORM X/Y SCALE)
  // =========================================================================
  const renderSideElevation = () => {
    const W = 720;
    const H = 310;
    const totalWorldH = geometry.ridgeHeightM + geometry.foundationDepthM + 0.5;
    // STRICT uniform scale for both X and Y so bracing angles are geometrically accurate
    const scale = pickStandardScale(geometry.lengthM + 1.5, totalWorldH, 200, 62);
    const pxPerM = Math.min(600 / Math.max(geometry.lengthM, 4), 155 / totalWorldH);
    const drawW = geometry.lengthM * pxPerM;
    const startX = (W - drawW) / 2;
    const groundY = 228;
    const gutterY = groundY - geometry.gutterHeightM * pxPerM;
    const ridgeY = groundY - geometry.ridgeHeightM * pxPerM;
    const footPx = Math.max(8, geometry.foundationDepthM * pxPerM);
    const pierPx = Math.max(5, pierSizeM * pxPerM);
    const apronPx = Math.min(apronHeightM, geometry.gutterHeightM) * pxPerM;
    const ventPx = Math.min(sidewallVentHeightM, Math.max(0, geometry.gutterHeightM - apronHeightM)) * pxPerM;
    const bayPx = drawW / geometry.numBaysLength;

    return (
      <svg
        ref={sideRef}
        data-blueprint-view="elevation-BB"
        viewBox={`0 0 ${W} ${H}`}
        className="w-full h-auto rounded-lg border border-[#2b3830] bg-[#ffffff]"
      >
        <defs>
          <pattern id="bpGridSide2" width="20" height="20" patternUnits="userSpaceOnUse">
            <path d="M 20 0 L 0 0 0 20" fill="none" stroke="#f0f4f1" strokeWidth="0.8" />
          </pattern>
          <pattern id="meshSide2" width="6" height="6" patternUnits="userSpaceOnUse">
            <path d="M 6 0 L 0 0 0 6" fill="none" stroke="#16a34a" strokeWidth="0.55" opacity="0.38" />
          </pattern>
        </defs>
        <rect width={W} height={H} fill="url(#bpGridSide2)" />

        <text x={16} y={22} fontSize="11" fontWeight="800" fill="#153d2b" letterSpacing="0.4">
          ELEVATION B–B · SIDE ELEVATION (UNIFORM 1:1 METRIC PROPORTION)
        </text>
        <text x={16} y={36} fontSize="9" fill="#415b4a" fontFamily="monospace">
          {geometry.lengthM.toFixed(2)}m ÷ {geometry.numBaysLength} bays = {geometry.effectiveBaySpacingM.toFixed(2)}m c/c ·{" "}
          {geometry.numPillarLinesLength} frames · {geometry.totalColumns} total columns · Scale {scale.label}
        </text>

        {/* Grid Axis Lines & Bubbles (1, 2, 3...) */}
        {plan.lengthAxes.map((ax, i) => {
          const x = startX + i * bayPx;
          const showLabel = geometry.numBaysLength <= 18 || i % 2 === 0 || i === geometry.numBaysLength;
          return (
            <g key={ax.label}>
              <line x1={x} y1={60} x2={x} y2={groundY + footPx + 8} stroke="#8ba092" strokeWidth={0.65} strokeDasharray="4 3" />
              {showLabel && <GridBubble cx={x} cy={56} label={ax.label} r={8} />}
            </g>
          );
        })}

        {/* Roof envelope & sidewall cladding */}
        <rect x={startX} y={ridgeY} width={drawW} height={Math.max(4, gutterY - ridgeY)} fill="rgba(220,237,224,0.28)" stroke="#16a34a" strokeWidth={0.9} />
        {hasJali && (
          <rect x={startX} y={groundY - apronPx - ventPx} width={drawW} height={ventPx} fill="url(#meshSide2)" stroke="#16a34a" strokeWidth={0.7} />
        )}
        <rect x={startX} y={groundY - apronPx} width={drawW} height={apronPx} fill="#dfe5e0" opacity={0.85} />

        {/* Ground line */}
        <line x1={16} y1={groundY} x2={W - 16} y2={groundY} stroke="#1b2821" strokeWidth={1.6} />

        {/* Longitudinal Purlins (P1) */}
        <line x1={startX} y1={ridgeY} x2={startX + drawW} y2={ridgeY} stroke={steelColor} strokeWidth={1.8} />
        <line x1={startX} y1={gutterY} x2={startX + drawW} y2={gutterY} stroke={steelColor} strokeWidth={1.8} />
        <line x1={startX} y1={(ridgeY + gutterY) / 2} x2={startX + drawW} y2={(ridgeY + gutterY) / 2} stroke={steelColor} strokeWidth={1} strokeDasharray="4 2" />

        {/* True-angle Diagonal Wind Bracing (B1) */}
        <line x1={startX} y1={groundY} x2={startX + bayPx} y2={gutterY} stroke="#b45309" strokeWidth={1.6} />
        <line x1={startX + drawW} y1={groundY} x2={startX + drawW - bayPx} y2={gutterY} stroke="#b45309" strokeWidth={1.6} />
        {geometry.numBaysLength >= 8 && (
          <line
            x1={startX + Math.floor(geometry.numBaysLength / 2) * bayPx}
            y1={groundY}
            x2={startX + (Math.floor(geometry.numBaysLength / 2) + 1) * bayPx}
            y2={gutterY}
            stroke="#b45309"
            strokeWidth={1.3}
            strokeDasharray="3 2"
          />
        )}

        {/* Columns & Footings */}
        {plan.lengthAxes.map((ax, i) => {
          const x = startX + i * bayPx;
          return (
            <g key={ax.label}>
              <rect x={x - pierPx / 2} y={groundY} width={pierPx} height={footPx} fill="#d5ddd8" stroke="#2b3830" strokeWidth={0.9} />
              <line x1={x} y1={groundY + footPx - 2} x2={x} y2={gutterY} stroke={steelColor} strokeWidth={2.0} />
              <line x1={x} y1={gutterY} x2={x} y2={ridgeY} stroke={steelColor} strokeWidth={0.9} opacity={0.5} />
            </g>
          );
        })}

        {/* Member tags */}
        <text x={startX + bayPx / 2} y={(groundY + gutterY) / 2} textAnchor="middle" fontSize="7.5" fontWeight="700" fill="#b45309" fontFamily="monospace">
          B1
        </text>
        <text x={startX + drawW + 6} y={ridgeY + 3} fontSize="7" fontWeight="700" fill="#153d2b" fontFamily="monospace">
          P1
        </text>

        {/* Bottom Length Dimension */}
        <line x1={startX} y1={H - 42} x2={startX + drawW} y2={H - 42} stroke="#153d2b" strokeWidth={1.1} />
        <line x1={startX} y1={H - 47} x2={startX} y2={H - 37} stroke="#153d2b" strokeWidth={1.1} />
        <line x1={startX + drawW} y1={H - 47} x2={startX + drawW} y2={H - 37} stroke="#153d2b" strokeWidth={1.1} />
        <rect x={W / 2 - 58} y={H - 50} width={116} height={14} fill="#ffffff" />
        <text x={W / 2} y={H - 40} textAnchor="middle" fontSize="9" fontWeight="800" fill="#153d2b" fontFamily="monospace">
          LENGTH {geometry.lengthM.toFixed(2)}m
        </text>

        <ScaleBar x={20} y={H - 22} pxPerM={pxPerM} scaleLabel={scale.label} />
      </svg>
    );
  };

  // =========================================================================
  // 3. FOUNDATION, STRUCTURAL GRID & DRIP PLAN (COLLISION-FREE DOOR & BEDS)
  // =========================================================================
  const renderFloorPlan = () => {
    const W = 720;
    const H = 340;
    const scale = pickStandardScale(geometry.lengthM + 3, geometry.widthM + 3, 195, 76);
    const pxPerM = Math.min(540 / Math.max(geometry.lengthM, 2), 186 / Math.max(geometry.widthM, 2));
    const rectW = geometry.lengthM * pxPerM;
    const rectH = geometry.widthM * pxPerM;
    const startX = (W - rectW) / 2;
    const startY = 70 + (186 - rectH) / 2;

    const toPlanX = (zM: number) => startX + zM * pxPerM;
    const toPlanY = (xM: number) => startY + xM * pxPerM;
    const pierPx = Math.max(5, pierSizeM * pxPerM);
    const pitPx = Math.max(8, pitSizeM * pxPerM);

    const doorCenterY = toPlanY(plan.doorCenterXM);
    const doorHalfPx = (plan.doorWidthM / 2) * pxPerM;

    return (
      <svg
        ref={planRef}
        data-blueprint-view="floor-plan"
        viewBox={`0 0 ${W} ${H}`}
        className="w-full h-auto rounded-lg border border-[#2b3830] bg-[#ffffff]"
      >
        <defs>
          <pattern id="bpGridPlan2" width="20" height="20" patternUnits="userSpaceOnUse">
            <path d="M 20 0 L 0 0 0 20" fill="none" stroke="#f0f4f1" strokeWidth="0.8" />
          </pattern>
        </defs>
        <rect width={W} height={H} fill="url(#bpGridPlan2)" />

        <text x={16} y={22} fontSize="11" fontWeight="800" fill="#153d2b" letterSpacing="0.4">
          FOUNDATION, STRUCTURAL GRID &amp; {includeDrip ? "DRIP LAYOUT" : "FLOOR"} PLAN
        </text>
        <text x={16} y={36} fontSize="9" fill="#415b4a" fontFamily="monospace">
          {geometry.areaSqm} m² ({geometry.areaSqft.toFixed(0)} ft²) · Grid {geometry.numPillarLinesWidth}×{geometry.numPillarLinesLength} = {geometry.totalColumns} {pierShape === "circular" ? `Ø${pierSizeM.toFixed(2)}m Cyl. Piers` : `${pierSizeM.toFixed(2)}²m Sq. Piers`} ·
          Door centered in Span {plan.doorSpanIndex + 1} · Scale {scale.label}
        </text>

        {/* North Arrow */}
        <g transform={`translate(${W - 44}, 42)`}>
          <circle cx={0} cy={0} r={14} fill="#ffffff" stroke="#153d2b" strokeWidth={1} />
          <polygon points="0,-10 -4,4 0,1 4,4" fill="#153d2b" />
          <text x={0} y={-16} textAnchor="middle" fontSize="8" fontWeight="800" fill="#153d2b" fontFamily="monospace">
            N
          </text>
        </g>

        {/* Grid Lines & Bubbles */}
        {plan.lengthAxes.map((la, i) => {
          const x = toPlanX(la.zM);
          const showLabel = geometry.numBaysLength <= 18 || i % 2 === 0 || i === geometry.numBaysLength;
          return (
            <g key={la.label}>
              <line x1={x} y1={startY - 12} x2={x} y2={startY + rectH + 12} stroke="#9fb3a5" strokeWidth={0.7} strokeDasharray="4 3" />
              {showLabel && <GridBubble cx={x} cy={startY - 20} label={la.label} r={8} />}
            </g>
          );
        })}
        {plan.widthAxes.map((wa) => {
          const y = toPlanY(wa.xM);
          return (
            <g key={wa.label}>
              <line x1={startX - 12} y1={y} x2={startX + rectW + 14} y2={y} stroke="#7c9684" strokeWidth={0.85} strokeDasharray="5 3" />
              <GridBubble cx={startX - 24} cy={y} label={wa.label} r={8} />
            </g>
          );
        })}

        {/* Perimeter Footprint */}
        <rect x={startX} y={startY} width={rectW} height={rectH} fill="rgba(255,255,255,0.65)" stroke="#153d2b" strokeWidth={2} />

        {/* True-Scale Raised Crop Beds & Drip Lines */}
        {includeDrip && plan.beds.length > 0 && (
          <g>
            {/* Submain Header */}
            <line x1={startX + 4} y1={startY + 4} x2={startX + 4} y2={startY + rectH - 4} stroke="#1d4ed8" strokeWidth={2.2} />
            {plan.beds.map((bed) => (
              <g key={bed.index}>
                <rect
                  x={toPlanX(bed.zStartM)}
                  y={toPlanY(bed.xStartM)}
                  width={Math.max(8, (bed.zEndM - bed.zStartM) * pxPerM)}
                  height={Math.max(4, (bed.xEndM - bed.xStartM) * pxPerM)}
                  fill="#e4f2e6"
                  stroke="#79a480"
                  strokeWidth={0.8}
                />
                {bed.dripXsM.map((dy, li) => (
                  <line
                    key={li}
                    x1={toPlanX(bed.zStartM)}
                    y1={toPlanY(dy)}
                    x2={toPlanX(bed.zEndM)}
                    y2={toPlanY(dy)}
                    stroke="#0284c7"
                    strokeWidth={0.9}
                    strokeDasharray="3 2"
                  />
                ))}
              </g>
            ))}
          </g>
        )}

        {/* Section Cut Markers A-A and B-B */}
        <g>
          <line x1={startX + rectW * 0.5} y1={startY - 8} x2={startX + rectW * 0.5} y2={startY + rectH + 8} stroke="#b91c1c" strokeWidth={1} strokeDasharray="7 3 2 3" />
          <text x={startX + rectW * 0.5 + 4} y={startY + rectH + 14} fontSize="7.5" fontWeight="800" fill="#b91c1c" fontFamily="monospace">
            A–A
          </text>
          <line x1={startX - 8} y1={startY + rectH * 0.5} x2={startX + rectW + 8} y2={startY + rectH * 0.5} stroke="#0f766e" strokeWidth={1} strokeDasharray="7 3 2 3" />
          <rect x={startX + 3} y={startY + rectH * 0.5 - 13} width={22} height={10} fill="#ffffff" opacity={0.9} />
          <text x={startX + 6} y={startY + rectH * 0.5 - 5} fontSize="7.5" fontWeight="800" fill="#0f766e" fontFamily="monospace">
            B–B
          </text>
        </g>

        {/* Scaled Piers & Excavation Pits */}
        {plan.columns.map((col) => {
          const cx = toPlanX(col.zM);
          const cy = toPlanY(col.xM);
          return (
            <g key={col.gridRef}>
              <rect x={cx - pitPx / 2} y={cy - pitPx / 2} width={pitPx} height={pitPx} fill="none" stroke="#64748b" strokeWidth={0.65} strokeDasharray="2 1.5" />
              {pierShape === "circular" ? (
                <circle cx={cx} cy={cy} r={pierPx / 2} fill="#153d2b" stroke="#ffffff" strokeWidth={0.7} />
              ) : (
                <rect x={cx - pierPx / 2} y={cy - pierPx / 2} width={pierPx} height={pierPx} fill="#153d2b" stroke="#ffffff" strokeWidth={0.7} />
              )}
            </g>
          );
        })}

        {/* Collision-free Entry Door centered inside span */}
        <g>
          <rect x={startX + rectW - 2.5} y={doorCenterY - doorHalfPx} width={5} height={doorHalfPx * 2} fill="#f59e0b" stroke="#92400e" strokeWidth={1} />
          {/* Door swing leaves */}
          <path d={`M ${startX + rectW} ${doorCenterY - doorHalfPx} A ${doorHalfPx} ${doorHalfPx} 0 0 1 ${startX + rectW + doorHalfPx} ${doorCenterY}`} fill="none" stroke="#92400e" strokeWidth={0.85} strokeDasharray="2 2" />
          <path d={`M ${startX + rectW} ${doorCenterY + doorHalfPx} A ${doorHalfPx} ${doorHalfPx} 0 0 0 ${startX + rectW + doorHalfPx} ${doorCenterY}`} fill="none" stroke="#92400e" strokeWidth={0.85} strokeDasharray="2 2" />
          <text x={startX + rectW + doorHalfPx + 6} y={doorCenterY + 3} fontSize="7.5" fontWeight="800" fill="#92400e" fontFamily="monospace">
            DOOR {plan.doorWidthM.toFixed(1)}m
          </text>
        </g>

        {/* Bottom Length Dimension */}
        <line x1={startX} y1={H - 42} x2={startX + rectW} y2={H - 42} stroke="#153d2b" strokeWidth={1.1} />
        <line x1={startX} y1={H - 47} x2={startX} y2={H - 37} stroke="#153d2b" strokeWidth={1.1} />
        <line x1={startX + rectW} y1={H - 47} x2={startX + rectW} y2={H - 37} stroke="#153d2b" strokeWidth={1.1} />
        <rect x={W / 2 - 58} y={H - 50} width={116} height={14} fill="#ffffff" />
        <text x={W / 2} y={H - 40} textAnchor="middle" fontSize="9" fontWeight="800" fill="#153d2b" fontFamily="monospace">
          {geometry.lengthM.toFixed(2)}m × {geometry.widthM.toFixed(2)}m
        </text>

        <ScaleBar x={20} y={H - 22} pxPerM={pxPerM} scaleLabel={scale.label} />
      </svg>
    );
  };

  // =========================================================================
  // 4. ENLARGED CONSTRUCTION DETAILS (D1 FOUNDATION, D2 JOINT, D3 CLADDING)
  // =========================================================================
  const renderDetailsSheet = () => {
    return (
      <svg
        ref={detailsRef}
        data-blueprint-view="details-D1-D3"
        viewBox="0 0 720 205"
        className="w-full h-auto rounded-lg border border-[#2b3830] bg-[#ffffff]"
      >
        {/* Dividers */}
        <line x1="240" y1="0" x2="240" y2="205" stroke="#2b3830" strokeWidth="1" />
        <line x1="480" y1="0" x2="480" y2="205" stroke="#2b3830" strokeWidth="1" />

        {/* DETAIL D1: M15 FOUNDATION PIER */}
        <g transform="translate(0,0)">
          <text x="12" y="18" fontSize="9.5" fontWeight="800" fill="#153d2b">
            {pierShape === "circular" ? "DETAIL D1 · M15 CYLINDRICAL PIER" : "DETAIL D1 · M15 FOOTING PIER"}
          </text>
          <text x="12" y="29" fontSize="7.5" fill="#415b4a" fontFamily="monospace">
            SCALE 1:20 · IS 456 (1:2:4 PCC)
          </text>
          {/* Ground & Trench */}
          <line x1="16" y1="78" x2="224" y2="78" stroke="#1b2821" strokeWidth="1.4" />
          <path d="M 16,78 L 28,96 L 52,96 L 60,78" fill="#dbeafe" stroke="#1d4ed8" strokeWidth="0.9" />
          <text x="16" y="73" fontSize="6.5" fill="#153d2b" fontFamily="monospace">GL ±0.00</text>
          <text x="16" y="106" fontSize="6" fill="#1d4ed8" fontFamily="monospace">Drain Trench</text>
          {/* Excavation Pit */}
          <rect x="74" y="78" width="92" height="92" fill="#f3f4f6" stroke="#64748b" strokeDasharray="3 2" strokeWidth="1" />
          {/* 75mm PCC Blinding / Soling */}
          <rect x="74" y="158" width="92" height="12" fill="#cbd5e1" stroke="#334155" strokeWidth="0.8" />
          {/* M15 Pier */}
          <rect x="88" y="64" width="64" height="94" fill="#d6dfd9" stroke="#1b2821" strokeWidth="1.3" />
          {pierShape === "circular" && (
            <line x1="120" y1="34" x2="120" y2="174" stroke="#64748b" strokeWidth="0.6" strokeDasharray="4 2" />
          )}
          {/* Steel Column + Cross Anchor Bar */}
          <rect x="112" y="38" width="16" height="114" fill="#64748b" stroke="#153d2b" strokeWidth="1.1" />
          <line x1="94" y1="142" x2="146" y2="142" stroke="#153d2b" strokeWidth="2.8" />
          {/* Callouts */}
          <text x="134" y="48" fontSize="6.5" fontWeight="700" fill="#153d2b" fontFamily="monospace">C1 Column</text>
          <text x="156" y="70" fontSize="6.5" fill="#153d2b" fontFamily="monospace">+100mm Collar</text>
          <text x="170" y="114" fontSize="6.5" fill="#153d2b" fontFamily="monospace">
            {pierShape === "circular" ? "M15 Cyl. Pier" : "M15 Pier"}
          </text>
          <text x="170" y="123" fontSize="6.5" fill="#415b4a" fontFamily="monospace">
            {pierShape === "circular"
              ? `Ø${pierSizeM.toFixed(2)}m × ${geometry.foundationDepthM.toFixed(2)}m`
              : `${pierSizeM.toFixed(2)}×${pierSizeM.toFixed(2)}m`}
          </text>
          <text x="170" y="143" fontSize="6" fill="#153d2b" fontFamily="monospace">Ø12 Anchor</text>
          <text x="170" y="166" fontSize="6" fill="#415b4a" fontFamily="monospace">75mm PCC Bed</text>
          <text x="120" y="186" textAnchor="middle" fontSize="7" fontWeight="700" fill="#153d2b" fontFamily="monospace">
            {pierShape === "circular"
              ? `Ø${pierSizeM.toFixed(2)}m cyl. · Pit ${pitSizeM.toFixed(2)}×${pitSizeM.toFixed(2)}×${geometry.foundationDepthM.toFixed(2)}m`
              : `Pit ${pitSizeM.toFixed(2)}×${pitSizeM.toFixed(2)}×${geometry.foundationDepthM.toFixed(2)}m deep`}
          </text>
        </g>

        {/* DETAIL D2: COLUMN-TRUSS-GUTTER JOINT */}
        <g transform="translate(240,0)">
          <text x="12" y="18" fontSize="9.5" fontWeight="800" fill="#153d2b">
            DETAIL D2 · EAVE / TRUSS JOINT
          </text>
          <text x="12" y="29" fontSize="7.5" fill="#415b4a" fontFamily="monospace">
            SCALE 1:10 · CLAMP &amp; BOLT
          </text>
          {/* Vertical Column */}
          <rect x="108" y="88" width="24" height="96" fill="#94a3b8" stroke="#153d2b" strokeWidth="1.2" />
          {/* Tie Chord */}
          <rect x="26" y="88" width="188" height="16" fill="#cbd5e1" stroke="#153d2b" strokeWidth="1.1" />
          {/* Angled Rafters */}
          <line x1="120" y1="88" x2="212" y2="46" stroke="#153d2b" strokeWidth="10" strokeLinecap="round" />
          <line x1="120" y1="88" x2="212" y2="46" stroke="#cbd5e1" strokeWidth="7" strokeLinecap="round" />
          <line x1="120" y1="88" x2="28" y2="46" stroke="#153d2b" strokeWidth="10" strokeLinecap="round" />
          <line x1="120" y1="88" x2="28" y2="46" stroke="#cbd5e1" strokeWidth="7" strokeLinecap="round" />
          {/* Valley Gutter */}
          <path d="M 96,74 L 102,88 L 138,88 L 144,74" fill="#dbeafe" stroke="#1d4ed8" strokeWidth="2" />
          {/* Gusset Clamp & M12 Bolt */}
          <rect x="103" y="83" width="34" height="28" fill="none" stroke="#b45309" strokeWidth="1.8" strokeDasharray="3 1" />
          <circle cx="120" cy="96" r="3.5" fill="#b45309" />
          <line x1="120" y1="59" x2="120" y2="73" stroke="#1d4ed8" strokeWidth="0.9" />
          <text x="120" y="56" textAnchor="middle" fontSize="6.5" fontWeight="700" fill="#1d4ed8" fontFamily="monospace">GI Gutter (G1)</text>
          <text x="148" y="122" fontSize="6.5" fontWeight="700" fill="#b45309" fontFamily="monospace">GI U-Clamp +</text>
          <text x="148" y="131" fontSize="6.5" fill="#b45309" fontFamily="monospace">M10/M12 Bolt</text>
          <text x="30" y="120" fontSize="6.5" fill="#153d2b" fontFamily="monospace">Tie Chord (T1)</text>
          <text x="120" y="196" textAnchor="middle" fontSize="6.5" fill="#415b4a" fontFamily="monospace">
            Verify bolt torque &amp; anti-rust touch-up
          </text>
        </g>

        {/* DETAIL D3: C-PROFILE, ZIGZAG & APRON */}
        <g transform="translate(480,0)">
          <text x="12" y="18" fontSize="9.5" fontWeight="800" fill="#153d2b">
            DETAIL D3 · CLADDING LOCKING
          </text>
          <text x="12" y="29" fontSize="7.5" fill="#415b4a" fontFamily="monospace">
            SCALE 1:10 · C-PROFILE &amp; APRON
          </text>
          {/* Steel Column segment */}
          <rect x="52" y="42" width="18" height="122" fill="#94a3b8" stroke="#153d2b" strokeWidth="1.1" />
          {/* C-Profile Channel */}
          <path d="M 70,68 L 92,68 L 92,92 L 70,92" fill="#e2e8f0" stroke="#153d2b" strokeWidth="1.6" />
          {/* Zigzag wire inside channel */}
          <polyline points="74,72 88,76 74,80 88,84 74,88" fill="none" stroke="#b91c1c" strokeWidth="1.4" />
          {/* UV Film above */}
          <path d="M 88,44 L 88,78" stroke="#0284c7" strokeWidth="2.4" />
          {/* Insect Net below */}
          <path d="M 88,82 L 88,128" stroke="#16a34a" strokeWidth="2.2" strokeDasharray="3 2" />
          {/* Apron tucked into soil */}
          <path d="M 88,126 L 88,166 L 106,166" fill="none" stroke="#334155" strokeWidth="2.6" />
          <line x1="16" y1="150" x2="224" y2="150" stroke="#1b2821" strokeWidth="1.2" />
          {/* Labels */}
          <text x="104" y="54" fontSize="6.5" fontWeight="700" fill="#0284c7" fontFamily="monospace">Roof Polymer Film</text>
          <text x="104" y="76" fontSize="6.5" fontWeight="700" fill="#153d2b" fontFamily="monospace">GI/Al C-Profile</text>
          <text x="104" y="88" fontSize="6.5" fontWeight="700" fill="#b91c1c" fontFamily="monospace">Zigzag Spring Wire</text>
          <text x="104" y="114" fontSize="6.5" fontWeight="700" fill="#16a34a" fontFamily="monospace">Sidewall Jali / Net</text>
          <text x="104" y="138" fontSize="6.5" fontWeight="700" fill="#334155" fontFamily="monospace">
            {apronHeightM.toFixed(1)}m Apron Sheet
          </text>
          <text x="114" y="168" fontSize="6" fill="#415b4a" fontFamily="monospace">150mm soil tuck</text>
          <text x="120" y="196" textAnchor="middle" fontSize="6.5" fill="#415b4a" fontFamily="monospace">
            Taut tensioning · No wind-flap gaps
          </text>
        </g>
      </svg>
    );
  };

  if (mode === "full") {
    return (
      <div className="space-y-4 print-container">
        {/* Screen-only Action Toolbar */}
        <div className="no-print flex flex-wrap items-center justify-between gap-2.5 rounded-xl border border-[#dce4d8] bg-white px-4 py-3 shadow-xs">
          <div>
            <p className="text-xs font-extrabold uppercase tracking-[0.1em] text-[#153d2b]">
              {tr("CAD-Standard Blueprint Set · Uniform Metric Scales", "CAD संरचनात्मक नक्सा सेट · समान मेट्रिक स्केल")}
            </p>
            <p className="text-[11px] text-[#526356]">
              {tr(
                "Exact circular arch, structural grid axes, enlarged details (D1–D3), member schedule & NEC stamp block.",
                "वास्तविक आर्च, ग्रिड एक्सिस, विस्तृत विवरण (D1–D3), पाइप तालिका र NEC छाप ब्लक।"
              )}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={downloadDxf}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#153d2b] bg-[#eff8f1] px-3.5 py-1.5 text-xs font-bold text-[#153d2b] transition hover:bg-[#dce9d5]"
            >
              <FileCode2 className="h-3.5 w-3.5" />
              {tr("Export AutoCAD .DXF", "AutoCAD .DXF डाउनलोड")}
            </button>
            {onDownloadBundle && (
              <button
                type="button"
                onClick={onDownloadBundle}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#153d2b] bg-[#e4f2e6] px-3.5 py-1.5 text-xs font-bold text-[#153d2b] transition hover:bg-[#cfe7d2]"
              >
                <FolderArchive className="h-3.5 w-3.5" />
                {tr("Download Bundle (.ZIP)", "बन्डल डाउनलोड (.ZIP)")}
              </button>
            )}
            <button
              type="button"
              onClick={() => downloadSvg(crossRef, `${meta.docNumber}-section-AA.svg`)}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#cbd9c9] bg-white px-3 py-1.5 text-xs font-semibold text-[#244b32] hover:bg-[#f1f5ed]"
            >
              <Download className="h-3.5 w-3.5" />
              {tr("Sec SVG", "सेक्सन SVG")}
            </button>
            <button
              type="button"
              onClick={() => downloadSvg(planRef, `${meta.docNumber}-plan.svg`)}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#cbd9c9] bg-white px-3 py-1.5 text-xs font-semibold text-[#244b32] hover:bg-[#f1f5ed]"
            >
              <Download className="h-3.5 w-3.5" />
              {tr("Plan SVG", "प्लान SVG")}
            </button>
            {onPrintBlueprints && (
              <button
                type="button"
                onClick={onPrintBlueprints}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#153d2b] px-4 py-1.5 text-xs font-bold text-white hover:bg-[#287a50]"
              >
                <Printer className="h-3.5 w-3.5" />
                {tr("Print Blueprints", "नक्सा प्रिन्ट")}
              </button>
            )}
          </div>
        </div>

        {/* Framed CAD Sheet */}
        <article className="paper-bill-sheet p-3 sm:p-4 print-container">
          <div className="border-2 border-[#1b2821] p-2.5 sm:p-3 space-y-2.5">
            {/* Sheet Banner */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-[#153d2b] pb-1.5">
              <div>
                <p className="text-[9px] font-extrabold uppercase tracking-[0.16em] text-[#355c3d]">
                  {tr("Structural Drawing Sheet · SI Units (Meters / Millimeters) ·", "संरचनात्मक नक्सा पाना · SI एकाइ (मिटर / मि.मि.) ·")} {sheetLabel}
                </p>
                <h2 className="text-sm font-black uppercase tracking-tight text-[#111815]">
                  {meta.projectName}
                </h2>
              </div>
              <span className="rounded border border-[#b45309] bg-[#fffbeb] px-2 py-0.5 text-[9px] font-extrabold uppercase tracking-wider text-[#92400e]">
                {tr("Preliminary — Requires NEC Engineer Review & Stamp", "प्रारम्भिक — NEC इन्जिनियर जाँच र छाप आवश्यक")}
              </span>
            </div>

            {/* Section A-A & Elevation B-B */}
            <div className="grid grid-cols-1 gap-2.5 lg:grid-cols-2 print-avoid-break">
              {renderCrossSection()}
              {renderSideElevation()}
            </div>

            {/* Foundation, Grid & Drip Plan */}
            <div className="print-avoid-break">{renderFloorPlan()}</div>

            {/* Enlarged Construction Details D1-D3 */}
            <div className="print-avoid-break">{renderDetailsSheet()}</div>

            {/* Member Schedule + General Notes */}
            <div className="grid grid-cols-1 gap-2.5 lg:grid-cols-12 print-avoid-break">
              <div className="lg:col-span-7">
                <table className="paper-bill-table text-[9px]">
                  <thead>
                    <tr className="bg-[#153d2b] text-white">
                      <th className="px-2 py-1 text-center w-11 whitespace-nowrap">{tr("Tag", "ट्याग")}</th>
                      <th className="px-2 py-1 text-left">{tr("Member Role", "भाग / भूमिका")}</th>
                      <th className="px-2 py-1 text-left">{tr("Section / Specification", "पाइप साइज / विवरण")}</th>
                      <th className="px-2 py-1 text-left">{tr("Standard", "मापदण्ड")}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {members.map((m) => (
                      <tr key={m.tag}>
                        <td className="px-2 py-1 text-center font-mono font-bold text-[#153d2b] whitespace-nowrap">
                          {m.tag}
                        </td>
                        <td className="px-2 py-1 font-semibold">
                          {isNe
                            ? m.role
                                .replace("Main Column", "मुख्य पिलर")
                                .replace("Arch / Rafter", "आर्च / र्‍याफ्टर")
                                .replace("Tie Chord / King Post", "टाइ बिम / किङ पोस्ट")
                                .replace("Longitudinal Purlin", "लामो पर्लिन")
                                .replace("Wind Bracing", "हावा ब्रेसिङ")
                                .replace("Door Frame", "ढोका फ्रेम")
                            : m.role}
                        </td>
                        <td className="px-2 py-1 font-mono">{isNe ? toDevanagariDigits(m.spec) : m.spec}</td>
                        <td className="px-2 py-1 text-[#415b4a]">{m.standard}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="lg:col-span-5 border border-[#2b3830] bg-[#fcfbf6] p-2 text-[8.5px] leading-[1.35] text-[#1f2e26]">
                <p className="font-extrabold uppercase tracking-[0.06em] text-[#111815] mb-1">
                  {tr("General Structural Notes", "सामान्य संरचनात्मक टिप्पणीहरू")}
                </p>
                <ol className="list-decimal pl-3.5 space-y-0.5">
                  <li>{tr("All dimensions in meters unless noted; verify site layout prior to excavation.", "अन्यथा उल्लेख नभएमा सबै नाप मिटरमा छन्; खाल्डो खन्नुअघि साइट लेआउट जाँच गर्नुहोस्।")}</li>
                  <li>{tr("Concrete: M15 (1:2:4) PCC with 20mm down aggregate; cure min. 7 days.", "ढलान: M15 (१:२:४) मसला, २० मि.मि. गिट्टी सहित; कम्तीमा ७ दिन पानीले भिजाउनुहोस्।")}</li>
                  <li>{tr(`Steel: ${pipeMaterialType} per IS 1161 / NS; weld joints cold-galv/primer coated.`, `स्टिल: ${translatePipeMaterial(pipeMaterialType, lang)} (IS 1161 / NS); वेल्ड जोइन्टमा प्राइमर/कोल्ड-ग्याल्भ लगाउनुहोस्।`)}</li>
                  <li>{tr(`Cladding: ${polymerName}${hasJali ? `; ${meshName}` : ""}.`, `छोप्ने सामग्री: ${translateCatalogItemName(polymerName, lang)}${hasJali ? `; ${translateCatalogItemName(meshName, lang)}` : ""}।`)}</li>
                  <li>{tr("Do NOT scale drawings; follow figured dimensions and NEC engineer instructions.", "नक्सा स्केल नगर्नुहोस्; लेखिएको नाप र NEC इन्जिनियरको निर्देशन पालना गर्नुहोस्।")}</li>
                </ol>
              </div>
            </div>

            {/* Official CAD Title Block & NEC Stamp Area */}
            <table className="paper-bill-table text-[9px] print-avoid-break">
              <tbody>
                <tr>
                  <td className="bg-[#f0f6f1] px-2 py-1 font-bold w-[14%]">{tr("Contractor", "निर्माणकर्ता")}</td>
                  <td className="px-2 py-1 font-bold w-[36%]">
                    {meta.companyName} · {meta.companyAddress}
                  </td>
                  <td className="bg-[#f0f6f1] px-2 py-1 font-bold w-[13%]">{tr("Drawing No.", "नक्सा नं.")}</td>
                  <td className="px-2 py-1 font-mono font-bold w-[37%]">
                    {meta.docNumber} · {meta.revision} · {meta.date}
                    {meta.revisionNote?.trim() ? ` (${meta.revisionNote.trim()})` : ""}
                  </td>
                </tr>
                <tr>
                  <td className="bg-[#f0f6f1] px-2 py-1 font-bold">{tr("Client / Site", "ग्राहक / साइट")}</td>
                  <td className="px-2 py-1">
                    {meta.clientName} — {meta.siteLocation} ({meta.district})
                  </td>
                  <td className="bg-[#f0f6f1] px-2 py-1 font-bold">{tr("Approvals", "स्वीकृति")}</td>
                  <td className="px-2 py-1">
                    {tr("Prepared:", "तयार:")} {meta.preparedBy?.trim() || "________"} &nbsp; {tr("Checked:", "जाँच:")} {meta.checkedBy?.trim() || "________"} &nbsp; <strong>{tr("NEC Eng. / Stamp:", "NEC इन्जिनियर / छाप:")}</strong> {meta.necRegNo?.trim() || "____________"}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </article>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="ae-modes" role="group" aria-label={tr("Drawing view", "नक्सा दृश्य")}>
        {(
          [
            { id: "cross-section", label: tr("Section A–A", "सेक्सन A–A") },
            { id: "side-elevation", label: tr("Elevation B–B", "एलिभेसन B–B") },
            { id: "floor-plan", label: tr("Grid Plan", "ग्रिड प्लान") },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            aria-pressed={activeTab === tab.id}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div>
        {activeTab === "cross-section" && renderCrossSection()}
        {activeTab === "side-elevation" && renderSideElevation()}
        {activeTab === "floor-plan" && renderFloorPlan()}
      </div>
    </div>
  );
}
