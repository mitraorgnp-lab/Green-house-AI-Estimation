/**
 * Shared Uniform-Scale Metric CAD Geometry Model
 * Used identically by both the SVG Blueprint renderer and AutoCAD R12 .dxf exporter
 * so 2D drawings, enlarged details, and CAD exports stay 100% geometrically synchronized.
 */

export interface BlueprintMember {
  tag: "C1" | "R1" | "T1" | "P1" | "B1" | "D1" | "G1";
  role: string;
  spec: string;
  odMm?: number;
  thicknessMm?: number;
  material: string;
  standard: string;
}

export interface BlueprintTitleMeta {
  docNumber: string;
  revision: string;
  revisionNote?: string;
  date: string;
  projectName: string;
  clientName: string;
  siteLocation: string;
  district: string;
  companyName: string;
  companyAddress: string;
  companyPhone: string;
  fieldType: string;
  preparedBy?: string;
  checkedBy?: string;
  necRegNo?: string;
}

export interface BlueprintInput {
  lengthM: number;
  widthM: number;
  gutterHeightM: number;
  ridgeHeightM: number;
  roofShape: "V" | "Curve";
  numBaysLength: number;
  effectiveBaySpacingM: number;
  numSpansWidth: number;
  spanWidthM: number;
  foundationDepthM: number;
  pitSizeM: number;
  pierSizeM: number;
  pierShape?: "square" | "circular";
  topVentHeightM?: number;
  hasArchWebStruts?: boolean;
  pipeMaterialType: string;
  apronHeightM: number;
  sidewallVentHeightM: number;
  hasJali: boolean;
  polymerName: string;
  meshName: string;
  includeDrip: boolean;
  numBeds: number;
  bedWidthM: number;
  walkwayGapM: number;
  dripLinesPerBed: number;
  members: BlueprintMember[];
  meta: BlueprintTitleMeta;
}

export interface StandardScaleResult {
  denominator: number;
  label: string;
  mmPerMeter: number;
}

export interface BlueprintPlanLayout {
  widthAxes: Array<{ label: string; xM: number }>;
  lengthAxes: Array<{ label: string; zM: number }>;
  columns: Array<{ xM: number; zM: number; gridRef: string }>;
  doorSpanIndex: number;
  doorCenterXM: number;
  doorWidthM: number;
  beds: Array<{
    index: number;
    xStartM: number;
    xEndM: number;
    zStartM: number;
    zEndM: number;
    dripXsM: number[];
  }>;
  bedLengthM: number;
}

const STANDARD_ISO_DENOMINATORS = [20, 25, 50, 75, 100, 125, 150, 200, 250, 500];

/**
 * Exact roof profile in meters relative to span center:
 * x in [-spanWidthM/2, +spanWidthM/2], y in [gutterHeightM, ridgeHeightM].
 * Matches calculator.ts circular segment math & 3D viewer layout.ts.
 */
export function computeExactRoofPoints(
  spanWidthM: number,
  gutterHeightM: number,
  ridgeHeightM: number,
  roofShape: "V" | "Curve",
  segments = 24
): Array<[number, number]> {
  const half = Math.max(0.5, spanWidthM / 2);
  const rise = Math.max(0.1, ridgeHeightM - gutterHeightM);

  if (roofShape === "V") {
    return [
      [-half, gutterHeightM],
      [0, ridgeHeightM],
      [half, gutterHeightM],
    ];
  }

  // Exact circular segment: R = h/2 + c²/(8h), half central angle = 2*atan(2h/c)
  const pts: Array<[number, number]> = [];
  const count = Math.max(8, segments);

  if (rise <= half) {
    const c = spanWidthM;
    const h = rise;
    const R = h / 2 + (c * c) / (8 * h);
    const halfTheta = 2 * Math.atan((2 * h) / c);
    for (let i = 0; i <= count; i++) {
      const t = i / count;
      const angle = -halfTheta + t * 2 * halfTheta;
      const x = R * Math.sin(angle);
      const y = ridgeHeightM - R * (1 - Math.cos(angle));
      pts.push([x, y]);
    }
  } else {
    // Tall arch (> semicircular rise): smooth ellipse staying inside its own span
    for (let i = 0; i <= count; i++) {
      const t = i / count;
      const angle = -Math.PI / 2 + t * Math.PI;
      const x = half * Math.sin(angle);
      const y = gutterHeightM + rise * Math.cos(angle);
      pts.push([x, y]);
    }
  }

  return pts;
}

/**
 * Picks the tightest standard ISO metric scale fitting world dimensions inside a paper box (mm).
 * Guarantees strictly uniform X and Y scale (zero aspect distortion).
 */
