import { lookupNbc105SeismicZoneZ } from "./nbc105-2025-local-units";
import type { PipeCuttingPlanResult } from "./pipe-cutting-stock";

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

export type Nbc105SoilType = "A" | "B" | "C" | "D";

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
  pierShape?: "square" | "circular";
  pierSizeM?: number;
  pitSizeM?: number;
  topVentHeightM?: number;
  hasArchWebStruts?: boolean;
  totalSteelWeightKg?: number;
  stockCuttingPlans?: PipeCuttingPlanResult[];

  // Sections
  columnPipe: { name: string; odMm: number; thicknessMm: number };
  trussPipe: { name: string; odMm: number; thicknessMm: number };
  bottomChordPipe?: { name: string; odMm: number; thicknessMm: number };
  purlinPipe: { name: string; odMm: number; thicknessMm: number };
  bracingPipe?: { name: string; odMm: number; thicknessMm: number };
  pipeMaterialType: string;

  // Site / Load Basis (overridable by engineer)
  district: string;
  localUnit?: string;
  siteLocality?: string;
  fieldType?: string;
  hasSidewallCladding: boolean;
  basicWindSpeedMs?: number;
  riskFactorK1?: number;
  terrainCategory?: 1 | 2 | 3;
  topographyK3?: number;
  cropLiveLoadKpa?: number;
  soilBearingKpa?: number;
  soilSkinFrictionKpa?: number;
  steelFyMpa?: number;
  seismicZoneZ?: number;
  soilType?: Nbc105SoilType;
  importanceFactorI?: number;
  ductilityFactorRmu?: number;
  overstrengthFactorOmegau?: number;
  snowLoadKpa?: number;
  siteElevationM?: number;
  cropLoadOnPurlins?: boolean;
  boltDiameterMm?: 10 | 12 | 16;
  boltsPerJoint?: number;
  weldLegMm?: number;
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
    windSource: "district_baseline" | "elevation_mountain_zone" | "engineer_override";
    windElevationConflict: boolean;
    riskFactorK1: number;
    terrainCategory: 1 | 2 | 3;
    terrainFactorK2: number;
    topographyK3: number;
    designWindSpeedMs: number;
    designWindPressureKpa: number;
    soilBearingKpa: number;
    soilSkinFrictionKpa: number;
    pierShape: "square" | "circular";
    pierSizeM: number;
    pitSizeM: number;
    foundationDepthM: number;
    topVentHeightM: number;
    hasSidewallCladding: boolean;
    seismicZoneZ: number;
    seismicCoeffCd: number;
    soilType: Nbc105SoilType;
    importanceFactorI: number;
    ductilityFactorRmu: number;
    overstrengthFactorOmegau: number;
    fundamentalPeriodS: number;
    spectralShapeCh: number;
    seismicMatchedUnit?: string | null;
    seismicSource?:
      | "exact_local_unit"
      | "district_max_conservative"
      | "fallback_default"
      | "engineer_override";
    snowLoadKpa: number;
    snowShapeFactor: number;
    siteElevationM?: number | null;
    snowSource: "district_baseline" | "elevation_screening" | "engineer_override";
    cropLoadOnPurlins: boolean;
    boltDiameterMm: 10 | 12 | 16;
    boltsPerJoint: number;
    weldLegMm: number;
  };
  sections: {
    column: TubeSectionProps;
    truss: TubeSectionProps;
    bottomChord: TubeSectionProps;
    purlin: TubeSectionProps;
    bracing: TubeSectionProps;
  };
  loads: {
    deadLoadKpa: number;
    cropLiveLoadKpa: number;
    roofSnowLoadKpa: number;
    windRoofPressureKpa: number;
    windRoofUpliftKpa: number;
    windWallPressureKpa: number;
    seismicWeightKn: number;
    seismicBaseShearKn: number;
    tributaryAreaM2: number;
    upliftDeadOnlyFs: number;
    upliftFrictionSharePct: number;
  };
  checks: StructuralCheckItem[];
  passedCount: number;
  reviewCount: number;
  overallStatus: "PRELIMINARY_PASS" | "REVIEW_REQUIRED";
  fabrication?: {
    minimumJointCount: number;
    overlengthMemberCount: number;
    stockLengthsM: number[];
    requiresConnectionReview: boolean;
  };
  disclaimers: string[];
}

const HIGH_WIND_DISTRICTS = new Set([
  "mustang",
  "manang",
  "jumla",
  "humla",
  "dolpa",
  "mugu",
  "solukhumbu",
  "rasuwa",
  "taplejung",
  "sankhuwasabha",
]);

const SNOW_LOAD_DISTRICTS = new Set([
  "mustang",
  "manang",
  "jumla",
  "humla",
  "dolpa",
  "mugu",
  "solukhumbu",
  "rasuwa",
  "taplejung",
  "sankhuwasabha",
  "dolakha",
  "gorkha",
  "bajhang",
  "darchula",
  "sindhupalchok",
  "bajura",
  "kalikot",
  "eastern rukum",
]);

function r2(n: number): number {
  return Math.round(n * 100) / 100;
}

function r3(n: number): number {
  return Math.round(n * 1000) / 1000;
}

/**
 * Default district basic wind speed (Vb) in m/s per NBC 104 (§§5.3.1–5.3.3):
 * 47 m/s general Nepal baseline, 55 m/s for high-wind Himalayan / Kali Gandaki districts.
 */
export function getDefaultDistrictWindSpeedMs(district: string): number {
  const normalized = (district || "").trim().toLowerCase();
  return HIGH_WIND_DISTRICTS.has(normalized) ? 55 : 47;
}

/**
 * NBC 104 site-level basic wind speed Vb (m/s):
 * upgrades to the 55 m/s mountain wind zone when site elevation exceeds 3,000 m a.s.l.
 */
