"use client";

import React, { useRef, useState } from "react";
import { Download, Layers, Maximize2, Ruler } from "lucide-react";
import type { StructuralGeometry } from "@/lib/types";

interface GreenhouseBlueprintProps {
  geometry: StructuralGeometry;
  pipeMaterialType: string;
  sidewallVentHeightM: number;
  apronHeightM: number;
  includeDrip: boolean;
  dripLinesPerBed: number;
  bedSpacingM: number;
  mode?: "compact" | "full";
}

type DrawingTab = "cross-section" | "side-elevation" | "floor-plan";

export function GreenhouseBlueprint({
  geometry,
  pipeMaterialType,
  sidewallVentHeightM,
  apronHeightM,
  includeDrip,
  dripLinesPerBed,
  bedSpacingM,
  mode = "compact",
}: GreenhouseBlueprintProps) {
  const [activeTab, setActiveTab] = useState<DrawingTab>("cross-section");
  const crossRef = useRef<SVGSVGElement | null>(null);
  const sideRef = useRef<SVGSVGElement | null>(null);
  const planRef = useRef<SVGSVGElement | null>(null);

  const isGI = pipeMaterialType === "GI Pipe";
  const steelColor = isGI ? "#475569" : "#1e293b";
  const steelAccent = isGI ? "#0284c7" : "#334155";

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

  // =========================================================================
  // 1. FRONT CROSS-SECTION (V-Shape Gable vs Curved Arch, Multi-span support)
  // =========================================================================
  const renderCrossSection = () => {
    const W = 680;
    const H = 340;
    const groundY = 258;
    const padX = 82;
    const drawW = W - padX * 2;
    const maxTotalH = geometry.ridgeHeightM + geometry.foundationDepthM + 0.6;
    const pxPerM = Math.min(drawW / Math.max(geometry.widthM, 4), 190 / maxTotalH);

    const totalDrawW = geometry.widthM * pxPerM;
    const startX = (W - totalDrawW) / 2;
    const gutterPx = geometry.gutterHeightM * pxPerM;
    const ridgePx = geometry.ridgeHeightM * pxPerM;
    const footPx = geometry.foundationDepthM * pxPerM;
    const apronPx = Math.min(apronHeightM, geometry.gutterHeightM) * pxPerM;
    const ventPx =
      Math.min(sidewallVentHeightM, Math.max(0, geometry.gutterHeightM - apronHeightM)) *
      pxPerM;

    const gutterY = groundY - gutterPx;
    const ridgeY = groundY - ridgePx;
    const spanPx = totalDrawW / geometry.numSpansWidth;

    const spans = Array.from({ length: geometry.numSpansWidth }, (_, idx) => {
      const x1 = startX + idx * spanPx;
      const x2 = x1 + spanPx;
      const xm = (x1 + x2) / 2;

      // Exact curve path using quadratic/polyline circular arc for Curve or V-gable
      let roofPath = "";
      if (geometry.roofShape === "V") {
        roofPath = `M ${x1} ${gutterY} L ${xm} ${ridgeY} L ${x2} ${gutterY}`;
      } else {
        const pts: string[] = [];
        const steps = 24;
        for (let i = 0; i <= steps; i++) {
          const t = i / steps;
          const x = x1 + spanPx * t;
          // Circular segment profile
          const rise = (ridgePx - gutterPx) * Math.sin(Math.PI * t);
          const y = gutterY - rise;
          pts.push(`${i === 0 ? "M" : "L"} ${x.toFixed(1)} ${y.toFixed(1)}`);
        }
        roofPath = pts.join(" ");
      }

      const roofFillPath = `${roofPath} L ${x2} ${gutterY} L ${x1} ${gutterY} Z`;

      return (
        <g key={idx}>
          {/* Translucent Polymer Roof Fill */}
          <path d={roofFillPath} fill="rgba(16, 185, 129, 0.11)" />
          {/* Roof Arch / Gable Rafter */}
          <path
            d={roofPath}
            fill="none"
            stroke={steelColor}
            strokeWidth={3.2}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {/* UV Film Offset Highlight */}
          <path
            d={roofPath}
            fill="none"
            stroke="#0ea5e9"
            strokeWidth={1.2}
            strokeDasharray="6 3"
            transform="translate(0,-4)"
          />
          {/* Horizontal Truss Tie Beam */}
          <line
            x1={x1}
            y1={gutterY}
            x2={x2}
            y2={gutterY}
            stroke={steelColor}
            strokeWidth={2}
          />
          {/* King Post / Vertical Hanger */}
          <line
            x1={xm}
            y1={gutterY}
            x2={xm}
            y2={ridgeY}
            stroke={steelColor}
            strokeWidth={1.8}
          />
          {/* V-shape diagonal web struts */}
          {geometry.roofShape === "V" && (
            <>
              <line
                x1={xm}
                y1={gutterY}
                x2={(x1 + xm) / 2}
                y2={(gutterY + ridgeY) / 2}
                stroke={steelColor}
                strokeWidth={1.4}
              />
              <line
                x1={xm}
                y1={gutterY}
                x2={(x2 + xm) / 2}
                y2={(gutterY + ridgeY) / 2}
                stroke={steelColor}
                strokeWidth={1.4}
              />
            </>
          )}
          {/* Span width label */}
          {geometry.numSpansWidth > 1 && (
            <text
              x={xm}
              y={gutterY + 16}
              textAnchor="middle"
              fontSize="10"
              fill="#64748b"
              fontWeight="600"
            >
              Span {idx + 1}: {geometry.spanWidthM}m
            </text>
          )}
        </g>
      );
    });

    const columns = Array.from({ length: geometry.numPillarLinesWidth }, (_, idx) => {
      const cx = startX + idx * spanPx;
      return (
        <g key={idx}>
          {/* Concrete Footing Below Grade */}
          <rect
            x={cx - 7}
            y={groundY}
            width={14}
            height={Math.max(16, footPx)}
            rx={2}
            fill="#cbd5e1"
            stroke="#64748b"
            strokeWidth={1.2}
          />
          {/* Vertical Steel Column */}
          <line
            x1={cx}
            y1={groundY + Math.max(12, footPx - 3)}
            x2={cx}
            y2={gutterY}
            stroke={steelColor}
            strokeWidth={3.5}
          />
          {/* Top Clamp Joint */}
          <circle cx={cx} cy={gutterY} r={3.5} fill={steelAccent} />
        </g>
      );
    });

    return (
      <svg
        ref={crossRef}
        viewBox={`0 0 ${W} ${H}`}
        className="w-full rounded-lg border border-slate-200 bg-white"
      >
        <defs>
          <pattern id="bpGrid" width="20" height="20" patternUnits="userSpaceOnUse">
            <path d="M 20 0 L 0 0 0 20" fill="none" stroke="#f1f5f9" strokeWidth="1" />
          </pattern>
          <pattern id="soilHatch" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <line x1="0" y1="0" x2="0" y2="8" stroke="#cbd5e1" strokeWidth="1" />
          </pattern>
        </defs>
        <rect width={W} height={H} fill="url(#bpGrid)" />

        {/* Title */}
        <text x={16} y={24} fontSize="12" fontWeight="700" fill="#0f172a">
          FRONT CROSS-SECTION ({geometry.roofShape === "V" ? "V-SHAPE GABLE TRUSS" : "CURVED ARCH TUNNEL"})
        </text>
        <text x={16} y={40} fontSize="10.5" fill="#475569">
          {pipeMaterialType} • {geometry.numSpansWidth} Span(s) × {geometry.spanWidthM}m •{" "}
          {geometry.roofShape === "V"
            ? `Slope ${geometry.roofSlopeAngleDeg}° (Rafter ${geometry.roofSpanSurfaceLengthM}m)`
            : `Arc ${geometry.roofSpanSurfaceLengthM}m (Radius ${geometry.archRadiusM}m)`}
        </text>

        {/* Ground Soil Band */}
        <rect x={20} y={groundY} width={W - 40} height={H - groundY - 12} fill="url(#soilHatch)" opacity={0.55} />
        <line x1={20} y1={groundY} x2={W - 20} y2={groundY} stroke="#64748b" strokeWidth={1.6} />

        {/* Left & Right Sidewall Apron & Insect Mesh Bands */}
        <rect
          x={startX - 5}
          y={groundY - apronPx}
          width={5}
          height={apronPx}
          fill="#94a3b8"
        />
        <rect
          x={startX - 5}
          y={groundY - apronPx - ventPx}
          width={5}
          height={ventPx}
          fill="#10b981"
          opacity={0.75}
        />
        <rect
          x={startX + totalDrawW}
          y={groundY - apronPx}
          width={5}
          height={apronPx}
          fill="#94a3b8"
        />
        <rect
          x={startX + totalDrawW}
          y={groundY - apronPx - ventPx}
          width={5}
          height={ventPx}
          fill="#10b981"
          opacity={0.75}
        />

        {/* Spans & Columns */}
        {spans}
        {columns}

        {/* Dimension: Gutter Height (Left) */}
        <line x1={startX - 28} y1={groundY} x2={startX - 28} y2={gutterY} stroke="#059669" strokeWidth={1.3} />
        <line x1={startX - 33} y1={groundY} x2={startX - 23} y2={groundY} stroke="#059669" strokeWidth={1.3} />
        <line x1={startX - 33} y1={gutterY} x2={startX - 23} y2={gutterY} stroke="#059669" strokeWidth={1.3} />
        <text
          x={startX - 34}
          y={(groundY + gutterY) / 2 + 4}
          textAnchor="end"
          fontSize="10.5"
          fontWeight="700"
          fill="#047857"
        >
          Gutter {geometry.gutterHeightM}m
        </text>

        {/* Dimension: Ridge Height (Right) */}
        <line x1={startX + totalDrawW + 28} y1={groundY} x2={startX + totalDrawW + 28} y2={ridgeY} stroke="#0284c7" strokeWidth={1.3} />
        <line x1={startX + totalDrawW + 23} y1={groundY} x2={startX + totalDrawW + 33} y2={groundY} stroke="#0284c7" strokeWidth={1.3} />
        <line x1={startX + totalDrawW + 23} y1={ridgeY} x2={startX + totalDrawW + 33} y2={ridgeY} stroke="#0284c7" strokeWidth={1.3} />
        <text
          x={startX + totalDrawW + 35}
          y={(groundY + ridgeY) / 2 + 4}
          textAnchor="start"
          fontSize="10.5"
          fontWeight="700"
          fill="#0369a1"
        >
          Ridge {geometry.ridgeHeightM}m
        </text>

        {/* Dimension: Foundation Depth */}
        <text
          x={startX + totalDrawW + 18}
          y={groundY + Math.max(16, footPx) - 2}
          fontSize="9.5"
          fill="#475569"
          fontWeight="600"
        >
          Footing {geometry.foundationDepthM}m
        </text>

        {/* Dimension: Total Width (Bottom) */}
        <line x1={startX} y1={H - 22} x2={startX + totalDrawW} y2={H - 22} stroke="#0f172a" strokeWidth={1.4} />
        <line x1={startX} y1={H - 27} x2={startX} y2={H - 17} stroke="#0f172a" strokeWidth={1.4} />
        <line x1={startX + totalDrawW} y1={H - 27} x2={startX + totalDrawW} y2={H - 17} stroke="#0f172a" strokeWidth={1.4} />
        <rect x={W / 2 - 58} y={H - 31} width={116} height={17} rx={4} fill="#ffffff" />
        <text x={W / 2} y={H - 19} textAnchor="middle" fontSize="11" fontWeight="700" fill="#0f172a">
          Width: {geometry.widthM}m
        </text>
      </svg>
    );
  };

  // =========================================================================
  // 2. SIDE ELEVATION (Pillars spaced at <= 3.0m, wind bracing, mesh & apron)
  // =========================================================================
  const renderSideElevation = () => {
    const W = 680;
    const H = 310;
    const groundY = 236;
    const padX = 56;
    const drawW = W - padX * 2;

    const totalH = geometry.ridgeHeightM + geometry.foundationDepthM + 0.4;
    const pxPerMVert = Math.min(165 / totalH, 34);
    const gutterPx = geometry.gutterHeightM * pxPerMVert;
    const ridgePx = geometry.ridgeHeightM * pxPerMVert;
    const footPx = geometry.foundationDepthM * pxPerMVert;
    const apronPx = Math.min(apronHeightM, geometry.gutterHeightM) * pxPerMVert;
    const ventPx =
      Math.min(sidewallVentHeightM, Math.max(0, geometry.gutterHeightM - apronHeightM)) *
      pxPerMVert;

    const gutterY = groundY - gutterPx;
    const ridgeY = groundY - ridgePx;

    const bays = geometry.numBaysLength;
    const bayPx = drawW / bays;

    return (
      <svg
        ref={sideRef}
        viewBox={`0 0 ${W} ${H}`}
        className="w-full rounded-lg border border-slate-200 bg-white"
      >
        <defs>
          <pattern id="bpGridSide" width="20" height="20" patternUnits="userSpaceOnUse">
            <path d="M 20 0 L 0 0 0 20" fill="none" stroke="#f1f5f9" strokeWidth="1" />
          </pattern>
          <pattern id="meshHatchSide" width="6" height="6" patternUnits="userSpaceOnUse">
            <path d="M 6 0 L 0 0 0 6" fill="none" stroke="#059669" strokeWidth="0.6" opacity="0.4" />
          </pattern>
        </defs>
        <rect width={W} height={H} fill="url(#bpGridSide)" />

        <text x={16} y={24} fontSize="12" fontWeight="700" fill="#0f172a">
          SIDE ELEVATION — PILLAR SPACING RULE (≤ 3.0m)
        </text>
        <text x={16} y={40} fontSize="10.5" fill="#047857" fontWeight="600">
          Length {geometry.lengthM}m ÷ {bays} bays = {geometry.effectiveBaySpacingM}m spacing →{" "}
          {geometry.numPillarLinesLength} pillar lines ({geometry.totalColumns} total columns)
        </text>

        {/* Roof translucent band */}
        <rect
          x={padX}
          y={ridgeY}
          width={drawW}
          height={gutterY - ridgeY}
          fill="rgba(14, 165, 233, 0.10)"
          stroke="#0284c7"
          strokeWidth={1.2}
        />

        {/* Sidewall Insect/Shade Mesh Band */}
        <rect
          x={padX}
          y={groundY - apronPx - ventPx}
          width={drawW}
          height={ventPx}
          fill="url(#meshHatchSide)"
          stroke="#10b981"
          strokeWidth={0.8}
        />

        {/* Sidewall Bottom Apron */}
        <rect
          x={padX}
          y={groundY - apronPx}
          width={drawW}
          height={apronPx}
          fill="#e2e8f0"
          opacity={0.75}
        />

        {/* Ground line */}
        <line x1={20} y1={groundY} x2={W - 20} y2={groundY} stroke="#64748b" strokeWidth={1.6} />

        {/* Ridge & Gutter Purlin Lines */}
        <line x1={padX} y1={ridgeY} x2={padX + drawW} y2={ridgeY} stroke={steelColor} strokeWidth={2.5} />
        <line x1={padX} y1={gutterY} x2={padX + drawW} y2={gutterY} stroke={steelColor} strokeWidth={2.5} />
        <line
          x1={padX}
          y1={(ridgeY + gutterY) / 2}
          x2={padX + drawW}
          y2={(ridgeY + gutterY) / 2}
          stroke={steelColor}
          strokeWidth={1.2}
          strokeDasharray="5 3"
        />

        {/* Diagonal Wind Bracing in first & last bays (and mid bay if >=8 bays) */}
        <line
          x1={padX}
          y1={groundY}
          x2={padX + bayPx}
          y2={gutterY}
          stroke="#d97706"
          strokeWidth={1.8}
        />
        <line
          x1={padX + drawW}
          y1={groundY}
          x2={padX + drawW - bayPx}
          y2={gutterY}
          stroke="#d97706"
          strokeWidth={1.8}
        />
        {bays >= 8 && (
          <line
            x1={padX + Math.floor(bays / 2) * bayPx}
            y1={groundY}
            x2={padX + (Math.floor(bays / 2) + 1) * bayPx}
            y2={gutterY}
            stroke="#d97706"
            strokeWidth={1.6}
            strokeDasharray="4 2"
          />
        )}

        {/* Vertical Pillars & Concrete Footings */}
        {Array.from({ length: bays + 1 }, (_, i) => {
          const x = padX + i * bayPx;
          return (
            <g key={i}>
              <rect
                x={x - 5}
                y={groundY}
                width={10}
                height={Math.max(14, footPx)}
                rx={1.5}
                fill="#cbd5e1"
                stroke="#64748b"
                strokeWidth={1}
              />
              <line
                x1={x}
                y1={groundY + Math.max(10, footPx - 3)}
                x2={x}
                y2={gutterY}
                stroke={steelColor}
                strokeWidth={2.6}
              />
              <line
                x1={x}
                y1={gutterY}
                x2={x}
                y2={ridgeY}
                stroke={steelColor}
                strokeWidth={1.1}
                opacity={0.45}
              />
              <circle cx={x} cy={gutterY} r={2.6} fill={steelAccent} />
            </g>
          );
        })}

        {/* Single Bay Dimension Callout (Bay 1) */}
        <line x1={padX} y1={ridgeY - 12} x2={padX + bayPx} y2={ridgeY - 12} stroke="#059669" strokeWidth={1.4} />
        <line x1={padX} y1={ridgeY - 17} x2={padX} y2={ridgeY - 7} stroke="#059669" strokeWidth={1.4} />
        <line x1={padX + bayPx} y1={ridgeY - 17} x2={padX + bayPx} y2={ridgeY - 7} stroke="#059669" strokeWidth={1.4} />
        <text
          x={padX + bayPx / 2}
          y={ridgeY - 16}
          textAnchor="middle"
          fontSize="10"
          fontWeight="700"
          fill="#047857"
        >
          {geometry.effectiveBaySpacingM}m
        </text>

        {/* Total Length Dimension (Bottom) */}
        <line x1={padX} y1={H - 20} x2={padX + drawW} y2={H - 20} stroke="#0f172a" strokeWidth={1.4} />
        <line x1={padX} y1={H - 25} x2={padX} y2={H - 15} stroke="#0f172a" strokeWidth={1.4} />
        <line x1={padX + drawW} y1={H - 25} x2={padX + drawW} y2={H - 15} stroke="#0f172a" strokeWidth={1.4} />
        <rect x={W / 2 - 74} y={H - 29} width={148} height={17} rx={4} fill="#ffffff" />
        <text x={W / 2} y={H - 17} textAnchor="middle" fontSize="11" fontWeight="700" fill="#0f172a">
          Total Length: {geometry.lengthM}m
        </text>
      </svg>
    );
  };

  // =========================================================================
  // 3. TOP-DOWN FLOOR PLAN (Pillar Grid + Drip Irrigation Crop Beds & Manifold)
  // =========================================================================
  const renderFloorPlan = () => {
    const W = 680;
    const H = 310;
    const padX = 64;
    const padTop = 58;
    const padBot = 44;
    const availW = W - padX * 2;
    const availH = H - padTop - padBot;

    const scale = Math.min(availW / Math.max(geometry.lengthM, 1), availH / Math.max(geometry.widthM, 1));
    const rectW = geometry.lengthM * scale;
    const rectH = geometry.widthM * scale;
    const startX = (W - rectW) / 2;
    const startY = padTop + (availH - rectH) / 2;

    const bayPx = rectW / geometry.numBaysLength;
    const spanPx = rectH / geometry.numSpansWidth;

    const beds = includeDrip ? geometry.numDripBeds : 0;
    const bedSpacingPx = beds > 0 ? rectH / (beds + 0.5) : 0;

    return (
      <svg
        ref={planRef}
        viewBox={`0 0 ${W} ${H}`}
        className="w-full rounded-lg border border-slate-200 bg-white"
      >
        <defs>
          <pattern id="bpGridPlan" width="20" height="20" patternUnits="userSpaceOnUse">
            <path d="M 20 0 L 0 0 0 20" fill="none" stroke="#f1f5f9" strokeWidth="1" />
          </pattern>
        </defs>
        <rect width={W} height={H} fill="url(#bpGridPlan)" />

        <text x={16} y={24} fontSize="12" fontWeight="700" fill="#0f172a">
          TOP-DOWN FLOOR PLAN — PILLAR GRID &amp;{" "}
          {includeDrip ? "DRIP IRRIGATION LAYOUT" : "GROWING AREA"}
        </text>
        <text x={16} y={40} fontSize="10.5" fill="#475569">
          Area: {geometry.areaSqm} sq.m ({geometry.areaSqft.toLocaleString()} sq.ft) • Grid:{" "}
          {geometry.numPillarLinesLength} × {geometry.numPillarLinesWidth} = {geometry.totalColumns} Pillars
          {includeDrip
            ? ` • ${geometry.numDripBeds} Beds (@ ${bedSpacingM}m) × ${dripLinesPerBed} Drip Line(s)`
            : ""}
        </text>

        {/* Footprint Rectangle */}
        <rect
          x={startX}
          y={startY}
          width={rectW}
          height={rectH}
          fill="#f8fafc"
          stroke="#0f172a"
          strokeWidth={2}
        />

        {/* Drip Irrigation Beds + Submain + Mainline */}
        {includeDrip && beds > 0 && (
          <g>
            {/* External Mainline & Filter/Venturi Box */}
            <line
              x1={startX - 34}
              y1={startY + rectH / 2}
              x2={startX + 8}
              y2={startY + rectH / 2}
              stroke="#0369a1"
              strokeWidth={3}
            />
            <rect
              x={startX - 38}
              y={startY + rectH / 2 - 11}
              width={22}
              height={22}
              rx={3}
              fill="#e0f2fe"
              stroke="#0284c7"
              strokeWidth={1.3}
            />
            <text
              x={startX - 27}
              y={startY + rectH / 2 + 3.5}
              textAnchor="middle"
              fontSize="8"
              fontWeight="700"
              fill="#0369a1"
            >
              F/V
            </text>

            {/* Sub-main Manifold along front width */}
            <line
              x1={startX + 8}
              y1={startY + 6}
              x2={startX + 8}
              y2={startY + rectH - 6}
              stroke="#0284c7"
              strokeWidth={2.5}
            />

            {/* Crop beds & lateral lines */}
            {Array.from({ length: beds }, (_, b) => {
              const by = startY + (b + 0.25) * bedSpacingPx;
              const bh = Math.max(4, bedSpacingPx * 0.68);
              const lines = Math.min(3, Math.max(1, dripLinesPerBed));
              return (
                <g key={b}>
                  <rect
                    x={startX + 12}
                    y={by}
                    width={Math.max(10, rectW - 20)}
                    height={bh}
                    rx={2}
                    fill="#dcfce7"
                    stroke="#86efac"
                    strokeWidth={0.9}
                  />
                  {Array.from({ length: lines }, (_, l) => {
                    const ly = by + ((l + 1) / (lines + 1)) * bh;
                    return (
                      <line
                        key={l}
                        x1={startX + 8}
                        y1={ly}
                        x2={startX + rectW - 8}
                        y2={ly}
                        stroke="#0ea5e9"
                        strokeWidth={1.2}
                        strokeDasharray="4 2"
                      />
                    );
                  })}
                </g>
              );
            })}
          </g>
        )}

        {/* Bay Grid Lines */}
        {Array.from({ length: geometry.numBaysLength + 1 }, (_, i) => {
          const x = startX + i * bayPx;
          return (
            <line
              key={`v-${i}`}
              x1={x}
              y1={startY}
              x2={x}
              y2={startY + rectH}
              stroke="#cbd5e1"
              strokeWidth={0.8}
              strokeDasharray="3 3"
            />
          );
        })}
        {Array.from({ length: geometry.numSpansWidth + 1 }, (_, j) => {
          const y = startY + j * spanPx;
          return (
            <line
              key={`h-${j}`}
              x1={startX}
              y1={y}
              x2={startX + rectW}
              y2={y}
              stroke="#94a3b8"
              strokeWidth={j === 0 || j === geometry.numSpansWidth ? 1.5 : 1.1}
            />
          );
        })}

        {/* Pillar Nodes */}
        {Array.from({ length: geometry.numBaysLength + 1 }, (_, i) =>
          Array.from({ length: geometry.numSpansWidth + 1 }, (_, j) => (
            <circle
              key={`p-${i}-${j}`}
              cx={startX + i * bayPx}
              cy={startY + j * spanPx}
              r={3.2}
              fill={steelColor}
              stroke="#ffffff"
              strokeWidth={1}
            />
          ))
        )}

        {/* Entry Door Indicator (Right End) */}
        <rect
          x={startX + rectW - 3}
          y={startY + rectH / 2 - 12}
          width={6}
          height={24}
          fill="#f59e0b"
          stroke="#b45309"
          strokeWidth={1}
        />
        <text
          x={startX + rectW + 8}
          y={startY + rectH / 2 + 3}
          fontSize="9.5"
          fontWeight="700"
          fill="#b45309"
        >
          DOOR
        </text>

        {/* Bottom Length & Left Width Labels */}
        <text
          x={W / 2}
          y={H - 14}
          textAnchor="middle"
          fontSize="11"
          fontWeight="700"
          fill="#0f172a"
        >
          Length: {geometry.lengthM}m ({geometry.numBaysLength} bays × {geometry.effectiveBaySpacingM}m)
        </text>
      </svg>
    );
  };

  if (mode === "full") {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm print-avoid-break">
            <div className="mb-3 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Maximize2 className="h-4 w-4 text-emerald-600" />
                <h3 className="text-sm font-semibold text-slate-900">
                  1. Front Cross-Section Blueprint
                </h3>
              </div>
              <button
                type="button"
                onClick={() => downloadSvg(crossRef, "greenhouse-cross-section.svg")}
                className="no-print inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                <Download className="h-3.5 w-3.5" />
                SVG
              </button>
            </div>
            {renderCrossSection()}
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm print-avoid-break">
            <div className="mb-3 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Ruler className="h-4 w-4 text-emerald-600" />
                <h3 className="text-sm font-semibold text-slate-900">
                  2. Side Elevation (Pillar Spacing ≤ 3m)
                </h3>
              </div>
              <button
                type="button"
                onClick={() => downloadSvg(sideRef, "greenhouse-side-elevation.svg")}
                className="no-print inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                <Download className="h-3.5 w-3.5" />
                SVG
              </button>
            </div>
            {renderSideElevation()}
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm print-avoid-break">
          <div className="mb-3 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Layers className="h-4 w-4 text-emerald-600" />
              <h3 className="text-sm font-semibold text-slate-900">
                3. Top-Down Structural Grid &amp; Drip Irrigation Plan
              </h3>
            </div>
            <button
              type="button"
              onClick={() => downloadSvg(planRef, "greenhouse-floor-plan.svg")}
              className="no-print inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              <Download className="h-3.5 w-3.5" />
              SVG
            </button>
          </div>
          {renderFloorPlan()}
        </div>
      </div>
    );
  }

  // Compact live preview mode (for /orders/new sidebar)
  return (
    <div className="space-y-3">
      <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1">
        {(
          [
            { id: "cross-section", label: "Cross-Section" },
            { id: "side-elevation", label: "Side (≤3m Bays)" },
            { id: "floor-plan", label: "Floor & Drip Plan" },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`flex-1 rounded-md px-2 py-1.5 text-xs font-semibold transition ${
              activeTab === tab.id
                ? "bg-white text-emerald-800 shadow-sm"
                : "text-slate-600 hover:text-slate-900"
            }`}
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
