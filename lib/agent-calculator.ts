import { amountInNepaleseWords, formatNPR, sqmToSqft } from "./nepal-format";
import type { MasterCatalog, PipeMaterialType, SensorMasterDTO } from "./types";

export type AgentTopShape = "Curve" | "InverseV";

export interface SelectedSensorQty {
  sensorId: string;
  qty: number;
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
  topShape: AgentTopShape; // "Curve" | "InverseV"
  roofSlopeDeg?: number; // When set (e.g. 45°), auto-computes rise, ridge height & roof surface from slope
  pipeMaterialType: PipeMaterialType; // "GI Pipe" | "MS Pipe"
  polymerId: string;
  polymerExtraAllowancePct?: number; // extra % for bending, tightening, anchoring

  // Jali / Mesh (Optional — "NONE" means no jali)
  jaliId: string; // "NONE" or MeshMaster.id
  sidewallNetHeightM: number;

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
}

export interface AgentLineBreakdown {
  id: string;
  label: string;
  detail: string;
  qtyLabel: string;
  unitRateLabel: string;
  amountNPR: number;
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
    pipeWastagePct: number;
    effectivePolymerAllowancePct: number;
    jaliSidewallNetM2: number;
    jaliGableNetM2: number;
    jaliOverlapPct: number;
    effectiveSidewallNetHeightM: number;
  };
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

