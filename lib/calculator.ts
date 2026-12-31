import { amountInNepaleseWords, sqmToSqft } from "./nepal-format";
import { optimizePipeCuttingStock, type PipeCutMember } from "./pipe-cutting-stock";
import type {
  AccessoryMasterDTO,
  CalculationInput,
  CalculationResult,
  DripMasterDTO,
  EstimateSummary,
  FieldType,
  MasterCatalog,
  OverridesMap,
  PipeMasterDTO,
  StandardBoqItem,
  StructuralGeometry,
  StructureBoqItem,
} from "./types";

export const MAX_COLUMN_SPACING_M = 3.0;
export const DEFAULT_MAX_SPAN_WIDTH_M = 8.0;

interface FieldEngineeringProfile {
  foundationDepthM: number;
  bracingFactor: number;
  concreteBagsPerColumn: number;
  note: string;
}

export const FIELD_ENGINEERING_PROFILES: Record<FieldType, FieldEngineeringProfile> = {
  "Open Plain Field": {
    foundationDepthM: 0.6,
    bracingFactor: 1.15,
    concreteBagsPerColumn: 0.5,
    note: "Standard 0.60m footings with 15% open-field wind bracing margin",
  },
  "Terraced / Hilly Land": {
    foundationDepthM: 0.75,
    bracingFactor: 1.5,
    concreteBagsPerColumn: 0.65,
    note: "Deepened 0.75m concrete footings & 50% extra diagonal wind/slope bracing",
  },
  "Commercial Vegetable Farm": {
    foundationDepthM: 0.6,
    bracingFactor: 1.1,
    concreteBagsPerColumn: 0.5,
    note: "Standard commercial trellis-ready footings and chord crop-load support",
  },
  "Nursery / Seedling": {
    foundationDepthM: 0.6,
    bracingFactor: 1.0,
    concreteBagsPerColumn: 0.5,
    note: "Standard nursery framing tuned for high ventilation & insect exclusion",
  },
  Floriculture: {
    foundationDepthM: 0.65,
    bracingFactor: 1.2,
    concreteBagsPerColumn: 0.55,
    note: "Reinforced 0.65m footings for taller precision climate-control floriculture bays",
  },
};

function round2(n: number): number {
  return Math.round((n + (n >= 0 ? 1e-9 : -1e-9)) * 100) / 100;
}

export function validateCalculationInput(input: CalculationInput): void {
  if (!Number.isFinite(input.lengthM) || input.lengthM <= 0) {
    throw new Error("Length must be greater than 0 meters.");
  }
  if (!Number.isFinite(input.widthM) || input.widthM <= 0) {
    throw new Error("Width must be greater than 0 meters.");
  }
  if (!Number.isFinite(input.gutterHeightM) || input.gutterHeightM <= 0) {
    throw new Error("Gutter height must be greater than 0 meters.");
  }
  if (!Number.isFinite(input.ridgeHeightM) || input.ridgeHeightM <= input.gutterHeightM) {
    throw new Error("Ridge/Center height must be greater than Gutter height.");
  }
  if (
    !Number.isFinite(input.columnSpacingM) ||
    input.columnSpacingM <= 0 ||
    input.columnSpacingM > MAX_COLUMN_SPACING_M
  ) {
    throw new Error(
      `Pillar/Bay spacing must be > 0 and cannot exceed ${MAX_COLUMN_SPACING_M.toFixed(1)} meters.`
    );
  }
  if (input.includeDrip && (!Number.isFinite(input.bedSpacingM) || input.bedSpacingM <= 0.3)) {
    throw new Error("Drip bed spacing must be greater than 0.3 meters.");
  }
}

/**
 * Compute structural geometry from order inputs.
 * Enforces columnSpacingM <= 3.0m hard engineering rule.
 */
export function computeStructuralGeometry(input: CalculationInput): StructuralGeometry {
  validateCalculationInput(input);

  const profile =
    FIELD_ENGINEERING_PROFILES[input.fieldType] ??
    FIELD_ENGINEERING_PROFILES["Open Plain Field"];

  const maxSpanWidthM =
    input.maxSpanWidthM && input.maxSpanWidthM > 0
      ? input.maxSpanWidthM
      : DEFAULT_MAX_SPAN_WIDTH_M;

  const areaSqm = round2(input.lengthM * input.widthM);
  const areaSqft = round2(sqmToSqft(areaSqm));
  const archRiseM = round2(input.ridgeHeightM - input.gutterHeightM);
  const perimeterM = round2(2 * (input.lengthM + input.widthM));

  // Hard constraint: every bay <= columnSpacingM <= 3.0m
  const numBaysLength = Math.max(1, Math.ceil(input.lengthM / input.columnSpacingM));
  const effectiveBaySpacingM = round2(input.lengthM / numBaysLength);
  const numPillarLinesLength = numBaysLength + 1;

  // Multi-span handling if width exceeds maxSpanWidthM
  const numSpansWidth = Math.max(1, Math.ceil(input.widthM / maxSpanWidthM));
  const spanWidthM = round2(input.widthM / numSpansWidth);
  const numPillarLinesWidth = numSpansWidth + 1;

  const totalColumns = numPillarLinesLength * numPillarLinesWidth;

  let roofSpanSurfaceLengthM: number;
  let gableAreaPerSpanM2: number;
  let archRadiusM: number | null = null;
  let roofSlopeAngleDeg: number | null = null;

  if (input.roofShape === "V") {
    // V-Shape (Gable) roof geometry using Pythagoras
    const halfSpan = spanWidthM / 2;
    const rafterSlopeM = Math.hypot(halfSpan, archRiseM);
    roofSpanSurfaceLengthM = round2(2 * rafterSlopeM);
    gableAreaPerSpanM2 = round2(0.5 * spanWidthM * archRiseM);
    roofSlopeAngleDeg = round2((Math.atan2(archRiseM, halfSpan) * 180) / Math.PI);
  } else {
    // Curved Arch (Tunnel) roof geometry:
    // Circular segment when rise <= halfSpan; semi-ellipse (matching CAD) when rise > halfSpan
    const c = spanWidthM;
    const h = archRiseM;
    const half = c / 2;
    if (h <= half) {
      const R = h / 2 + (c * c) / (8 * h);
      const theta = 4 * Math.atan((2 * h) / c);
      archRadiusM = round2(R);
      roofSpanSurfaceLengthM = round2(R * theta);
      gableAreaPerSpanM2 = round2(0.5 * R * R * (theta - Math.sin(theta)));
    } else {
      const a = half;
      const b = h;
      const ellipseSemiPerimeter =
        (Math.PI * (3 * (a + b) - Math.sqrt((3 * a + b) * (a + 3 * b)))) / 2;
      archRadiusM = null;
      roofSpanSurfaceLengthM = round2(ellipseSemiPerimeter);
      gableAreaPerSpanM2 = round2((Math.PI * a * b) / 2);
    }
  }

  const totalRoofSurfaceWidthM = round2(roofSpanSurfaceLengthM * numSpansWidth);

  // Drip layout beds calculation
  const pathwayAllowanceM = input.widthM <= 5 ? 0.6 : 0.8;
  const usableBedWidthM = Math.max(0.5, input.widthM - pathwayAllowanceM);
  const numDripBeds = input.includeDrip
    ? Math.max(1, Math.floor(usableBedWidthM / input.bedSpacingM))
    : 0;
  const totalDripLines = input.includeDrip
    ? numDripBeds * Math.max(1, Math.round(input.dripLinesPerBed))
    : 0;

  return {
    lengthM: input.lengthM,
    widthM: input.widthM,
    areaSqm,
    areaSqft,
    gutterHeightM: input.gutterHeightM,
    ridgeHeightM: input.ridgeHeightM,
    archRiseM,
    foundationDepthM: profile.foundationDepthM,
    roofShape: input.roofShape,
    requestedSpacingM: input.columnSpacingM,
    numBaysLength,
    effectiveBaySpacingM,
    numPillarLinesLength,
    numSpansWidth,
    spanWidthM,
    numPillarLinesWidth,
    totalColumns,
    roofSpanSurfaceLengthM,
    totalRoofSurfaceWidthM,
    gableAreaPerSpanM2,
    archRadiusM,
    roofSlopeAngleDeg,
    perimeterM,
    bracingFactor: profile.bracingFactor,
    numDripBeds,
    totalDripLines,
  };
}

