/**
 * Pure TypeScript AutoCAD R12 (AC1009) DXF Exporter
 * Generates 1:1 metric model-space CAD drawings with standard engineering layers:
 *   GRID, FOUNDATION, STEEL_MAIN, STEEL_SEC, CLADDING, IRRIGATION, DIMS, DETAILS, TITLEBLOCK
 */

import {
  computeBlueprintPlanLayout,
  computeExactRoofPoints,
  type BlueprintInput,
} from "./blueprint-geometry";

interface LayerDef {
  name: string;
  color: number; // ACI color index
  ltype: string;
}

const DXF_LAYERS: LayerDef[] = [
  { name: "GRID", color: 8, ltype: "DASHED" },
  { name: "FOUNDATION", color: 4, ltype: "CONTINUOUS" },
  { name: "STEEL_MAIN", color: 3, ltype: "CONTINUOUS" },
  { name: "STEEL_SEC", color: 1, ltype: "CONTINUOUS" },
  { name: "CLADDING", color: 5, ltype: "CONTINUOUS" },
  { name: "IRRIGATION", color: 140, ltype: "CONTINUOUS" },
  { name: "DIMS", color: 2, ltype: "CONTINUOUS" },
  { name: "DETAILS", color: 7, ltype: "CONTINUOUS" },
  { name: "TITLEBLOCK", color: 7, ltype: "CONTINUOUS" },
];

function fmt(n: number): string {
  return (Math.round(n * 1000) / 1000).toString();
}

function cleanText(s: string): string {
  // Replace non-ASCII chars for R12 ASCII DXF compatibility
  return s.replace(/[^\x20-\x7E]/g, " ").replace(/\s+/g, " ").trim();
}

class DxfWriter {
  private lines: string[] = [];

  pair(code: number, value: string | number) {
    this.lines.push(`${code}`, String(value));
  }

  line(layer: string, x1: number, y1: number, x2: number, y2: number) {
    this.pair(0, "LINE");
    this.pair(8, layer);
    this.pair(10, fmt(x1));
    this.pair(20, fmt(y1));
    this.pair(30, "0");
    this.pair(11, fmt(x2));
    this.pair(21, fmt(y2));
    this.pair(31, "0");
  }

  rect(layer: string, x: number, y: number, w: number, h: number) {
    this.line(layer, x, y, x + w, y);
    this.line(layer, x + w, y, x + w, y + h);
    this.line(layer, x + w, y + h, x, y + h);
    this.line(layer, x, y + h, x, y);
  }

  circle(layer: string, cx: number, cy: number, r: number) {
    this.pair(0, "CIRCLE");
    this.pair(8, layer);
    this.pair(10, fmt(cx));
    this.pair(20, fmt(cy));
    this.pair(30, "0");
    this.pair(40, fmt(r));
  }

  text(layer: string, x: number, y: number, height: number, value: string) {
    this.pair(0, "TEXT");
    this.pair(8, layer);
    this.pair(10, fmt(x));
    this.pair(20, fmt(y));
    this.pair(30, "0");
    this.pair(40, fmt(height));
    this.pair(1, cleanText(value));
  }

  dimLinearH(x1: number, x2: number, yObj: number, yDim: number, label: string, h: number) {
    this.line("DIMS", x1, yObj, x1, yDim + (yDim >= yObj ? h * 0.5 : -h * 0.5));
    this.line("DIMS", x2, yObj, x2, yDim + (yDim >= yObj ? h * 0.5 : -h * 0.5));
    this.line("DIMS", x1, yDim, x2, yDim);
    this.line("DIMS", x1 - h * 0.25, yDim - h * 0.25, x1 + h * 0.25, yDim + h * 0.25);
    this.line("DIMS", x2 - h * 0.25, yDim - h * 0.25, x2 + h * 0.25, yDim + h * 0.25);
    this.text("DIMS", (x1 + x2) / 2 - label.length * h * 0.24, yDim + h * 0.35, h, label);
  }

