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
  date: string;
  projectName: string;
  clientName: string;
  siteLocation: string;
  district: string;
  companyName: string;
  companyAddress: string;
  companyPhone: string;
  fieldType: string;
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