function resolvePipe(
  pipes: PipeMasterDTO[],
  pipeId: string | null | undefined,
  materialType: string,
  fallbackRole: string
): PipeMasterDTO {
  if (pipeId) {
    const exact = pipes.find((p) => p.id === pipeId);
    if (exact) return exact;
  }
  const byTypeAndRole = pipes.find(
    (p) => p.materialType === materialType && p.usageRole === fallbackRole && p.isActive
  );
  if (byTypeAndRole) return byTypeAndRole;

  const byType = pipes.find((p) => p.materialType === materialType && p.isActive);
  if (byType) return byType;

  if (pipes.length > 0) return pipes[0];

  throw new Error(`No pipe master records found for role "${fallbackRole}".`);
}

function buildStructureLine(params: {
  id: string;
  item: string;
  pipe: PipeMasterDTO;
  netLengthM: number;
  pipeWastagePercent: number;
  formulaNote: string;
  overrides?: OverridesMap;
  discretePieceLengthM?: number;
  discretePieceCount?: number;
  cutMembers?: PipeCutMember[];
}): StructureBoqItem {
  const {
    id,
    item,
    pipe,
    netLengthM,
    pipeWastagePercent,
    formulaNote,
    overrides,
    discretePieceLengthM,
    discretePieceCount,
    cutMembers,
  } = params;
  const stdLen = pipe.standardLengthM > 0 ? pipe.standardLengthM : 6.0;
  let autoPieces: number;
  let resolvedNote = formulaNote;
  if (cutMembers && cutMembers.length > 0) {
    const plan = optimizePipeCuttingStock({
      members: cutMembers,
      stockLengthM: stdLen,
      wastagePercent: pipeWastagePercent,
    });
    autoPieces = plan.totalStockPcs;
    resolvedNote = `${formulaNote} · ${plan.summaryNote}`;
  } else if (
    discretePieceLengthM !== undefined &&
    discretePieceCount !== undefined &&
    discretePieceLengthM > 0 &&
    discretePieceCount > 0 &&
    discretePieceLengthM <= stdLen + 1e-6
  ) {
    const pcsPerStock = Math.max(1, Math.floor((stdLen + 1e-6) / discretePieceLengthM));
    autoPieces = Math.max(1, Math.ceil(discretePieceCount / pcsPerStock));
    const offcutM = round2(stdLen - pcsPerStock * discretePieceLengthM);
    resolvedNote = `${formulaNote} · unspliced stock: ${pcsPerStock} pc(s)/${stdLen}m tube → ${autoPieces} pcs (${offcutM.toFixed(2)}m offcut/tube)`;
  } else {
    const withWastageM = netLengthM * (1 + pipeWastagePercent / 100);
    autoPieces = Math.max(1, Math.ceil(withWastageM / stdLen));
    if (discretePieceLengthM !== undefined && discretePieceLengthM > stdLen) {
      resolvedNote = `${formulaNote} · requires engineered splice/sleeve or >${stdLen}m mill length`;
    }
  }
  const autoQtyMeters = round2(autoPieces * stdLen);
  const autoWeightKg = round2(autoQtyMeters * pipe.weightPerMeterKg);
  const autoRate = pipe.rateNPR;

  const override = overrides?.[id];
  const hasQtyOverride = override?.qty !== undefined && Number.isFinite(override.qty);
  const hasRateOverride =
    override?.rateNPR !== undefined && Number.isFinite(override.rateNPR);
  const isOverridden = hasQtyOverride || hasRateOverride;

  let finalPieces = autoPieces;
  let finalQtyMeters = autoQtyMeters;
  let finalWeightKg = autoWeightKg;
  const finalRate = hasRateOverride ? override!.rateNPR! : autoRate;

  // Interpret qty override in the pipe's pricing unit
  if (hasQtyOverride) {
    const q = Math.max(0, override!.qty!);
    if (pipe.unit === "pcs") {
      finalPieces = Math.round(q);
      finalQtyMeters = round2(finalPieces * stdLen);
      finalWeightKg = round2(finalQtyMeters * pipe.weightPerMeterKg);
    } else if (pipe.unit === "meter") {
      finalQtyMeters = round2(q);
      finalPieces = Math.ceil(finalQtyMeters / stdLen);
      finalWeightKg = round2(finalQtyMeters * pipe.weightPerMeterKg);
    } else {
      // kg
      finalWeightKg = round2(q);
      finalQtyMeters =
        pipe.weightPerMeterKg > 0 ? round2(finalWeightKg / pipe.weightPerMeterKg) : 0;
      finalPieces = Math.ceil(finalQtyMeters / stdLen);
    }
  }

  let amountNPR: number;
  let originalQtyInUnit: number;
  if (pipe.unit === "pcs") {
    amountNPR = round2(finalPieces * finalRate);
    originalQtyInUnit = autoPieces;
  } else if (pipe.unit === "meter") {
    amountNPR = round2(finalQtyMeters * finalRate);
    originalQtyInUnit = autoQtyMeters;
  } else {
    amountNPR = round2(finalWeightKg * finalRate);
    originalQtyInUnit = autoWeightKg;
  }

  return {
    id,
    item,
    pipeId: pipe.id,
    pipeSpec: `${pipe.name} (${pipe.outerDiameterMm}mm × ${pipe.thicknessMm}mm)`,
    materialType: pipe.materialType,
    unit: pipe.unit,
    netLengthM: round2(netLengthM),
    qtyMeters: finalQtyMeters,
    standardLengthM: stdLen,
    pieces6m: finalPieces,
    estimatedWeightKg: finalWeightKg,
    rateNPR: finalRate,
    amountNPR,
    formulaNote: resolvedNote,
    isOverridden,
    originalQty: isOverridden ? originalQtyInUnit : undefined,
    originalRateNPR: isOverridden ? autoRate : undefined,
    overrideNote: override?.note,
  };
}

