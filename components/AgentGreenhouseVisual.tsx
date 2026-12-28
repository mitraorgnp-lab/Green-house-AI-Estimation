"use client";

import React, { useRef } from "react";
import { Download } from "lucide-react";
import type { AgentEstimationResult } from "@/lib/agent-calculator";
import { formatNPR } from "@/lib/nepal-format";

interface AgentGreenhouseVisualProps {
  location: string;
  lengthM: number;
  widthM: number;
  gutterHeightM: number;
  ridgeHeightM: number;
  pipeMaterialType: string;
  includeIrrigation: boolean;
  dripLinesPerDam: number;
  includeMotor: boolean;
  includeAutoMixture: boolean;
  result: AgentEstimationResult;
}

/**
 * Code-designed architectural general-view SVG illustration matching the exact
 * configured greenhouse: steel pipes & bays, M15 concrete footings, exact dams
 * with pathway gaps, Curve vs Inverse V roof, Seal Polymer (GSM) vs UV Polymer (micron),
 * optional Jali sidewalls, irrigation, motor, auto-mixture, and selected sensors.
 */
export function AgentGreenhouseVisual({
  location,
  lengthM,
  widthM,
  gutterHeightM,
  ridgeHeightM,
  pipeMaterialType,
  includeIrrigation,
  dripLinesPerDam,
  includeMotor,
  includeAutoMixture,
  result,
}: AgentGreenhouseVisualProps) {
  const svgRef = useRef<SVGSVGElement | null>(null);

  const isGI = pipeMaterialType === "GI Pipe";
  const steelStroke = isGI ? "#4a6658" : "#22332a";
  const steelLight = isGI ? "#a8c0b2" : "#5e7267";
  const isSealPolymer = result.polymerCategory === "Seal Polymer";
  const isInverseV = result.topShape === "InverseV";

  // Isometric general cutaway projection (clean fixed architectural view)
  const visibleBays = Math.min(Math.max(result.numBaysLength, 3), 10);
  const spans = Math.min(result.numSpansWidth, 3);

  const lengthUnits = Math.min(10.0, Math.max(5.5, visibleBays * 0.92));
  const widthUnits = Math.min(7.2, Math.max(4.0, spans * 3.4));
  const gutterZ = Math.min(3.1, Math.max(1.9, gutterHeightM * 0.72));
  const ridgeZ =
    gutterZ +
    Math.min(2.1, Math.max(0.95, (ridgeHeightM - gutterHeightM) * 0.9));

  const isoX = (x: number, y: number) => 380 + x * 44 - y * 29;
  const isoY = (x: number, y: number, z: number) => 430 + x * 16 + y * 20 - z * 43;

  const bayStep = lengthUnits / visibleBays;
  const spanStep = widthUnits / spans;

  const roofCurvePoints = (
    xPos: number,
    yStart: number,
    yEnd: number
  ): Array<[number, number]> => {
    const pts: Array<[number, number]> = [];
    const yMid = (yStart + yEnd) / 2;
    if (isInverseV) {
      pts.push([isoX(xPos, yStart), isoY(xPos, yStart, gutterZ)]);
      pts.push([isoX(xPos, yMid), isoY(xPos, yMid, ridgeZ)]);
      pts.push([isoX(xPos, yEnd), isoY(xPos, yEnd, gutterZ)]);
    } else {
      const steps = 14;
      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        const y = yStart + (yEnd - yStart) * t;
        const z = gutterZ + (ridgeZ - gutterZ) * Math.sin(Math.PI * t);
        pts.push([isoX(xPos, y), isoY(xPos, y, z)]);
      }
    }
    return pts;
  };

  // Ground pad
  const padPoly = [
    [isoX(-0.45, -0.45), isoY(-0.45, -0.45, 0)],
    [isoX(lengthUnits + 0.45, -0.45), isoY(lengthUnits + 0.45, -0.45, 0)],
    [
      isoX(lengthUnits + 0.45, widthUnits + 0.45),
      isoY(lengthUnits + 0.45, widthUnits + 0.45, 0),
    ],
    [isoX(-0.45, widthUnits + 0.45), isoY(-0.45, widthUnits + 0.45, 0)],
  ]
    .map((p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`)
    .join(" ");

  // Raised Dams (ड्याङ) matching exact calculated dam count & gap ratio
  const visibleDams = Math.min(result.numDams, 10);
  const gapRatio = result.damGapCm / 100 / Math.max(0.4, result.damWidthM);
  const totalUnitSpan = visibleDams + (visibleDams + 1) * gapRatio;
  const damUnitW = widthUnits / totalUnitSpan;
  const gapUnitW = damUnitW * gapRatio;

  const damElements: React.ReactNode[] = [];
  for (let d = 0; d < visibleDams; d++) {
    const y0 = gapUnitW + d * (damUnitW + gapUnitW);
    const y1 = y0 + damUnitW;
    const xStart = 0.45;
    const xEnd = lengthUnits - 0.4;

    const topPts = [
      [isoX(xStart, y0), isoY(xStart, y0, 0.14)],
      [isoX(xEnd, y0), isoY(xEnd, y0, 0.14)],
      [isoX(xEnd, y1), isoY(xEnd, y1, 0.14)],
      [isoX(xStart, y1), isoY(xStart, y1, 0.14)],
    ]
      .map((p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`)
      .join(" ");

    const frontSidePts = [
      [isoX(xStart, y1), isoY(xStart, y1, 0)],
      [isoX(xEnd, y1), isoY(xEnd, y1, 0)],
      [isoX(xEnd, y1), isoY(xEnd, y1, 0.14)],
      [isoX(xStart, y1), isoY(xStart, y1, 0.14)],
    ]
      .map((p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`)
      .join(" ");

    const cropDots: React.ReactNode[] = [];
    for (let cx = xStart + 0.45; cx < xEnd - 0.25; cx += 0.85) {
      const ym = (y0 + y1) / 2;
      const px = isoX(cx, ym);
      const py = isoY(cx, ym, 0.34);
      cropDots.push(
        <g key={`crop-${d}-${cx}`}>
          <ellipse cx={px} cy={py} rx={8.5} ry={5.5} fill="#2e6b44" opacity={0.88} />
          <ellipse cx={px - 1.5} cy={py - 1.8} rx={4.8} ry={3.1} fill="#5ca06c" opacity={0.9} />
        </g>
      );
    }

    const dripLines: React.ReactNode[] = [];
    if (includeIrrigation) {
      const lCount = Math.min(3, Math.max(1, dripLinesPerDam));
      for (let l = 0; l < lCount; l++) {
        const ly = y0 + ((l + 1) / (lCount + 1)) * (y1 - y0);
        dripLines.push(
          <line
            key={`drip-${d}-${l}`}
            x1={isoX(xStart, ly)}
            y1={isoY(xStart, ly, 0.16)}
            x2={isoX(xEnd, ly)}
            y2={isoY(xEnd, ly, 0.16)}
            stroke="#2a6f8f"
            strokeWidth={1.5}
            strokeDasharray="4 2"
          />
        );
      }
    }

    damElements.push(
      <g key={`dam-${d}`}>
        <polygon points={frontSidePts} fill="#5f4a37" />
        <polygon points={topPts} fill="#7a6149" stroke="#4f3d2d" strokeWidth={0.8} />
        {dripLines}
        {cropDots}
      </g>
    );
  }

  // Jali / Mesh appearance on sidewall
  const hasJali = result.hasJali;
  const isShadeNet = result.jaliCategory === "Shade Net";
  const isBlackShade = result.jaliName.toLowerCase().includes("black");
  const jaliFill = !hasJali
    ? "none"
    : isShadeNet
      ? isBlackShade
        ? "rgba(32, 46, 39, 0.48)"
        : "rgba(57, 128, 82, 0.34)"
      : "rgba(255, 255, 255, 0.44)";

  // Cutaway start (show first bay open so interior dams, pipes & M15 footings are crystal clear!)
  const coverStartX = bayStep * 1.15;

  const sideJaliPoly = [
    [isoX(coverStartX, widthUnits), isoY(coverStartX, widthUnits, 0.25)],
    [isoX(lengthUnits, widthUnits), isoY(lengthUnits, widthUnits, 0.25)],
    [isoX(lengthUnits, widthUnits), isoY(lengthUnits, widthUnits, gutterZ)],
    [isoX(coverStartX, widthUnits), isoY(coverStartX, widthUnits, gutterZ)],
  ]
    .map((p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`)
    .join(" ");

  const downloadVisual = () => {
    if (!svgRef.current) return;
    const xml = new XMLSerializer().serializeToString(svgRef.current);
    const blob = new Blob([xml], { type: "image/svg+xml;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `greenhouse-${location.toLowerCase().replace(/[^a-z0-9]/g, "-")}-${lengthM}x${widthM}m.svg`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-[10px] font-extrabold uppercase tracking-[0.18em] text-[#6c8b6c]">
            Live Code-Designed Greenhouse View
          </p>
          <h3 className="text-sm font-extrabold text-[#153d2b]">
            {lengthM}m × {widthM}m · {isInverseV ? "Inverse V" : "Curve Top"} ·{" "}
            {result.numDams} Dams
          </h3>
        </div>
        <button
          type="button"
          onClick={downloadVisual}
          className="no-print inline-flex items-center gap-1.5 rounded-full border border-[#cbd9c9] bg-[#f6f4ec] px-3 py-1.5 text-xs font-bold text-[#244b32] transition hover:bg-[#e4eddd]"
        >
          <Download className="h-3.5 w-3.5" />
          SVG
        </button>
      </div>

      <svg
        ref={svgRef}
        viewBox="0 0 1120 660"
        role="img"
        aria-label={`Code-designed greenhouse view for ${location}: ${lengthM}m by ${widthM}m`}
        className="w-full rounded-2xl border border-[#dce4d8] bg-[#f4f1e6]"
      >
        <defs>
          <linearGradient id="agSky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#dcebd7" />
            <stop offset="60%" stopColor="#eef2e5" />
            <stop offset="100%" stopColor="#f6f4ec" />
          </linearGradient>
          <linearGradient id="agUvRoof" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.90" />
            <stop offset="55%" stopColor="#e8f3e8" stopOpacity="0.56" />
            <stop offset="100%" stopColor="#bad6be" stopOpacity="0.72" />
          </linearGradient>
          <linearGradient id="agSealRoof" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#f4f2e8" stopOpacity="0.93" />
            <stop offset="100%" stopColor="#c7d5c3" stopOpacity="0.86" />
          </linearGradient>
          <pattern id="agSealWeave" width="9" height="9" patternUnits="userSpaceOnUse">
            <path d="M 9 0 L 0 0 0 9" fill="none" stroke="#859b87" strokeWidth="0.6" opacity="0.45" />
          </pattern>
          <pattern id="agJaliWeave" width="6" height="6" patternUnits="userSpaceOnUse">
            <path d="M 6 0 L 0 0 0 6" fill="none" stroke="#ffffff" strokeWidth="0.75" opacity="0.65" />
          </pattern>
        </defs>

        {/* Warm botanical sky & hillside backdrop */}
        <rect width="1120" height="660" fill="url(#agSky)" />
        <circle cx="965" cy="96" r="42" fill="#f3d99a" opacity="0.88" />
        <path
          d="M 0 325 Q 240 250 480 305 T 1120 275 V 660 H 0 Z"
          fill="#a9c79c"
          opacity="0.75"
        />
        <path
          d="M 0 385 Q 290 330 620 375 T 1120 345 V 660 H 0 Z"
          fill="#7ca378"
          opacity="0.75"
        />
        <path
          d="M 0 440 Q 340 405 700 430 T 1120 415 V 660 H 0 Z"
          fill="#5c8a62"
          opacity="0.72"
        />

        {/* Prepared Greenhouse Pad */}
        <polygon points={padPoly} fill="#e6e1d3" stroke="#9b9586" strokeWidth="2" />

        {/* Interior Raised Soil Dams (ड्याङ) + Gaps + Drip Laterals */}
        {damElements}

        {/* Sub-main irrigation header across front of dams */}
        {includeIrrigation && (
          <line
            x1={isoX(0.32, 0.2)}
            y1={isoY(0.32, 0.2, 0.18)}
            x2={isoX(0.32, widthUnits - 0.2)}
            y2={isoY(0.32, widthUnits - 0.2, 0.18)}
            stroke="#2a6f8f"
            strokeWidth={3.2}
          />
        )}

        {/* External Motor Pump & Auto Mixture Tank near front corner */}
        {(includeMotor || includeAutoMixture) && (
          <g>
            {includeMotor && (
              <g transform={`translate(${isoX(-0.95, 0.5).toFixed(0)}, ${isoY(-0.95, 0.5, 0.25).toFixed(0)})`}>
                <rect x="-18" y="-12" width="36" height="24" rx="5" fill="#153d2b" stroke="#d7edc9" strokeWidth="1.5" />
                <text x="0" y="3" textAnchor="middle" fontSize="9" fontWeight="700" fill="#d7edc9">
                  MOTOR
                </text>
              </g>
            )}
            {includeAutoMixture && (
              <g transform={`translate(${isoX(-1.1, 2.2).toFixed(0)}, ${isoY(-1.1, 2.2, 0.5).toFixed(0)})`}>
                <rect x="-24" y="-26" width="48" height="42" rx="8" fill="#2a6f8f" stroke="#e0f2fe" strokeWidth="1.5" />
                <text x="0" y="-7" textAnchor="middle" fontSize="8.5" fontWeight="700" fill="#ffffff">
                  AUTO
                </text>
                <text x="0" y="6" textAnchor="middle" fontSize="8.5" fontWeight="700" fill="#e0f2fe">
                  MIX
                </text>
              </g>
            )}
          </g>
        )}

        {/* Steel Columns, M15 मसला Concrete Footings, Roof Arches/Inverse-V & Purlins */}
        {Array.from({ length: visibleBays + 1 }, (_, i) => {
          const idx = visibleBays - i;
          const xPos = idx * bayStep;
          const sw = idx === 0 || idx === visibleBays ? 2.8 : 2.1;

          return (
            <g key={`frame-${idx}`}>
              {/* Columns + M15 Concrete Pads */}
              {Array.from({ length: spans + 1 }, (_, s) => {
                const yPos = s * spanStep;
                const bx = isoX(xPos, yPos);
                const by = isoY(xPos, yPos, 0);
                const tx = isoX(xPos, yPos);
                const ty = isoY(xPos, yPos, gutterZ);
                return (
                  <g key={`col-${idx}-${s}`}>
                    {/* M15 Concrete Footing Pad */}
                    <ellipse
                      cx={bx}
                      cy={by + 1}
                      rx={7.5}
                      ry={4.2}
                      fill="#9ca39c"
                      stroke="#59635a"
                      strokeWidth={1.1}
                    />
                    <line
                      x1={bx}
                      y1={by}
                      x2={tx}
                      y2={ty}
                      stroke={steelStroke}
                      strokeWidth={sw}
                      strokeLinecap="round"
                    />
                    <line
                      x1={bx - 0.8}
                      y1={by}
                      x2={tx - 0.8}
                      y2={ty}
                      stroke={steelLight}
                      strokeWidth={0.7}
                      opacity={0.65}
                    />
                  </g>
                );
              })}

              {/* Roof Top Curve or Inverse V */}
              {Array.from({ length: spans }, (_, s) => {
                const yStart = s * spanStep;
                const yEnd = (s + 1) * spanStep;
                const yMid = (yStart + yEnd) / 2;
                const pts = roofCurvePoints(xPos, yStart, yEnd);
                const dPath = pts
                  .map(
                    (p, pi) => `${pi === 0 ? "M" : "L"} ${p[0].toFixed(1)} ${p[1].toFixed(1)}`
                  )
                  .join(" ");

                return (
                  <g key={`roof-${idx}-${s}`}>
                    <path
                      d={dPath}
                      fill="none"
                      stroke={steelStroke}
                      strokeWidth={sw}
                      strokeLinejoin="round"
                    />
                    {/* Chord tie beam & king post */}
                    <line
                      x1={isoX(xPos, yStart)}
                      y1={isoY(xPos, yStart, gutterZ)}
                      x2={isoX(xPos, yEnd)}
                      y2={isoY(xPos, yEnd, gutterZ)}
                      stroke={steelStroke}
                      strokeWidth={1.3}
                      opacity={0.75}
                    />
                    <line
                      x1={isoX(xPos, yMid)}
                      y1={isoY(xPos, yMid, gutterZ)}
                      x2={isoX(xPos, yMid)}
                      y2={isoY(xPos, yMid, ridgeZ)}
                      stroke={steelStroke}
                      strokeWidth={1.2}
                      opacity={0.75}
                    />
                  </g>
                );
              })}
            </g>
          );
        })}

        {/* Longitudinal Purlins */}
        {Array.from({ length: spans + 1 }, (_, s) => {
          const yPos = s * spanStep;
          return (
            <line
              key={`gpurlin-${s}`}
              x1={isoX(0, yPos)}
              y1={isoY(0, yPos, gutterZ)}
              x2={isoX(lengthUnits, yPos)}
              y2={isoY(lengthUnits, yPos, gutterZ)}
              stroke={steelStroke}
              strokeWidth={2.2}
            />
          );
        })}
        {Array.from({ length: spans }, (_, s) => {
          const yMid = (s + 0.5) * spanStep;
          return (
            <line
              key={`rpurlin-${s}`}
              x1={isoX(0, yMid)}
              y1={isoY(0, yMid, ridgeZ)}
              x2={isoX(lengthUnits, yMid)}
              y2={isoY(lengthUnits, yMid, ridgeZ)}
              stroke={steelStroke}
              strokeWidth={2.2}
            />
          );
        })}

        {/* Top Polymer Cladding (Seal Polymer GSM weave vs UV Polymer micron translucent) */}
        {Array.from({ length: spans }, (_, s) => {
          const yStart = s * spanStep;
          const yEnd = (s + 1) * spanStep;
          const frontPts = roofCurvePoints(coverStartX, yStart, yEnd);
          const backPts = roofCurvePoints(lengthUnits, yStart, yEnd).reverse();
          const polyStr = [...frontPts, ...backPts]
            .map((p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`)
            .join(" ");

          return (
            <g key={`cover-${s}`}>
              <polygon
                points={polyStr}
                fill={isSealPolymer ? "url(#agSealRoof)" : "url(#agUvRoof)"}
                stroke="#8aab8d"
                strokeWidth={1.2}
              />
              {isSealPolymer && (
                <polygon points={polyStr} fill="url(#agSealWeave)" opacity={0.8} />
              )}
            </g>
          );
        })}

        {/* Optional Jali Sidewall Mesh (Hidden when Jali = None) */}
        {hasJali && (
          <g>
            <polygon points={sideJaliPoly} fill={jaliFill} stroke="#728274" strokeWidth={1.1} />
            <polygon points={sideJaliPoly} fill="url(#agJaliWeave)" />
          </g>
        )}

        {/* Selected Sensor Nodes mounted cleanly inside the cutaway */}
        {result.sensorLines.slice(0, 6).map((sensor, idx) => {
          const sx = isoX(0.9 + idx * 0.95, widthUnits * (0.25 + (idx % 2) * 0.45));
          const sy = isoY(
            0.9 + idx * 0.95,
            widthUnits * (0.25 + (idx % 2) * 0.45),
            sensor.category === "Soil" ? 0.5 : gutterZ - 0.15
          );
          const shortTag = sensor.name.split(" ")[0].slice(0, 8).toUpperCase();
          return (
            <g key={sensor.id}>
              <circle cx={sx} cy={sy} r={6} fill="#153d2b" stroke="#d7edc9" strokeWidth={2} />
              <rect
                x={sx - 26}
                y={sy - 26}
                width={52}
                height={16}
                rx={8}
                fill="#153d2b"
              />
              <text
                x={sx}
                y={sy - 15}
                textAnchor="middle"
                fontSize="8"
                fontWeight="700"
                fill="#d7edc9"
              >
                {shortTag}
              </text>
            </g>
          );
        })}

        {/* Clean Top-Left Spec Card */}
        <rect x="24" y="22" width="445" height="86" rx="16" fill="rgba(21, 61, 43, 0.92)" />
        <text
          x="44"
          y="48"
          fill="#d7edc9"
          fontFamily="system-ui, -apple-system, sans-serif"
          fontSize="11.5"
          fontWeight="700"
          letterSpacing="1.4"
        >
          AGENT ESTIMATION · {location.toUpperCase()}
        </text>
        <text
          x="44"
          y="73"
          fill="#ffffff"
          fontFamily="system-ui, -apple-system, sans-serif"
          fontSize="18"
          fontWeight="700"
        >
          {lengthM}m × {widthM}m ({result.areaSqm} m²) · {isInverseV ? "Inverse V" : "Curve Top"}
        </text>
        <text
          x="44"
          y="94"
          fill="#c2d2c3"
          fontFamily="system-ui, -apple-system, sans-serif"
          fontSize="12"
        >
          {result.numDams} Dams ({result.damWidthM}m / {result.damGapCm}cm gap) ·{" "}
          {result.totalPipes6mPcs} Pipes + {result.m15FootingsCount} M15 Footings
        </text>

        {/* Bottom Architectural Summary Strip */}
        <rect x="24" y="606" width="1072" height="36" rx="10" fill="rgba(21, 61, 43, 0.90)" />
        <text
          x="44"
          y="629"
          fill="#e4eddd"
          fontFamily="system-ui, -apple-system, sans-serif"
          fontSize="12"
          fontWeight="600"
        >
          Top: {result.polymerCategory} ({result.polymerSpecLabel} · {result.totalPolymerAreaSqm} m²)   ·   Jali:{" "}
          {result.hasJali ? `${result.jaliName} (${result.jaliAreaSqm} m²)` : "None"}   ·   Sensors:{" "}
          {result.sensorLines.length}   ·   Est. Total: {formatNPR(result.grandTotalNPR, { decimals: 0 })}
        </text>
      </svg>
    </div>
  );
}