export function getDefaultWindSpeedForSiteMs(
  district: string,
  siteElevationM?: number | null
): number {
  const districtVb = getDefaultDistrictWindSpeedMs(district);
  if (
    typeof siteElevationM === "number" &&
    Number.isFinite(siteElevationM) &&
    siteElevationM > 3000
  ) {
    return Math.max(55, districtVb);
  }
  return districtVb;
}

/**
 * Default NBC 105:2025 seismic zone factor Z (Annex C official 753 local units).
 * When a local unit matches, returns its exact published Z; otherwise returns the
 * conservative district maximum Z.
 */
export function getDefaultDistrictSeismicZoneZ(
  district: string,
  siteLocality?: string
): number {
  return lookupNbc105SeismicZoneZ(district, siteLocality).z;
}

/**
 * Default ground snow load S0 (kPa) per NBC 106 / IS 875 (Part 4) screening baseline.
 * Actual snow load depends strongly on site elevation and locality.
 */
export function getDefaultDistrictSnowLoadKpa(district: string): number {
  const normalized = (district || "").trim().toLowerCase();
  return SNOW_LOAD_DISTRICTS.has(normalized) ? 0.75 : 0;
}

/**
 * Elevation-based ground snow load screening (kPa) per NBC 106 / IS 875 (Part 4).
 */
export function getElevationSnowLoadKpa(elevationM: number): number {
  const el = Number(elevationM) || 0;
  if (el < 1800) return 0;
  if (el < 2400) return 0.5;
  if (el < 3000) return 0.75;
  if (el < 3500) return 1.25;
  return 1.75;
}

/**
 * NBC 105:2025 Table 4.1 / Cl. 4.1.2 normalized elastic spectral shape factor Ch(T).
 */
function computeNbc105SpectralShape(periodS: number, soilType: Nbc105SoilType): number {
  const params: Record<Nbc105SoilType, { alpha: number; tc: number }> = {
    A: { alpha: 2.5, tc: 0.5 },
    B: { alpha: 2.5, tc: 0.7 },
    C: { alpha: 2.5, tc: 1.0 },
    D: { alpha: 2.25, tc: 2.0 },
  };
  const { alpha, tc } = params[soilType] ?? params.C;
  if (periodS <= tc) return alpha;
  return Math.max(0.5, alpha * (tc / Math.max(0.05, periodS)));
}

/**
 * Exact section properties for a Circular Hollow Section (CHS) per IS 1161 / IS 800:2007 Table 2.
 */
export function computeChsSectionProps(
  odMm: number,
  thicknessMm: number,
  fyMpa = 210,
  name = "CHS Tube"
): TubeSectionProps {
  const D = Math.max(10, Number(odMm) || 48.3);
  const t = Math.max(0.5, Math.min(D * 0.45, Number(thicknessMm) || 2.0));
  const d = D - 2 * t;
  const areaMm2 = (Math.PI / 4) * (D * D - d * d);
  const momentOfInertiaMm4 = (Math.PI / 64) * (D ** 4 - d ** 4);
  const elasticModulusMm3 = (2 * momentOfInertiaMm4) / D;
  const plasticModulusMm3 = (D ** 3 - d ** 3) / 6;
  const radiusOfGyrationMm = Math.sqrt(momentOfInertiaMm4 / areaMm2);
  const dtRatio = D / t;
  const epsilon = Math.sqrt(250 / Math.max(100, fyMpa));
  const eps2 = epsilon * epsilon;

  let sectionClass: TubeSectionProps["sectionClass"];
  if (dtRatio <= 50 * eps2) {
    sectionClass = "Plastic (Class 1)";
  } else if (dtRatio <= 70 * eps2) {
    sectionClass = "Compact (Class 2)";
  } else if (dtRatio <= 146 * eps2) {
    sectionClass = "Semi-Compact (Class 3)";
  } else {
    sectionClass = "Slender (Class 4)";
  }

  return {
    name,
    odMm: r2(D),
    thicknessMm: r2(t),
    innerDiameterMm: r2(d),
    areaMm2: r2(areaMm2),
    momentOfInertiaMm4: Math.round(momentOfInertiaMm4),
    elasticModulusMm3: Math.round(elasticModulusMm3),
    plasticModulusMm3: Math.round(plasticModulusMm3),
    radiusOfGyrationMm: r2(radiusOfGyrationMm),
    dtRatio: r2(dtRatio),
    sectionClass,
  };
}

function getK2Factor(terrainCategory: 1 | 2 | 3): number {
  if (terrainCategory === 1) return 1.05;
  if (terrainCategory === 3) return 0.91;
  return 1.0;
}

/**
 * Run preliminary IS 875 / IS 800:2007 / IS 456:2000 structural adequacy checks.
 */