function buildStandardLine(params: {
  id: string;
  section: "covering" | "drip";
  item: string;
  specification: string;
  unit: string;
  qty: number;
  rateNPR: number;
  formulaNote: string;
  overrides?: OverridesMap;
}): StandardBoqItem {
  const { id, section, item, specification, unit, qty, rateNPR, formulaNote, overrides } =
    params;
  const autoQty = round2(qty);
  const autoRate = round2(rateNPR);

  const override = overrides?.[id];
  const hasQtyOverride = override?.qty !== undefined && Number.isFinite(override.qty);
  const hasRateOverride =
    override?.rateNPR !== undefined && Number.isFinite(override.rateNPR);
  const isOverridden = hasQtyOverride || hasRateOverride;

  const finalQty = hasQtyOverride ? round2(Math.max(0, override!.qty!)) : autoQty;
  const finalRate = hasRateOverride ? round2(Math.max(0, override!.rateNPR!)) : autoRate;

  return {
    id,
    section,
    item,
    specification,
    unit,
    qty: finalQty,
    rateNPR: finalRate,
    amountNPR: round2(finalQty * finalRate),
    formulaNote,
    isOverridden,
    originalQty: isOverridden ? autoQty : undefined,
    originalRateNPR: isOverridden ? autoRate : undefined,
    overrideNote: override?.note,
  };
}

/**
 * Main Parametric BOQ & Detailed Estimate Calculation Engine.
 * Pure, deterministic, side-effect free.
 */