  dimLinearV(y1: number, y2: number, xObj: number, xDim: number, label: string, h: number) {
    this.line("DIMS", xObj, y1, xDim + (xDim >= xObj ? h * 0.5 : -h * 0.5), y1);
    this.line("DIMS", xObj, y2, xDim + (xDim >= xObj ? h * 0.5 : -h * 0.5), y2);
    this.line("DIMS", xDim, y1, xDim, y2);
    this.line("DIMS", xDim - h * 0.25, y1 - h * 0.25, xDim + h * 0.25, y1 + h * 0.25);
    this.line("DIMS", xDim - h * 0.25, y2 - h * 0.25, xDim + h * 0.25, y2 + h * 0.25);
    this.text("DIMS", xDim + h * 0.4, (y1 + y2) / 2 - h * 0.3, h, label);
  }

  toString(): string {
    return `${this.lines.join("\r\n")}\r\n`;
  }
}

export function buildGreenhouseDxf(input: BlueprintInput): string {
  const dxf = new DxfWriter();
  const plan = computeBlueprintPlanLayout(input);

  // HEADER
  dxf.pair(0, "SECTION");
  dxf.pair(2, "HEADER");
  dxf.pair(9, "$ACADVER");
  dxf.pair(1, "AC1009");
  dxf.pair(9, "$INSUNITS");
  dxf.pair(70, 6); // meters
  dxf.pair(0, "ENDSEC");

  // TABLES (LTYPE + LAYER)
  dxf.pair(0, "SECTION");
  dxf.pair(2, "TABLES");

  dxf.pair(0, "TABLE");
  dxf.pair(2, "LTYPE");
  dxf.pair(70, 2);
  dxf.pair(0, "LTYPE");
  dxf.pair(2, "CONTINUOUS");
  dxf.pair(70, 0);
  dxf.pair(3, "Solid line");
  dxf.pair(72, 65);
  dxf.pair(73, 0);
  dxf.pair(40, "0.0");
  dxf.pair(0, "LTYPE");
  dxf.pair(2, "DASHED");
  dxf.pair(70, 0);
  dxf.pair(3, "Dashed __ __ __");
  dxf.pair(72, 65);
  dxf.pair(73, 2);
  dxf.pair(40, "0.6");
  dxf.pair(49, "0.4");
  dxf.pair(49, "-0.2");
  dxf.pair(0, "ENDTAB");

  dxf.pair(0, "TABLE");
  dxf.pair(2, "LAYER");
  dxf.pair(70, DXF_LAYERS.length);
  for (const lay of DXF_LAYERS) {
    dxf.pair(0, "LAYER");
    dxf.pair(2, lay.name);
    dxf.pair(70, 0);
    dxf.pair(62, lay.color);
    dxf.pair(6, lay.ltype);
  }
  dxf.pair(0, "ENDTAB");
  dxf.pair(0, "ENDSEC");

  // ENTITIES (1:1 meters in model space)
  dxf.pair(0, "SECTION");
  dxf.pair(2, "ENTITIES");

  const txtH = Math.max(0.28, Math.min(0.6, Math.max(input.lengthM, input.widthM) * 0.018));
  const bubbleR = txtH * 1.15;
  const bayL = input.lengthM / Math.max(1, input.numBaysLength);
  const spanW = input.widthM / Math.max(1, input.numSpansWidth);
  const halfPit = input.pitSizeM / 2;
  const halfPier = input.pierSizeM / 2;

  // =========================================================================
  // 1. FLOOR PLAN & FOUNDATION GRID (Origin 0,0 -> X=lengthM, Y=widthM)
  // =========================================================================
  dxf.text("TITLEBLOCK", 0, input.widthM + bubbleR * 3.8, txtH * 1.4,
    `FOUNDATION, STRUCTURAL GRID & DRIP PLAN (${input.lengthM}m x ${input.widthM}m)`);

  // Footprint outline
  dxf.rect("STEEL_MAIN", 0, 0, input.lengthM, input.widthM);

  // Length grid lines (1..N along X)
  for (const la of plan.lengthAxes) {
    dxf.line("GRID", la.zM, -bubbleR * 2, la.zM, input.widthM + bubbleR * 1.2);
    dxf.circle("GRID", la.zM, input.widthM + bubbleR * 2.2, bubbleR);
    dxf.text("GRID", la.zM - txtH * 0.3, input.widthM + bubbleR * 1.85, txtH * 0.85, la.label);
  }

  // Width grid lines (A..M along Y)
  for (const wa of plan.widthAxes) {
    dxf.line("GRID", -bubbleR * 1.8, wa.xM, input.lengthM + bubbleR * 1.2, wa.xM);
    dxf.circle("GRID", -bubbleR * 2.9, wa.xM, bubbleR);
    dxf.text("GRID", -bubbleR * 3.15, wa.xM - txtH * 0.3, txtH * 0.85, wa.label);
  }

  // Columns, M15 piers & excavation pits
  for (const col of plan.columns) {
    dxf.rect("FOUNDATION", col.zM - halfPit, col.xM - halfPit, input.pitSizeM, input.pitSizeM);
    dxf.rect("STEEL_MAIN", col.zM - halfPier, col.xM - halfPier, input.pierSizeM, input.pierSizeM);
    dxf.circle("STEEL_MAIN", col.zM, col.xM, 0.05);
  }

  // Raised beds & drip lines
  if (input.includeDrip && plan.beds.length > 0) {
    dxf.line("IRRIGATION", 0.35, 0.2, 0.35, input.widthM - 0.2); // submain header
    for (const bed of plan.beds) {
      dxf.rect("IRRIGATION", bed.zStartM, bed.xStartM, bed.zEndM - bed.zStartM, bed.xEndM - bed.xStartM);
      for (const dy of bed.dripXsM) {
        dxf.line("IRRIGATION", bed.zStartM, dy, bed.zEndM, dy);
      }
    }
  }

  // Collision-free entry door on front wall (x = lengthM) centered in a span
  const dY1 = plan.doorCenterXM - plan.doorWidthM / 2;
  const dY2 = plan.doorCenterXM + plan.doorWidthM / 2;
  dxf.rect("STEEL_SEC", input.lengthM - 0.08, dY1, 0.16, plan.doorWidthM);
  dxf.line("STEEL_SEC", input.lengthM, dY1, input.lengthM + plan.doorWidthM * 0.5, dY1);
  dxf.line("STEEL_SEC", input.lengthM, dY2, input.lengthM + plan.doorWidthM * 0.5, dY2);
  dxf.text("DIMS", input.lengthM + 0.3, plan.doorCenterXM - txtH * 0.25, txtH * 0.8,
    `DOOR ${fmt(plan.doorWidthM)}m`);

  // Section cut markers A-A and B-B
  dxf.line("DIMS", input.lengthM * 0.5, -1.2, input.lengthM * 0.5, input.widthM + 1.2);
  dxf.text("DIMS", input.lengthM * 0.5 + 0.2, input.widthM + 0.9, txtH * 0.8, "A-A");
  dxf.line("DIMS", -1.2, input.widthM * 0.5, input.lengthM + 1.2, input.widthM * 0.5);
  dxf.text("DIMS", input.lengthM + 0.6, input.widthM * 0.5 + 0.2, txtH * 0.8, "B-B");

  // North arrow
  const nX = input.lengthM + 2.8;
  const nY = input.widthM - 1.2;
  dxf.line("DETAILS", nX, nY, nX, nY + 1.8);
  dxf.line("DETAILS", nX, nY + 1.8, nX - 0.35, nY + 1.1);
  dxf.line("DETAILS", nX, nY + 1.8, nX + 0.35, nY + 1.1);
  dxf.text("DETAILS", nX - txtH * 0.3, nY + 2.1, txtH, "N");

  // Plan Dimensions
  dxf.dimLinearH(0, input.lengthM, 0, -bubbleR * 3.4, `LENGTH = ${fmt(input.lengthM)}m`, txtH);
  dxf.dimLinearV(0, input.widthM, input.lengthM, input.lengthM + bubbleR * 3.6, `WIDTH = ${fmt(input.widthM)}m`, txtH);

  // =========================================================================
  // 2. FRONT CROSS-SECTION A-A (Above Plan)
  // =========================================================================
  const secY = input.widthM + Math.max(8, bubbleR * 9);
  dxf.text("TITLEBLOCK", 0, secY + input.ridgeHeightM + txtH * 3.6, txtH * 1.4,
    `SECTION A-A: FRONT CROSS-SECTION (${input.roofShape === "V" ? "V-SHAPE GABLE" : "CURVED ARCH"})`);

  // Ground line
  dxf.line("DETAILS", -1.5, secY, input.widthM + 1.5, secY);

  // Columns, piers, pits, valley gutters
  for (let s = 0; s <= input.numSpansWidth; s++) {
    const cx = s * spanW;
    dxf.rect("FOUNDATION", cx - halfPit, secY - input.foundationDepthM, input.pitSizeM, input.foundationDepthM);
    dxf.rect("STEEL_MAIN", cx - halfPier, secY - input.foundationDepthM, input.pierSizeM, input.foundationDepthM + 0.1);
    dxf.line("STEEL_MAIN", cx, secY - input.foundationDepthM + 0.1, cx, secY + input.gutterHeightM);
    if (s > 0 && s < input.numSpansWidth) {
      // Multi-span valley gutter
      dxf.rect("CLADDING", cx - 0.15, secY + input.gutterHeightM - 0.08, 0.3, 0.12);
    }
    dxf.circle("GRID", cx, secY + input.ridgeHeightM + bubbleR * 1.8, bubbleR);
    dxf.text("GRID", cx - txtH * 0.25, secY + input.ridgeHeightM + bubbleR * 1.5, txtH * 0.85,
      plan.widthAxes[s].label);
  }

  // Exact roof spans, tie chords, king posts & web struts
  for (let s = 0; s < input.numSpansWidth; s++) {
    const centerX = (s + 0.5) * spanW;
    const pts = computeExactRoofPoints(spanW, input.gutterHeightM, input.ridgeHeightM, input.roofShape, 24);
    for (let i = 1; i < pts.length; i++) {
      dxf.line(
        "STEEL_MAIN",
        centerX + pts[i - 1][0],
        secY + pts[i - 1][1],
        centerX + pts[i][0],
        secY + pts[i][1]
      );
      dxf.line(
        "CLADDING",
        centerX + pts[i - 1][0],
        secY + pts[i - 1][1] + 0.06,
        centerX + pts[i][0],
        secY + pts[i][1] + 0.06
      );
    }
    // Bottom tie chord & king post
    dxf.line("STEEL_SEC", s * spanW, secY + input.gutterHeightM, (s + 1) * spanW, secY + input.gutterHeightM);
    dxf.line("STEEL_SEC", centerX, secY + input.gutterHeightM, centerX, secY + input.ridgeHeightM);
    if (input.roofShape === "V") {
      dxf.line("STEEL_SEC", centerX, secY + input.gutterHeightM, centerX - spanW / 4, secY + (input.gutterHeightM + input.ridgeHeightM) / 2);
      dxf.line("STEEL_SEC", centerX, secY + input.gutterHeightM, centerX + spanW / 4, secY + (input.gutterHeightM + input.ridgeHeightM) / 2);
    }
  }

  // Section dimensions
  dxf.dimLinearH(0, input.widthM, secY - input.foundationDepthM, secY - input.foundationDepthM - txtH * 3.5, `W = ${fmt(input.widthM)}m`, txtH);
  dxf.dimLinearV(secY, secY + input.gutterHeightM, 0, -txtH * 4.5, `G=${fmt(input.gutterHeightM)}m`, txtH);
  dxf.dimLinearV(secY, secY + input.ridgeHeightM, input.widthM, input.widthM + txtH * 2.5, `R=${fmt(input.ridgeHeightM)}m`, txtH);

  // =========================================================================
  // 3. SIDE ELEVATION B-B (Above Cross-Section, 1:1 Uniform Scale)
  // =========================================================================
  const elevY = secY + input.ridgeHeightM + Math.max(8, bubbleR * 9);
  dxf.text("TITLEBLOCK", 0, elevY + input.ridgeHeightM + txtH * 3.6, txtH * 1.4,
    `ELEVATION B-B: SIDE ELEVATION (${input.numBaysLength} BAYS @ ${fmt(bayL)}m c/c)`);

  dxf.line("DETAILS", -1.5, elevY, input.lengthM + 1.5, elevY);
  // Purlin lines
  dxf.line("STEEL_MAIN", 0, elevY + input.ridgeHeightM, input.lengthM, elevY + input.ridgeHeightM);
  dxf.line("STEEL_MAIN", 0, elevY + input.gutterHeightM, input.lengthM, elevY + input.gutterHeightM);
  dxf.line("STEEL_SEC", 0, elevY + (input.gutterHeightM + input.ridgeHeightM) / 2, input.lengthM, elevY + (input.gutterHeightM + input.ridgeHeightM) / 2);
  // Apron & Vent lines
  dxf.line("CLADDING", 0, elevY + input.apronHeightM, input.lengthM, elevY + input.apronHeightM);

  for (let b = 0; b <= input.numBaysLength; b++) {
    const bx = b * bayL;
    dxf.rect("FOUNDATION", bx - halfPit, elevY - input.foundationDepthM, input.pitSizeM, input.foundationDepthM);
    dxf.line("STEEL_MAIN", bx, elevY - input.foundationDepthM + 0.1, bx, elevY + input.gutterHeightM);
    dxf.line("STEEL_SEC", bx, elevY + input.gutterHeightM, bx, elevY + input.ridgeHeightM);
    dxf.circle("GRID", bx, elevY + input.ridgeHeightM + bubbleR * 1.8, bubbleR);
    dxf.text("GRID", bx - txtH * 0.25, elevY + input.ridgeHeightM + bubbleR * 1.5, txtH * 0.85,
      plan.lengthAxes[b].label);
  }
  // Corner diagonal bracing
  dxf.line("STEEL_SEC", 0, elevY, bayL, elevY + input.gutterHeightM);
  dxf.line("STEEL_SEC", input.lengthM, elevY, input.lengthM - bayL, elevY + input.gutterHeightM);

  dxf.dimLinearH(0, input.lengthM, elevY - input.foundationDepthM, elevY - input.foundationDepthM - txtH * 3.5, `L = ${fmt(input.lengthM)}m`, txtH);
  dxf.dimLinearH(0, bayL, elevY + input.ridgeHeightM, elevY + input.ridgeHeightM + bubbleR * 0.3, `${fmt(bayL)}m`, txtH * 0.85);

  // =========================================================================
  // 4. TITLE BLOCK & MEMBER SCHEDULE (Right of Plan)
  // =========================================================================
  const tbX = input.lengthM + 6.5;
  const tbY = 0;
  const tbW = 14.0;
  const tbRowH = txtH * 2.1;
  const rows: string[] = [
    `COMPANY: ${input.meta.companyName}`,
    `ADDRESS: ${input.meta.companyAddress} | TEL: ${input.meta.companyPhone}`,
    `DRG NO: ${input.meta.docNumber} | REV: ${input.meta.revision} | DATE: ${input.meta.date}`,
    `PROJECT: ${input.meta.projectName}`,
    `CLIENT: ${input.meta.clientName}`,
    `SITE: ${input.meta.siteLocation} (${input.meta.district})`,
    `SIZE: ${input.lengthM}m x ${input.widthM}m | ${input.numSpansWidth} SPAN x ${input.numBaysLength} BAYS`,
    `ROOF: ${input.roofShape === "V" ? "V-SHAPE GABLE" : "CURVED ARCH"} | G=${input.gutterHeightM}m R=${input.ridgeHeightM}m`,
    `--- MEMBER SCHEDULE ---`,
    ...input.members.map((m) => `${m.tag} (${m.role}): ${m.spec} [${m.standard}]`),
    `--- APPROVAL NOTICE ---`,
    `PRELIMINARY CAD DRAWING - VERIFY & STAMP BY NEC ENGINEER`,
  ];
  const tbH = rows.length * tbRowH + tbRowH;
  dxf.rect("TITLEBLOCK", tbX, tbY, tbW, tbH);
  rows.forEach((line, idx) => {
    const ry = tbY + tbH - (idx + 1.2) * tbRowH;
    dxf.text("TITLEBLOCK", tbX + 0.4, ry, txtH * 0.72, line);
  });

  dxf.pair(0, "ENDSEC");
  dxf.pair(0, "EOF");
  return dxf.toString();
}
