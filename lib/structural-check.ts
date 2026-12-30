/**
 * Preliminary Structural Design Basis & Load Check Engine (SI Units)
 *
 * Implements transparent, auditable preliminary checks referencing:
 * - IS 875 (Part 1: Dead Loads, Part 2: Imposed/Crop Loads, Part 3: Wind Loads)
 * - NBC 104 / NBC 105 (Nepal wind & seismic design context)
 * - IS 800:2007 (Limit state design of steel — hollow circular sections)
 * - IS 1161 (Steel tubes for structural purposes, default YSt-210)
 * - IS 456:2000 (Plain Cement Concrete M15 footings & bearing)
 *
 * IMPORTANT: These are PRELIMINARY calculations for review by a qualified
 * NEC-registered Civil/Structural Engineer. They do NOT constitute certified
 * structural design or municipal/DoA approval without site-specific verification.
 */

export interface TubeSectionProps {
  name: string;
  odMm: number;
  thicknessMm: number;
  innerDiameterMm: number;
  areaMm2: number;
  momentOfInertiaMm4: number;
  elasticModulusMm3: number;
  plasticModulusMm3: number;
  radiusOfGyrationMm: number;
  dtRatio: number;
  sectionClass:
    | "Plastic (Class 1)"
    | "Compact (Class 2)"
    | "Semi-Compact (Class 3)"
    | "Slender (Class 4)";
}

export interface StructuralCheckInput {
  // Geometry
  lengthM: number;
  widthM: number;
  gutterHeightM: number;
  ridgeHeightM: number;
  roofShape: "V" | "Curve";
  effectiveBaySpacingM: number;
  numSpansWidth: number;
  spanWidthM: number;
  roofSpanSurfaceLengthM: number;
  purlinLinesPerSpan?: number;
  foundationDepthM: number;
  pierSizeM?: number;
  pitSizeM?: number;
  totalSteelWeightKg?: number;

  // Sections
  columnPipe: { name: string; odMm: number; thicknessMm: number };
  trussPipe: { name: string; odMm: number; thicknessMm: number };
  purlinPipe: { name: string; odMm: number; thicknessMm: number };
  pipeMaterialType: string;

  // Site / Load Basis (overridable by engineer)
  district: string;
  fieldType?: string;
  hasSidewallCladding: boolean;
  basicWindSpeedMs?: number;
  riskFactorK1?: number;
  terrainCategory?: 1 | 2 | 3;
  topographyK3?: number;
  cropLiveLoadKpa?: number;
  soilBearingKpa?: number;
  steelFyMpa?: number;
}

export interface StructuralCheckItem {
  id: string;
  code: string;
  title: string;
  standardRef: string;
  formula: string;
  demandLabel: string;
  capacityLabel: string;
  ratio: number;
  ratioKind: "D/C" | "FS";
  limitLabel: string;
  status: "PASS" | "REVIEW_REQUIRED";
  recommendation?: string;
}

export interface StructuralCheckReport {
  basis: {
    district: string;
    fieldType: string;
    pipeMaterialType: string;
    steelFyMpa: number;
    youngsModulusMpa: number;
    basicWindSpeedMs: number;
    riskFactorK1: number;
    terrainCategory: 1 | 2 | 3;
    terrainFactorK2: number;
    topographyK3: number;
    designWindSpeedMs: number;
    designWindPressureKpa: number;
    soilBearingKpa: number;
    pierSizeM: number;
    pitSizeM: number;
    foundationDepthM: number;
    hasSidewallCladding: boolean;
  };
  sections: {
    column: TubeSectionProps;
    truss: TubeSectionProps;
    purlin: TubeSectionProps;
  };
  loads: {
    deadLoadKpa: number;
    cropLiveLoadKpa: number;
    windRoofPressureKpa: number;
    windRoofUpliftKpa: number;
    windWallPressureKpa: number;
    tributaryAreaM2: number;
  };
  checks: StructuralCheckItem[];
  passedCount: number;
  reviewCount: number;
  overallStatus: "PRELIMINARY_PASS" | "REVIEW_REQUIRED";
  disclaimers: string[];
}

const HIGH_WIND_DISTRICTS = new Set([
  "Mustang",
  "Manang",
  "Jumla",
  "Humla",
  "Dolpa",
  "Mugu",
  "Solukhumbu",
  "Rasuwa",
  "Taplejung",
  "Sankhuwasabha",
]);

function r2(n: number): number {
  return Math.round(n * 100) / 100;
}

function r3(n: number): number {
  return Math.round(n * 1000) / 1000;
}

/**
 * Default district basic wind speed (Vb) in m/s per NBC 104 / IS 875 Zone IV
 * baseline, elevated for exposed high-altitude Himalayan valley/ridge districts.
 */
export function getDefaultDistrictWindSpeedMs(district: string): number {
  const normalized = (district || "").trim();
  return HIGH_WIND_DISTRICTS.has(normalized) ? 50 : 47;
}