export function calculateAgentEstimation(
  input: AgentEstimationInput,
  catalog: MasterCatalog
): AgentEstimationResult {
  const lengthM = Math.max(2, Number(input.lengthM) || 0);
  const widthM = Math.max(2, Number(input.widthM) || 0);
  const gutterHeightM = Math.max(1.8, Number(input.gutterHeightM) || 3.0);
  const columnSpacingM = Math.min(3.0, Math.max(1.5, Number(input.columnSpacingM) || 3.0));

  const areaSqm = round2(lengthM * widthM);
  const areaSqft = round2(sqmToSqft(areaSqm));
  const perimeterM = round2(2 * (lengthM + widthM));

  // =========================================================================
  // 1. DAMS (Raised Crop Beds / ड्याङ) & GAP AUTO-CALCULATION
  // =========================================================================
  const damWidthM = Math.max(0.4, Number(input.damWidthM) || 1.0);
  const damGapCm = Math.max(15, Number(input.damGapCm) || 40);
  const damGapM = damGapCm / 100;

  // N dams + (N + 1) gaps (including walkway gap along outer walls) <= widthM
  const numDams = Math.max(1, Math.floor((widthM - damGapM) / (damWidthM + damGapM)));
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
  let riseM: number;
  let effectiveRidgeHeightM: number;
  let roofSlopeDeg: number;
  let roofSpanArcOrSlopeM: number;
  let gableAreaPerSpanM2: number;

  if (input.roofSlopeDeg && input.roofSlopeDeg > 0 && input.roofSlopeDeg < 75) {
    // 45° (or specified angle) slope drives rise, ridge height, pipes, polymer & gable area
    roofSlopeDeg = round2(input.roofSlopeDeg);
    const rad = (roofSlopeDeg * Math.PI) / 180;
    if (input.topShape === "InverseV") {
      riseM = round2(halfSpan * Math.tan(rad));
      effectiveRidgeHeightM = round2(gutterHeightM + riseM);
      roofSpanArcOrSlopeM = round2(2 * Math.hypot(halfSpan, riseM));
      gableAreaPerSpanM2 = round2(0.5 * spanWidthM * riseM);
    } else {
      // Circular arch with exact eave tangent slope = roofSlopeDeg (central angle = 2 * rad)
      const R = halfSpan / Math.sin(rad);
      const theta = 2 * rad;
      riseM = round2(R * (1 - Math.cos(rad)));
      effectiveRidgeHeightM = round2(gutterHeightM + riseM);
      roofSpanArcOrSlopeM = round2(R * theta);
      gableAreaPerSpanM2 = round2(0.5 * R * R * (theta - Math.sin(theta)));
    }
  } else {
    const manualRidge = Math.max(gutterHeightM + 0.5, Number(input.ridgeHeightM) || 4.5);
    effectiveRidgeHeightM = round2(manualRidge);
    riseM = round2(effectiveRidgeHeightM - gutterHeightM);
    if (input.topShape === "InverseV") {
      roofSlopeDeg = round2((Math.atan2(riseM, halfSpan) * 180) / Math.PI);
      roofSpanArcOrSlopeM = round2(2 * Math.hypot(halfSpan, riseM));
      gableAreaPerSpanM2 = round2(0.5 * spanWidthM * riseM);
    } else {
      const c = spanWidthM;
      const h = riseM;
      const R = h / 2 + (c * c) / (8 * h);
      const theta = 4 * Math.atan((2 * h) / c);
      roofSlopeDeg = round2(((theta / 2) * 180) / Math.PI);
      roofSpanArcOrSlopeM = round2(R * theta);
      gableAreaPerSpanM2 = round2(0.5 * R * R * (theta - Math.sin(theta)));
    }
  }
  const roofSurfaceWidthM = round2(roofSpanArcOrSlopeM * numSpansWidth);

  const pickPipe = (role: string) =>
    catalog.pipes.find(
      (p) => p.materialType === input.pipeMaterialType && p.usageRole === role && p.isActive
    ) ??
    catalog.pipes.find((p) => p.materialType === input.pipeMaterialType && p.isActive) ??
    catalog.pipes[0];

  const colPipe = pickPipe("Main Column");
  const archPipe = pickPipe("Arch / Truss");
  const purlinPipe = pickPipe("Purlin");
  const bracePipe = pickPipe("Bracing");
  const doorPipe = pickPipe("Door Frame");

  const pitLengthM = 0.45;
  const pitBreadthM = 0.45;
  const pitDepthM = 0.6;
  const pierLengthM = 0.3;
  const pierBreadthM = 0.3;
  const pierDepthM = 0.6;
  const pipeWastagePct = catalog.settings.pipeWastagePercent ?? 5;
  const wastageMul = 1 + pipeWastagePct / 100;

  const colNetM = totalColumns * (gutterHeightM + 0.6);
  const archNetM =
    numPillarLinesLength *
    numSpansWidth *
    (roofSpanArcOrSlopeM + spanWidthM + riseM);
  const purlinLines = numSpansWidth + (numSpansWidth + 1) + numSpansWidth * 2;
  const longitudinalPurlinNetM = purlinLines * lengthM;
  const endWallGirtsNetM = 2 * widthM * 2;
  const purlinNetM = longitudinalPurlinNetM + endWallGirtsNetM;
  const braceNetM =
    4 * Math.hypot(effectiveBaySpacingM, gutterHeightM) +
    4 * numSpansWidth * Math.hypot(effectiveBaySpacingM, roofSpanArcOrSlopeM / 2);
  const numDoors = areaSqm > 500 ? 2 : 1;
  const doorFrameNetM = numDoors * 14.0;

  const pipePieceCost = (pipe: typeof colPipe, netM: number) => {
    const stdLen = pipe?.standardLengthM || 6.0;
    const pcs = Math.max(1, Math.ceil((netM * wastageMul) / stdLen));
    const meters = round2(pcs * stdLen);
    let cost = 0;
    if (pipe) {
      if (pipe.unit === "pcs") cost = pcs * pipe.rateNPR;
      else if (pipe.unit === "meter") cost = meters * pipe.rateNPR;
      else cost = meters * pipe.weightPerMeterKg * pipe.rateNPR;
    }
    return { pcs, meters, cost: round2(cost) };
  };

  const colCalc = pipePieceCost(colPipe, colNetM);
  const archCalc = pipePieceCost(archPipe, archNetM);
  const purlinCalc = pipePieceCost(purlinPipe, purlinNetM);
  const braceCalc = pipePieceCost(bracePipe, braceNetM);
  const doorCalc = pipePieceCost(doorPipe, doorFrameNetM);

  const totalPipes6mPcs =
    colCalc.pcs + archCalc.pcs + purlinCalc.pcs + braceCalc.pcs + doorCalc.pcs;
  const totalPipeLengthM = round2(
    colCalc.meters + archCalc.meters + purlinCalc.meters + braceCalc.meters + doorCalc.meters
  );
  const pipesCostNPR = round2(
    colCalc.cost + archCalc.cost + purlinCalc.cost + braceCalc.cost + doorCalc.cost
  );

  // M15 मसला (1:2:4 Concrete mix for column footings: 0.30m x 0.30m x 0.60m = 0.054 m³ per pit)
  const m15FootingsCount = totalColumns;
  const m15ConcreteVolumeM3 = round2(
    m15FootingsCount * pierLengthM * pierBreadthM * pierDepthM
  );
  const m15CementBags = Math.ceil(m15FootingsCount * 0.5);
  const m15RatePerFooting = catalog.settings.m15RatePerFootingNPR ?? 650;
  const m15CostNPR = round2(m15FootingsCount * m15RatePerFooting);

  // =========================================================================
  // 3. TOP POLYMER AREA (+ BENDING, TIGHTENING & ANCHORING EXTRA)
  // =========================================================================
  const polymer =
    catalog.polymers.find((p) => p.id === input.polymerId) ?? catalog.polymers[0];
  const extraAllowancePct =
    input.polymerExtraAllowancePct ??
    catalog.settings.polymerExtraAllowancePct ??
    12.0;

  const netPolymerAreaSqm = round2(roofSurfaceWidthM * lengthM);
  // Extra physical margin for side C-profile bending/tucking (+0.8m across width) & gable tightening (+1.0m length) + configured %
  const physicalTighteningSqm =
    (roofSurfaceWidthM + 0.8 * numSpansWidth) * (lengthM + 1.0) - netPolymerAreaSqm;
  const percentAllowanceSqm = netPolymerAreaSqm * (extraAllowancePct / 100);
  const extraBendingTighteningSqm = round2(
    Math.max(physicalTighteningSqm, percentAllowanceSqm)
  );
  const totalPolymerAreaSqm = Math.ceil(
    netPolymerAreaSqm + extraBendingTighteningSqm
  );

  const effectivePolymerAllowancePct =
    netPolymerAreaSqm > 0
      ? round2((extraBendingTighteningSqm / netPolymerAreaSqm) * 100)
      : extraAllowancePct;

  const polymerCategory = polymer?.polymerCategory || "UV Polymer";
  const polymerSpecVal = polymer?.specValue ?? polymer?.thicknessMicron ?? 200;
  const polymerSpecUnit =
    polymer?.specUnit || (polymerCategory === "Seal Polymer" ? "GSM" : "micron");
  const polymerSpecLabel = `${polymerSpecVal} ${polymerSpecUnit}`;
  const polymerRatePerSqmNPR = polymer?.ratePerSqmNPR ?? 115;
  const polymerCostNPR = round2(totalPolymerAreaSqm * polymerRatePerSqmNPR);

  // =========================================================================
  // 4. JALI / MESH (Optional — "NONE" allowed)
  // =========================================================================
  const hasJali = Boolean(input.jaliId && input.jaliId !== "NONE");
  const mesh = hasJali
    ? catalog.meshes.find((m) => m.id === input.jaliId) ?? null
    : null;

  const jaliOverlapPct = 8;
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
    jaliGableNetM2 = round2(2 * numSpansWidth * gableAreaPerSpanM2);
    jaliAreaSqm = Math.ceil(
      (perimeterM * effectiveSidewallNetHeightM + 2 * numSpansWidth * gableAreaPerSpanM2) *
        (1 + jaliOverlapPct / 100)
    );
    jaliRatePerSqmNPR = mesh.ratePerSqmNPR;
    jaliCostNPR = round2(jaliAreaSqm * jaliRatePerSqmNPR);
  }

  // =========================================================================
  // 5. IRRIGATION (TIED TO DAMS), MOTOR & AUTO MIXTURE
  // =========================================================================
  const dripLinesPerDam = Math.max(1, Math.round(input.dripLinesPerDam || 2));
  let dripLateralMeters = 0;
  let irrigationCostNPR = 0;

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
      irrigationCostNPR +
      motorCostNPR +
      autoMixtureCostNPR +
      sensorsSubtotalNPR +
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

  const lineItems: AgentLineBreakdown[] = [
    {
      id: "pipes",
      label: `Structure Steel Pipes (${input.pipeMaterialType})`,
      detail: `${totalColumns} columns · ${numBaysLength} bays @ ${effectiveBaySpacingM}m · ${input.topShape === "Curve" ? "Curve Arch" : "Inverse V"} framing`,
      qtyLabel: `${totalPipes6mPcs} pcs (${totalPipeLengthM}m)`,
      unitRateLabel: "Catalog pipe rates",
      amountNPR: pipesCostNPR,
    },
    {
      id: "m15",
      label: "M15 मसला (Concrete Column Footings)",
      detail: `${m15FootingsCount} pits (1:2:4 PCC mix · ${m15ConcreteVolumeM3} m³ / ~${m15CementBags} cement bags)`,
      qtyLabel: `${m15FootingsCount} footings`,
      unitRateLabel: `${formatNPR(m15RatePerFooting, { decimals: 0 })}/footing`,
      amountNPR: m15CostNPR,
    },
    {
      id: "polymer",
      label: `Top ${polymerCategory} — ${polymer?.name ?? "Polymer"}`,
      detail: `Net ${netPolymerAreaSqm} m² + ${extraBendingTighteningSqm} m² bending/tightening allowance (${polymerSpecLabel})`,
      qtyLabel: `${totalPolymerAreaSqm} sq.m`,
      unitRateLabel: `${formatNPR(polymerRatePerSqmNPR, { decimals: 0 })}/sq.m`,
      amountNPR: polymerCostNPR,
    },
    {
      id: "jali",
      label: mesh ? `Jali / Net — ${mesh.name}` : "Jali / Insect Net (None selected)",
      detail: mesh
        ? `${mesh.meshCategory} · Perimeter sidewalls + gable ends (+8% overlap)`
        : "Optional — open sides selected",
      qtyLabel: mesh ? `${jaliAreaSqm} sq.m` : "0 sq.m",
      unitRateLabel: mesh ? `${formatNPR(jaliRatePerSqmNPR, { decimals: 0 })}/sq.m` : "—",
      amountNPR: jaliCostNPR,
    },
  ];

  if (input.includeIrrigation) {
    lineItems.push({
      id: "irrigation",
      label: "Drip Irrigation System",
      detail: `${numDams} dams × ${dripLinesPerDam} lateral lines (${dripLateralMeters}m) + sub-main, mainline & filter`,
      qtyLabel: `${numDams} dams`,
      unitRateLabel: "Auto BOQ",
      amountNPR: irrigationCostNPR,
    });
  }
  if (input.includeMotor) {
    lineItems.push({
      id: "motor",
      label: "Irrigation Water Motor / Pump",
      detail: "1 HP pressurized water booster motor & starter set",
      qtyLabel: "1 set",
      unitRateLabel: formatNPR(motorCostNPR, { decimals: 0 }),
      amountNPR: motorCostNPR,
    });
  }
  if (input.includeAutoMixture) {
    lineItems.push({
      id: "automix",
      label: "Auto Mixture (Fertigation Dosing Unit)",
      detail: "Automated soluble nutrient mixing & injection unit",
      qtyLabel: "1 unit",
      unitRateLabel: formatNPR(autoMixtureCostNPR, { decimals: 0 }),
      amountNPR: autoMixtureCostNPR,
    });
  }
  if (sensorLines.length > 0) {
    lineItems.push({
      id: "sensors",
      label: `Smart Sensors (${sensorLines.length} item${sensorLines.length > 1 ? "s" : ""})`,
      detail: sensorLines.map((s) => `${s.name} ×${s.qty}`).join(", "),
      qtyLabel: `${sensorLines.reduce((a, b) => a + b.qty, 0)} unit(s)`,
      unitRateLabel: "Multi-item",
      amountNPR: sensorsSubtotalNPR,
    });
  }
  if (lumpsumNPR > 0) {
    lineItems.push({
      id: "lumpsum",
      label: "Lumpsum / लमसम् (Misc Small Items)",
      detail:
        input.lumpsumNote?.trim() ||
        "Small irons, थाक्रा (stakes), binding wire, nails & local consumables",
      qtyLabel: "Lump sum",
      unitRateLabel: "Direct entry",
      amountNPR: lumpsumNPR,
    });
  }

  lineItems.push({
    id: "installation",
    label: "Installation, Fabrication & Erection",
    detail: `Complete site installation for ${areaSqm} sq.m greenhouse`,
    qtyLabel: catalog.settings.laborMode === "FLAT" ? "1 L.S." : `${areaSqm} sq.m`,
    unitRateLabel:
      catalog.settings.laborMode === "FLAT"
        ? "Lump sum"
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
    polymerCostNPR,
    hasJali: Boolean(mesh),
    jaliName: mesh?.name ?? "None",
    jaliCategory: mesh?.meshCategory ?? "None",
    jaliAreaSqm,
    jaliRatePerSqmNPR,
    jaliCostNPR,
    dripLateralMeters,
    irrigationCostNPR,
    motorCostNPR,
    autoMixtureCostNPR,
    sensorLines,
    sensorsSubtotalNPR,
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
    amountInWords: amountInNepaleseWords(grandTotalNPR),
    lineItems,
    structuralTakeoff: {
      pitLengthM,
      pitBreadthM,
      pitDepthM,
      pierLengthM,
      pierBreadthM,
      pierDepthM,
      columnPipeName: colPipe?.name ?? `${input.pipeMaterialType} 60mm OD`,
      columnPipeOdMm: colPipe?.outerDiameterMm ?? 60.3,
      columnPipeThicknessMm: colPipe?.thicknessMm ?? 2.5,
      trussPipeName: archPipe?.name ?? `${input.pipeMaterialType} 48mm OD`,
      trussPipeOdMm: archPipe?.outerDiameterMm ?? 48.3,
      trussPipeThicknessMm: archPipe?.thicknessMm ?? 2.0,
      purlinPipeName: purlinPipe?.name ?? `${input.pipeMaterialType} 33.7mm OD`,
      purlinPipeOdMm: purlinPipe?.outerDiameterMm ?? 33.7,
      purlinPipeThicknessMm: purlinPipe?.thicknessMm ?? 1.8,
      bracingPipeName: bracePipe?.name ?? `${input.pipeMaterialType} 26.9mm OD`,
      bracingPipeOdMm: bracePipe?.outerDiameterMm ?? 26.9,
      bracingPipeThicknessMm: bracePipe?.thicknessMm ?? 1.6,
      doorPipeName: doorPipe?.name ?? `${input.pipeMaterialType} 40mm Square`,
      doorPipeOdMm: doorPipe?.outerDiameterMm ?? 40.0,
      doorPipeThicknessMm: doorPipe?.thicknessMm ?? 1.8,
      numFrames: numPillarLinesLength,
      roofSpanArcOrSlopeM,
      columnPipeNetM: round2(colNetM),
      archAndTrussNetM: round2(archNetM),
      purlinLinesCount: purlinLines,
      longitudinalPurlinNetM: round2(longitudinalPurlinNetM),
      endWallGirtsNetM: round2(endWallGirtsNetM),
      bracingNetM: round2(braceNetM),
      doorFrameNetM: round2(doorFrameNetM),
      pipeWastagePct,
      effectivePolymerAllowancePct,
      jaliSidewallNetM2,
      jaliGableNetM2,
      jaliOverlapPct,
      effectiveSidewallNetHeightM,
    },
  };
}
