"use client";

import React, { useEffect, useRef } from "react";
import { Download } from "lucide-react";
import type { AgentEstimationResult } from "@/lib/agent-calculator";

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

interface Vec3 {
  x: number;
  y: number;
  z: number;
}

interface Vec2 {
  x: number;
  y: number;
  scale: number;
}

/**
 * Realistic 3D Perspective Architectural & Structural Renderer (2x HiDPI Canvas).
 * Renders true perspective convergence, cylindrical shaded GI/MS pipes, bolted M15
 * concrete piers, 3D raised earthen crop dams with walkways, 16mm PE drip tubing,
 * PVC manifold, realistic UV film vs woven GSM Seal Polymer, optional Jali mesh,
 * motor/auto-mixture headworks, and sensor probes.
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
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const W = 1360;
    const H = 820;
    canvas.width = W;
    canvas.height = H;

    const isGI = pipeMaterialType === "GI Pipe";
    const isInverseV = result.topShape === "InverseV";
    const isSealPolymer = result.polymerCategory === "Seal Polymer";

    // Normalize visual model proportions while preserving real bay & dam counts
    const visBays = Math.min(Math.max(result.numBaysLength, 3), 10);
    const visSpans = Math.min(Math.max(result.numSpansWidth, 1), 3);
    const L = Math.min(22, Math.max(10, visBays * 2.2));
    const B = Math.min(15, Math.max(6.4, visSpans * 6.4));
    const gH = Math.min(4.2, Math.max(2.4, gutterHeightM));
    const rH = Math.max(gH + 0.9, Math.min(6.2, ridgeHeightM));

    // True 3D pinhole camera positioned front-right at elevated human/drone tripod eye
    const target: Vec3 = { x: L * 0.44, y: B * 0.48, z: gH * 0.56 };
    const dist = Math.max(L * 0.95, B * 1.45, 16.5);
    const cam: Vec3 = {
      x: -dist * 0.62,
      y: B + dist * 0.78,
      z: gH + dist * 0.36,
    };

    // Orthonormal camera basis
    const sub = (a: Vec3, b: Vec3): Vec3 => ({
      x: a.x - b.x,
      y: a.y - b.y,
      z: a.z - b.z,
    });
    const dot = (a: Vec3, b: Vec3) => a.x * b.x + a.y * b.y + a.z * b.z;
    const cross = (a: Vec3, b: Vec3): Vec3 => ({
      x: a.y * b.z - a.z * b.y,
      y: a.z * b.x - a.x * b.z,
      z: a.x * b.y - a.y * b.x,
    });
    const norm = (v: Vec3): Vec3 => {
      const len = Math.hypot(v.x, v.y, v.z) || 1;
      return { x: v.x / len, y: v.y / len, z: v.z / len };
    };

    const forward = norm(sub(target, cam));
    const worldUp: Vec3 = { x: 0, y: 0, z: 1 };
    const right = norm(cross(forward, worldUp));
    const up = cross(right, forward);
    const focal = 1280;

    const project = (p: Vec3): Vec2 => {
      const rel = sub(p, cam);
      const cz = Math.max(0.5, dot(rel, forward));
      const cx = dot(rel, right);
      const cy = dot(rel, up);
      return {
        x: W * 0.51 + (cx / cz) * focal,
        y: H * 0.52 - (cy / cz) * focal,
        scale: focal / cz,
      };
    };

    const polyPath = (pts: Vec3[]) => {
      ctx.beginPath();
      pts.forEach((pt, idx) => {
        const s = project(pt);
        if (idx === 0) ctx.moveTo(s.x, s.y);
        else ctx.lineTo(s.x, s.y);
      });
      ctx.closePath();
    };

    // Cylindrical shaded steel pipe renderer
    const drawPipe = (a: Vec3, b: Vec3, radiusM: number, alpha = 1) => {
      const pa = project(a);
      const pb = project(b);
      const avgScale = (pa.scale + pb.scale) * 0.5;
      const pxW = Math.max(2.0, radiusM * 2 * avgScale);

      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.lineCap = "round";

      // Outer dark metallic cylinder edge
      ctx.strokeStyle = isGI ? "#39484d" : "#171f22";
      ctx.lineWidth = pxW + 1.4;
      ctx.beginPath();
      ctx.moveTo(pa.x, pa.y);
      ctx.lineTo(pb.x, pb.y);
      ctx.stroke();

      // Core steel body
      ctx.strokeStyle = isGI ? "#95a7af" : "#3a454b";
      ctx.lineWidth = pxW;
      ctx.beginPath();
      ctx.moveTo(pa.x, pa.y);
      ctx.lineTo(pb.x, pb.y);
      ctx.stroke();

      // Off-center brushed specular highlight along tube
      const dx = pb.x - pa.x;
      const dy = pb.y - pa.y;
      const len = Math.hypot(dx, dy) || 1;
      const nx = (-dy / len) * (pxW * 0.2);
      const ny = (dx / len) * (pxW * 0.2);

      ctx.strokeStyle = isGI ? "#e4eff4" : "#6c7b83";
      ctx.lineWidth = Math.max(0.9, pxW * 0.3);
      ctx.beginPath();
      ctx.moveTo(pa.x + nx, pa.y + ny);
      ctx.lineTo(pb.x + nx, pb.y + ny);
      ctx.stroke();

      ctx.restore();
    };

    const drawClamp = (pt: Vec3) => {
      const p = project(pt);
      const r = Math.max(2.4, 0.045 * p.scale);
      ctx.fillStyle = isGI ? "#cfdbe0" : "#526068";
      ctx.strokeStyle = "#263236";
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    };

    // =======================================================================
    // 1. REALISTIC DAYLIGHT SKY, ATMOSPHERIC VALLEY HORIZON & GRADED EARTH
    // =======================================================================
    const horizonY = H * 0.37;
    const skyGrad = ctx.createLinearGradient(0, 0, 0, horizonY);
    skyGrad.addColorStop(0, "#c2d6e3");
    skyGrad.addColorStop(0.65, "#dde8ec");
    skyGrad.addColorStop(1, "#eef1ec");
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, W, horizonY + 10);

    // Subtle distant atmospheric hills (desaturated realistic haze)
    ctx.fillStyle = "#b8c7be";
    ctx.beginPath();
    ctx.moveTo(0, horizonY);
    ctx.bezierCurveTo(W * 0.18, horizonY - 46, W * 0.36, horizonY - 12, W * 0.56, horizonY - 34);
    ctx.bezierCurveTo(W * 0.76, horizonY - 54, W * 0.9, horizonY - 18, W, horizonY - 28);
    ctx.lineTo(W, horizonY + 12);
    ctx.lineTo(0, horizonY + 12);
    ctx.closePath();
    ctx.fill();

    // Surrounding field ground plane
    const groundGrad = ctx.createLinearGradient(0, horizonY, 0, H);
    groundGrad.addColorStop(0, "#a9b899");
    groundGrad.addColorStop(0.3, "#b9c2a6");
    groundGrad.addColorStop(1, "#cfcbb8");
    ctx.fillStyle = groundGrad;
    ctx.fillRect(0, horizonY, W, H - horizonY);

    // Graded compacted gravel/earth construction pad
    const padMargin = 1.1;
    polyPath([
      { x: -padMargin, y: -padMargin, z: 0 },
      { x: L + padMargin, y: -padMargin, z: 0 },
      { x: L + padMargin, y: B + padMargin, z: 0 },
      { x: -padMargin, y: B + padMargin, z: 0 },
    ]);
    ctx.fillStyle = "#dbd5c6";
    ctx.fill();
    ctx.strokeStyle = "#9d9685";
    ctx.lineWidth = 1.8;
    ctx.stroke();

    // Soft cast shadow of greenhouse on ground pad
    polyPath([
      { x: 0.2, y: -0.4, z: 0 },
      { x: L + 0.5, y: -0.4, z: 0 },
      { x: L + 0.5, y: B + 0.15, z: 0 },
      { x: 0.2, y: B + 0.15, z: 0 },
    ]);
    ctx.fillStyle = "rgba(32, 42, 34, 0.08)";
    ctx.fill();

    // =======================================================================
    // 2. 3D RAISED SOIL DAMS (ड्याङ), 40cm WALKWAYS, DRIP & REALISTIC CROPS
    // =======================================================================
    const visDams = Math.min(Math.max(result.numDams, 1), 12);
    const gapRatio = result.damGapCm / 100 / Math.max(0.4, result.damWidthM);
    const unitTotal = visDams + (visDams + 1) * gapRatio;
    const damW = B / unitTotal;
    const gapW = damW * gapRatio;
    const damH = 0.22;
    const damX0 = 0.75;
    const damX1 = L - 0.65;

    // Draw back-to-front (y ascending toward camera at y > B)
    for (let d = 0; d < visDams; d++) {
      const y0 = gapW + d * (damW + gapW);
      const y1 = y0 + damW;
      const bevel = Math.min(0.08, damW * 0.12);

      // Ambient contact shadow around dam base
      polyPath([
        { x: damX0 - 0.06, y: y0 - 0.06, z: 0.005 },
        { x: damX1 + 0.06, y: y0 - 0.06, z: 0.005 },
        { x: damX1 + 0.06, y: y1 + 0.08, z: 0.005 },
        { x: damX0 - 0.06, y: y1 + 0.08, z: 0.005 },
      ]);
      ctx.fillStyle = "rgba(35, 25, 16, 0.18)";
      ctx.fill();

      // Left/Front-X sloped earthen end face (facing camera at -X)
      polyPath([
        { x: damX0, y: y0, z: 0 },
        { x: damX0, y: y1, z: 0 },
        { x: damX0 + bevel, y: y1 - bevel, z: damH },
        { x: damX0 + bevel, y: y0 + bevel, z: damH },
      ]);
      ctx.fillStyle = "#5c4532";
      ctx.fill();

      // Camera-facing +Y sloped earthen side wall
      polyPath([
        { x: damX0, y: y1, z: 0 },
        { x: damX1, y: y1, z: 0 },
        { x: damX1 - bevel, y: y1 - bevel, z: damH },
        { x: damX0 + bevel, y: y1 - bevel, z: damH },
      ]);
      ctx.fillStyle = "#6c523c";
      ctx.fill();

      // Top mulched tilled soil bed surface
      polyPath([
        { x: damX0 + bevel, y: y0 + bevel, z: damH },
        { x: damX1 - bevel, y: y0 + bevel, z: damH },
        { x: damX1 - bevel, y: y1 - bevel, z: damH },
        { x: damX0 + bevel, y: y1 - bevel, z: damH },
      ]);
      ctx.fillStyle = "#483626";
      ctx.fill();
      ctx.strokeStyle = "#36271b";
      ctx.lineWidth = 0.9;
      ctx.stroke();

      // 16mm Black PE Inline Drip Laterals with emitter ticks
      if (includeIrrigation) {
        const lines = Math.min(3, Math.max(1, dripLinesPerDam));
        for (let l = 0; l < lines; l++) {
          const ly = y0 + bevel + ((l + 1) / (lines + 1)) * (damW - 2 * bevel);
          const pStart = project({ x: 0.42, y: ly, z: damH + 0.015 });
          const pEnd = project({ x: damX1 - bevel, y: ly, z: damH + 0.015 });
          ctx.strokeStyle = "#182228";
          ctx.lineWidth = 2.0;
          ctx.beginPath();
          ctx.moveTo(pStart.x, pStart.y);
          ctx.lineTo(pEnd.x, pEnd.y);
          ctx.stroke();

          // Emitter collar ticks along lateral
          ctx.fillStyle = "#38bdf8";
          for (let ex = damX0 + 0.4; ex < damX1 - 0.3; ex += 0.9) {
            const ep = project({ x: ex, y: ly, z: damH + 0.02 });
            ctx.fillRect(ep.x - 1.2, ep.y - 1.2, 2.4, 2.4);
          }
        }
      }

      // Structured leafy crop plants + vertical trellis twine along dam centerline
      const ym = (y0 + y1) * 0.5;
      for (let px = damX0 + 0.55; px < damX1 - 0.4; px += 1.05) {
        const baseP = project({ x: px, y: ym, z: damH });
        const topWireP = project({ x: px, y: ym, z: gH * 0.88 });
        const plantTop = project({ x: px, y: ym, z: damH + 0.62 });
        const s = baseP.scale;

        // Vertical training twine (थाक्रा / trellis string)
        ctx.strokeStyle = "rgba(215, 210, 190, 0.38)";
        ctx.lineWidth = 0.8;
        ctx.beginPath();
        ctx.moveTo(baseP.x, baseP.y);
        ctx.lineTo(topWireP.x, topWireP.y);
        ctx.stroke();

        // Main stem
        ctx.strokeStyle = "#2b5934";
        ctx.lineWidth = Math.max(1.4, 0.022 * s);
        ctx.beginPath();
        ctx.moveTo(baseP.x, baseP.y);
        ctx.lineTo(plantTop.x, plantTop.y);
        ctx.stroke();

        // Multi-tiered realistic leaf clusters (3 heights, angled foliage)
        const tiers = [0.22, 0.4, 0.56];
        tiers.forEach((tz, ti) => {
          const node = project({ x: px, y: ym, z: damH + tz });
          const lw = Math.max(4.5, (0.14 - ti * 0.02) * node.scale);
          const lh = lw * 0.46;

          ctx.save();
          ctx.translate(node.x, node.y);
          // Left leaf
          ctx.fillStyle = ti === 2 ? "#4a8c54" : "#2f6b3b";
          ctx.beginPath();
          ctx.ellipse(-lw * 0.65, 0, lw, lh, -0.35, 0, Math.PI * 2);
          ctx.fill();
          // Right sunlit leaf
          ctx.fillStyle = ti === 2 ? "#63a669" : "#3f7f4b";
          ctx.beginPath();
          ctx.ellipse(lw * 0.65, -1, lw, lh, 0.35, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        });
      }
    }

    // 32mm Grey PVC Sub-main Manifold across front of dams + red ball valve
    if (includeIrrigation) {
      drawPipe(
        { x: 0.42, y: -0.25, z: 0.14 },
        { x: 0.42, y: B - 0.15, z: 0.14 },
        0.028
      );
      const valveP = project({ x: 0.42, y: B * 0.15, z: 0.19 });
      ctx.fillStyle = "#c93b2b";
      ctx.fillRect(valveP.x - 5, valveP.y - 2.5, 10, 5);
    }

    // =======================================================================
    // 3. BACK-TO-FRONT STRUCTURAL BAYS, M15 CONCRETE PIERS & CLADDING
    // =======================================================================
    const bayStep = L / visBays;
    const spanStep = B / visSpans;
    // Leave first bay open as architectural cutaway so interior dams & trusses show clearly
    const cladStartBay = 1;

    const getRoofArchPts = (xPos: number, y0: number, y1: number): Vec3[] => {
      const ym = (y0 + y1) * 0.5;
      if (isInverseV) {
        return [
          { x: xPos, y: y0, z: gH },
          { x: xPos, y: ym, z: rH },
          { x: xPos, y: y1, z: gH },
        ];
      }
      const pts: Vec3[] = [];
      const segs = 18;
      for (let k = 0; k <= segs; k++) {
        const t = k / segs;
        pts.push({
          x: xPos,
          y: y0 + (y1 - y0) * t,
          z: gH + (rH - gH) * Math.sin(Math.PI * t),
        });
      }
      return pts;
    };

    const drawM15Pier = (cx: number, cy: number) => {
      const hw = 0.17; // 34cm pier width
      const ph = 0.14; // exposed plinth height above grade
      // Shaded 3D concrete block
      // Left (-X) face
      polyPath([
        { x: cx - hw, y: cy - hw, z: 0 },
        { x: cx - hw, y: cy + hw, z: 0 },
        { x: cx - hw, y: cy + hw, z: ph },
        { x: cx - hw, y: cy - hw, z: ph },
      ]);
      ctx.fillStyle = "#a3a29a";
      ctx.fill();

      // Front (+Y) face
      polyPath([
        { x: cx - hw, y: cy + hw, z: 0 },
        { x: cx + hw, y: cy + hw, z: 0 },
        { x: cx + hw, y: cy + hw, z: ph },
        { x: cx - hw, y: cy + hw, z: ph },
      ]);
      ctx.fillStyle = "#b9b8b0";
      ctx.fill();

      // Sunlit Top face
      polyPath([
        { x: cx - hw, y: cy - hw, z: ph },
        { x: cx + hw, y: cy - hw, z: ph },
        { x: cx + hw, y: cy + hw, z: ph },
        { x: cx - hw, y: cy + hw, z: ph },
      ]);
      ctx.fillStyle = "#d9d8d0";
      ctx.fill();
      ctx.strokeStyle = "#7a7972";
      ctx.lineWidth = 0.9;
      ctx.stroke();

      // Steel Baseplate Flange
      const bp = 0.09;
      polyPath([
        { x: cx - bp, y: cy - bp, z: ph + 0.008 },
        { x: cx + bp, y: cy - bp, z: ph + 0.008 },
        { x: cx + bp, y: cy + bp, z: ph + 0.008 },
        { x: cx - bp, y: cy + bp, z: ph + 0.008 },
      ]);
      ctx.fillStyle = isGI ? "#7f929b" : "#2f393e";
      ctx.fill();
    };

    // Far Sidewall Jali (y = 0) drawn BEFORE interior steel so pipes sit cleanly in front
    if (result.hasJali) {
      const isShade = result.jaliCategory === "Shade Net";
      const isBlack = result.jaliName.toLowerCase().includes("black");
      polyPath([
        { x: cladStartBay * bayStep, y: 0, z: 0.45 },
        { x: L, y: 0, z: 0.45 },
        { x: L, y: 0, z: gH },
        { x: cladStartBay * bayStep, y: 0, z: gH },
      ]);
      ctx.fillStyle = isShade
        ? isBlack
          ? "rgba(28, 36, 34, 0.45)"
          : "rgba(44, 112, 68, 0.30)"
        : "rgba(242, 247, 245, 0.34)";
      ctx.fill();
    }

    // Render steel frames from back (x = L) to front (x = 0)
    for (let i = visBays; i >= 0; i--) {
      const xPos = i * bayStep;

      // Longitudinal purlin segments & diagonal bracing for bay [i -> i+1]
      if (i < visBays) {
        const xNext = (i + 1) * bayStep;
        for (let s = 0; s <= visSpans; s++) {
          const yCol = s * spanStep;
          drawPipe({ x: xPos, y: yCol, z: gH }, { x: xNext, y: yCol, z: gH }, 0.022);
        }
        for (let s = 0; s < visSpans; s++) {
          const y0 = s * spanStep;
          const y1 = (s + 1) * spanStep;
          const ym = (y0 + y1) * 0.5;
          // Ridge purlin
          drawPipe({ x: xPos, y: ym, z: rH }, { x: xNext, y: ym, z: rH }, 0.022);
          // Mid-slope purlins (left & right)
          const midZ = isInverseV ? (gH + rH) * 0.5 : gH + (rH - gH) * 0.707;
          drawPipe(
            { x: xPos, y: (y0 + ym) * 0.5, z: midZ },
            { x: xNext, y: (y0 + ym) * 0.5, z: midZ },
            0.017
          );
          drawPipe(
            { x: xPos, y: (ym + y1) * 0.5, z: midZ },
            { x: xNext, y: (ym + y1) * 0.5, z: midZ },
            0.017
          );
        }

        // Corner diagonal wind bracing tubes
        if (i === 0 || i === visBays - 1) {
          drawPipe(
            { x: xPos, y: B, z: 0.16 },
            { x: xNext, y: B, z: gH },
            0.016
          );
        }
      }

      // Columns & M15 Concrete Piers across width
      for (let s = 0; s <= visSpans; s++) {
        const yCol = s * spanStep;
        drawM15Pier(xPos, yCol);
        drawPipe({ x: xPos, y: yCol, z: 0.14 }, { x: xPos, y: yCol, z: gH }, 0.032);
      }

      // Roof Arch Hoop or Inverse-V Truss across each span
      for (let s = 0; s < visSpans; s++) {
        const y0 = s * spanStep;
        const y1 = (s + 1) * spanStep;
        const ym = (y0 + y1) * 0.5;
        const archPts = getRoofArchPts(xPos, y0, y1);

        for (let k = 0; k < archPts.length - 1; k++) {
          drawPipe(archPts[k], archPts[k + 1], 0.026);
        }

        // Horizontal crop-support tie chord & vertical king post
        drawPipe({ x: xPos, y: y0, z: gH }, { x: xPos, y: y1, z: gH }, 0.02);
        drawPipe({ x: xPos, y: ym, z: gH }, { x: xPos, y: ym, z: rH }, 0.018);

        if (isInverseV) {
          // Pratt diagonal web struts on V-truss
          drawPipe(
            { x: xPos, y: ym, z: gH },
            { x: xPos, y: (y0 + ym) * 0.5, z: (gH + rH) * 0.5 },
            0.016
          );
          drawPipe(
            { x: xPos, y: ym, z: gH },
            { x: xPos, y: (ym + y1) * 0.5, z: (gH + rH) * 0.5 },
            0.016
          );
        } else {
          // Diagonal haunch knee braces on curved arch
          drawPipe(
            { x: xPos, y: y0, z: gH - 0.55 },
            { x: xPos, y: y0 + spanStep * 0.14, z: gH + (rH - gH) * 0.42 },
            0.015
          );
          drawPipe(
            { x: xPos, y: y1, z: gH - 0.55 },
            { x: xPos, y: y1 - spanStep * 0.14, z: gH + (rH - gH) * 0.42 },
            0.015
          );
        }

        drawClamp({ x: xPos, y: y0, z: gH });
        drawClamp({ x: xPos, y: ym, z: rH });
        drawClamp({ x: xPos, y: y1, z: gH });
      }
    }

    // Front gable framed entry door (on x = 0, centered in nearest span)
    const dSpanY0 = (visSpans - 1) * spanStep;
    const doorY1 = dSpanY0 + spanStep * 0.36;
    const doorY2 = dSpanY0 + spanStep * 0.64;
    const doorH = Math.min(gH - 0.25, 2.25);
    drawPipe({ x: 0, y: doorY1, z: 0.05 }, { x: 0, y: doorY1, z: gH }, 0.024);
    drawPipe({ x: 0, y: doorY2, z: 0.05 }, { x: 0, y: doorY2, z: gH }, 0.024);
    drawPipe({ x: 0, y: doorY1, z: doorH }, { x: 0, y: doorY2, z: doorH }, 0.024);

    // =======================================================================
    // 4. REALISTIC ROOF POLYMER FILM (UV MICRON vs WOVEN SEAL GSM) & JALI
    // =======================================================================
    const xClad0 = cladStartBay * bayStep;

    for (let s = 0; s < visSpans; s++) {
      const y0 = s * spanStep;
      const y1 = (s + 1) * spanStep;

      if (isInverseV) {
        const ym = (y0 + y1) * 0.5;
        // Back slope (y0..ym)
        polyPath([
          { x: xClad0, y: y0, z: gH + 0.03 },
          { x: L, y: y0, z: gH + 0.03 },
          { x: L, y: ym, z: rH + 0.03 },
          { x: xClad0, y: ym, z: rH + 0.03 },
        ]);
        ctx.fillStyle = isSealPolymer
          ? "rgba(232, 234, 224, 0.78)"
          : "rgba(225, 240, 246, 0.44)";
        ctx.fill();

        // Camera-facing sunlit slope (ym..y1)
        polyPath([
          { x: xClad0, y: ym, z: rH + 0.03 },
          { x: L, y: ym, z: rH + 0.03 },
          { x: L, y: y1, z: gH + 0.03 },
          { x: xClad0, y: y1, z: gH + 0.03 },
        ]);
        const pTop = project({ x: L * 0.5, y: ym, z: rH });
        const pBot = project({ x: L * 0.5, y: y1, z: gH });
        const filmGrad = ctx.createLinearGradient(pTop.x, pTop.y, pBot.x, pBot.y);
        if (isSealPolymer) {
          filmGrad.addColorStop(0, "rgba(248, 247, 238, 0.86)");
          filmGrad.addColorStop(0.5, "rgba(222, 228, 214, 0.80)");
          filmGrad.addColorStop(1, "rgba(202, 212, 196, 0.84)");
        } else {
          filmGrad.addColorStop(0, "rgba(255, 255, 255, 0.66)");
          filmGrad.addColorStop(0.35, "rgba(232, 245, 250, 0.34)");
          filmGrad.addColorStop(0.75, "rgba(255, 255, 255, 0.52)");
          filmGrad.addColorStop(1, "rgba(206, 228, 236, 0.45)");
        }
        ctx.fillStyle = filmGrad;
        ctx.fill();
        ctx.strokeStyle = "rgba(255,255,255,0.75)";
        ctx.lineWidth = 1.4;
        ctx.stroke();
      } else {
        // Curved arch shaded strip-by-strip for realistic cylindrical specular sky reflection!
        const strips = 16;
        for (let k = 0; k < strips; k++) {
          const t0 = k / strips;
          const t1 = (k + 1) / strips;
          const ya = y0 + (y1 - y0) * t0;
          const yb = y0 + (y1 - y0) * t1;
          const za = gH + 0.03 + (rH - gH) * Math.sin(Math.PI * t0);
          const zb = gH + 0.03 + (rH - gH) * Math.sin(Math.PI * t1);

          polyPath([
            { x: xClad0, y: ya, z: za },
            { x: L, y: ya, z: za },
            { x: L, y: yb, z: zb },
            { x: xClad0, y: yb, z: zb },
          ]);

          // Natural sky reflection peak around t = 0.62 facing sun/camera
          const spec = Math.exp(-Math.pow((t0 - 0.62) / 0.16, 2));
          if (isSealPolymer) {
            const lum = Math.round(212 + spec * 36);
            ctx.fillStyle = `rgba(${lum}, ${lum + 3}, ${lum - 6}, 0.80)`;
          } else {
            const alpha = 0.26 + spec * 0.42;
            ctx.fillStyle = `rgba(246, 252, 255, ${alpha.toFixed(3)})`;
          }
          ctx.fill();
        }
      }

      // Woven cross-scrim lines for Seal Polymer (GSM) vs tension rib lines for UV Film
      ctx.save();
      ctx.strokeStyle = isSealPolymer
        ? "rgba(120, 134, 118, 0.28)"
        : "rgba(255, 255, 255, 0.42)";
      ctx.lineWidth = isSealPolymer ? 0.8 : 1.1;
      for (let bx = cladStartBay; bx <= visBays; bx++) {
        const rx = bx * bayStep;
        const pts = getRoofArchPts(rx, y0, y1);
        ctx.beginPath();
        pts.forEach((pt, idx) => {
          const sp = project({ x: pt.x, y: pt.y, z: pt.z + 0.032 });
          if (idx === 0) ctx.moveTo(sp.x, sp.y);
          else ctx.lineTo(sp.x, sp.y);
        });
        ctx.stroke();
      }
      ctx.restore();
    }

    // Aluminum C-Profile + Wiggle-Wire Locking Channel along near gutter (y = B)
    drawPipe({ x: xClad0, y: B + 0.03, z: gH }, { x: L, y: B + 0.03, z: gH }, 0.018);

    // Near Sidewall Jali / Mesh + Bottom 50cm Splash Apron (y = B)
    if (result.hasJali) {
      const apronH = 0.5;
      // Bottom UV Silpaulin apron skirt
      polyPath([
        { x: xClad0, y: B + 0.02, z: 0.14 },
        { x: L, y: B + 0.02, z: 0.14 },
        { x: L, y: B + 0.02, z: apronH },
        { x: xClad0, y: B + 0.02, z: apronH },
      ]);
      ctx.fillStyle = "rgba(235, 236, 228, 0.88)";
      ctx.fill();
      ctx.strokeStyle = "#8a948a";
      ctx.lineWidth = 1;
      ctx.stroke();

      // Sidewall Jali Mesh panel
      const isShade = result.jaliCategory === "Shade Net";
      const isBlack = result.jaliName.toLowerCase().includes("black");
      polyPath([
        { x: xClad0, y: B + 0.02, z: apronH },
        { x: L, y: B + 0.02, z: apronH },
        { x: L, y: B + 0.02, z: gH },
        { x: xClad0, y: B + 0.02, z: gH },
      ]);
      ctx.fillStyle = isShade
        ? isBlack
          ? "rgba(24, 30, 28, 0.58)"
          : "rgba(38, 118, 66, 0.42)"
        : "rgba(248, 252, 250, 0.46)";
      ctx.fill();

      // Realistic fine mesh screen grid lines in perspective
      ctx.strokeStyle = isShade
        ? "rgba(20, 50, 30, 0.22)"
        : "rgba(180, 196, 190, 0.38)";
      ctx.lineWidth = 0.65;
      for (let mz = apronH + 0.22; mz < gH; mz += 0.24) {
        const p1 = project({ x: xClad0, y: B + 0.02, z: mz });
        const p2 = project({ x: L, y: B + 0.02, z: mz });
        ctx.beginPath();
        ctx.moveTo(p1.x, p1.y);
        ctx.lineTo(p2.x, p2.y);
        ctx.stroke();
      }
      for (let mx = xClad0; mx <= L; mx += 0.35) {
        const p1 = project({ x: mx, y: B + 0.02, z: apronH });
        const p2 = project({ x: mx, y: B + 0.02, z: gH });
        ctx.beginPath();
        ctx.moveTo(p1.x, p1.y);
        ctx.lineTo(p2.x, p2.y);
        ctx.stroke();
      }

      // Roll-up curtain crank bar at mid-height
      drawPipe(
        { x: xClad0, y: B + 0.04, z: apronH + 0.12 },
        { x: L + 0.15, y: B + 0.04, z: apronH + 0.12 },
        0.014
      );
    }

    // =======================================================================
    // 5. MOTOR PUMP, AUTO-MIXTURE DOSING TANK & SUSPENDED SENSOR PROBES
    // =======================================================================
    if (includeMotor || includeAutoMixture) {
      // Concrete equipment pad near front entrance
      polyPath([
        { x: -0.95, y: -0.9, z: 0.02 },
        { x: 0.15, y: -0.9, z: 0.02 },
        { x: 0.15, y: 0.55, z: 0.02 },
        { x: -0.95, y: 0.55, z: 0.02 },
      ]);
      ctx.fillStyle = "#c8c6bc";
      ctx.fill();
      ctx.strokeStyle = "#7c7a70";
      ctx.lineWidth = 1;
      ctx.stroke();

      if (includeMotor) {
        const mp = project({ x: -0.45, y: 0.15, z: 0.25 });
        const r = Math.max(8, 0.16 * mp.scale);
        ctx.fillStyle = "#1d4e6b";
        ctx.strokeStyle = "#0f2c3d";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.roundRect(mp.x - r, mp.y - r * 0.65, r * 2, r * 1.3, 4);
        ctx.fill();
        ctx.stroke();
        drawPipe({ x: -0.35, y: 0.15, z: 0.22 }, { x: 0.42, y: 0.15, z: 0.14 }, 0.02);
      }

      if (includeAutoMixture) {
        // Cylindrical blue dosing drum
        const tpBot = project({ x: -0.5, y: -0.45, z: 0.05 });
        const tpTop = project({ x: -0.5, y: -0.45, z: 0.95 });
        const tr = Math.max(10, 0.24 * tpBot.scale);
        const th = Math.abs(tpBot.y - tpTop.y);
        const tankGrad = ctx.createLinearGradient(tpTop.x - tr, 0, tpTop.x + tr, 0);
        tankGrad.addColorStop(0, "#1d5b87");
        tankGrad.addColorStop(0.4, "#3b8bc4");
        tankGrad.addColorStop(1, "#164363");
        ctx.fillStyle = tankGrad;
        ctx.beginPath();
        ctx.roundRect(tpTop.x - tr, tpTop.y, tr * 2, th, 6);
        ctx.fill();
        ctx.strokeStyle = "#0f314a";
        ctx.lineWidth = 1.2;
        ctx.stroke();
      }
    }

    // Mounted Sensor Housings inside first bay
    result.sensorLines.slice(0, 5).forEach((sensor, idx) => {
      const isSoil = sensor.category === "Soil";
      const sx = 0.8 + idx * 0.55;
      const sy = B * (0.28 + (idx % 2) * 0.36);
      const sz = isSoil ? 0.38 : gH - 0.22;

      if (!isSoil) {
        // Suspension cable from chord
        const topP = project({ x: sx, y: sy, z: gH });
        const boxP = project({ x: sx, y: sy, z: sz });
        ctx.strokeStyle = "#334155";
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(topP.x, topP.y);
        ctx.lineTo(boxP.x, boxP.y);
        ctx.stroke();
      }

      const sp = project({ x: sx, y: sy, z: sz });
      // White radiation shield cylinder
      ctx.fillStyle = "#ffffff";
      ctx.strokeStyle = "#153d2b";
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.roundRect(sp.x - 6, sp.y - 8, 12, 16, 3);
      ctx.fill();
      ctx.stroke();

      // Tiny LED status dot
      ctx.fillStyle = "#22c55e";
      ctx.beginPath();
      ctx.arc(sp.x, sp.y - 2, 2, 0, Math.PI * 2);
      ctx.fill();
    });

    // =======================================================================
    // 6. CLEAN ARCHITECTURAL DIMENSION LEADERS ON GROUND PAD
    // =======================================================================
    const drawDimLine = (a: Vec3, b: Vec3, label: string) => {
      const pa = project(a);
      const pb = project(b);
      ctx.save();
      ctx.strokeStyle = "#153d2b";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(pa.x, pa.y);
      ctx.lineTo(pb.x, pb.y);
      ctx.stroke();

      const mx = (pa.x + pb.x) * 0.5;
      const my = (pa.y + pb.y) * 0.5;
      ctx.font = "700 18px system-ui, -apple-system, sans-serif";
      const tw = ctx.measureText(label).width;
      ctx.fillStyle = "rgba(255, 254, 249, 0.92)";
      ctx.strokeStyle = "#153d2b";
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.roundRect(mx - tw * 0.5 - 10, my - 14, tw + 20, 28, 14);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = "#153d2b";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(label, mx, my + 1);
      ctx.restore();
    };

    drawDimLine(
      { x: 0, y: B + 0.72, z: 0 },
      { x: L, y: B + 0.72, z: 0 },
      `L = ${lengthM}m (${result.numBaysLength} bays @ ${result.effectiveBaySpacingM}m)`
    );
    drawDimLine(
      { x: -0.68, y: 0, z: 0 },
      { x: -0.68, y: B, z: 0 },
      `W = ${widthM}m (${result.numDams} dams)`
    );
  }, [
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
  ]);

  const handleDownloadPng = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const url = canvas.toDataURL("image/png");
    const a = document.createElement("a");
    a.href = url;
    a.download = `aagami-greenhouse-${location.toLowerCase().replace(/[^a-z0-9]/g, "-")}-${lengthM}x${widthM}m.png`;
    a.click();
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-xs font-extrabold uppercase tracking-[0.16em] text-[#5c785e]">
            3D Structural &amp; Field Model · Cutaway Bay 1
          </p>
          <h3 className="text-base font-extrabold text-[#153d2b]">
            {lengthM}m × {widthM}m ({result.areaSqm} m²) ·{" "}
            {result.topShape === "InverseV" ? "Inverse-V Truss" : "Curved Arch"}
          </h3>
        </div>
        <button
          type="button"
          onClick={handleDownloadPng}
          className="no-print inline-flex items-center gap-1.5 rounded-full border border-[#c4d2c0] bg-[#f6f4ec] px-3.5 py-1.5 text-xs font-bold text-[#153d2b] transition hover:bg-[#e4eddd]"
        >
          <Download className="h-3.5 w-3.5" />
          Save PNG
        </button>
      </div>

      <div className="overflow-hidden rounded-2xl border border-[#cfd9cb] bg-[#eae6d9]">
        <canvas
          ref={canvasRef}
          className="block h-auto w-full"
          aria-label={`3D structural greenhouse render for ${location}`}
        />
      </div>

      {/* Practical Field & Fabrication Spec Legend (outside viewport — clean & readable) */}
      <div className="grid grid-cols-2 gap-2.5 text-xs sm:grid-cols-4">
        <div className="rounded-xl border border-[#dce4d8] bg-[#f8f7f1] px-3 py-2">
          <span className="block font-bold text-[#617263]">Steel &amp; M15</span>
          <strong className="text-sm text-[#153d2b]">
            {result.totalPipes6mPcs} pipes · {result.m15FootingsCount} piers
          </strong>
        </div>
        <div className="rounded-xl border border-[#dce4d8] bg-[#f8f7f1] px-3 py-2">
          <span className="block font-bold text-[#617263]">Dams (ड्याङ)</span>
          <strong className="text-sm text-[#153d2b]">
            {result.numDams} × {result.damWidthM}m ({result.damGapCm}cm gap)
          </strong>
        </div>
        <div className="rounded-xl border border-[#dce4d8] bg-[#f8f7f1] px-3 py-2">
          <span className="block font-bold text-[#617263]">Top Polymer</span>
          <strong className="text-sm text-[#153d2b]">
            {result.totalPolymerAreaSqm} m² ({result.polymerSpecLabel})
          </strong>
        </div>
        <div className="rounded-xl border border-[#dce4d8] bg-[#f8f7f1] px-3 py-2">
          <span className="block font-bold text-[#617263]">Sidewall Jali</span>
          <strong className="text-sm text-[#153d2b]">
            {result.hasJali ? `${result.jaliAreaSqm} m²` : "Open Sides"}
          </strong>
        </div>
      </div>
    </div>
  );
}