export function calculateGreenhouseEstimate(
  input: CalculationInput,
  catalog: MasterCatalog
): CalculationResult {
  const geometry = computeStructuralGeometry(input);
  const profile =
    FIELD_ENGINEERING_PROFILES[input.fieldType] ??
    FIELD_ENGINEERING_PROFILES["Open Plain Field"];

  const pipeWastagePercent =
    input.pipeWastagePercent ?? catalog.settings.pipeWastagePercent ?? 5.0;
  const filmWastagePercent =
    input.filmWastagePercent ?? catalog.settings.filmWastagePercent ?? 10.0;
  const overrides = input.overrides ?? {};

  // =========================================================================
  // 1. STRUCTURE BOQ
  // =========================================================================
  const columnPipe = resolvePipe(
    catalog.pipes,
    input.columnPipeId,
    input.pipeMaterialType,
    "Main Column"
  );
  const trussPipe = resolvePipe(
    catalog.pipes,
    input.trussPipeId,
    input.pipeMaterialType,
    "Arch / Truss"
  );
  const purlinPipe = resolvePipe(
    catalog.pipes,
    input.purlinPipeId,
    input.pipeMaterialType,
    "Purlin"
  );
  const bracingPipe = resolvePipe(
    catalog.pipes,
    input.bracingPipeId,
    input.pipeMaterialType,
    "Bracing"
  );
  const doorPipe = resolvePipe(
    catalog.pipes,
    input.doorPipeId,
    input.pipeMaterialType,
    "Door Frame"
  );

  // 1a. Vertical Main Columns (gutter height + underground footing)
  const singleColumnLengthM = geometry.gutterHeightM + geometry.foundationDepthM;
  const totalColumnsNetM = geometry.totalColumns * singleColumnLengthM;

  // Unrounded exact roof span length (prevents intermediate-rounding film underestimates)
  let roofSpanExactM: number;
  if (geometry.roofShape === "V") {
    roofSpanExactM = 2 * Math.hypot(geometry.spanWidthM / 2, geometry.archRiseM);
  } else if (geometry.archRiseM <= geometry.spanWidthM / 2) {
    const c = geometry.spanWidthM;
    const h = geometry.archRiseM;
    const R = h / 2 + (c * c) / (8 * h);
    const theta = 4 * Math.atan((2 * h) / c);
    roofSpanExactM = R * theta;
  } else {
    const a = geometry.spanWidthM / 2;
    const b = geometry.archRiseM;
    roofSpanExactM =
      (Math.PI * (3 * (a + b) - Math.sqrt((3 * a + b) * (a + 3 * b)))) / 2;
  }
  const totalRoofSurfaceExactM = roofSpanExactM * geometry.numSpansWidth;

  // 1b. Roof Rafters (V-Shape) or Curved Arches (Curve)
  const totalRoofArchesNetM =
    geometry.numPillarLinesLength *
    geometry.numSpansWidth *
    roofSpanExactM;

  // 1c. Horizontal Truss Tie Beams, King Posts & Web Struts
  let trussWebsPerSpanFrameM: number;
  let trussNote: string;
  if (geometry.roofShape === "V") {
    const diagonalWebsM =
      2 * Math.hypot(geometry.spanWidthM / 4, geometry.archRiseM / 2);
    trussWebsPerSpanFrameM = geometry.spanWidthM + geometry.archRiseM + diagonalWebsM;
    trussNote = `${geometry.numPillarLinesLength} frames × ${geometry.numSpansWidth} span(s) × (tie ${geometry.spanWidthM}m + king post ${geometry.archRiseM}m + 2 web struts)`;
  } else {
    // Curved arch chord tie beam + center vertical hanger strut
    trussWebsPerSpanFrameM = geometry.spanWidthM + geometry.archRiseM;
    trussNote = `${geometry.numPillarLinesLength} arches × ${geometry.numSpansWidth} span(s) × (chord tie ${geometry.spanWidthM}m + vertical strut ${geometry.archRiseM}m)`;
  }
  const totalTrussTieNetM =
    geometry.numPillarLinesLength * geometry.numSpansWidth * trussWebsPerSpanFrameM;

  // 1d. Longitudinal Purlins (Ridge + Side/Gutter + 2 Intermediate roof purlins per span)
  const purlinLinesCount =
    geometry.numSpansWidth + // ridge purlins
    (geometry.numSpansWidth + 1) + // side & gutter runners
    geometry.numSpansWidth * 2; // intermediate roof purlins
  const totalPurlinsNetM = purlinLinesCount * geometry.lengthM;

  // 1e. End-Wall Framing (both front & back gables: vertical infill posts + horizontal girts)
  const intermediatePostsPerSpan = Math.max(1, Math.floor(geometry.spanWidthM / 2.5) - 1);
  const avgEndPostHeightM = geometry.gutterHeightM + geometry.archRiseM * 0.65;
  const endWallVerticalsM =
    2 * geometry.numSpansWidth * intermediatePostsPerSpan * avgEndPostHeightM;
  const endWallHorizontalsM = 2 * geometry.widthM * 2; // 2 horizontal rails per end wall
  const totalEndWallNetM = endWallVerticalsM + endWallHorizontalsM;

  // 1f. Diagonal Wind Bracing (4 corner wall bays + roof X-bracing, scaled by field profile)
  const wallDiagonalM = Math.hypot(
    geometry.effectiveBaySpacingM,
    geometry.gutterHeightM
  );
  const roofDiagonalM = Math.hypot(
    geometry.effectiveBaySpacingM,
    geometry.roofSpanSurfaceLengthM / 2
  );
  const bracedBayPairs = geometry.numBaysLength >= 8 ? 3 : 2; // front, back, + mid bay for long houses
  const totalBracingNetM =
    (4 * wallDiagonalM + bracedBayPairs * 2 * geometry.numSpansWidth * roofDiagonalM) *
    geometry.bracingFactor;

  // 1g. Entry Door Frame (Double-door vestibule frame: 2.2m H × 1.8m W + crossbars)
  const numDoors = geometry.areaSqm > 500 ? 2 : 1;
  const totalDoorFrameNetM = numDoors * 14.0;

  const nFramesTotal = geometry.numPillarLinesLength * geometry.numSpansWidth;
  const trussCutMembers: PipeCutMember[] =
    geometry.roofShape === "V"
      ? [
          { label: "Tie Beam", lengthM: geometry.spanWidthM, count: nFramesTotal },
          { label: "King Post", lengthM: geometry.archRiseM, count: nFramesTotal },
          {
            label: "Diagonal Web",
            lengthM: Math.hypot(geometry.spanWidthM / 4, geometry.archRiseM / 2),
            count: nFramesTotal * 2,
          },
        ]
      : [
          { label: "Chord Tie", lengthM: geometry.spanWidthM, count: nFramesTotal },
          { label: "Vertical Strut", lengthM: geometry.archRiseM, count: nFramesTotal },
        ];
  const archCutMembers: PipeCutMember[] =
    geometry.roofShape === "V"
      ? [{ label: "Gable Rafter", lengthM: roofSpanExactM / 2, count: nFramesTotal * 2 }]
      : [{ label: "Arch Hoop", lengthM: roofSpanExactM, count: nFramesTotal }];
  const wallBraceCount = Math.max(4, Math.round(4 * geometry.bracingFactor));
  const roofBraceCount = Math.max(
    bracedBayPairs * 2 * geometry.numSpansWidth,
    Math.round(bracedBayPairs * 2 * geometry.numSpansWidth * geometry.bracingFactor)
  );

  const structureBoq: StructureBoqItem[] = [
    buildStructureLine({
      id: "struct-columns",
      item: "Main Vertical Columns (with Underground Footing)",
      pipe: columnPipe,
      netLengthM: totalColumnsNetM,
      pipeWastagePercent,
      formulaNote: `${geometry.totalColumns} cols (${geometry.numPillarLinesLength} lines @ ${geometry.effectiveBaySpacingM}m × ${geometry.numPillarLinesWidth} rows) × (${geometry.gutterHeightM}m + ${geometry.foundationDepthM}m footing)`,
      overrides,
      cutMembers: [
        { label: "Main Column", lengthM: singleColumnLengthM, count: geometry.totalColumns },
      ],
    }),
    buildStructureLine({
      id: "struct-roof-arches",
      item:
        geometry.roofShape === "V"
          ? "V-Shape Gable Roof Rafters"
          : "Curved Arch Roof Hoops",
      pipe: trussPipe,
      netLengthM: totalRoofArchesNetM,
      pipeWastagePercent,
      formulaNote:
        geometry.roofShape === "V"
          ? `${geometry.numPillarLinesLength} frames × ${geometry.numSpansWidth} span(s) × ${geometry.roofSpanSurfaceLengthM}m (2 × √[(${round2(geometry.spanWidthM / 2)})² + (${geometry.archRiseM})²])`
          : geometry.archRadiusM !== null
            ? `${geometry.numPillarLinesLength} arches × ${geometry.numSpansWidth} span(s) × ${geometry.roofSpanSurfaceLengthM}m arc (R=${geometry.archRadiusM}m, rise=${geometry.archRiseM}m)`
            : `${geometry.numPillarLinesLength} arches × ${geometry.numSpansWidth} span(s) × ${geometry.roofSpanSurfaceLengthM}m semi-ellipse (rise=${geometry.archRiseM}m)`,
      overrides,
      cutMembers: archCutMembers,
    }),
    buildStructureLine({
      id: "struct-truss-ties",
      item:
        geometry.roofShape === "V"
          ? "Truss Bottom Tie Beams, King Posts & Web Struts"
          : "Arch Chord Tie Beams & Vertical Hanger Struts",
      pipe: trussPipe,
      netLengthM: totalTrussTieNetM,
      pipeWastagePercent,
      formulaNote: trussNote,
      overrides,
      cutMembers: trussCutMembers,
    }),
    buildStructureLine({
      id: "struct-purlins",
      item: "Longitudinal Purlins (Ridge, Gutter & Intermediate Runners)",
      pipe: purlinPipe,
      netLengthM: totalPurlinsNetM,
      pipeWastagePercent,
      formulaNote: `${purlinLinesCount} continuous lines × ${geometry.lengthM}m length`,
      overrides,
      cutMembers: [
        {
          label: "Longitudinal Purlin",
          lengthM: geometry.lengthM,
          count: purlinLinesCount,
          allowSplice: true,
        },
      ],
    }),
    buildStructureLine({
      id: "struct-endwall",
      item: "End-Wall Framing (Gable Posts & Horizontal Girts)",
      pipe: purlinPipe,
      netLengthM: totalEndWallNetM,
      pipeWastagePercent,
      formulaNote: `Front & rear gable vertical posts + 2 horizontal locking girts across ${geometry.widthM}m width`,
      overrides,
      cutMembers: [
        {
          label: "End-Wall Vertical Post",
          lengthM: avgEndPostHeightM,
          count: 2 * geometry.numSpansWidth * intermediatePostsPerSpan,
        },
        {
          label: "End-Wall Horizontal Girt",
          lengthM: geometry.spanWidthM,
          count: 4 * geometry.numSpansWidth,
        },
      ],
    }),
    buildStructureLine({
      id: "struct-bracing",
      item: `Diagonal Wind & Structural Bracing (${input.fieldType})`,
      pipe: bracingPipe,
      netLengthM: totalBracingNetM,
      pipeWastagePercent,
      formulaNote: `Corner wall + roof X-bracing × ${geometry.bracingFactor}x site factor (${profile.note})`,
      overrides,
      cutMembers: [
        { label: "Wall Diagonal Brace", lengthM: wallDiagonalM, count: wallBraceCount },
        { label: "Roof Diagonal Brace", lengthM: roofDiagonalM, count: roofBraceCount },
      ],
    }),
    buildStructureLine({
      id: "struct-door-frame",
      item: `Entry Door Structural Frame (${numDoors} unit${numDoors > 1 ? "s" : ""})`,
      pipe: doorPipe,
      netLengthM: totalDoorFrameNetM,
      pipeWastagePercent,
      formulaNote: `${numDoors} × 14.0m framed entry vestibule`,
      overrides,
      cutMembers: [
        { label: "Door Jamb", lengthM: 2.2, count: 2 * numDoors },
        { label: "Door Stile", lengthM: 2.1, count: 2 * numDoors },
        { label: "Door Header", lengthM: 1.8, count: numDoors },
        { label: "Door Rail", lengthM: 0.9, count: 4 * numDoors },
      ],
    }),
  ];

  // =========================================================================
  // 2. COVERING & ACCESSORIES BOQ
  // =========================================================================
  const polymer =
    catalog.polymers.find((p) => p.id === input.polymerId) ?? catalog.polymers[0];
  const mesh = catalog.meshes.find((m) => m.id === input.meshId) ?? catalog.meshes[0];

  if (!polymer) throw new Error("No Polymer / UV Film master record available.");
  if (!mesh) throw new Error("No Mesh / Net master record available.");

  const coveringBoq: StandardBoqItem[] = [];

  // 2a. Roof UV Polymer Film (unrounded roof span before final ceil)
  const netRoofPolymerSqm = totalRoofSurfaceExactM * (geometry.lengthM + 1.0);
  const grossRoofPolymerSqm = Math.ceil(
    netRoofPolymerSqm * (1 + filmWastagePercent / 100)
  );
  coveringBoq.push(
    buildStandardLine({
      id: "cov-polymer",
      section: "covering",
      item: `Roof UV Polymer Film — ${polymer.name}`,
      specification: `${polymer.specValue ?? polymer.thicknessMicron} ${polymer.specUnit ?? "micron"}, ${polymer.rollWidthM}m roll width (${polymer.warrantyYears} yr warranty)`,
      unit: "sq.m",
      qty: grossRoofPolymerSqm,
      rateNPR: polymer.ratePerSqmNPR,
      formulaNote: `${geometry.totalRoofSurfaceWidthM}m roof arc/slope × (${geometry.lengthM}m + 1.0m overhang) + ${filmWastagePercent}% overlap/wastage`,
      overrides,
    })
  );

  // 2b. Sidewall & Gable Mesh / जाली
  const sidewallVentHeightM = Math.max(
    0,
    Math.min(geometry.gutterHeightM, input.sidewallVentHeightM)
  );
  const totalGableAreaM2 = 2 * geometry.numSpansWidth * geometry.gableAreaPerSpanM2;
  const netMeshSqm = geometry.perimeterM * sidewallVentHeightM + totalGableAreaM2;
  const grossMeshSqm = Math.ceil(netMeshSqm * 1.08);
  coveringBoq.push(
    buildStandardLine({
      id: "cov-mesh",
      section: "covering",
      item: `Sidewall & Gable Mesh (जाली) — ${mesh.name}`,
      specification: `${mesh.meshCategory}, ${mesh.rollWidthM}m roll width`,
      unit: "sq.m",
      qty: grossMeshSqm,
      rateNPR: mesh.ratePerSqmNPR,
      formulaNote: `Perimeter ${geometry.perimeterM}m × ${sidewallVentHeightM}m vent height + ${round2(totalGableAreaM2)} sq.m gables + 8% overlap`,
      overrides,
    })
  );

  // Helper to lookup active accessory by code
  const accByCode = new Map<string, AccessoryMasterDTO>();
  for (const acc of catalog.accessories) {
    if (acc.isActive) accByCode.set(acc.code, acc);
  }

  // C-Profile length (used for both C-Profile and Zigzag Spring Wire)
  const cProfileMeters = Math.ceil(
    (geometry.perimeterM * 2 + // bottom & gutter-level perimeter locking
      2 * geometry.totalRoofSurfaceWidthM + // both gable roof edges
      (geometry.numSpansWidth - 1) * 2 * geometry.lengthM) * // internal multi-span gutters
      1.05
  );

  const apronAcc = accByCode.get("APRON_SHEET");
  if (apronAcc && input.apronHeightM > 0) {
    const apronSqm = Math.ceil(geometry.perimeterM * input.apronHeightM * 1.08);
    coveringBoq.push(
      buildStandardLine({
        id: "cov-apron",
        section: "covering",
        item: apronAcc.name,
        specification: `${input.apronHeightM}m perimeter splash/skirt barrier`,
        unit: apronAcc.unit,
        qty: apronSqm * apronAcc.formulaMultiplier,
        rateNPR: apronAcc.rateNPR,
        formulaNote: `Perimeter ${geometry.perimeterM}m × ${input.apronHeightM}m apron height + 8% overlap`,
        overrides,
      })
    );
  }

  const cProfileAcc = accByCode.get("C_PROFILE");
  if (cProfileAcc) {
    coveringBoq.push(
      buildStandardLine({
        id: "cov-cprofile",
        section: "covering",
        item: cProfileAcc.name,
        specification: "Perimeter, gutter & gable UV film locking profile",
        unit: cProfileAcc.unit,
        qty: Math.ceil(cProfileMeters * cProfileAcc.formulaMultiplier),
        rateNPR: cProfileAcc.rateNPR,
        formulaNote: `2× perimeter (${round2(geometry.perimeterM * 2)}m) + 2× gable roof profiles + multi-span gutters + 5%`,
        overrides,
      })
    );
  }

  const zigzagAcc = accByCode.get("ZIGZAG_WIRE");
  if (zigzagAcc) {
    const zigzagMeters = Math.ceil(cProfileMeters * 1.05 * zigzagAcc.formulaMultiplier);
    coveringBoq.push(
      buildStandardLine({
        id: "cov-zigzag",
        section: "covering",
        item: zigzagAcc.name,
        specification: "Spring steel PVC-coated locking wire for C-Profile",
        unit: zigzagAcc.unit,
        qty: zigzagMeters,
        rateNPR: zigzagAcc.rateNPR,
        formulaNote: `1.05 × C-Profile run (${cProfileMeters}m) for double-lock overlaps`,
        overrides,
      })
    );
  }

  const clampAcc = accByCode.get("PIPE_CLAMP");
  if (clampAcc) {
    const clampCount = Math.ceil(
      (geometry.totalColumns * 3 +
        geometry.numPillarLinesLength * geometry.numSpansWidth * 5) *
        clampAcc.formulaMultiplier
    );
    coveringBoq.push(
      buildStandardLine({
        id: "cov-clamps",
        section: "covering",
        item: clampAcc.name,
        specification: "Column-to-truss, purlin cross-clamps & bracing clips",
        unit: clampAcc.unit,
        qty: clampCount,
        rateNPR: clampAcc.rateNPR,
        formulaNote: `3 clamps/column (${geometry.totalColumns}) + 5 purlin/truss intersections/span-frame`,
        overrides,
      })
    );
  }

  const boltAcc = accByCode.get("NUT_BOLTS");
  if (boltAcc) {
    const boltQty = Math.max(
      2,
      Math.ceil(
        (geometry.totalColumns * 0.35 +
          geometry.numBaysLength * geometry.numSpansWidth * 0.4) *
          boltAcc.formulaMultiplier
      )
    );
    coveringBoq.push(
      buildStandardLine({
        id: "cov-fasteners",
        section: "covering",
        item: boltAcc.name,
        specification: "Galvanized hex nut-bolts, washers & self-drilling tek screws",
        unit: boltAcc.unit,
        qty: boltQty,
        rateNPR: boltAcc.rateNPR,
        formulaNote: `Proportional to ${geometry.totalColumns} column joints & ${geometry.numBaysLength} bays`,
        overrides,
      })
    );
  }

  const foundationAcc = accByCode.get("FOUNDATION_CONCRETE");
  if (foundationAcc) {
    const bags = Math.ceil(
      geometry.totalColumns *
        profile.concreteBagsPerColumn *
        foundationAcc.formulaMultiplier
    );
    coveringBoq.push(
      buildStandardLine({
        id: "cov-foundation",
        section: "covering",
        item: foundationAcc.name,
        specification: `PCC M15 footings (${geometry.foundationDepthM}m deep × ${geometry.totalColumns} pits)`,
        unit: foundationAcc.unit,
        qty: bags,
        rateNPR: foundationAcc.rateNPR,
        formulaNote: `${geometry.totalColumns} column footings × ${profile.concreteBagsPerColumn} bag/footing (${input.fieldType})`,
        overrides,
      })
    );
  }

  const doorKitAcc = accByCode.get("DOOR_KIT");
  if (doorKitAcc) {
    coveringBoq.push(
      buildStandardLine({
        id: "cov-door-kit",
        section: "covering",
        item: doorKitAcc.name,
        specification: "Complete track/hinges, polycarbonate/poly leaf, handle & lock",
        unit: doorKitAcc.unit,
        qty: numDoors * doorKitAcc.formulaMultiplier,
        rateNPR: doorKitAcc.rateNPR,
        formulaNote: `${numDoors} entry door unit(s) for ${geometry.areaSqm} sq.m greenhouse`,
        overrides,
      })
    );
  }

  const gutterAcc = accByCode.get("GUTTER_CHANNEL");
  if (gutterAcc && geometry.numSpansWidth > 1) {
    const gutterMeters = Math.ceil(
      (geometry.numSpansWidth - 1) * (geometry.lengthM + 0.6) * gutterAcc.formulaMultiplier
    );
    coveringBoq.push(
      buildStandardLine({
        id: "cov-gutter",
        section: "covering",
        item: gutterAcc.name,
        specification: `Internal drainage valley gutter for ${geometry.numSpansWidth}-span structure`,
        unit: gutterAcc.unit,
        qty: gutterMeters,
        rateNPR: gutterAcc.rateNPR,
        formulaNote: `${geometry.numSpansWidth - 1} internal valley(s) × (${geometry.lengthM}m + 0.6m spout overhang)`,
        overrides,
      })
    );
  }

  // Any custom user-defined accessories added in Master Data
  const standardAccCodes = new Set([
    "APRON_SHEET",
    "C_PROFILE",
    "ZIGZAG_WIRE",
    "PIPE_CLAMP",
    "NUT_BOLTS",
    "FOUNDATION_CONCRETE",
    "DOOR_KIT",
    "GUTTER_CHANNEL",
  ]);
  for (const acc of catalog.accessories) {
    if (!acc.isActive || standardAccCodes.has(acc.code)) continue;
    let customQty = acc.formulaMultiplier;
    let note = acc.defaultFormulaRule;
    if (acc.defaultFormulaRule === "CUSTOM_PER_SQM") {
      customQty = Math.ceil(geometry.areaSqm * acc.formulaMultiplier);
      note = `${geometry.areaSqm} sq.m × ${acc.formulaMultiplier}`;
    } else if (acc.defaultFormulaRule === "CUSTOM_PER_PERIMETER") {
      customQty = Math.ceil(geometry.perimeterM * acc.formulaMultiplier);
      note = `Perimeter ${geometry.perimeterM}m × ${acc.formulaMultiplier}`;
    } else if (acc.defaultFormulaRule === "CUSTOM_PER_COLUMN") {
      customQty = Math.ceil(geometry.totalColumns * acc.formulaMultiplier);
      note = `${geometry.totalColumns} columns × ${acc.formulaMultiplier}`;
    }
    coveringBoq.push(
      buildStandardLine({
        id: `cov-custom-${acc.code.toLowerCase()}`,
        section: "covering",
        item: acc.name,
        specification: "Custom master accessory",
        unit: acc.unit,
        qty: customQty,
        rateNPR: acc.rateNPR,
        formulaNote: note,
        overrides,
      })
    );
  }

  // =========================================================================
  // 3. DRIP IRRIGATION BOQ (when enabled)
  // =========================================================================
  const dripBoq: StandardBoqItem[] = [];
  if (input.includeDrip) {
    const dripByCode = new Map<string, DripMasterDTO>();
    for (const d of catalog.drips) {
      if (d.isActive) dripByCode.set(d.code, d);
    }

    const lateralItem =
      (input.dripLateralId
        ? catalog.drips.find((d) => d.id === input.dripLateralId)
        : undefined) ??
      dripByCode.get("DRIP_LATERAL_30") ??
      catalog.drips.find((d) => d.category === "Lateral" && d.isActive);

    const mainlineItem =
      dripByCode.get("MAINLINE_PIPE") ??
      catalog.drips.find((d) => d.category === "Mainline" && d.isActive);
    const submainItem =
      dripByCode.get("SUBMAIN_PIPE") ??
      catalog.drips.find((d) => d.category === "Sub-main" && d.isActive);
    const grommetItem =
      dripByCode.get("GROMMET_TAKEOFF") ??
      catalog.drips.find((d) => d.code.includes("GROMMET") && d.isActive);
    const endCapItem =
      dripByCode.get("END_CAP") ??
      catalog.drips.find((d) => d.code.includes("END_CAP") && d.isActive);
    const valveItem =
      dripByCode.get("CONTROL_VALVE") ??
      catalog.drips.find((d) => d.category === "Valves" && d.isActive);
    const filterItem =
      dripByCode.get("SCREEN_FILTER") ??
      catalog.drips.find((d) => d.category === "Filtration" && d.isActive);
    const venturiItem =
      dripByCode.get("VENTURI_INJECTOR") ??
      catalog.drips.find((d) => d.category === "Fertigation" && d.isActive);
    const tankPumpItem =
      dripByCode.get("WATER_TANK_PUMP") ??
      catalog.drips.find((d) => d.category === "Pump & Tank" && d.isActive);

    if (mainlineItem && input.mainlineDistanceM > 0) {
      dripBoq.push(
        buildStandardLine({
          id: "drip-mainline",
          section: "drip",
          item: mainlineItem.name,
          specification: "Source-to-greenhouse primary supply header",
          unit: mainlineItem.unit,
          qty: Math.ceil(input.mainlineDistanceM),
          rateNPR: mainlineItem.rateNPR,
          formulaNote: `Configured distance from water source (${input.mainlineDistanceM}m)`,
          overrides,
        })
      );
    }

    if (submainItem) {
      const submainM = Math.ceil(geometry.widthM * 1.05);
      dripBoq.push(
        buildStandardLine({
          id: "drip-submain",
          section: "drip",
          item: submainItem.name,
          specification: "Width-wise manifold feeding lateral drip lines",
          unit: submainItem.unit,
          qty: submainM,
          rateNPR: submainItem.rateNPR,
          formulaNote: `Width ${geometry.widthM}m + 5% manifold allowance`,
          overrides,
        })
      );
    }

    if (lateralItem) {
      const lateralM = Math.ceil(geometry.totalDripLines * geometry.lengthM * 1.05);
      dripBoq.push(
        buildStandardLine({
          id: "drip-lateral",
          section: "drip",
          item: lateralItem.name,
          specification: `${geometry.numDripBeds} crop beds (@ ${input.bedSpacingM}m) × ${input.dripLinesPerBed} line(s)/bed`,
          unit: lateralItem.unit,
          qty: lateralM,
          rateNPR: lateralItem.rateNPR,
          formulaNote: `${geometry.numDripBeds} beds × ${input.dripLinesPerBed} lines × ${geometry.lengthM}m + 5% allowance`,
          overrides,
        })
      );
    }

    if (grommetItem) {
      const qty = Math.ceil(geometry.totalDripLines * 1.05);
      dripBoq.push(
        buildStandardLine({
          id: "drip-grommet",
          section: "drip",
          item: grommetItem.name,
          specification: "Sub-main to lateral take-off grommets & connectors",
          unit: grommetItem.unit,
          qty,
          rateNPR: grommetItem.rateNPR,
          formulaNote: `${geometry.totalDripLines} lateral connections + 5% spares`,
          overrides,
        })
      );
    }

    if (endCapItem) {
      dripBoq.push(
        buildStandardLine({
          id: "drip-endcap",
          section: "drip",
          item: endCapItem.name,
          specification: "End-of-line figure-8 flush closures",
          unit: endCapItem.unit,
          qty: geometry.totalDripLines,
          rateNPR: endCapItem.rateNPR,
          formulaNote: `1 end cap per lateral (${geometry.totalDripLines} laterals)`,
          overrides,
        })
      );
    }

    if (valveItem) {
      const valveQty = geometry.numSpansWidth + 1;
      dripBoq.push(
        buildStandardLine({
          id: "drip-valves",
          section: "drip",
          item: valveItem.name,
          specification: "Main shutoff, zone control & flush valves",
          unit: valveItem.unit,
          qty: valveQty,
          rateNPR: valveItem.rateNPR,
          formulaNote: `1 main valve + ${geometry.numSpansWidth} span flush/control valve(s)`,
          overrides,
        })
      );
    }

    if (input.includeFertigation) {
      if (filterItem) {
        dripBoq.push(
          buildStandardLine({
            id: "drip-filter",
            section: "drip",
            item: filterItem.name,
            specification: "Primary anti-clog filtration unit",
            unit: filterItem.unit,
            qty: 1,
            rateNPR: filterItem.rateNPR,
            formulaNote: "1 filtration unit per greenhouse headworks",
            overrides,
          })
        );
      }
      if (venturiItem) {
        dripBoq.push(
          buildStandardLine({
            id: "drip-venturi",
            section: "drip",
            item: venturiItem.name,
            specification: "Soluble fertilizer injection assembly with bypass manifold",
            unit: venturiItem.unit,
            qty: 1,
            rateNPR: venturiItem.rateNPR,
            formulaNote: "1 fertigation assembly included",
            overrides,
          })
        );
      }
    }

    if (input.includeWaterTank && tankPumpItem) {
      dripBoq.push(
        buildStandardLine({
          id: "drip-tank-pump",
          section: "drip",
          item: tankPumpItem.name,
          specification: "Overhead storage tank & pressurized booster pump kit",
          unit: tankPumpItem.unit,
          qty: 1,
          rateNPR: tankPumpItem.rateNPR,
          formulaNote: "Optional water tank & pump package enabled",
          overrides,
        })
      );
    }
  }

  // =========================================================================
  // 4. DETAILED ESTIMATE FINANCIAL SUMMARY
  // =========================================================================
  const structureSubtotalNPR = round2(
    structureBoq.reduce((sum, item) => sum + item.amountNPR, 0)
  );
  const totalSteelWeightKg = round2(
    structureBoq.reduce((sum, item) => sum + item.estimatedWeightKg, 0)
  );
  const pipeWeightMap = new Map(catalog.pipes.map((p) => [p.id, p.weightPerMeterKg]));
  const installedSteelWeightKg = round2(
    structureBoq.reduce(
      (sum, item) => sum + item.netLengthM * (pipeWeightMap.get(item.pipeId) ?? 0),
      0
    )
  );
  const totalStandardPipesPcs = structureBoq.reduce(
    (sum, item) => sum + item.pieces6m,
    0
  );
  const coveringSubtotalNPR = round2(
    coveringBoq.reduce((sum, item) => sum + item.amountNPR, 0)
  );
  const dripSubtotalNPR = round2(
    dripBoq.reduce((sum, item) => sum + item.amountNPR, 0)
  );
  const materialSubtotalNPR = round2(
    structureSubtotalNPR + coveringSubtotalNPR + dripSubtotalNPR
  );

  // Labor / Installation
  const laborCostNPR =
    input.laborMode === "PER_SQM"
      ? round2(geometry.areaSqm * Math.max(0, input.laborRateNPR))
      : round2(Math.max(0, input.laborRateNPR));
  const laborDescription =
    input.laborMode === "PER_SQM"
      ? `Installation, Welding/Assembly & Commissioning (${geometry.areaSqm} sq.m × NPR ${input.laborRateNPR}/sq.m)`
      : `Turnkey Fabrication, Erection & Commissioning (Lump Sum)`;

  // Transportation
  let transportCostNPR = 0;
  let transportDescription = "Excluded (Client-arranged transport)";
  if (input.transportEnabled) {
    const val = Math.max(0, input.transportValue);
    if (input.transportMode === "FLAT") {
      transportCostNPR = round2(val);
      transportDescription = "Site Delivery & Unloading (Flat Charge)";
    } else if (input.transportMode === "PER_KM") {
      const ratePerKm =
        input.transportRatePerKmNPR ??
        (catalog.settings.transportMode === "PER_KM"
          ? catalog.settings.transportRateNPR
          : 120);
      transportCostNPR = round2(val * ratePerKm);
      transportDescription = `Freight & Delivery (${val} km × NPR ${ratePerKm}/km)`;
    } else {
      // PERCENT
      transportCostNPR = round2((materialSubtotalNPR * val) / 100);
      transportDescription = `Freight & Handling (${val}% of material subtotal)`;
    }
  }

  // Insurance
  let insuranceCostNPR = 0;
  let insuranceDescription = "Excluded";
  if (input.insuranceEnabled) {
    const val = Math.max(0, input.insuranceValue);
    if (input.insuranceMode === "PERCENT") {
      const insurableBase = materialSubtotalNPR + laborCostNPR + transportCostNPR;
      insuranceCostNPR = round2((insurableBase * val) / 100);
      insuranceDescription = `Transit & Erection All-Risk Insurance (${val}%)`;
    } else {
      insuranceCostNPR = round2(val);
      insuranceDescription = "Transit & Erection All-Risk Insurance (Flat)";
    }
  }

  const logisticsSubtotalNPR = round2(transportCostNPR + insuranceCostNPR);
  const subTotalNPR = round2(
    materialSubtotalNPR + laborCostNPR + logisticsSubtotalNPR
  );

  // Discount
  const rawDiscount = Math.max(0, input.discountValue || 0);
  const discountAmountNPR =
    input.discountMode === "PERCENT"
      ? round2(Math.min(subTotalNPR, (subTotalNPR * rawDiscount) / 100))
      : round2(Math.min(subTotalNPR, rawDiscount));
  const discountDescription =
    discountAmountNPR > 0
      ? input.discountMode === "PERCENT"
        ? `Special Project Discount (${rawDiscount}%)`
        : "Special Project Discount (Flat NPR)"
      : "No Discount";

  const taxableAmountNPR = round2(Math.max(0, subTotalNPR - discountAmountNPR));
  const vatRatePercent = Math.max(0, input.vatRatePercent ?? 13.0);
  const vatAmountNPR = input.vatEnabled
    ? round2((taxableAmountNPR * vatRatePercent) / 100)
    : 0;
  const grandTotalNPR = round2(taxableAmountNPR + vatAmountNPR);

  const costPerSqmNPR = round2(grandTotalNPR / geometry.areaSqm);
  const costPerSqftNPR = round2(grandTotalNPR / geometry.areaSqft);

  const overriddenCount =
    structureBoq.filter((i) => i.isOverridden).length +
    coveringBoq.filter((i) => i.isOverridden).length +
    dripBoq.filter((i) => i.isOverridden).length;

  const summary: EstimateSummary = {
    structureSubtotalNPR,
    totalSteelWeightKg,
    installedSteelWeightKg,
    totalStandardPipesPcs,
    coveringSubtotalNPR,
    dripSubtotalNPR,
    materialSubtotalNPR,
    laborCostNPR,
    laborDescription,
    transportCostNPR,
    transportDescription,
    insuranceCostNPR,
    insuranceDescription,
    logisticsSubtotalNPR,
    subTotalNPR,
    discountAmountNPR,
    discountDescription,
    taxableAmountNPR,
    vatEnabled: input.vatEnabled,
    vatRatePercent,
    vatAmountNPR,
    grandTotalNPR,
    costPerSqmNPR,
    costPerSqftNPR,
    amountInWords: amountInNepaleseWords(grandTotalNPR),
    overriddenCount,
  };

  return {
    geometry,
    structureBoq,
    coveringBoq,
    dripBoq,
    summary,
  };
}
