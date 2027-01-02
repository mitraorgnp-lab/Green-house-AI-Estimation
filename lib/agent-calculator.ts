import { DEFAULT_AGENT_CATALOG } from "./default-agent-catalog";
import {
  amountInNepaleseWords,
  amountInNepaliWordsDevanagari,
  formatNPR,
  formatNPRLocalized,
  sqmToSqft,
  toDevanagariDigits,
} from "./nepal-format";
import {
  translateCatalogItemName,
  translateMeshCategory,
  translatePipeMaterial,
  translatePolymerCategory,
  translateSpecLabel,
  type AppLang,
} from "./nepal-i18n";
import { optimizePipeCuttingStock, type PipeCutMember, type PipeCuttingPlanResult } from "./pipe-cutting-stock";
import type { MasterCatalog, PipeMaterialType, SensorMasterDTO } from "./types";

interface SpecPipeRef {
  id: string;
  role: string;
  odMm: number;
  thicknessMm: number;
}

const AGENT_SPEC_PIPES: Record<
  AgentSpecTier,
  Record<
    PipeMaterialType,
    {
      column: SpecPipeRef;
      arch: SpecPipeRef;
      bottomChord: SpecPipeRef;
      purlin: SpecPipeRef;
      bracing: SpecPipeRef;
      door: SpecPipeRef;
    }
  >
> = {
  "low-cost-tunnel": {
    "GI Pipe": {
      column: { id: "default-gi-col", role: "Main Column", odMm: 60.3, thicknessMm: 2.0 },
      arch: { id: "default-gi-arch", role: "Arch / Truss", odMm: 48.3, thicknessMm: 2.0 },
      bottomChord: { id: "default-gi-arch", role: "Arch / Truss", odMm: 48.3, thicknessMm: 2.0 },
      purlin: { id: "default-gi-purlin", role: "Purlin", odMm: 33.7, thicknessMm: 2.0 },
      bracing: { id: "default-gi-brace", role: "Bracing", odMm: 33.7, thicknessMm: 2.0 },
      door: { id: "default-gi-door", role: "Door Frame", odMm: 40.0, thicknessMm: 2.0 },
    },
    "MS Pipe": {
      column: { id: "default-ms-col", role: "Main Column", odMm: 60.3, thicknessMm: 2.0 },
      arch: { id: "default-ms-arch", role: "Arch / Truss", odMm: 48.3, thicknessMm: 2.0 },
      bottomChord: { id: "default-ms-arch", role: "Arch / Truss", odMm: 48.3, thicknessMm: 2.0 },
      purlin: { id: "default-ms-purlin", role: "Purlin", odMm: 33.7, thicknessMm: 2.0 },
      bracing: { id: "default-ms-brace", role: "Bracing", odMm: 33.7, thicknessMm: 2.0 },
      door: { id: "default-ms-door", role: "Door Frame", odMm: 40.0, thicknessMm: 2.0 },
    },
  },
  "govt-nvgh-2081": {
    "GI Pipe": {
      column: { id: "default-gi-col-nvgh", role: "Main Column", odMm: 76.1, thicknessMm: 2.0 },
      arch: { id: "default-gi-arch", role: "Arch / Truss", odMm: 48.3, thicknessMm: 2.0 },
      bottomChord: { id: "default-gi-chord-nvgh", role: "Arch / Truss", odMm: 60.3, thicknessMm: 2.0 },
      purlin: { id: "default-gi-purlin-nvgh", role: "Purlin", odMm: 48.3, thicknessMm: 2.0 },
      bracing: { id: "default-gi-brace-nvgh", role: "Bracing", odMm: 33.7, thicknessMm: 2.0 },
      door: { id: "default-gi-door", role: "Door Frame", odMm: 40.0, thicknessMm: 2.0 },
    },
    "MS Pipe": {
      column: { id: "default-ms-col-nvgh", role: "Main Column", odMm: 76.1, thicknessMm: 2.0 },
      arch: { id: "default-ms-arch", role: "Arch / Truss", odMm: 48.3, thicknessMm: 2.0 },
      bottomChord: { id: "default-ms-chord-nvgh", role: "Arch / Truss", odMm: 60.3, thicknessMm: 2.0 },
      purlin: { id: "default-ms-purlin-nvgh", role: "Purlin", odMm: 48.3, thicknessMm: 2.0 },
      bracing: { id: "default-ms-brace-nvgh", role: "Bracing", odMm: 33.7, thicknessMm: 2.0 },
      door: { id: "default-ms-door", role: "Door Frame", odMm: 40.0, thicknessMm: 2.0 },
    },
  },
};

export function resolveSpecPipe(
  pipes: MasterCatalog["pipes"],
  materialType: PipeMaterialType,
  spec: SpecPipeRef
) {
  // 1. Explicit canonical product ID match (strictly order-independent)
  const byId = pipes.find((p) => p.id === spec.id && p.isActive);
  if (byId) return byId;

  // 2. Deterministic exact-spec dimension match (supports DB rows with cuid IDs regardless of sort order;
  //    requires both OD and wall thickness tolerance so 76.1x2.9 never masquerades as 76.1x2.0)
  const dimMatches = pipes
    .filter(
      (p) =>
        p.materialType === materialType &&
        p.usageRole === spec.role &&
        p.isActive &&
        Math.abs(p.outerDiameterMm - spec.odMm) <= 1.5 &&
        Math.abs(p.thicknessMm - spec.thicknessMm) <= 0.35
    )
    .sort((a, b) => {
      const scoreA =
        Math.abs(a.outerDiameterMm - spec.odMm) * 10 +
        Math.abs(a.thicknessMm - spec.thicknessMm);
      const scoreB =
        Math.abs(b.outerDiameterMm - spec.odMm) * 10 +
        Math.abs(b.thicknessMm - spec.thicknessMm);
      if (Math.abs(scoreA - scoreB) > 1e-6) return scoreA - scoreB;
      return a.id.localeCompare(b.id);
    });
  if (dimMatches.length > 0) return dimMatches[0];

  // 3. Canonical default fallback (protects existing dealers on legacy saved catalogs)
  const canonical = DEFAULT_AGENT_CATALOG.pipes.find((p) => p.id === spec.id);
  if (canonical) return canonical;

  // 4. Final deterministic safety fallback (never depends on array ordering)
  const roleMatches = pipes
    .filter((p) => p.materialType === materialType && p.usageRole === spec.role && p.isActive)
    .sort((a, b) => a.outerDiameterMm - b.outerDiameterMm || a.id.localeCompare(b.id));
  if (roleMatches.length > 0) return roleMatches[0];

  return [...pipes].sort((a, b) => a.outerDiameterMm - b.outerDiameterMm || a.id.localeCompare(b.id))[0];
}

export type AgentTopShape = "Curve" | "InverseV";
export type AgentSpecTier = "low-cost-tunnel" | "govt-nvgh-2081";

export interface SelectedSensorQty {
  sensorId: string;
  qty: number;
}

export interface IrrigationCostComponent {
  code: string;
  description: string;
  quantity: number;
  unit: string;
  rateNPR: number;
  amountNPR: number;
}

export interface AgentEstimationInput {
  location: string;
  lengthM: number;
  widthM: number;
  gutterHeightM: number;
  ridgeHeightM: number;
  columnSpacingM: number; // <= 3.0m

  // Dams (Raised crop beds / ड्याङ) & pathway gaps
  damWidthM: number; // default 1.0 m
  damGapCm: number;  // default 40 cm

  // Top Geometry & Polymer
  specTier?: AgentSpecTier;
  pierShape?: "square" | "circular";
  pierDiameterOrWidthM?: number;
  pierDepthM?: number;
  topVentHeightM?: number;
  topVentSides?: 1 | 2;
  topShape: AgentTopShape; // "Curve" | "InverseV"
  roofSlopeDeg?: number; // When set (e.g. 45°), auto-computes rise, ridge height & roof surface from slope
  pipeMaterialType: PipeMaterialType; // "GI Pipe" | "MS Pipe"
  polymerId: string;
  polymerExtraAllowancePct?: number; // extra % for bending, tightening, anchoring

  // Jali / Mesh (Optional — "NONE" means no jali)
  jaliId: string; // "NONE" or MeshMaster.id
  sidewallNetHeightM: number;

  // Tier 1 Hardware, Curtains, Roof Protection & Farm Add-Ons (all optional)
  includeHardwareKit?: boolean;
  includeRollupCurtains?: boolean;
  includeInternalShade?: boolean;
  includeAntiHailNet?: boolean;
  includeFogger?: boolean;
  waterTankLiters?: 0 | 1000 | 2000;
  transportNPR?: number;

  // Irrigation, Motor & Auto Mixture
  includeIrrigation: boolean;
  dripLinesPerDam: number; // default 2
  includeMotor: boolean;
  includeAutoMixture: boolean;

  // Multi-select Sensors
  selectedSensors: SelectedSensorQty[];

  // Lumpsum / लमसम् (small irons, थाक्रा, wire, misc consumables without itemized details)
  lumpsumNPR: number;
  lumpsumNote?: string;

  // Tax & Installation
  includeVat: boolean;
  vatRatePercent?: number;
  lang?: AppLang;
}

export interface AgentLineBreakdown {
  id: string;
  label: string;
  detail: string;
  qtyLabel: string;
  unitRateLabel: string;
  amountNPR: number;
}

export interface AgentHardwareItem {
  code:
    | "HW-01"
    | "HW-02"
    | "HW-03"
    | "HW-04"
    | "HW-05"
    | "HW-06"
    | "HW-07"
    | "HW-08";
  label: string;
  quantity: number;
  unit: string;
  rateNPR: number;
  amountNPR: number;
  note: string;
}

export interface AgentPipeGroupBreakdown {
  code: "ST-01" | "ST-02" | "ST-02b" | "ST-03" | "ST-04" | "ST-05";
  label: string;
  pipeName: string;
  unit: string;
  pcs: number;
  meters: number;
  weightKg: number;
  rateNPR: number;
  amountNPR: number;
  note: string;
  cuttingPlan: PipeCuttingPlanResult;
}

export interface AgentEstimationResult {
  // Area & Dams
  areaSqm: number;
  areaSqft: number;
  numDams: number;
  damWidthM: number;
  damGapCm: number;
  damLengthM: number;
  totalDamAreaSqm: number;
  effectivePlantingPct: number;
  bedFitWarning?: string;

  // Structure: Pipes + M15 मसला
  numBaysLength: number;
  effectiveBaySpacingM: number;
  numSpansWidth: number;
  spanWidthM: number;
  totalColumns: number;
  totalPipeLengthM: number;
  totalPipes6mPcs: number;
  pipesCostNPR: number;
  m15FootingsCount: number;
  m15ConcreteVolumeM3: number;
  m15CementBags: number;
  m15CostNPR: number;