export function runPreliminaryStructuralChecks(
  input: StructuralCheckInput
): StructuralCheckReport {
  const fieldType = input.fieldType || "Open Plain Field";
  const steelFyMpa = Math.max(150, input.steelFyMpa ?? 210);
  const youngsModulusMpa = 200000;
  const gammaM0 = 1.1;

  const lengthM = Math.max(2, input.lengthM);
  const widthM = Math.max(2, input.widthM);
  const gutterHeightM = Math.max(1.8, input.gutterHeightM);
  const effectiveBaySpacingM = Math.max(0.5, input.effectiveBaySpacingM);
  const numSpansWidth = Math.max(1, input.numSpansWidth);
  const spanWidthM = Math.max(1, input.spanWidthM);
  const roofSpanSurfaceLengthM = Math.max(spanWidthM, input.roofSpanSurfaceLengthM);
  const purlinLinesPerSpan = Math.max(3, input.purlinLinesPerSpan ?? 4);
  const foundationDepthM = Math.max(0.3, input.foundationDepthM);
  const pierShape: "square" | "circular" = input.pierShape ?? "square";
  const pierSizeM = Math.max(0.2, input.pierSizeM ?? 0.3);
  const pitSizeM = Math.max(pierSizeM, input.pitSizeM ?? 0.45);
  const topVentHeightM = Math.max(0, input.topVentHeightM ?? 0);
  const soilBearingKpa = Math.max(25, input.soilBearingKpa ?? 100);
  const cropLoadOnPurlins = Boolean(input.cropLoadOnPurlins);

  // Resolve site elevation first so both NBC 104 wind and NBC 106 snow screening can use it
  const hasElevation =
    typeof input.siteElevationM === "number" &&
    Number.isFinite(input.siteElevationM) &&
    input.siteElevationM > 0;
  const siteElevationM = hasElevation ? Math.round(input.siteElevationM as number) : null;

  // Wind basis (NBC 104 / IS 875 Part 3)
  const districtWindMs = getDefaultDistrictWindSpeedMs(input.district);
  const isMountainWindElev = siteElevationM !== null && siteElevationM > 3000;
  const autoWindMs = isMountainWindElev ? Math.max(55, districtWindMs) : districtWindMs;
  const hasExplicitWind =
    typeof input.basicWindSpeedMs === "number" && Number.isFinite(input.basicWindSpeedMs);
  const basicWindSpeedMs = Math.min(
    70,
    Math.max(20, hasExplicitWind ? (input.basicWindSpeedMs as number) : autoWindMs)
  );
  const windSource: "district_baseline" | "elevation_mountain_zone" | "engineer_override" =
    hasExplicitWind
      ? "engineer_override"
      : isMountainWindElev && districtWindMs < 55
        ? "elevation_mountain_zone"
        : "district_baseline";
  const windElevationConflict = isMountainWindElev && basicWindSpeedMs < 55;
  const riskFactorK1 = Math.max(0.5, input.riskFactorK1 ?? 0.82); // 15-yr agricultural greenhouse
  const terrainCategory: 1 | 2 | 3 = input.terrainCategory ?? 2;
  const terrainFactorK2 = getK2Factor(terrainCategory);
  const topographyK3 = Math.max(
    0.8,
    input.topographyK3 ?? (fieldType === "Terraced / Hilly Land" ? 1.15 : 1.0)
  );

  const designWindSpeedMs = basicWindSpeedMs * riskFactorK1 * terrainFactorK2 * topographyK3;
  const designWindPressureKpa = (0.6 * designWindSpeedMs * designWindSpeedMs) / 1000;

  // Gravity & wind area loads
  const footprintAreaM2 = lengthM * widthM;
  const steelDlKpa =
    input.totalSteelWeightKg && input.totalSteelWeightKg > 0
      ? (input.totalSteelWeightKg * 9.81) / 1000 / footprintAreaM2
      : 0.09; // typical light polyhouse framing ~9 kg/m²
  const claddingDlKpa = 0.03; // 200 micron UV/Seal film + locking profiles
  const deadLoadKpa = Math.max(0.08, steelDlKpa + claddingDlKpa);
  const cropLiveLoadKpa = Math.max(
    0,
    input.cropLiveLoadKpa ?? (fieldType === "Nursery / Seedling" ? 0.15 : 0.25)
  );

  // Snow basis (NBC 106 / IS 875 Part 4)
  const hasExplicitSnow =
    typeof input.snowLoadKpa === "number" && Number.isFinite(input.snowLoadKpa);
  const snowLoadKpa = Math.max(
    0,
    hasExplicitSnow
      ? (input.snowLoadKpa as number)
      : hasElevation
        ? getElevationSnowLoadKpa(siteElevationM as number)
        : getDefaultDistrictSnowLoadKpa(input.district)
  );
  const snowSource: "district_baseline" | "elevation_screening" | "engineer_override" =
    hasExplicitSnow
      ? "engineer_override"
      : hasElevation
        ? "elevation_screening"
        : "district_baseline";
  const roofRiseM = Math.max(0.1, input.ridgeHeightM - gutterHeightM);
  const roofSlopeDeg = (Math.atan2(roofRiseM, spanWidthM / 2) * 180) / Math.PI;
  const snowShapeFactor =
    roofSlopeDeg <= 30 ? 0.8 : Math.max(0, (0.8 * (60 - roofSlopeDeg)) / 30);
  const roofSnowLoadKpa = snowLoadKpa * snowShapeFactor;

  // Seismic basis (NBC 105:2025 Cl. 4.1 / 5.1 / 6.1 equivalent static screening)
  // When `localUnit` is explicitly supplied (including empty string), it is authoritative
  // and street/ward text in `siteLocality` never overrides the seismic zone.
  const seismicLookup =
    input.localUnit !== undefined
      ? lookupNbc105SeismicZoneZ(input.district, input.localUnit)
      : lookupNbc105SeismicZoneZ(input.district, input.siteLocality);
  const hasExplicitSeismicZ =
    typeof input.seismicZoneZ === "number" && Number.isFinite(input.seismicZoneZ);
  const seismicZoneZ = Math.max(
    0.1,
    hasExplicitSeismicZ ? (input.seismicZoneZ as number) : seismicLookup.z
  );
  const seismicMatchedUnit = seismicLookup.matchedUnit;
  const seismicSource:
    | "exact_local_unit"
    | "district_max_conservative"
    | "fallback_default"
    | "engineer_override" =
    hasExplicitSeismicZ && Math.abs((input.seismicZoneZ as number) - seismicLookup.z) > 1e-6
      ? "engineer_override"
      : seismicLookup.source;
  const soilType: Nbc105SoilType = input.soilType ?? "C";
  const importanceFactorI = Math.max(0.8, input.importanceFactorI ?? 1.0);
  const ductilityFactorRmu = Math.max(1.0, input.ductilityFactorRmu ?? 2.0);
  const overstrengthFactorOmegau = Math.max(1.0, input.overstrengthFactorOmegau ?? 1.5);
  const fundamentalPeriodS = 0.085 * Math.pow(gutterHeightM, 0.75);
  const spectralShapeCh = computeNbc105SpectralShape(fundamentalPeriodS, soilType);
  const seismicCoeffCd =
    (seismicZoneZ * importanceFactorI * spectralShapeCh) /
    (ductilityFactorRmu * overstrengthFactorOmegau);

  // Eave connection inputs
  const boltDiameterMm: 10 | 12 | 16 = input.boltDiameterMm ?? 10;
  const boltsPerJoint = Math.max(1, Math.round(input.boltsPerJoint ?? 2));
  const weldLegMm = Math.max(2, Math.min(8, input.weldLegMm ?? 3));

  const cpRoofDown = input.roofShape === "V" ? 0.25 : 0.2;
  const cpRoofUplift = 0.8; // net roof uplift coefficient (external suction + internal pressure)
  const cpWall = input.hasSidewallCladding ? 0.55 : 0.25;

  const windRoofPressureKpa = designWindPressureKpa * cpRoofDown;
  const windRoofUpliftKpa = designWindPressureKpa * cpRoofUplift;
  const windWallPressureKpa = designWindPressureKpa * cpWall;

  // Section properties
  const colSec = computeChsSectionProps(
    input.columnPipe.odMm,
    input.columnPipe.thicknessMm,
    steelFyMpa,
    input.columnPipe.name
  );
  const trussSec = computeChsSectionProps(
    input.trussPipe.odMm,
    input.trussPipe.thicknessMm,
    steelFyMpa,
    input.trussPipe.name
  );
  const bottomChordInput = input.bottomChordPipe ?? input.trussPipe;
  const bottomChordSec = computeChsSectionProps(
    bottomChordInput.odMm,
    bottomChordInput.thicknessMm,
    steelFyMpa,
    bottomChordInput.name
  );
  const purlinSec = computeChsSectionProps(
    input.purlinPipe.odMm,
    input.purlinPipe.thicknessMm,
    steelFyMpa,
    input.purlinPipe.name
  );
  const bracingInput = input.bracingPipe ?? {
    name: "Bracing Pipe",
    odMm: 26.9,
    thicknessMm: 1.6,
  };
  const bracingSec = computeChsSectionProps(
    bracingInput.odMm,
    bracingInput.thicknessMm,
    steelFyMpa,
    bracingInput.name
  );

  // Interior column tributary width is 1 full span for multi-span; half span for single span
  const tribWidthM = numSpansWidth > 1 ? spanWidthM : spanWidthM / 2;
  const tributaryAreaM2 = effectiveBaySpacingM * tribWidthM;

  // Factored roof load intensity (IS 800 Table 4)
  const factoredRoofLoadKpa = Math.max(
    1.5 * (deadLoadKpa + Math.max(cropLiveLoadKpa, roofSnowLoadKpa)),
    1.2 * (deadLoadKpa + cropLiveLoadKpa + roofSnowLoadKpa + windRoofPressureKpa)
  );

  // -------------------------------------------------------------------------
  // CHK-01: Column Slenderness & Combined Axial + Wind Bending (IS 800)
  // -------------------------------------------------------------------------
  const klMm = 1.0 * gutterHeightM * 1000;
  const slenderness = klMm / colSec.radiusOfGyrationMm;
  const alphaB = 0.34; // Buckling Class 'b' for hot-finished/cold-formed CHS (IS 800 Table 10)
  const fccMpa = (Math.PI * Math.PI * youngsModulusMpa) / (slenderness * slenderness);
  const lambdaBar = Math.sqrt(steelFyMpa / fccMpa);
  const phi = 0.5 * (1 + alphaB * (lambdaBar - 0.2) + lambdaBar * lambdaBar);
  const chi = Math.min(
    1,
    1 / (phi + Math.sqrt(Math.max(0, phi * phi - lambdaBar * lambdaBar)))
  );
  const fcdMpa = (chi * steelFyMpa) / gammaM0;
  const colPdKn = (colSec.areaMm2 * fcdMpa) / 1000;
  const colMdKnm = (colSec.plasticModulusMm3 * steelFyMpa) / gammaM0 / 1e6;

  const colPuKn = factoredRoofLoadKpa * tributaryAreaM2;
  const wallWindLineLoadKnm = windWallPressureKpa * effectiveBaySpacingM; // kN/m on perimeter column
  const colMuKnm = (1.2 * wallWindLineLoadKnm * gutterHeightM * gutterHeightM) / 8;

  const colInteraction = colPuKn / colPdKn + colMuKnm / colMdKnm;
  const slendernessRatio = slenderness / 180;
  const chk01Ratio = Math.max(colInteraction, slendernessRatio);
  const chk01Pass = slenderness <= 180 && colInteraction <= 1.0;

  // -------------------------------------------------------------------------
  // CHK-02: Roof Arch / Gable Rafter Bending (IS 800 Cl. 8.2)
  // -------------------------------------------------------------------------
  const trussQuKnm = factoredRoofLoadKpa * effectiveBaySpacingM;
  const hasArchWeb = Boolean(input.roofShape === "Curve" && input.hasArchWebStruts);
  const trussEffectiveSpanM =
    input.roofShape === "V" || hasArchWeb
      ? (roofSpanSurfaceLengthM / 2) / 2 // web-strut supported half rafter / trussed arch
      : spanWidthM / 2; // tied arch effective half-span bending segment
  const trussMuKnm =
    input.roofShape === "V"
      ? (trussQuKnm * trussEffectiveSpanM * trussEffectiveSpanM) / 8
      : (trussQuKnm * trussEffectiveSpanM * trussEffectiveSpanM) / 10;
  const trussMdKnm = (trussSec.plasticModulusMm3 * steelFyMpa) / gammaM0 / 1e6;
  const chk02Ratio = trussMuKnm / trussMdKnm;
  const chk02Pass = chk02Ratio <= 1.0;

  // -------------------------------------------------------------------------
  // CHK-03: Longitudinal Purlin Bending & Service Deflection (L/150)
  // -------------------------------------------------------------------------
  const numBaysEst = Math.max(1, Math.round(lengthM / effectiveBaySpacingM));
  const purlinTribWidthM =
    roofSpanSurfaceLengthM / Math.max(2, purlinLinesPerSpan - 1);
  const purlinSelfWtKpa =
    ((purlinSec.areaMm2 / 1e6) * 7850 * 9.81) / 1000 / Math.max(0.5, purlinTribWidthM);
  const purlinDeadKpa = claddingDlKpa + purlinSelfWtKpa;
  const purlinCropKpa = cropLoadOnPurlins ? cropLiveLoadKpa : 0;
  const purlinFactoredKpa = Math.max(
    1.5 * (purlinDeadKpa + Math.max(purlinCropKpa, roofSnowLoadKpa)),
    1.2 * (purlinDeadKpa + purlinCropKpa + roofSnowLoadKpa + windRoofPressureKpa)
  );
  const purlinMuKnm =
    (purlinFactoredKpa * purlinTribWidthM * effectiveBaySpacingM * effectiveBaySpacingM) /
    10;
  const purlinMdKnm = (purlinSec.plasticModulusMm3 * steelFyMpa) / gammaM0 / 1e6;
  const purlinBendRatio = purlinMuKnm / purlinMdKnm;

  const bayMm = effectiveBaySpacingM * 1000;
  const isContinuousPurlin = numBaysEst >= 2;
  const deflCoeff = isContinuousPurlin ? 1 / 145 : 5 / 384;
  const servicePurlinLoadNPerMm =
    (purlinDeadKpa + Math.max(roofSnowLoadKpa, windRoofPressureKpa) + purlinCropKpa) *
    purlinTribWidthM; // 1 kN/m === 1 N/mm
  const purlinDeflMm =
    (deflCoeff * servicePurlinLoadNPerMm * bayMm ** 4) /
    (youngsModulusMpa * purlinSec.momentOfInertiaMm4);
  const purlinAllowDeflMm = bayMm / 150;
  const purlinDeflRatio = purlinDeflMm / purlinAllowDeflMm;
  const chk03Ratio = Math.max(purlinBendRatio, purlinDeflRatio);
  const chk03Pass = chk03Ratio <= 1.0;

  // -------------------------------------------------------------------------
  // CHK-04: Foundation Soil Bearing Pressure (IS 456:2000 Cl. 34)
  // -------------------------------------------------------------------------
  const pierAreaM2 =
    pierShape === "circular"
      ? Math.PI * (pierSizeM / 2) ** 2
      : pierSizeM * pierSizeM;
  const pierPerimeterM =
    pierShape === "circular" ? Math.PI * pierSizeM : 4 * pierSizeM;
  const pierLabel =
    pierShape === "circular"
      ? `Ø${pierSizeM.toFixed(2)}m cyl. pier`
      : `${pierSizeM.toFixed(2)}m sq. pier`;
  const pierWeightKn = 24 * pierAreaM2 * foundationDepthM;
  const pServiceKn =
    (deadLoadKpa + Math.max(cropLiveLoadKpa, roofSnowLoadKpa)) * tributaryAreaM2 +
    pierWeightKn;
  const bearingStressKpa = pServiceKn / pierAreaM2;
  const chk04Ratio = bearingStressKpa / soilBearingKpa;
  const chk04Pass = chk04Ratio <= 1.0;

  // -------------------------------------------------------------------------
  // CHK-05: Wind Uplift & Footing Anchorage Factor of Safety (FS >= 1.50)
  // -------------------------------------------------------------------------
  const netUpliftKn = Math.max(
    0.01,
    (windRoofUpliftKpa - 0.9 * deadLoadKpa) * tributaryAreaM2
  );
  const soilSkinFrictionKpa = Math.max(0, input.soilSkinFrictionKpa ?? 10);
  const skinFrictionResistKn = pierPerimeterM * foundationDepthM * soilSkinFrictionKpa;
  const upliftResistKn = pierWeightKn + skinFrictionResistKn;
  const deadWtPct = Math.round((pierWeightKn / Math.max(0.01, upliftResistKn)) * 100);
  const upliftFrictionSharePct = Math.round(
    (skinFrictionResistKn / Math.max(0.01, upliftResistKn)) * 100
  );
  const upliftDeadOnlyFs = pierWeightKn / netUpliftKn;
  const upliftFs = upliftResistKn / netUpliftKn;
  const chk05Pass = upliftFs >= 1.5;

  // -------------------------------------------------------------------------
  // CHK-06: Seismic Base Shear & Column Lateral Flexure (NBC 105:2025 Cl. 6.1)
  // -------------------------------------------------------------------------
  const numCols = (numSpansWidth + 1) * (numBaysEst + 1);
  const seismicWeightKn =
    (deadLoadKpa + 0.25 * cropLiveLoadKpa + 0.25 * roofSnowLoadKpa) *
    footprintAreaM2;
  const seismicBaseShearKn = seismicCoeffCd * seismicWeightKn;
  const colSeismicShearKn = seismicBaseShearKn / Math.max(1, numCols);
  const colSeismicMomentKnm = colSeismicShearKn * gutterHeightM;
  const chk06Ratio = colSeismicMomentKnm / colMdKnm;
  const chk06Pass = chk06Ratio <= 1.0;

  // -------------------------------------------------------------------------
  // CHK-07: Roof Snow & Dead Gravity Load Check (IS 875 Part 4 Cl. 4)
  // -------------------------------------------------------------------------
  const snowFactoredKpa = 1.5 * (deadLoadKpa + roofSnowLoadKpa);
  const snowQuKnm = snowFactoredKpa * effectiveBaySpacingM;
  const snowMuKnm =
    input.roofShape === "V"
      ? (snowQuKnm * trussEffectiveSpanM * trussEffectiveSpanM) / 8
      : (snowQuKnm * trussEffectiveSpanM * trussEffectiveSpanM) / 10;
  const chk07Ratio = snowMuKnm / trussMdKnm;
  const chk07Pass = chk07Ratio <= 1.0;

  // -------------------------------------------------------------------------
  // CHK-08: Eave Joint Bolt Shear & Site Weld Throat (IS 800 Cl. 10.3 & 10.5)
  // -------------------------------------------------------------------------
  const jointDemandKn = Math.max(colPuKn, 1.5 * netUpliftKn);
  const anbMm2 = 0.78 * (Math.PI / 4) * boltDiameterMm * boltDiameterMm;
  const boltCapKn =
    (boltsPerJoint * (400 * anbMm2)) / (Math.sqrt(3) * 1.25 * 1000); // Grade 4.6, γmb=1.25
  const effWeldLenMm = Math.min(Math.PI * trussSec.odMm, 120);
  const weldCapKn =
    (330 * (0.7 * weldLegMm) * effWeldLenMm) / (Math.sqrt(3) * 1.5 * 1000); // Site weld, fu=330 MPa, γmw=1.50
  const connCapKn = Math.min(boltCapKn, weldCapKn);
  const chk08Ratio = jointDemandKn / connCapKn;
  const chk08Pass = chk08Ratio <= 1.0;

  const checks: StructuralCheckItem[] = [
    {
      id: "chk-column",
      code: "CHK-01",
      title: "Column Slenderness & Combined Axial + Wind Bending",
      standardRef: "IS 800:2007 Cl. 7.1.2 & 9.3",
      formula: "λ = KL/r ≤ 180; Pu/Pd + Mu/Md ≤ 1.0 (Class b, α=0.34)",
      demandLabel: `λ=${r2(slenderness)}, Pu=${r2(colPuKn)} kN, Mu=${r2(colMuKnm)} kN·m`,
      capacityLabel: `λ≤180, Pd=${r2(colPdKn)} kN, Md=${r2(colMdKnm)} kN·m`,
      ratio: r2(chk01Ratio),
      ratioKind: "D/C",
      limitLabel: "≤ 1.00",
      status: chk01Pass ? "PASS" : "REVIEW_REQUIRED",
      recommendation: chk01Pass
        ? undefined
        : slenderness > 180
          ? "Upgrade column OD/thickness (e.g., 76.1mm OD), reduce gutter height, or add mid-height horizontal girts/bracing."
          : "Upgrade column section (e.g., 76.1mm OD), add knee braces, or reduce bay spacing to ≤ 2.5m.",
    },
    {
      id: "chk-truss",
      code: "CHK-02",
      title:
        input.roofShape === "V"
          ? "Gable Rafter / Truss Flexural Capacity"
          : hasArchWeb
            ? "Trussed Arch Hoop Flexural Capacity (w/ Diag. Webs)"
            : "Curved Arch Hoop Flexural Capacity",
      standardRef: "IS 800:2007 Cl. 8.2",
      formula:
        input.roofShape === "V"
          ? "Mu = qu·Lseg²/8 ≤ Md = Zp·fy/γm0"
          : hasArchWeb
            ? "Mu = qu·(S_arc/4)²/10 ≤ Md (trussed arch w/ diag. webs)"
            : "Mu = qu·(S/2)²/10 ≤ Md = Zp·fy/γm0",
      demandLabel: `Mu=${r2(trussMuKnm)} kN·m (qu=${r2(trussQuKnm)} kN/m)`,
      capacityLabel: `Md=${r2(trussMdKnm)} kN·m`,
      ratio: r2(chk02Ratio),
      ratioKind: "D/C",
      limitLabel: "≤ 1.00",
      status: chk02Pass ? "PASS" : "REVIEW_REQUIRED",
      recommendation: chk02Pass
        ? undefined
        : "Use heavier arch/rafter pipe (e.g. 60.3mm), add quarter-span struts/chord hangers, or reduce bay spacing. Note: tied-arch thrust action should be verified via 2D/3D FEA.",
    },
    {
      id: "chk-purlin",
      code: "CHK-03",
      title: "Longitudinal Purlin Bending & Deflection",
      standardRef: "IS 800:2007 Cl. 5.6.1 (Limit L/150)",
      formula: isContinuousPurlin
        ? `Mu = wu·s·L²/10 ≤ Md; δ = qL⁴/(145EI) cont. (${cropLoadOnPurlins ? "crop on purlins" : "crop on chord ties"})`
        : `Mu = wu·s·L²/10 ≤ Md; δ = 5qL⁴/(384EI) SS (${cropLoadOnPurlins ? "crop on purlins" : "crop on chord ties"})`,
      demandLabel: `Mu=${r2(purlinMuKnm)} kN·m, δ=${r2(purlinDeflMm)} mm`,
      capacityLabel: `Md=${r2(purlinMdKnm)} kN·m, δ_all=${r2(purlinAllowDeflMm)} mm`,
      ratio: r2(chk03Ratio),
      ratioKind: "D/C",
      limitLabel: "≤ 1.00",
      status: chk03Pass ? "PASS" : "REVIEW_REQUIRED",
      recommendation: chk03Pass
        ? undefined
        : "Upgrade purlin pipe OD/wall thickness (e.g. 48.3×2.0mm per NCPVS 2081), add an extra intermediate purlin line, or reduce bay spacing to 2.0–2.5m.",
    },
    {
      id: "chk-bearing",
      code: "CHK-04",
      title: "M15 Footing Soil Bearing Pressure",
      standardRef: "IS 456:2000 Cl. 34",
      formula:
        pierShape === "circular"
          ? "q_actual = (P_serv + W_pier) / (πD²/4) ≤ qa"
          : "q_actual = (P_serv + W_pier) / B² ≤ qa",
      demandLabel: `q_actual=${r2(bearingStressKpa)} kPa (${r2(pServiceKn)} kN)`,
      capacityLabel: `qa=${r2(soilBearingKpa)} kPa (${pierLabel})`,
      ratio: r2(chk04Ratio),
      ratioKind: "D/C",
      limitLabel: "≤ 1.00",
      status: chk04Pass ? "PASS" : "REVIEW_REQUIRED",
      recommendation: chk04Pass
        ? undefined
        : "Enlarge concrete footing pad width (e.g., 0.45×0.45m or 0.60×0.60m) and verify site soil bearing capacity via test pit.",
    },
    {
      id: "chk-uplift",
      code: "CHK-05",
      title: "Wind Uplift & Anchorage Factor of Safety",
      standardRef: "IS 875 (Part 3) Net Uplift",
      formula:
        pierShape === "circular"
          ? "FS = (W_pier + π·D·H·f_s) / T_uplift ≥ 1.50"
          : "FS = (W_pier + 4·B·H·f_s) / T_uplift ≥ 1.50",
      demandLabel: `T_uplift=${r2(netUpliftKn)} kN (service)`,
      capacityLabel: `R=${r2(upliftResistKn)} kN (W_pier=${r2(pierWeightKn)} kN [${deadWtPct}% dead], skin fs=${r2(soilSkinFrictionKpa)} kPa [${upliftFrictionSharePct}%], FS_dead=${r2(upliftDeadOnlyFs)})`,
      ratio: r2(upliftFs),
      ratioKind: "FS",
      limitLabel: "≥ 1.50",
      status: chk05Pass ? "PASS" : "REVIEW_REQUIRED",
      recommendation: !chk05Pass
        ? "Deepen footing to ≥ 0.75–1.00m, widen concrete pier (or Ø45cm NCPVS 2081 Annex 3), or add base anchor/deadman steel bars."
        : upliftFrictionSharePct > 50 && upliftDeadOnlyFs < 1.0
          ? `Note: ${upliftFrictionSharePct}% of uplift capacity relies on assumed soil skin friction (FS_dead=${r2(upliftDeadOnlyFs)}); verify site soil pullout or add deadman anchor.`
          : undefined,
    },
    {
      id: "chk-seismic",
      code: "CHK-06",
      title: "Seismic Base Shear & Column Lateral Flexure",
      standardRef: "NBC 105:2025 Cl. 6.1",
      formula: "V = Cd·W (Cd = Z·I·C/(Rμ·Ωu)); M_seis = (V/N)·H ≤ Md",
      demandLabel: `Vb=${r2(seismicBaseShearKn)} kN, Ms=${r2(colSeismicMomentKnm)} kN·m`,
      capacityLabel: `Md=${r2(colMdKnm)} kN·m (${numCols} cols, Z=${r2(seismicZoneZ)})`,
      ratio: r2(chk06Ratio),
      ratioKind: "D/C",
      limitLabel: "≤ 1.00",
      status: chk06Pass ? "PASS" : "REVIEW_REQUIRED",
      recommendation: chk06Pass
        ? undefined
        : "Add longitudinal/transverse X-bracing, increase column section, or verify fixed-base anchor moment resistance.",
    },
    {
      id: "chk-snow",
      code: "CHK-07",
      title: "Roof Snow & Dead Gravity Flexural Check",
      standardRef: "IS 875 (Part 4) Cl. 4",
      formula: "S_roof = μ·S0; wu = 1.5·(DL + S_roof); Mu ≤ Md",
      demandLabel: `S0=${r2(snowLoadKpa)} kPa, S_roof=${r2(roofSnowLoadKpa)} kPa, Mu=${r2(snowMuKnm)} kN·m`,
      capacityLabel: `Md=${r2(trussMdKnm)} kN·m (μ=${r2(snowShapeFactor)}, α=${r2(roofSlopeDeg)}°)`,
      ratio: r2(chk07Ratio),
      ratioKind: "D/C",
      limitLabel: "≤ 1.00",
      status: chk07Pass ? "PASS" : "REVIEW_REQUIRED",
      recommendation: chk07Pass
        ? undefined
        : "Steepen roof pitch (>30°), upgrade arch/rafter pipe, reduce bay spacing, or design for manual snow shedding.",
    },
    {
      id: "chk-connection",
      code: "CHK-08",
      title: "Eave Joint Bolt Shear & Site Weld Throat",
      standardRef: "IS 800:2007 Cl. 10.3 & 10.5",
      formula: "V_joint = max(Pu, 1.5·Tu) ≤ min(V_bolt, V_weld)",
      demandLabel: `V_joint=${r2(jointDemandKn)} kN`,
      capacityLabel: `Bolt ${boltsPerJoint}×M${boltDiameterMm}=${r2(boltCapKn)} kN; Weld ${weldLegMm}mm=${r2(weldCapKn)} kN`,
      ratio: r2(chk08Ratio),
      ratioKind: "D/C",
      limitLabel: "≤ 1.00",
      status: chk08Pass ? "PASS" : "REVIEW_REQUIRED",
      recommendation: chk08Pass
        ? undefined
        : "Upgrade bolt diameter (M12/M16), add extra bolts/gusset U-clamp, or increase fillet weld leg to 4–5mm.",
    },
  ];

  const passedCount = checks.filter((c) => c.status === "PASS").length;
  const reviewCount = checks.length - passedCount;
  const fabrication = input.stockCuttingPlans ? {
    minimumJointCount: input.stockCuttingPlans.reduce((n, p) => n + p.minimumJointCount, 0),
    overlengthMemberCount: input.stockCuttingPlans.reduce((n, p) => n + p.splicedMemberCount, 0),
    stockLengthsM: [...new Set(input.stockCuttingPlans.map(p => p.stockLengthM))],
    requiresConnectionReview: input.stockCuttingPlans.some(p => p.requiresSplicing),
  } : undefined;

  return {
    basis: {
      district: input.district || "Kaski",
      fieldType,
      pipeMaterialType: input.pipeMaterialType,
      steelFyMpa,
      youngsModulusMpa,
      basicWindSpeedMs: r2(basicWindSpeedMs),
      windSource,
      windElevationConflict,
      riskFactorK1: r2(riskFactorK1),
      terrainCategory,
      terrainFactorK2: r2(terrainFactorK2),
      topographyK3: r2(topographyK3),
      designWindSpeedMs: r2(designWindSpeedMs),
      designWindPressureKpa: r3(designWindPressureKpa),
      soilBearingKpa: r2(soilBearingKpa),
      soilSkinFrictionKpa: r2(soilSkinFrictionKpa),
      pierShape,
      pierSizeM: r2(pierSizeM),
      pitSizeM: r2(pitSizeM),
      foundationDepthM: r2(foundationDepthM),
      topVentHeightM: r2(topVentHeightM),
      hasSidewallCladding: input.hasSidewallCladding,
      seismicZoneZ: r2(seismicZoneZ),
      seismicCoeffCd: r3(seismicCoeffCd),
      soilType,
      importanceFactorI: r2(importanceFactorI),
      ductilityFactorRmu: r2(ductilityFactorRmu),
      overstrengthFactorOmegau: r2(overstrengthFactorOmegau),
      fundamentalPeriodS: r3(fundamentalPeriodS),
      spectralShapeCh: r3(spectralShapeCh),
      seismicMatchedUnit,
      seismicSource,
      snowLoadKpa: r2(snowLoadKpa),
      snowShapeFactor: r2(snowShapeFactor),
      siteElevationM,
      snowSource,
      cropLoadOnPurlins,
      boltDiameterMm,
      boltsPerJoint,
      weldLegMm,
    },
    sections: {
      column: colSec,
      truss: trussSec,
      bottomChord: bottomChordSec,
      purlin: purlinSec,
      bracing: bracingSec,
    },
    loads: {
      deadLoadKpa: r3(deadLoadKpa),
      cropLiveLoadKpa: r3(cropLiveLoadKpa),
      roofSnowLoadKpa: r3(roofSnowLoadKpa),
      windRoofPressureKpa: r3(windRoofPressureKpa),
      windRoofUpliftKpa: r3(windRoofUpliftKpa),
      windWallPressureKpa: r3(windWallPressureKpa),
      seismicWeightKn: r2(seismicWeightKn),
      seismicBaseShearKn: r2(seismicBaseShearKn),
      tributaryAreaM2: r2(tributaryAreaM2),
      upliftDeadOnlyFs: r2(upliftDeadOnlyFs),
      upliftFrictionSharePct,
    },
    checks,
    passedCount,
    reviewCount,
    overallStatus:
      reviewCount === 0 && !windElevationConflict && !fabrication?.requiresConnectionReview
        ? "PRELIMINARY_PASS"
        : "REVIEW_REQUIRED",
    fabrication,
    disclaimers: [
      ...(fabrication?.requiresConnectionReview ? [
        `Stock-length review: ${fabrication.overlengthMemberCount} members/runs exceed their selected ${fabrication.stockLengthsM.join("/")} m stock, requiring at least ${fabrication.minimumJointCount} stock joints. Cutting positions are indicative only. The eave bolt/weld check does not validate these member splices, gussets, overlaps, clamp capacities or their costs. A centre joint or king post alone is not evidence of adequate support.`,
      ] : []),
      ...(windElevationConflict
        ? [
            `NBC 104 Wind/Elevation Conflict: Site elevation (${siteElevationM} m a.s.l. > 3,000 m) falls in Nepal's higher mountain wind zone (55 m/s), but basic wind speed is set to ${r2(basicWindSpeedMs)} m/s — verify site wind speed before stamping.`,
          ]
        : []),
      "PRELIMINARY SCREENING ONLY — Does not replace full 3D finite-element analysis, detailed gusset/weld design, or geotechnical soil testing.",
      "Verify exact municipality seismic Z in NBC 105:2025 Annex C, wind zone/exposure in NBC 104 (47 vs 55 m/s, incl. Kali Gandaki valley), and locality snow in NBC 106 / IS 875 Pt 4. Formal stamp by a licensed NEC-registered Civil/Structural Engineer is required before construction.",
      "Assumed IS 1161 YSt-210 steel grade (fy = 210 MPa), soil bearing (100 kPa), Grade 4.6 eave bolts, site fillet welds (fu = 330 MPa, γmw = 1.50), and uplift soil skin friction (default 10 kPa; set to 0 for dead-weight-only check). Standard tunnel footing (30cm×60cm) differs from NCPVS 2081 Annex 3 Naturally Ventilated Greenhouse norms (45cm dia × 75–100cm pier + 0.8–1.0m top vent).",
    ],
  };
}