export function pickStandardScale(
  worldWidthM: number,
  worldHeightM: number,
  boxWidthMm: number,
  boxHeightMm: number
): StandardScaleResult {
  const w = Math.max(0.1, worldWidthM);
  const h = Math.max(0.1, worldHeightM);

  for (const denom of STANDARD_ISO_DENOMINATORS) {
    const mmPerMeter = 1000 / denom;
    if (w * mmPerMeter <= boxWidthMm && h * mmPerMeter <= boxHeightMm) {
      return {
        denominator: denom,
        label: `1:${denom}`,
        mmPerMeter,
      };
    }
  }

  const maxDenom = Math.ceil(
    Math.max((w * 1000) / Math.max(1, boxWidthMm), (h * 1000) / Math.max(1, boxHeightMm)) / 50
  ) * 50;
  return {
    denominator: maxDenom,
    label: `1:${maxDenom}`,
    mmPerMeter: 1000 / maxDenom,
  };
}

function indexToGridLetter(idx: number): string {
  let n = idx;
  let out = "";
  do {
    out = String.fromCharCode(65 + (n % 26)) + out;
    n = Math.floor(n / 26) - 1;
  } while (n >= 0);
  return out;
}

/**
 * Computes exact plan coordinates for grid axes, columns, collision-free entry door,
 * and true-scale raised beds + drip lateral lines.
 */
export function computeBlueprintPlanLayout(input: BlueprintInput): BlueprintPlanLayout {
  const numSpans = Math.max(1, input.numSpansWidth);
  const numBays = Math.max(1, input.numBaysLength);
  const spanW = input.widthM / numSpans;
  const bayL = input.lengthM / numBays;

  const widthAxes = Array.from({ length: numSpans + 1 }, (_, i) => ({
    label: indexToGridLetter(i),
    xM: i * spanW,
  }));

  const lengthAxes = Array.from({ length: numBays + 1 }, (_, j) => ({
    label: String(j + 1),
    zM: j * bayL,
  }));

  const columns: BlueprintPlanLayout["columns"] = [];
  for (const wa of widthAxes) {
    for (const la of lengthAxes) {
      columns.push({
        xM: wa.xM,
        zM: la.zM,
        gridRef: `${wa.label}-${la.label}`,
      });
    }
  }

  // Always center door inside a span — NEVER on an interior column axis (e.g., 2-span houses)
  const doorSpanIndex = Math.floor(numSpans / 2);
  const doorCenterXM = (doorSpanIndex + 0.5) * spanW;
  const doorWidthM = Math.min(2.0, spanW * 0.45);

  // True-scale raised crop beds centered inside width
  const beds: BlueprintPlanLayout["beds"] = [];
  const bedLengthM = Math.max(1, input.lengthM - 1.0);
  const zStartM = (input.lengthM - bedLengthM) / 2;
  const zEndM = zStartM + bedLengthM;

  if (input.includeDrip && input.numBeds > 0) {
    const bw = Math.max(0.4, input.bedWidthM);
    const gap = Math.max(0.2, input.walkwayGapM);
    const pitch = bw + gap;
    const rawSpan = input.numBeds * bw + Math.max(0, input.numBeds - 1) * gap;
    const scaleFit = rawSpan > input.widthM - 0.6 ? (input.widthM - 0.6) / rawSpan : 1;
    const effBw = bw * scaleFit;
    const effPitch = pitch * scaleFit;
    const totalBedsSpan = effBw + (input.numBeds - 1) * effPitch;
    const firstStart = (input.widthM - totalBedsSpan) / 2;
    const lines = Math.max(1, Math.min(3, Math.round(input.dripLinesPerBed)));

    for (let i = 0; i < input.numBeds; i++) {
      const xStartM = firstStart + i * effPitch;
      const xEndM = xStartM + effBw;
      const dripXsM = Array.from(
        { length: lines },
        (_, l) => xStartM + ((l + 1) / (lines + 1)) * effBw
      );
      beds.push({
        index: i + 1,
        xStartM,
        xEndM,
        zStartM,
        zEndM,
        dripXsM,
      });
    }
  }

  return {
    widthAxes,
    lengthAxes,
    columns,
    doorSpanIndex,
    doorCenterXM,
    doorWidthM,
    beds,
    bedLengthM,
  };
}

/**
 * Extracts numeric outer diameter & wall thickness (mm) from formatted pipeSpec strings
 * like 'GI Pipe 2" (60mm OD, B-Class) (60.3mm × 2.5mm)'.
 */
export function parsePipeOdThickness(
  pipeSpec: string,
  fallbackOdMm: number,
  fallbackThicknessMm: number
): { odMm: number; thicknessMm: number } {
  const match = pipeSpec.match(/(\d+(?:\.\d+)?)\s*mm\s*[×x]\s*(\d+(?:\.\d+)?)\s*mm/i);
  if (match) {
    return {
      odMm: Number(match[1]) || fallbackOdMm,
      thicknessMm: Number(match[2]) || fallbackThicknessMm,
    };
  }
  return { odMm: fallbackOdMm, thicknessMm: fallbackThicknessMm };
}