  // Top Polymer (Curve vs Inverse V + bending/tightening allowance)
  topShape: AgentTopShape;
  roofSlopeDeg: number;
  roofRiseM: number;
  effectiveRidgeHeightM: number;
  roofSurfaceWidthM: number;
  netPolymerAreaSqm: number;
  extraBendingTighteningSqm: number;
  extraAllowancePct: number;
  totalPolymerAreaSqm: number;
  polymerName: string;
  polymerCategory: string; // "Seal Polymer" | "UV Polymer"
  polymerSpecLabel: string; // e.g. "200 GSM" or "200 micron"
  polymerRatePerSqmNPR: number;
  polymerRollWidthM: number;
  requiredPolymerWidthM: number;
  polymerNeedsSeam: boolean;
  polymerCostNPR: number;

  // Jali / Insect or Shade Net (optional)
  hasJali: boolean;
  jaliName: string;
  jaliCategory: string;
  jaliAreaSqm: number;
  jaliRatePerSqmNPR: number;
  jaliCostNPR: number;

  // Irrigation, Motor & Auto Mixture
  dripLateralMeters: number;
  irrigationCostNPR: number;
  irrigationComponents: IrrigationCostComponent[];
  foggerComponents: IrrigationCostComponent[];
  motorCostNPR: number;
  autoMixtureCostNPR: number;

  // Multi-select Sensors
  sensorLines: Array<{
    id: string;
    name: string;
    category: string;
    unit: string;
    qty: number;
    rateNPR: number;
    amountNPR: number;
  }>;
  sensorsSubtotalNPR: number;

  // Lumpsum & Installation
  hardwareItems: AgentHardwareItem[];
  hardwareSubtotalNPR: number;
  rollupCurtainPolymerSqm: number;
  rollupCurtainCostNPR: number;
  internalShadeSqm: number;
  internalShadeCostNPR: number;
  antiHailNetSqm: number;
  antiHailNetCostNPR: number;
  foggerNozzlesCount: number;
  foggerPipeMeters: number;
  foggerCostNPR: number;
  waterTankLiters: 0 | 1000 | 2000;
  waterTankCostNPR: number;
  transportNPR: number;
  lumpsumNPR: number;
  installationRatePerSqmNPR: number;
  installationCostNPR: number;

  // Totals
  subTotalNPR: number;
  vatEnabled: boolean;
  vatRatePercent: number;
  vatAmountNPR: number;
  grandTotalNPR: number;
  costPerSqmNPR: number;
  costPerSqftNPR: number;
  amountInWords: string;

  // Structured Summary Lines for display/print
  lineItems: AgentLineBreakdown[];

  // Exact structural & cladding takeoff inputs used by the Measurement Book (MB)
  structuralTakeoff: {
    specTier: AgentSpecTier;
    pierShape: "square" | "circular";
    topVentHeightM: number;
    topVentSides: 1 | 2;
    hasArchWebStruts: boolean;
    archWebStrutsNetM: number;
    sidewallRailNetM: number;
    topVentSteelNetM: number;
    topVentNetAreaSqm: number;
    topVentNetMeshName: string;
    topVentPolymerExtraSqm: number;
    jaliSidewallGableAreaSqm: number;
    pitLengthM: number;
    pitBreadthM: number;
    pitDepthM: number;
    pierLengthM: number;
    pierBreadthM: number;
    pierDepthM: number;
    columnPipeName: string;
    columnPipeOdMm: number;
    columnPipeThicknessMm: number;
    trussPipeName: string;
    trussPipeOdMm: number;
    trussPipeThicknessMm: number;
    bottomChordPipeName: string;
    bottomChordPipeOdMm: number;
    bottomChordPipeThicknessMm: number;
    purlinPipeName: string;
    purlinPipeOdMm: number;
    purlinPipeThicknessMm: number;
    bracingPipeName: string;
    bracingPipeOdMm: number;
    bracingPipeThicknessMm: number;
    doorPipeName: string;
    doorPipeOdMm: number;
    doorPipeThicknessMm: number;
    numFrames: number;
    roofSpanArcOrSlopeM: number;
    columnPipeNetM: number;
    archAndTrussNetM: number;
    purlinLinesCount: number;
    longitudinalPurlinNetM: number;
    endWallGirtsNetM: number;
    bracingNetM: number;
    doorFrameNetM: number;
    trussWebsNetM: number;
    installedSteelWeightKg: number;
    pipeGroups: AgentPipeGroupBreakdown[];
    pipeWastagePct: number;
    effectivePolymerAllowancePct: number;
    jaliSidewallNetM2: number;
    jaliGableNetM2: number;
    jaliOverlapPct: number;
    effectiveSidewallNetHeightM: number;
  };
}

function round2(n: number): number {
  return Math.round((n + (n >= 0 ? 1e-9 : -1e-9)) * 100) / 100;
}

export function calculateAgentEstimation(
  input: AgentEstimationInput,
  catalog: MasterCatalog
): AgentEstimationResult {
  const lang: AppLang = input.lang === "ne" ? "ne" : "en";
  const isNe = lang === "ne";
  const lengthM = Math.max(2, Number(input.lengthM) || 0);
  const widthM = Math.max(2, Number(input.widthM) || 0);
  const gutterHeightM = Math.max(1.8, Number(input.gutterHeightM) || 3.0);
  const columnSpacingM = Math.min(3.0, Math.max(1.5, Number(input.columnSpacingM) || 3.0));

  const areaSqm = round2(lengthM * widthM);
  const areaSqft = round2(sqmToSqft(areaSqm));
  const perimeterM = round2(2 * (lengthM + widthM));

  // =========================================================================
  // 1. DAMS (Raised Crop Beds / ड्याङ) & GAP AUTO-CALCULATION (Integer mm)
  // =========================================================================
  const damWidthM = Math.max(0.4, Number(input.damWidthM) || 1.0);
  const damGapCm = Math.max(15, Number(input.damGapCm) || 40);
  const widthMm = Math.round(widthM * 1000);
  const damWidthMm = Math.round(damWidthM * 1000);
  const damGapMm = Math.round(damGapCm * 10);

  // N dams + (N + 1) gaps (including walkway gap along outer walls) <= widthM
  const rawDams = Math.floor((widthMm - damGapMm) / (damWidthMm + damGapMm));
  const numDams = Math.max(0, rawDams);
  const bedFitWarning =
    numDams === 0
      ? isNe
        ? `ड्याङको चौडाइ (${toDevanagariDigits(damWidthM.toFixed(2))} मि.) + दुवैतिरको बाटो (${toDevanagariDigits(((2 * damGapCm) / 100).toFixed(2))} मि.) ग्रीनहाउसको चौडाइ (${toDevanagariDigits(widthM.toFixed(2))} मि.) भन्दा बढी भयो। ड्याङ वा बाटो घटाउनुहोस्।`
        : `Bed width (${damWidthM.toFixed(2)}m) + 2× walkway (${((2 * damGapCm) / 100).toFixed(2)}m) exceeds greenhouse width (${widthM.toFixed(2)}m). Reduce bed width or gap.`
      : undefined;
  const damLengthM = round2(Math.max(1, lengthM - 1.0)); // 0.5m turning space each end
  const totalDamAreaSqm = round2(numDams * damWidthM * damLengthM);
  const effectivePlantingPct = round2(Math.min(100, (totalDamAreaSqm / areaSqm) * 100));

  // =========================================================================
  // 2. PIPES + M15 मसला (CONCRETE FOOTINGS) & 45° ROOF SLOPE GEOMETRY
  // =========================================================================
  const numBaysLength = Math.max(1, Math.ceil(lengthM / columnSpacingM));
  const effectiveBaySpacingM = round2(lengthM / numBaysLength);
  const numPillarLinesLength = numBaysLength + 1;
  const numSpansWidth = Math.max(1, Math.ceil(widthM / 8.0));
  const spanWidthM = round2(widthM / numSpansWidth);
  const totalColumns = numPillarLinesLength * (numSpansWidth + 1);

  const halfSpan = spanWidthM / 2;
  let riseExactM: number;
  let riseM: number;
  let effectiveRidgeHeightM: number;
  let roofSlopeDeg: number;
  let roofSpanExactM: number;
  let roofSpanArcOrSlopeM: number;
  let gableAreaPerSpanExactM2: number;

  if (input.roofSlopeDeg && input.roofSlopeDeg > 0 && input.roofSlopeDeg < 75) {
    // 45° (or specified angle) slope drives rise, ridge height, pipes, polymer & gable area
    roofSlopeDeg = round2(input.roofSlopeDeg);
    const rad = (roofSlopeDeg * Math.PI) / 180;
    if (input.topShape === "InverseV") {
      riseExactM = halfSpan * Math.tan(rad);
      riseM = round2(riseExactM);
      effectiveRidgeHeightM = round2(gutterHeightM + riseExactM);
      roofSpanExactM = 2 * Math.hypot(halfSpan, riseExactM);
      roofSpanArcOrSlopeM = round2(roofSpanExactM);
      gableAreaPerSpanExactM2 = 0.5 * spanWidthM * riseExactM;
    } else {
      // Circular arch with exact eave tangent slope = roofSlopeDeg (central angle = 2 * rad)
      const R = halfSpan / Math.sin(rad);
      const theta = 2 * rad;
      riseExactM = R * (1 - Math.cos(rad));
      riseM = round2(riseExactM);
      effectiveRidgeHeightM = round2(gutterHeightM + riseExactM);
      roofSpanExactM = R * theta;
      roofSpanArcOrSlopeM = round2(roofSpanExactM);
      gableAreaPerSpanExactM2 = 0.5 * R * R * (theta - Math.sin(theta));
    }
  } else {
    const manualRidge = Math.max(gutterHeightM + 0.5, Number(input.ridgeHeightM) || 4.5);
    effectiveRidgeHeightM = round2(manualRidge);
    riseExactM = effectiveRidgeHeightM - gutterHeightM;
    riseM = round2(riseExactM);
    if (input.topShape === "InverseV") {
      roofSlopeDeg = round2((Math.atan2(riseExactM, halfSpan) * 180) / Math.PI);
      roofSpanExactM = 2 * Math.hypot(halfSpan, riseExactM);
      roofSpanArcOrSlopeM = round2(roofSpanExactM);
      gableAreaPerSpanExactM2 = 0.5 * spanWidthM * riseExactM;
    } else if (riseExactM <= halfSpan) {
      const c = spanWidthM;
      const h = riseExactM;
      const R = h / 2 + (c * c) / (8 * h);
      const theta = 4 * Math.atan((2 * h) / c);
      roofSlopeDeg = round2(((theta / 2) * 180) / Math.PI);
      roofSpanExactM = R * theta;
      roofSpanArcOrSlopeM = round2(roofSpanExactM);
      gableAreaPerSpanExactM2 = 0.5 * R * R * (theta - Math.sin(theta));
    } else {
      // Tall arch (> semicircular rise): semi-ellipse matching CAD drawing
      const a = halfSpan;
      const b = riseExactM;
      roofSlopeDeg = 90;
      roofSpanExactM =
        (Math.PI * (3 * (a + b) - Math.sqrt((3 * a + b) * (a + 3 * b)))) / 2;
      roofSpanArcOrSlopeM = round2(roofSpanExactM);
      gableAreaPerSpanExactM2 = (Math.PI * a * b) / 2;
    }
  }
  const roofSurfaceWidthExactM = roofSpanExactM * numSpansWidth;
  const roofSurfaceWidthM = round2(roofSurfaceWidthExactM);

  const specTier: AgentSpecTier = input.specTier ?? "low-cost-tunnel";
  const isNvgh = specTier === "govt-nvgh-2081";
  const pierShape: "square" | "circular" =
    input.pierShape ?? (isNvgh ? "circular" : "square");
  const pierDim = round2(
    Math.min(0.8, Math.max(0.25, Number(input.pierDiameterOrWidthM) || (isNvgh ? 0.45 : 0.3)))
  );
  const resolvedPierDepthM = round2(
    Math.min(1.5, Math.max(0.45, Number(input.pierDepthM) || (isNvgh ? 0.9 : 0.6)))
  );
  const topVentHeightM = round2(
    input.topVentHeightM !== undefined
      ? Math.min(1.5, Math.max(0, Number(input.topVentHeightM) || 0))
      : isNvgh
        ? 0.9
        : 0
  );
  const topVentSides: 1 | 2 = input.topVentSides === 2 ? 2 : 1;
  const includeRollupCurtains = Boolean(input.includeRollupCurtains);
  const hasJali = Boolean(input.jaliId && input.jaliId !== "NONE");

  const specPipes =
    AGENT_SPEC_PIPES[specTier]?.[input.pipeMaterialType] ??
    AGENT_SPEC_PIPES["low-cost-tunnel"]["GI Pipe"];

  const columnSpec =
    !isNvgh && lengthM > 50
      ? AGENT_SPEC_PIPES["govt-nvgh-2081"][input.pipeMaterialType].column
      : specPipes.column;
  const colPipe = resolveSpecPipe(catalog.pipes, input.pipeMaterialType, columnSpec);
  const archPipe = resolveSpecPipe(catalog.pipes, input.pipeMaterialType, specPipes.arch);
  const chordPipe = resolveSpecPipe(catalog.pipes, input.pipeMaterialType, specPipes.bottomChord);
  const purlinPipe = resolveSpecPipe(catalog.pipes, input.pipeMaterialType, specPipes.purlin);
  const bracePipe = resolveSpecPipe(catalog.pipes, input.pipeMaterialType, specPipes.bracing);
  const doorPipe = resolveSpecPipe(catalog.pipes, input.pipeMaterialType, specPipes.door);
  const hasDistinctChordPipe = Boolean(
    isNvgh &&
      chordPipe &&
      archPipe &&
      (chordPipe.id !== archPipe.id ||
        Math.abs(chordPipe.outerDiameterMm - archPipe.outerDiameterMm) > 0.5)
  );

  const pitLengthM = round2(pierDim + 0.15);
  const pitBreadthM = round2(pierDim + 0.15);
  const pitDepthM = resolvedPierDepthM;
  const pierLengthM = pierDim;
  const pierBreadthM = pierDim;
  const pierDepthM = resolvedPierDepthM;
  const pipeWastagePct = catalog.settings.pipeWastagePercent ?? 5;
  const wastageMul = 1 + pipeWastagePct / 100;

  const singleColLenM = gutterHeightM + pitDepthM;
  const colNetM = totalColumns * singleColLenM;
  const nFramesTotal = numPillarLinesLength * numSpansWidth;
  const hasArchWebStruts = Boolean(
    isNvgh && input.topShape === "Curve" && spanWidthM >= 6.0
  );
  const archWebStrutLenM = Math.hypot(spanWidthM / 4, riseExactM * 0.72);
  const archWebStrutsNetM = hasArchWebStruts
    ? round2(nFramesTotal * 2 * archWebStrutLenM)
    : 0;
  const diagonalWebsPerFrameM =
    input.topShape === "InverseV" ? 2 * Math.hypot(spanWidthM / 4, riseExactM / 2) : 0;
  const trussWebsNetM = nFramesTotal * diagonalWebsPerFrameM;
  const archNetM =
    nFramesTotal *
    (roofSpanExactM + spanWidthM + riseExactM + diagonalWebsPerFrameM);
  const purlinLines = numSpansWidth + (numSpansWidth + 1) + numSpansWidth * 2;
  const longitudinalPurlinNetM = purlinLines * lengthM;
  const sidewallRailNetM =
    isNvgh && (hasJali || includeRollupCurtains) ? round2(4 * lengthM) : 0;
  const endWallGirtsNetM = round2(2 * widthM * 2 + sidewallRailNetM);
  const topVentSteelNetM =
    topVentHeightM > 0
      ? round2(nFramesTotal * topVentHeightM + numSpansWidth * lengthM)
      : 0;
  const purlinNetM = longitudinalPurlinNetM + endWallGirtsNetM + topVentSteelNetM;
  const braceNetM =
    4 * Math.hypot(effectiveBaySpacingM, gutterHeightM) +
    4 * numSpansWidth * Math.hypot(effectiveBaySpacingM, roofSpanExactM / 2) +
    archWebStrutsNetM;
  const numDoors = areaSqm > 500 ? 2 : 1;
  const doorFrameNetM = numDoors * 14.0;

  const pipeCuttingCost = (pipe: typeof colPipe, members: PipeCutMember[]) => {
    const stdLen = pipe?.standardLengthM || 6.0;
    const plan = optimizePipeCuttingStock({
      members,
      stockLengthM: stdLen,
      wastagePercent: pipeWastagePct,
    });
    const pcs = plan.totalStockPcs;
    const meters = plan.totalPurchasedM;
    const weightKg = round2(meters * (pipe?.weightPerMeterKg ?? 0));
    const rateNPR = pipe?.rateNPR ?? 0;
    let cost = 0;
    if (pipe) {
      if (pipe.unit === "pcs") cost = pcs * pipe.rateNPR;
      else if (pipe.unit === "meter") cost = meters * pipe.rateNPR;
      else cost = weightKg * pipe.rateNPR;
    }
    return {
      pcs,
      meters,
      weightKg,
      rateNPR,
      cost: round2(cost),
      noteSuffix: plan.summaryNote,
      plan,
    };
  };

  const chordNetM = hasDistinctChordPipe ? nFramesTotal * spanWidthM : 0;
  const archOnlyNetM = archNetM - chordNetM;
  const colMembers: PipeCutMember[] = [
    { label: "Main Column", lengthM: singleColLenM, count: totalColumns },
  ];
  const archMembers: PipeCutMember[] =
    input.topShape === "InverseV"
      ? [
          { label: "Gable Rafter", lengthM: roofSpanExactM / 2, count: nFramesTotal * 2 },
          ...(hasDistinctChordPipe
            ? []
            : [{ label: "Tie Beam", lengthM: spanWidthM, count: nFramesTotal }]),
          { label: "King Post", lengthM: riseExactM, count: nFramesTotal },
          {
            label: "Diagonal Web",
            lengthM: Math.hypot(spanWidthM / 4, riseExactM / 2),
            count: nFramesTotal * 2,
          },
        ]
      : [
          { label: "Arch Hoop", lengthM: roofSpanExactM, count: nFramesTotal },
          ...(hasDistinctChordPipe
            ? []
            : [{ label: "Chord Tie", lengthM: spanWidthM, count: nFramesTotal }]),
          { label: "Vertical Strut", lengthM: riseExactM, count: nFramesTotal },
        ];
  const chordMembers: PipeCutMember[] = hasDistinctChordPipe
    ? [{ label: "Bottom Chord Tie", lengthM: spanWidthM, count: nFramesTotal }]
    : [];
  const purlinMembers: PipeCutMember[] = [
    { label: "Longitudinal Purlin", lengthM, count: purlinLines, allowSplice: true },
    { label: "End-Wall Girt", lengthM: spanWidthM, count: 4 * numSpansWidth },
    ...(sidewallRailNetM > 0
      ? [{ label: "Sidewall Curtain/Apron Rail", lengthM, count: 4, allowSplice: true }]
      : []),
    ...(topVentHeightM > 0
      ? [
          {
            label: "Top Vent Riser Post",
            lengthM: topVentHeightM,
            count: nFramesTotal,
          },
          {
            label: "Top Vent Ridge Runner",
            lengthM,
            count: numSpansWidth,
            allowSplice: true,
          },
        ]
      : []),
  ];
  const braceMembers: PipeCutMember[] = [
    {
      label: "Wall Diagonal Brace",
      lengthM: Math.hypot(effectiveBaySpacingM, gutterHeightM),
      count: 4,
    },
    {
      label: "Roof Diagonal Brace",
      lengthM: Math.hypot(effectiveBaySpacingM, roofSpanExactM / 2),
      count: 4 * numSpansWidth,
    },
    ...(hasArchWebStruts
      ? [
          {
            label: "Arch Diagonal Web Strut",
            lengthM: archWebStrutLenM,
            count: nFramesTotal * 2,
          },
        ]
      : []),
  ];
  const doorMembers: PipeCutMember[] = [
    { label: "Door Jamb", lengthM: 2.2, count: 2 * numDoors },
    { label: "Door Stile", lengthM: 2.1, count: 2 * numDoors },
    { label: "Door Header", lengthM: 1.8, count: numDoors },
    { label: "Door Rail", lengthM: 0.9, count: 4 * numDoors },
  ];

  const colCalc = pipeCuttingCost(colPipe, colMembers);
  const archCalc = pipeCuttingCost(archPipe, archMembers);
  const chordCalc = hasDistinctChordPipe ? pipeCuttingCost(chordPipe, chordMembers) : null;
  const purlinCalc = pipeCuttingCost(purlinPipe, purlinMembers);
  const braceCalc = pipeCuttingCost(bracePipe, braceMembers);
  const doorCalc = pipeCuttingCost(doorPipe, doorMembers);

  const installedSteelWeightKg = round2(
    colNetM * (colPipe?.weightPerMeterKg ?? 0) +
      (hasDistinctChordPipe
        ? archOnlyNetM * (archPipe?.weightPerMeterKg ?? 0) +
          chordNetM * (chordPipe?.weightPerMeterKg ?? 0)
        : archNetM * (archPipe?.weightPerMeterKg ?? 0)) +
      purlinNetM * (purlinPipe?.weightPerMeterKg ?? 0) +
      braceNetM * (bracePipe?.weightPerMeterKg ?? 0) +
      doorFrameNetM * (doorPipe?.weightPerMeterKg ?? 0)
  );

  const colPipeLabel = translateCatalogItemName(
    colPipe?.name ?? `${input.pipeMaterialType} 60mm`,
    lang
  );
  const archPipeLabel = translateCatalogItemName(
    archPipe?.name ?? `${input.pipeMaterialType} 48mm`,
    lang
  );
  const chordPipeLabel = translateCatalogItemName(
    chordPipe?.name ?? `${input.pipeMaterialType} 60mm`,
    lang
  );
  const purlinPipeLabel = translateCatalogItemName(
    purlinPipe?.name ?? `${input.pipeMaterialType} 33.7mm`,
    lang
  );
  const bracePipeLabel = translateCatalogItemName(
    bracePipe?.name ?? `${input.pipeMaterialType} 26.9mm`,
    lang
  );
  const doorPipeLabel = translateCatalogItemName(
    doorPipe?.name ?? `${input.pipeMaterialType} 40mm`,
    lang
  );

  const pipeGroups: AgentPipeGroupBreakdown[] = [
    {
      code: "ST-01",
      cuttingPlan: colCalc.plan,
      label: isNe
        ? `मुख्य पिलर (${colPipeLabel})`
        : `Main Columns (${colPipe?.name ?? `${input.pipeMaterialType} 60mm`})`,
      pipeName: colPipe?.name ?? `${input.pipeMaterialType} 60mm OD`,
      unit: colPipe?.unit ?? "pcs",
      pcs: colCalc.pcs,
      meters: colCalc.meters,
      weightKg: colCalc.weightKg,
      rateNPR: colCalc.rateNPR,
      amountNPR: colCalc.cost,
      note: isNe
        ? `${toDevanagariDigits(totalColumns)} पिलर × ${toDevanagariDigits(round2(singleColLenM))} मि. (${toDevanagariDigits(colCalc.pcs)} थान × ६ मि.)`
        : colCalc.noteSuffix || `${totalColumns} cols × ${round2(singleColLenM)}m`,
    },
    {
      code: "ST-02",
      cuttingPlan: archCalc.plan,
      label: isNe
        ? `${input.topShape === "InverseV" ? (hasDistinctChordPipe ? "ग्याबल र्‍याफ्टर र किङ पोस्ट" : "ग्याबल र्‍याफ्टर, टाइ बिम र किङ पोस्ट") : (hasDistinctChordPipe ? "आर्च हुप र टेको" : "आर्च हुप, टाइ बिम र टेको")} (${archPipeLabel})`
        : `${input.topShape === "InverseV" ? (hasDistinctChordPipe ? "Gable Rafters, King Posts & Webs" : "Gable Rafters, Ties, King Posts & Webs") : (hasDistinctChordPipe ? "Arch Hoops & Struts" : "Arch Hoops, Ties & Struts")} (${archPipe?.name ?? `${input.pipeMaterialType} 48mm`})`,
      pipeName: archPipe?.name ?? `${input.pipeMaterialType} 48mm OD`,
      unit: archPipe?.unit ?? "pcs",
      pcs: archCalc.pcs,
      meters: archCalc.meters,
      weightKg: archCalc.weightKg,
      rateNPR: archCalc.rateNPR,
      amountNPR: archCalc.cost,
      note: isNe
        ? `${toDevanagariDigits(round2(hasDistinctChordPipe ? archOnlyNetM : archNetM))} मि. खुद (${toDevanagariDigits(archCalc.pcs)} थान × ६ मि.${archCalc.plan.requiresSplicing ? " · जोड्ने स्लिभ आवश्यक" : ""})`
        : archCalc.noteSuffix || `${round2(hasDistinctChordPipe ? archOnlyNetM : archNetM)}m net incl. truss webs`,
    },
    ...(hasDistinctChordPipe && chordCalc
      ? [
          {
            code: "ST-02b" as const,
            cuttingPlan: chordCalc.plan,
            label: isNe
              ? `तल्लो टाइ बिम / बटम कर्ड (${chordPipeLabel})`
              : `Bottom Tie Chords (${chordPipe?.name ?? `${input.pipeMaterialType} 60mm`})`,
            pipeName: chordPipe?.name ?? `${input.pipeMaterialType} 60mm OD`,
            unit: chordPipe?.unit ?? "pcs",
            pcs: chordCalc.pcs,
            meters: chordCalc.meters,
            weightKg: chordCalc.weightKg,
            rateNPR: chordCalc.rateNPR,
            amountNPR: chordCalc.cost,
            note: isNe
              ? `${toDevanagariDigits(nFramesTotal)} थान × ${toDevanagariDigits(round2(spanWidthM))} मि. (${toDevanagariDigits(chordCalc.pcs)} थान × ६ मि.${chordCalc.plan.requiresSplicing ? " · जोड्ने स्लिभ आवश्यक" : ""})`
              : chordCalc.noteSuffix || `${nFramesTotal} ties × ${round2(spanWidthM)}m`,
          },
        ]
      : []),
    {
      code: "ST-03",
      cuttingPlan: purlinCalc.plan,
      label: isNe
        ? `पर्लिन र ग्याबल गर्ट (${purlinPipeLabel})`
        : `Purlins & End-Wall Girts (${purlinPipe?.name ?? `${input.pipeMaterialType} 33.7mm`})`,
      pipeName: purlinPipe?.name ?? `${input.pipeMaterialType} 33.7mm OD`,
      unit: purlinPipe?.unit ?? "pcs",
      pcs: purlinCalc.pcs,
      meters: purlinCalc.meters,
      weightKg: purlinCalc.weightKg,
      rateNPR: purlinCalc.rateNPR,
      amountNPR: purlinCalc.cost,
      note: isNe
        ? `${toDevanagariDigits(purlinLines)} लामो लाइन + ग्याबल गर्ट (${toDevanagariDigits(round2(purlinNetM))} मि. खुद)`
        : `${purlinLines} longitudinal runs + end girts (${round2(purlinNetM)}m net)`,
    },
    {
      code: "ST-04",
      cuttingPlan: braceCalc.plan,
      label: isNe
        ? `हावा थेग्ने छड्के ब्रेसिङ (${bracePipeLabel})`
        : `Diagonal Wind Bracing (${bracePipe?.name ?? `${input.pipeMaterialType} 33.7mm`})`,
      pipeName: bracePipe?.name ?? `${input.pipeMaterialType} 33.7mm OD`,
      unit: bracePipe?.unit ?? "pcs",
      pcs: braceCalc.pcs,
      meters: braceCalc.meters,
      weightKg: braceCalc.weightKg,
      rateNPR: braceCalc.rateNPR,
      amountNPR: braceCalc.cost,
      note: isNe
        ? `कुना भित्ता र छानो X-ब्रेसिङ (${toDevanagariDigits(round2(braceNetM))} मि. खुद)`
        : `Corner wall & roof X-bracing (${round2(braceNetM)}m net)`,
    },
    {
      code: "ST-05",
      cuttingPlan: doorCalc.plan,
      label: isNe
        ? `ढोकाको फ्रेम (${toDevanagariDigits(numDoors)} थान, ${doorPipeLabel})`
        : `Door Frame (${numDoors} unit${numDoors > 1 ? "s" : ""}, ${doorPipe?.name ?? `${input.pipeMaterialType} 40mm`})`,
      pipeName: doorPipe?.name ?? `${input.pipeMaterialType} 40mm Square`,
      unit: doorPipe?.unit ?? "pcs",
      pcs: doorCalc.pcs,
      meters: doorCalc.meters,
      weightKg: doorCalc.weightKg,
      rateNPR: doorCalc.rateNPR,
      amountNPR: doorCalc.cost,
      note: isNe
        ? `${toDevanagariDigits(numDoors)} × १४.० मि. प्रवेश ढोका फ्रेम`
        : `${numDoors} × 14.0m entry frame`,
    },
  ];

  const totalPipes6mPcs =
    colCalc.pcs +
    archCalc.pcs +
    (chordCalc?.pcs ?? 0) +
    purlinCalc.pcs +
    braceCalc.pcs +
    doorCalc.pcs;
  const totalPipeLengthM = round2(
    colCalc.meters +
      archCalc.meters +
      (chordCalc?.meters ?? 0) +
      purlinCalc.meters +
      braceCalc.meters +
      doorCalc.meters
  );
  const pipesCostNPR = round2(
    colCalc.cost +
      archCalc.cost +
      (chordCalc?.cost ?? 0) +
      purlinCalc.cost +
      braceCalc.cost +
      doorCalc.cost
  );

  // M15 मसला (1:2:4 Concrete mix for column footings: square B×B×D or cylindrical π/4×D²×H)
  const m15FootingsCount = totalColumns;
  const singlePierVolM3 =
    pierShape === "circular"
      ? Math.PI * (pierDim / 2) ** 2 * pierDepthM
      : pierLengthM * pierBreadthM * pierDepthM;
  const m15ConcreteVolumeM3 = round2(m15FootingsCount * singlePierVolM3);
  const m15CementBags = Math.max(
    Math.ceil(m15FootingsCount * 0.5),
    Math.ceil(m15ConcreteVolumeM3 * 6.4)
  );
  const m15RatePerFooting = catalog.settings.m15RatePerFootingNPR ?? 650;
  const effectiveFootingRate =
    singlePierVolM3 > 0.054 + 1e-6
      ? Math.round(m15RatePerFooting * (singlePierVolM3 / 0.054))
      : m15RatePerFooting;
  const m15CostNPR = round2(m15FootingsCount * effectiveFootingRate);

  // =========================================================================
  // 3. TOP POLYMER AREA (unrounded geometry before final ceil)
  // =========================================================================
  const polymer =
    catalog.polymers.find((p) => p.id === input.polymerId) ?? catalog.polymers[0];
  const extraAllowancePct =
    input.polymerExtraAllowancePct ??
    catalog.settings.polymerExtraAllowancePct ??
    12.0;

  const mainRoofNetExactSqm = roofSurfaceWidthExactM * lengthM;
  const topVentPolymerExtraExactSqm =
    topVentHeightM > 0 ? numSpansWidth * lengthM * (topVentHeightM + 0.3) : 0;
  const topVentPolymerExtraSqm = round2(topVentPolymerExtraExactSqm);
  const netPolymerExactSqm = mainRoofNetExactSqm + topVentPolymerExtraExactSqm;
  const netPolymerAreaSqm = round2(netPolymerExactSqm);
  // Extra physical margin for side C-profile bending/tucking (+0.8m across width) & gable tightening (+1.0m length) + configured %.
  // Treat the top-ridge ventilation flap as a separate cut so it never erodes the main roof fitting allowance.
  const physicalTighteningExactSqm =
    (roofSurfaceWidthExactM + 0.8 * numSpansWidth) * (lengthM + 1.0) -
    mainRoofNetExactSqm;
  const percentAllowanceExactSqm = netPolymerExactSqm * (extraAllowancePct / 100);
  const extraExactSqm = Math.max(physicalTighteningExactSqm, percentAllowanceExactSqm);
  const extraBendingTighteningSqm = round2(extraExactSqm);
  const totalPolymerAreaSqm = Math.ceil(netPolymerExactSqm + extraExactSqm);

  const effectivePolymerAllowancePct =
    netPolymerExactSqm > 0
      ? round2((extraExactSqm / netPolymerExactSqm) * 100)
      : extraAllowancePct;

  const polymerRollWidthM = polymer?.rollWidthM ?? 9.0;
  const requiredPolymerWidthM = round2(roofSpanExactM + 0.8);
  const polymerNeedsSeam = requiredPolymerWidthM > polymerRollWidthM + 1e-6;

  const polymerCategory = polymer?.polymerCategory || "UV Polymer";
  const polymerSpecVal = polymer?.specValue ?? polymer?.thicknessMicron ?? 200;
  const polymerSpecUnit =
    polymer?.specUnit || (polymerCategory === "Seal Polymer" ? "GSM" : "micron");
  const polymerSpecLabel = `${polymerSpecVal} ${polymerSpecUnit}`;
  const polymerRatePerSqmNPR = polymer?.ratePerSqmNPR ?? 115;
  const polymerCostNPR = round2(totalPolymerAreaSqm * polymerRatePerSqmNPR);

  // =========================================================================
  // 4. JALI / MESH (Sidewall optional; top ridge vent mesh priced when active)
  // =========================================================================
  const mesh = hasJali
    ? catalog.meshes.find((m) => m.id === input.jaliId) ?? null
    : null;
  const ventMesh =
    mesh ??
    catalog.meshes.find((m) => m.isActive && m.name.includes("40")) ??
    catalog.meshes.find((m) => m.isActive) ??
    catalog.meshes[0] ??
    null;

  const jaliOverlapPct = 8;
  const topVentNetExactSqm =
    topVentHeightM > 0 ? topVentSides * numSpansWidth * lengthM * topVentHeightM : 0;
  const topVentNetAreaSqm =
    topVentHeightM > 0 ? Math.ceil(topVentNetExactSqm * (1 + jaliOverlapPct / 100)) : 0;
  const topVentNetMeshName =
    topVentHeightM > 0 ? ventMesh?.name ?? "40-Mesh UV Insect Net" : "";
  let jaliSidewallGableAreaSqm = 0;
  let jaliAreaSqm = 0;
  let jaliRatePerSqmNPR = 0;
  let jaliCostNPR = 0;
  let effectiveSidewallNetHeightM = 0;
  let jaliSidewallNetM2 = 0;
  let jaliGableNetM2 = 0;
  if (mesh) {
    effectiveSidewallNetHeightM = Math.min(
      gutterHeightM,
      Math.max(0.5, input.sidewallNetHeightM || 2.0)
    );
    jaliSidewallNetM2 = round2(perimeterM * effectiveSidewallNetHeightM);
    jaliGableNetM2 = round2(2 * numSpansWidth * gableAreaPerSpanExactM2);
    jaliSidewallGableAreaSqm = Math.ceil(
      (perimeterM * effectiveSidewallNetHeightM +
        2 * numSpansWidth * gableAreaPerSpanExactM2) *
        (1 + jaliOverlapPct / 100)
    );
    jaliAreaSqm = jaliSidewallGableAreaSqm + topVentNetAreaSqm;
    jaliRatePerSqmNPR = mesh.ratePerSqmNPR;
    jaliCostNPR = round2(jaliAreaSqm * jaliRatePerSqmNPR);
  } else if (topVentNetAreaSqm > 0) {
    jaliAreaSqm = topVentNetAreaSqm;
    jaliRatePerSqmNPR = ventMesh?.ratePerSqmNPR ?? 65;
    jaliCostNPR = round2(topVentNetAreaSqm * jaliRatePerSqmNPR);
  }

  // =========================================================================
  // 5. IRRIGATION (TIED TO DAMS), MOTOR & AUTO MIXTURE
  // =========================================================================
  const dripLinesPerDam = Math.max(1, Math.round(input.dripLinesPerDam || 2));
  let dripLateralMeters = 0;
  let irrigationCostNPR = 0;
  const irrigationComponents: IrrigationCostComponent[] = [];

  if (input.includeIrrigation) {
    const totalLines = numDams * dripLinesPerDam;
    dripLateralMeters = Math.ceil(totalLines * damLengthM * 1.05);
    const latRate =
      catalog.drips.find((d) => d.category === "Lateral")?.rateNPR ?? 28;
    const subRate =
      catalog.drips.find((d) => d.category === "Sub-main")?.rateNPR ?? 110;
    const mainRate =
      catalog.drips.find((d) => d.category === "Mainline")?.rateNPR ?? 185;
    const filterRate =
      catalog.drips.find((d) => d.category === "Filtration")?.rateNPR ?? 3800;
    const gromRate =
      catalog.drips.find((d) => d.code.includes("GROMMET"))?.rateNPR ?? 22;
    const endRate =
      catalog.drips.find((d) => d.code.includes("END_CAP"))?.rateNPR ?? 12;

    const submainCost = Math.ceil(widthM * 1.05) * subRate;
    const mainlineCost = 10 * mainRate;
    const fittingsCost = totalLines * (gromRate + endRate);
    irrigationCostNPR = round2(
      dripLateralMeters * latRate + submainCost + mainlineCost + filterRate + fittingsCost
    );
    // Preserve the resources used by this calculation for the engineer's rate analysis.
    // These rows document the existing total and do not change the pricing formula.
    irrigationComponents.push(
      { code: "LATERAL", description: "Drip laterals (including 5% allowance)", quantity: dripLateralMeters, unit: "m", rateNPR: latRate, amountNPR: round2(dripLateralMeters * latRate) },
      { code: "SUBMAIN", description: "Sub-main pipe (including 5% allowance)", quantity: Math.ceil(widthM * 1.05), unit: "m", rateNPR: subRate, amountNPR: round2(submainCost) },
      { code: "MAINLINE", description: "Mainline pipe", quantity: 10, unit: "m", rateNPR: mainRate, amountNPR: round2(mainlineCost) },
      { code: "FILTER", description: "Filtration allowance", quantity: 1, unit: "set", rateNPR: filterRate, amountNPR: round2(filterRate) },
      { code: "GROMMET", description: "Grommets / lateral connectors", quantity: totalLines, unit: "pcs", rateNPR: gromRate, amountNPR: round2(totalLines * gromRate) },
      { code: "ENDCAP", description: "Lateral end caps", quantity: totalLines, unit: "pcs", rateNPR: endRate, amountNPR: round2(totalLines * endRate) },
    );
  }

  const motorCostNPR = input.includeMotor
    ? round2(catalog.settings.motorPumpRateNPR ?? 18500)
    : 0;
  const autoMixtureCostNPR = input.includeAutoMixture
    ? round2(catalog.settings.autoMixtureRateNPR ?? 24000)
    : 0;

  // =========================================================================
  // 6. MULTI-SELECT SENSORS
  // =========================================================================
  const sensorCatalog: SensorMasterDTO[] = catalog.sensors ?? [];
  const sensorLines: AgentEstimationResult["sensorLines"] = [];
  for (const sel of input.selectedSensors || []) {
    if (!sel.qty || sel.qty <= 0) continue;
    const found = sensorCatalog.find((s) => s.id === sel.sensorId);
    if (!found) continue;
    sensorLines.push({
      id: found.id,
      name: found.name,
      category: found.category,
      unit: found.unit,
      qty: Math.round(sel.qty),
      rateNPR: found.rateNPR,
      amountNPR: round2(Math.round(sel.qty) * found.rateNPR),
    });
  }
  const sensorsSubtotalNPR = round2(
    sensorLines.reduce((sum, s) => sum + s.amountNPR, 0)
  );

  // =========================================================================
  // 6B. TIER 1 HARDWARE KIT, ROLL-UP CURTAINS, SHADE/HAIL, FOGGER, TANK & TRANSPORT
  // =========================================================================
  const accRate = (code: string, fallback: number) =>
    catalog.accessories.find((a) => a.code === code && a.isActive)?.rateNPR ??
    fallback;

  const hardwareItems: AgentHardwareItem[] = [];
  if (input.includeHardwareKit) {
    const cProfileMeters = Math.ceil(
      (perimeterM * 2 +
        2 * numSpansWidth * roofSpanExactM +
        (topVentHeightM > 0 ? 2 * numSpansWidth * lengthM : 0) +
        (includeRollupCurtains ? perimeterM : 0)) *
        1.05
    );
    const zigzagMeters = Math.ceil(cProfileMeters * 1.05);
    const clampsQty =
      totalColumns * 3 + nFramesTotal * 4 + (topVentHeightM > 0 ? nFramesTotal * 2 : 0);
    const boltsKg = Math.ceil(totalColumns * (isNvgh ? 1.5 : 0.8));
    const apronSqm = Math.ceil(perimeterM * 0.65 * 1.08);
    const doorSets = numDoors;
    const rollupSets =
      hasJali || includeRollupCurtains
        ? 2 + (topVentHeightM > 0 && includeRollupCurtains ? topVentSides : 0)
        : 0;
    const gutterMeters = isNvgh
      ? Math.ceil((numSpansWidth + 1) * lengthM)
      : numSpansWidth > 1
        ? Math.ceil((numSpansWidth - 1) * lengthM)
        : 0;

    const pushHw = (
      code: AgentHardwareItem["code"],
      labelEn: string,
      labelNe: string,
      quantity: number,
      unit: string,
      rateNPR: number,
      noteEn: string,
      noteNe: string
    ) => {
      if (quantity <= 0) return;
      hardwareItems.push({
        code,
        label: isNe ? labelNe : labelEn,
        quantity,
        unit,
        rateNPR,
        amountNPR: round2(quantity * rateNPR),
        note: isNe ? noteNe : noteEn,
      });
    };

    pushHw(
      "HW-01",
      "GI / Aluminum C-Profile Locking Channel",
      "GI / आल्मुनियम C-प्रोफाइल च्यानल",
      cProfileMeters,
      "m",
      accRate("C_PROFILE", 95),
      "Perimeter, gable arches & vent lock lines (+5%)",
      "घेरा, ग्याबल आर्च र भेन्ट लक लाइन (+५%)"
    );
    pushHw(
      "HW-02",
      "PVC-Coated Zigzag Spring Wire",
      "PVC कोटेड जिगज्याग स्प्रिङ तार",
      zigzagMeters,
      "m",
      accRate("ZIGZAG_WIRE", 42),
      "Film & net locking wire (+5% over C-profile)",
      "पोलिमर र जाली कस्ने तार (C-प्रोफाइल +५%)"
    );
    pushHw(
      "HW-03",
      "GI Pipe Clamps / Cross Connectors",
      "GI पाइप क्ल्याम्प / क्रस कनेक्टर",
      clampsQty,
      "pcs",
      accRate("PIPE_CLAMP", 110),
      "Column, arch, purlin & vent node clamps",
      "पिलर, आर्च, पर्लिन र भेन्ट जोर्नी क्ल्याम्प"
    );
    pushHw(
      "HW-04",
      "Nut-Bolts, Washers & SDS Tek Screws",
      "नट-बोल्ट, वासर र SDS स्क्रु",
      boltsKg,
      "kg",
      accRate("NUT_BOLTS", 480),
      isNvgh ? "Heavy-duty fastener allowance (1.5 kg/col)" : "Standard fastener allowance (0.8 kg/col)",
      isNvgh ? "हेभी ड्युटी फास्टनर (१.५ के.जी./पिलर)" : "साधारण फास्टनर (०.८ के.जी./पिलर)"
    );
    pushHw(
      "HW-05",
      "UV Poly Apron Sheet (300 GSM Silpaulin)",
      "युभी पोली एप्रोन सिट (३०० GSM सिलपोलिन)",
      apronSqm,
      "m²",
      accRate("APRON_SHEET", 90),
      "Perimeter 0.65m splash/skirt guard (+8%)",
      "चारैतिर ०.६५ मि. तलको एप्रोन (+८%)"
    );
    pushHw(
      "HW-06",
      "Entry Door Hardware Kit (Complete)",
      "प्रवेश ढोका हार्डवेयर सेट (पूर्ण)",
      doorSets,
      "set",
      accRate("DOOR_KIT", 12500),
      "Hinges, latch, handle, track & frame seals",
      "कब्जा, चुकुल, ह्यान्डल र सिल सेट"
    );
    if (rollupSets > 0) {
      pushHw(
        "HW-07",
        "Manual Roll-Up Gearbox & Connecting Rod Set",
        "रोल-अप गियरबक्स र कनेक्टिङ रड सेट",
        rollupSets,
        "set",
        accRate("ROLLUP_GEARBOX", 8500),
        topVentHeightM > 0 && includeRollupCurtains
          ? `2 sidewall + ${topVentSides} top-vent manual crank sets`
          : "2 sidewall manual crank sets",
        topVentHeightM > 0 && includeRollupCurtains
          ? `२ साइडवाल + ${toDevanagariDigits(topVentSides)} टप-भेन्ट गियर सेट`
          : "२ साइडवाल रोल-अप गियर सेट"
      );
    }
    if (gutterMeters > 0) {
      pushHw(
        "HW-08",
        "GI Rainwater Gutter Channel",
        "GI वर्षा पानी गटर च्यानल",
        gutterMeters,
        "m",
        accRate("GUTTER_CHANNEL", 450),
        isNvgh
          ? `${numSpansWidth + 1} eave/valley gutter line(s)`
          : `${numSpansWidth - 1} valley gutter line(s)`,
        isNvgh
          ? `${toDevanagariDigits(numSpansWidth + 1)} साइड/भ्याली गटर लाइन`
          : `${toDevanagariDigits(numSpansWidth - 1)} भ्याली गटर लाइन`
      );
    }
  }
  const hardwareSubtotalNPR = round2(
    hardwareItems.reduce((sum, item) => sum + item.amountNPR, 0)
  );

  // Roll-up UV poly curtains (sidewall + above-vent + top ridge vent flaps)
  const curtainHt = Math.min(
    gutterHeightM - 0.65,
    Math.max(0.5, input.sidewallNetHeightM || 1.7)
  );
  const aboveVentHt = Math.max(0, gutterHeightM - curtainHt - 0.65);
  const rollupCurtainPolymerSqm = includeRollupCurtains
    ? Math.ceil(
        (perimeterM * (curtainHt + 0.2) +
          perimeterM * (aboveVentHt > 0 ? aboveVentHt + 0.1 : 0) +
          (topVentHeightM > 0
            ? topVentSides * numSpansWidth * lengthM * (topVentHeightM + 0.2)
            : 0)) *
          1.05
      )
    : 0;
  const rollupCurtainCostNPR = round2(
    rollupCurtainPolymerSqm * polymerRatePerSqmNPR
  );

  // Internal 50% shade screen & External anti-hail net
  const internalShadeSqm = input.includeInternalShade
    ? Math.ceil(areaSqm * 1.12)
    : 0;
  const internalShadeCostNPR = round2(internalShadeSqm * 100);

  const hailNetRate =
    catalog.meshes.find(
      (m) => m.id === "default-hail-net" || m.meshCategory === "Hail Net"
    )?.ratePerSqmNPR ?? 70;
  const antiHailNetSqm = input.includeAntiHailNet
    ? Math.ceil(roofSurfaceWidthExactM * lengthM * 1.08)
    : 0;
  const antiHailNetCostNPR = round2(antiHailNetSqm * hailNetRate);

  // 4-way Fogger / Misting System
  const foggerNozzlesCount = input.includeFogger
    ? Math.max(4, Math.ceil(areaSqm / 12))
    : 0;
  const foggerPipeMeters = input.includeFogger
    ? Math.ceil(numSpansWidth * 2 * lengthM * 1.02)
    : 0;
  const foggerCostNPR = input.includeFogger
    ? round2(foggerNozzlesCount * 550 + foggerPipeMeters * 220)
    : 0;
  const foggerComponents: IrrigationCostComponent[] = input.includeFogger
    ? [
        {
          code: "FOGGER_NOZZLE",
          description: "4-Way Fogger Nozzle Assembly",
          quantity: foggerNozzlesCount,
          unit: "pcs",
          rateNPR: 550,
          amountNPR: round2(foggerNozzlesCount * 550),
        },
        {
          code: "FOGGER_PIPE",
          description: "PE Misting / Fogger Pipe",
          quantity: foggerPipeMeters,
          unit: "m",
          rateNPR: 220,
          amountNPR: round2(foggerPipeMeters * 220),
        },
      ]
    : [];

  // Water Storage Tank (1,000 L / 2,000 L)
  const waterTankLiters: 0 | 1000 | 2000 =
    input.waterTankLiters === 2000
      ? 2000
      : input.waterTankLiters === 1000
        ? 1000
        : 0;
  const waterTankCostNPR =
    waterTankLiters === 2000 ? 19500 : waterTankLiters === 1000 ? 10000 : 0;

  // Transportation Charge
  const transportNPR = round2(Math.max(0, Number(input.transportNPR) || 0));

  // =========================================================================
  // 7. LUMPSUM (लमसम्) & INSTALLATION COST
  // =========================================================================
  const lumpsumNPR = round2(Math.max(0, Number(input.lumpsumNPR) || 0));
  const installationRatePerSqmNPR = catalog.settings.laborRateNPR ?? 220;
  const installationCostNPR = round2(
    catalog.settings.laborMode === "FLAT"
      ? installationRatePerSqmNPR
      : areaSqm * installationRatePerSqmNPR
  );

  const subTotalNPR = round2(
    pipesCostNPR +
      m15CostNPR +
      polymerCostNPR +
      jaliCostNPR +
      hardwareSubtotalNPR +
      rollupCurtainCostNPR +
      internalShadeCostNPR +
      antiHailNetCostNPR +
      irrigationCostNPR +
      foggerCostNPR +
      waterTankCostNPR +
      motorCostNPR +
      autoMixtureCostNPR +
      sensorsSubtotalNPR +
      transportNPR +
      lumpsumNPR +
      installationCostNPR
  );

  const vatRatePercent = input.vatRatePercent ?? catalog.settings.vatRatePercent ?? 13;
  const vatAmountNPR = input.includeVat
    ? round2((subTotalNPR * vatRatePercent) / 100)
    : 0;
  const grandTotalNPR = round2(subTotalNPR + vatAmountNPR);
  const costPerSqmNPR = round2(grandTotalNPR / areaSqm);
  const costPerSqftNPR = round2(grandTotalNPR / areaSqft);

  const matLabel = translatePipeMaterial(input.pipeMaterialType, lang);
  const polyCatLabel = translatePolymerCategory(polymerCategory, lang);
  const polyNameLabel = translateCatalogItemName(polymer?.name ?? "Polymer Film", lang);
  const polySpecLoc = translateSpecLabel(polymerSpecLabel, lang);
  const meshNameLabel = mesh ? translateCatalogItemName(mesh.name, lang) : "";
  const meshCatLabel = mesh ? translateMeshCategory(mesh.meshCategory, lang) : "";

  const lineItems: AgentLineBreakdown[] = [
    {
      id: "pipes",
      label: isNe
        ? `स्टिल पाइप फ्रेम (${matLabel})`
        : `Structure Steel Pipes (${input.pipeMaterialType})`,
      detail: isNe
        ? `${toDevanagariDigits(totalColumns)} पिलर · ${toDevanagariDigits(numBaysLength)} बे @ ${toDevanagariDigits(effectiveBaySpacingM)} मि. · ${input.topShape === "Curve" ? "कर्भ आर्च" : "इन्भर्स-V"} फ्रेमिङ`
        : `${totalColumns} columns · ${numBaysLength} bays @ ${effectiveBaySpacingM}m · ${input.topShape === "Curve" ? "Curve Arch" : "Inverse V"} framing`,
      qtyLabel: isNe
        ? `${toDevanagariDigits(totalPipes6mPcs)} थान (${toDevanagariDigits(totalPipeLengthM)} मि.)`
        : `${totalPipes6mPcs} pcs (${totalPipeLengthM}m)`,
      unitRateLabel: isNe ? "क्याटलग दर" : "Catalog pipe rates",
      amountNPR: pipesCostNPR,
    },
    {
      id: "m15",
      label: isNe
        ? `M15 मसला ढलान जग (${pierShape === "circular" ? `Ø${toDevanagariDigits(Math.round(pierDim * 100))} से.मि.` : `${toDevanagariDigits(Math.round(pierDim * 100))}×${toDevanagariDigits(Math.round(pierDim * 100))} से.मि.`})`
        : "M15 मसला (Concrete Column Footings)",
      detail: isNe
        ? `${toDevanagariDigits(m15FootingsCount)} खाल्डो (१:२:४ मसला · ${toDevanagariDigits(m15ConcreteVolumeM3)} घ.मि. / करिब ${toDevanagariDigits(m15CementBags)} बोरा सिमेन्ट)`
        : `${m15FootingsCount} pits (1:2:4 PCC mix · ${m15ConcreteVolumeM3} m³ / ~${m15CementBags} cement bags)`,
      qtyLabel: isNe
        ? `${toDevanagariDigits(m15FootingsCount)} जग`
        : `${m15FootingsCount} footings`,
      unitRateLabel: isNe
        ? `${formatNPRLocalized(effectiveFootingRate, lang, { decimals: 0 })}/जग`
        : `${formatNPR(effectiveFootingRate, { decimals: 0 })}/footing`,
      amountNPR: m15CostNPR,
    },
    {
      id: "polymer",
      label: isNe
        ? `छानो ${polyCatLabel} — ${polyNameLabel}`
        : `Top ${polymerCategory} — ${polymer?.name ?? "Polymer"}`,
      detail: isNe
        ? `खुद ${toDevanagariDigits(netPolymerAreaSqm)} व.मि. + ${toDevanagariDigits(extraBendingTighteningSqm)} व.मि. मोड्ने/कस्ने (${polySpecLoc})`
        : `Net ${netPolymerAreaSqm} m² + ${extraBendingTighteningSqm} m² bending/tightening allowance (${polymerSpecLabel})`,
      qtyLabel: isNe
        ? `${toDevanagariDigits(totalPolymerAreaSqm)} व.मि.`
        : `${totalPolymerAreaSqm} sq.m`,
      unitRateLabel: isNe
        ? `${formatNPRLocalized(polymerRatePerSqmNPR, lang, { decimals: 0 })}/व.मि.`
        : `${formatNPR(polymerRatePerSqmNPR, { decimals: 0 })}/sq.m`,
      amountNPR: polymerCostNPR,
    },
    {
      id: "jali",
      label: mesh
        ? isNe
          ? `जाली / नेट — ${meshNameLabel}`
          : `Jali / Net — ${mesh.name}`
        : topVentNetAreaSqm > 0
          ? isNe
            ? `माथिल्लो भेन्ट जाली — ${translateCatalogItemName(topVentNetMeshName, lang)}`
            : `Top Ridge Vent Mesh — ${topVentNetMeshName}`
          : isNe
            ? "जाली / किरा छेक्ने नेट (नराखिएको)"
            : "Jali / Insect Net (None selected)",
      detail: mesh
        ? isNe
          ? `${meshCatLabel} · चारैतिरको साइडवाल र ग्याबल${topVentNetAreaSqm > 0 ? " + माथिल्लो भेन्ट" : ""} (+${toDevanagariDigits(jaliOverlapPct)}% ओभरल्याप)`
          : `${mesh.meshCategory} · Perimeter sidewalls + gable ends${topVentNetAreaSqm > 0 ? " + top ridge vent" : ""} (+${jaliOverlapPct}% overlap)`
        : topVentNetAreaSqm > 0
          ? isNe
            ? `साइडवाल खुल्ला; माथिल्लो डाँडा भेन्ट जाली (+${toDevanagariDigits(jaliOverlapPct)}% ओभरल्याप)`
            : `Open sidewalls; top ridge ventilation insect net (+${jaliOverlapPct}% overlap)`
          : isNe
            ? "ऐच्छिक — साइड खुल्ला राखिएको"
            : "Optional — open sides selected",
      qtyLabel:
        mesh || topVentNetAreaSqm > 0
          ? isNe
            ? `${toDevanagariDigits(jaliAreaSqm)} व.मि.`
            : `${jaliAreaSqm} sq.m`
          : isNe
            ? "० व.मि."
            : "0 sq.m",
      unitRateLabel:
        mesh || topVentNetAreaSqm > 0
          ? isNe
            ? `${formatNPRLocalized(jaliRatePerSqmNPR, lang, { decimals: 0 })}/व.मि.`
            : `${formatNPR(jaliRatePerSqmNPR, { decimals: 0 })}/sq.m`
          : "—",
      amountNPR: jaliCostNPR,
    },
  ];

  if (rollupCurtainCostNPR > 0) {
    lineItems.push({
      id: "rollup-curtains",
      label: isNe
        ? "रोल-अप युभी पोली पर्दा (साइड/ग्याबल/भेन्ट)"
        : "Roll-Up UV Poly Curtains",
      detail: isNe
        ? `साइडवाल, माथिल्लो ग्याबल र ${toDevanagariDigits(topVentSides)}-तर्फी भेन्ट फ्ल्याप (+५% ओभरल्याप)`
        : `Sidewall, above-vent & ${topVentSides}-sided ridge vent flaps (+5%)`,
      qtyLabel: isNe
        ? `${toDevanagariDigits(rollupCurtainPolymerSqm)} व.मि.`
        : `${rollupCurtainPolymerSqm} sq.m`,
      unitRateLabel: isNe
        ? `${formatNPRLocalized(polymerRatePerSqmNPR, lang, { decimals: 0 })}/व.मि.`
        : `${formatNPR(polymerRatePerSqmNPR, { decimals: 0 })}/sq.m`,
      amountNPR: rollupCurtainCostNPR,
    });
  }
  if (internalShadeCostNPR > 0) {
    lineItems.push({
      id: "internal-shade",
      label: isNe ? "भित्री ५०% छहारी जाली (सेड नेट)" : "Internal 50% Shade Screen",
      detail: isNe
        ? `कुल क्षेत्रफल +१२% फोल्ड/फिक्सिङ (${toDevanagariDigits(internalShadeSqm)} व.मि.)`
        : `Footprint area +12% overlap & fixing (${internalShadeSqm} sq.m)`,
      qtyLabel: isNe
        ? `${toDevanagariDigits(internalShadeSqm)} व.मि.`
        : `${internalShadeSqm} sq.m`,
      unitRateLabel: isNe ? `${formatNPRLocalized(100, lang, { decimals: 0 })}/व.मि.` : `${formatNPR(100, { decimals: 0 })}/sq.m`,
      amountNPR: internalShadeCostNPR,
    });
  }
  if (antiHailNetCostNPR > 0) {
    lineItems.push({
      id: "anti-hail-net",
      label: isNe
        ? "बाहिरी असिना छेक्ने जाली (एन्टी-हेल नेट)"
        : "External Anti-Hail Net (70-75 GSM)",
      detail: isNe
        ? `छानो सतह +८% मार्जिन (${toDevanagariDigits(antiHailNetSqm)} व.मि.)`
        : `Roof surface +8% fastening margin (${antiHailNetSqm} sq.m)`,
      qtyLabel: isNe
        ? `${toDevanagariDigits(antiHailNetSqm)} व.मि.`
        : `${antiHailNetSqm} sq.m`,
      unitRateLabel: isNe
        ? `${formatNPRLocalized(hailNetRate, lang, { decimals: 0 })}/व.मि.`
        : `${formatNPR(hailNetRate, { decimals: 0 })}/sq.m`,
      amountNPR: antiHailNetCostNPR,
    });
  }
  if (hardwareSubtotalNPR > 0) {
    lineItems.push({
      id: "hardware-kit",
      label: isNe
        ? `हार्डवेयर तथा क्ल्याडिङ किट (${toDevanagariDigits(hardwareItems.length)} प्रकार)`
        : `Structure & Cladding Hardware Kit (${hardwareItems.length} items)`,
      detail: isNe
        ? "C-प्रोफाइल, जिगज्याग, क्ल्याम्प, नट-बोल्ट, एप्रोन, ढोका र गटर/रोल-अप सेट"
        : "C-profile, zigzag wire, clamps, bolts, apron, door kit & gutters/roll-ups",
      qtyLabel: isNe
        ? `${toDevanagariDigits(hardwareItems.length)} बुँदा`
        : `${hardwareItems.length} items`,
      unitRateLabel: isNe ? "आइटम अनुसार" : "Itemized",
      amountNPR: hardwareSubtotalNPR,
    });
  }
  if (input.includeIrrigation) {
    lineItems.push({
      id: "irrigation",
      label: isNe ? "थोपा सिँचाइ (ड्रिप) प्रणाली" : "Drip Irrigation System",
      detail: isNe
        ? `${toDevanagariDigits(numDams)} ड्याङ × ${toDevanagariDigits(dripLinesPerDam)} ड्रिप लाइन (${toDevanagariDigits(dripLateralMeters)} मि.) + सब-मेन, मेनलाइन र फिल्टर`
        : `${numDams} dams × ${dripLinesPerDam} lateral lines (${dripLateralMeters}m) + sub-main, mainline & filter`,
      qtyLabel: isNe ? `${toDevanagariDigits(numDams)} ड्याङ` : `${numDams} dams`,
      unitRateLabel: isNe ? "अटो BOQ" : "Auto BOQ",
      amountNPR: irrigationCostNPR,
    });
  }
  if (input.includeMotor) {
    lineItems.push({
      id: "motor",
      label: isNe ? "सिँचाइ मोटर पम्प (१ HP)" : "Irrigation Water Motor / Pump",
      detail: isNe
        ? "१ HP प्रेशर बूस्टर मोटर पम्प र स्टार्टर सेट"
        : "1 HP pressurized water booster motor & starter set",
      qtyLabel: isNe ? "१ सेट" : "1 set",
      unitRateLabel: formatNPRLocalized(motorCostNPR, lang, { decimals: 0 }),
      amountNPR: motorCostNPR,
    });
  }
  if (input.includeAutoMixture) {
    lineItems.push({
      id: "automix",
      label: isNe
        ? "अटो-मिक्सर (भेन्चुरी फर्टिगेसन)"
        : "Auto Mixture (Fertigation Dosing Unit)",
      detail: isNe
        ? "घुलनशील मल समान रूपमा घोल्ने र पठाउने स्वचालित सेट"
        : "Automated soluble nutrient mixing & injection unit",
      qtyLabel: isNe ? "१ सेट" : "1 unit",
      unitRateLabel: formatNPRLocalized(autoMixtureCostNPR, lang, { decimals: 0 }),
      amountNPR: autoMixtureCostNPR,
    });
  }
  if (sensorLines.length > 0) {
    lineItems.push({
      id: "sensors",
      label: isNe
        ? `स्मार्ट सेन्सर (${toDevanagariDigits(sensorLines.length)} प्रकार)`
        : `Smart Sensors (${sensorLines.length} item${sensorLines.length > 1 ? "s" : ""})`,
      detail: sensorLines
        .map((s) =>
          isNe
            ? `${translateCatalogItemName(s.name, lang)} ×${toDevanagariDigits(s.qty)}`
            : `${s.name} ×${s.qty}`
        )
        .join(", "),
      qtyLabel: isNe
        ? `${toDevanagariDigits(sensorLines.reduce((a, b) => a + b.qty, 0))} थान`
        : `${sensorLines.reduce((a, b) => a + b.qty, 0)} unit(s)`,
      unitRateLabel: isNe ? "बहु-सामान" : "Multi-item",
      amountNPR: sensorsSubtotalNPR,
    });
  }
  if (foggerCostNPR > 0) {
    lineItems.push({
      id: "fogger",
      label: isNe ? "४-वे फगर / मिस्टिङ प्रणाली" : "4-Way Fogger / Misting System",
      detail: isNe
        ? `${toDevanagariDigits(foggerNozzlesCount)} फगर नोजल + ${toDevanagariDigits(foggerPipeMeters)} मि. हेडर पाइप`
        : `${foggerNozzlesCount} 4-way nozzles + ${foggerPipeMeters}m misting pipe`,
      qtyLabel: isNe
        ? `${toDevanagariDigits(foggerNozzlesCount)} नोजल`
        : `${foggerNozzlesCount} nozzles`,
      unitRateLabel: isNe ? "किट दर" : "Kit rate",
      amountNPR: foggerCostNPR,
    });
  }
  if (waterTankCostNPR > 0) {
    lineItems.push({
      id: "water-tank",
      label: isNe
        ? `पानी ट्याङ्की (${toDevanagariDigits(waterTankLiters)} लिटर)`
        : `Water Storage Tank (${waterTankLiters} L)`,
      detail: isNe
        ? "HDP पोलिथिन सिँचाइ भण्डारण ट्याङ्की"
        : "HDP poly irrigation storage tank",
      qtyLabel: isNe ? "१ थान" : "1 unit",
      unitRateLabel: formatNPRLocalized(waterTankCostNPR, lang, { decimals: 0 }),
      amountNPR: waterTankCostNPR,
    });
  }
  if (transportNPR > 0) {
    lineItems.push({
      id: "transport",
      label: isNe ? "ढुवानी खर्च (ट्रान्सपोर्ट)" : "Transportation Charge",
      detail: isNe ? "साइटसम्म सामग्री ढुवानी" : "Material delivery to project site",
      qtyLabel: isNe ? "लमसम्" : "Lump sum",
      unitRateLabel: isNe ? "प्रत्यक्ष रकम" : "Direct entry",
      amountNPR: transportNPR,
    });
  }
  if (lumpsumNPR > 0) {
    lineItems.push({
      id: "lumpsum",
      label: isNe
        ? "लमसम् (साना फलाम, थाक्रा, तार र फुटकर)"
        : "Lumpsum / लमसम् (Misc Small Items)",
      detail:
        input.lumpsumNote?.trim() ||
        (isNe
          ? "साना फलाम, थाक्रा, बाइन्डिङ तार, किला र स्थानीय फुटकर सामग्री"
          : "Small irons, थाक्रा (stakes), binding wire, nails & local consumables"),
      qtyLabel: isNe ? "लमसम्" : "Lump sum",
      unitRateLabel: isNe ? "प्रत्यक्ष रकम" : "Direct entry",
      amountNPR: lumpsumNPR,
    });
  }

  lineItems.push({
    id: "installation",
    label: isNe
      ? "फिटिङ, वेल्डिङ र जडान ज्याला"
      : "Installation, Fabrication & Erection",
    detail: isNe
      ? `${toDevanagariDigits(areaSqm)} व.मि. ग्रीनहाउसको पूर्ण साइट निर्माण र जडान`
      : `Complete site installation for ${areaSqm} sq.m greenhouse`,
    qtyLabel:
      catalog.settings.laborMode === "FLAT"
        ? isNe
          ? "१ लमसम्"
          : "1 L.S."
        : isNe
          ? `${toDevanagariDigits(areaSqm)} व.मि.`
          : `${areaSqm} sq.m`,
    unitRateLabel:
      catalog.settings.laborMode === "FLAT"
        ? isNe
          ? "लमसम्"
          : "Lump sum"
        : isNe
          ? `${formatNPRLocalized(installationRatePerSqmNPR, lang, { decimals: 0 })}/व.मि.`
          : `${formatNPR(installationRatePerSqmNPR, { decimals: 0 })}/sq.m`,
    amountNPR: installationCostNPR,
  });

  return {
    areaSqm,
    areaSqft,
    numDams,
    damWidthM,
    damGapCm,
    damLengthM,
    totalDamAreaSqm,
    effectivePlantingPct,
    bedFitWarning,
    numBaysLength,
    effectiveBaySpacingM,
    numSpansWidth,
    spanWidthM,
    totalColumns,
    totalPipeLengthM,
    totalPipes6mPcs,
    pipesCostNPR,
    m15FootingsCount,
    m15ConcreteVolumeM3,
    m15CementBags,
    m15CostNPR,
    topShape: input.topShape,
    roofSlopeDeg,
    roofRiseM: riseM,
    effectiveRidgeHeightM,
    roofSurfaceWidthM,
    netPolymerAreaSqm,
    extraBendingTighteningSqm,
    extraAllowancePct,
    totalPolymerAreaSqm,
    polymerName: polymer?.name ?? "Polymer Film",
    polymerCategory,
    polymerSpecLabel,
    polymerRatePerSqmNPR,
    polymerRollWidthM,
    requiredPolymerWidthM,
    polymerNeedsSeam,
    polymerCostNPR,
    hasJali: Boolean(mesh),
    jaliName: mesh?.name ?? "None",
    jaliCategory: mesh?.meshCategory ?? "None",
    jaliAreaSqm,
    jaliRatePerSqmNPR,
    jaliCostNPR,
    dripLateralMeters,
    irrigationCostNPR,
    irrigationComponents,
    foggerComponents,
    motorCostNPR,
    autoMixtureCostNPR,
    sensorLines,
    sensorsSubtotalNPR,
    hardwareItems,
    hardwareSubtotalNPR,
    rollupCurtainPolymerSqm,
    rollupCurtainCostNPR,
    internalShadeSqm,
    internalShadeCostNPR,
    antiHailNetSqm,
    antiHailNetCostNPR,
    foggerNozzlesCount,
    foggerPipeMeters,
    foggerCostNPR,
    waterTankLiters,
    waterTankCostNPR,
    transportNPR,
    lumpsumNPR,
    installationRatePerSqmNPR,
    installationCostNPR,
    subTotalNPR,
    vatEnabled: input.includeVat,
    vatRatePercent,
    vatAmountNPR,
    grandTotalNPR,
    costPerSqmNPR,
    costPerSqftNPR,
    amountInWords: isNe
      ? amountInNepaliWordsDevanagari(grandTotalNPR)
      : amountInNepaleseWords(grandTotalNPR),
    lineItems,
    structuralTakeoff: {
      specTier,
      pierShape,
      topVentHeightM,
      topVentSides,
      hasArchWebStruts,
      archWebStrutsNetM,
      sidewallRailNetM,
      topVentSteelNetM,
      topVentNetAreaSqm,
      topVentNetMeshName,
      topVentPolymerExtraSqm,
      jaliSidewallGableAreaSqm,
      pitLengthM,
      pitBreadthM,
      pitDepthM,
      pierLengthM,
      pierBreadthM,
      pierDepthM,
      columnPipeName: colPipe?.name ?? `${input.pipeMaterialType} 60mm OD`,
      columnPipeOdMm: colPipe?.outerDiameterMm ?? 60.3,
      columnPipeThicknessMm: colPipe?.thicknessMm ?? 2.0,
      trussPipeName: archPipe?.name ?? `${input.pipeMaterialType} 48mm OD`,
      trussPipeOdMm: archPipe?.outerDiameterMm ?? 48.3,
      trussPipeThicknessMm: archPipe?.thicknessMm ?? 2.0,
      bottomChordPipeName: chordPipe?.name ?? archPipe?.name ?? `${input.pipeMaterialType} 48mm OD`,
      bottomChordPipeOdMm: chordPipe?.outerDiameterMm ?? archPipe?.outerDiameterMm ?? 48.3,
      bottomChordPipeThicknessMm: chordPipe?.thicknessMm ?? archPipe?.thicknessMm ?? 2.0,
      purlinPipeName: purlinPipe?.name ?? `${input.pipeMaterialType} 33.7mm OD`,
      purlinPipeOdMm: purlinPipe?.outerDiameterMm ?? 33.7,
      purlinPipeThicknessMm: purlinPipe?.thicknessMm ?? 2.0,
      bracingPipeName: bracePipe?.name ?? `${input.pipeMaterialType} 33.7mm OD`,
      bracingPipeOdMm: bracePipe?.outerDiameterMm ?? 33.7,
      bracingPipeThicknessMm: bracePipe?.thicknessMm ?? 2.0,
      doorPipeName: doorPipe?.name ?? `${input.pipeMaterialType} 40mm Square`,
      doorPipeOdMm: doorPipe?.outerDiameterMm ?? 40.0,
      doorPipeThicknessMm: doorPipe?.thicknessMm ?? 2.0,
      numFrames: numPillarLinesLength,
      roofSpanArcOrSlopeM,
      columnPipeNetM: round2(colNetM),
      archAndTrussNetM: round2(archNetM),
      purlinLinesCount: purlinLines,
      longitudinalPurlinNetM: round2(longitudinalPurlinNetM),
      endWallGirtsNetM: round2(endWallGirtsNetM),
      bracingNetM: round2(braceNetM),
      doorFrameNetM: round2(doorFrameNetM),
      trussWebsNetM: round2(trussWebsNetM),
      installedSteelWeightKg,
      pipeGroups,
      pipeWastagePct,
      effectivePolymerAllowancePct,
      jaliSidewallNetM2,
      jaliGableNetM2,
      jaliOverlapPct,
      effectiveSidewallNetHeightM,
    },
  };
}
