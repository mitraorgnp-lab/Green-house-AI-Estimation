import type { AgentEstimationResult } from "./agent-calculator";
import { formatDateLocalized, toDevanagariDigits } from "./nepal-format";
import {
  translateCatalogItemName,
  translateCompanyAddress,
  translateCompanyName,
  translateMeshCategory,
  translatePipeMaterial,
  translatePolymerCategory,
  translateRoofShape,
  translateSpecLabel,
  translateUnit,
  type AppLang,
} from "./nepal-i18n";
import type { CompanySettingsDTO, PipeMaterialType } from "./types";

export interface MeasurementBookRow {
  sn: number;
  itemCode: string;
  description: string;
  location: string;
  nos: number;
  lengthM: number | null;
  breadthM: number | null;
  heightDepthM: number | null;
  quantity: number;
  unit: string;
  formula: string;
  remarks: string;
}

export interface DetailedEstimateRow {
  sn: number;
  part: "A" | "B" | "C" | "D" | "E";
  itemCode: string;
  description: string;
  mbRef: string;
  quantity: number;
  unit: string;
  rateNPR: number;
  amountNPR: number;
  basis: string;
}

export interface EngineeringEstimatePackage {
  docNumber: string;
  mbNumber: string;
  revision: string;
  preparationDate: string;
  projectName: string;
  projectLocation: string;
  clientName: string;
  clientPhone: string;
  contractorName: string;
  contractorAddress: string;
  contractorPhone: string;
  contractorEmail: string;
  mbRows: MeasurementBookRow[];
  estimateRows: DetailedEstimateRow[];
  partTotals: Record<"A" | "B" | "C" | "D" | "E", number>;
}

function r2(n: number): number {
  return Math.round((n + (n >= 0 ? 1e-9 : -1e-9)) * 100) / 100;
}

export function buildEngineeringEstimatePackage(params: {
  projectId?: string;
  district?: string;
  customerName: string;
  customerPhone: string;
  location: string;
  lengthM: number;
  widthM: number;
  gutterHeightM: number;
  ridgeHeightM: number;
  columnSpacingM: number;
  pipeMaterialType: PipeMaterialType;
  sidewallNetHeightM: number;
  includeIrrigation: boolean;
  dripLinesPerDam: number;
  includeMotor: boolean;
  includeAutoMixture: boolean;
  lumpsumNote: string;
  settings: CompanySettingsDTO;
  result: AgentEstimationResult;
  lang?: AppLang;
}): EngineeringEstimatePackage {
  const {
    customerName,
    customerPhone,
    location,
    lengthM,
    widthM,
    gutterHeightM,
    pipeMaterialType,
    sidewallNetHeightM,
    includeIrrigation,
    dripLinesPerDam,
    includeMotor,
    includeAutoMixture,
    lumpsumNote,
    settings,
    result,
  } = params;
  const lang: AppLang = params.lang === "ne" ? "ne" : "en";
  const isNe = lang === "ne";

  const year = new Date().getFullYear();
  const dateStr = formatDateLocalized(new Date(), lang);

  const roofLabel =
    result.topShape === "InverseV"
      ? "Inverse-V Gable Truss"
      : "Curved Arch Tunnel";
  const docCodeSuffix = `${Math.round(lengthM)}X${Math.round(widthM)}`;
  const docInstanceId = params.projectId
    ? params.projectId.replace(/[^a-zA-Z0-9_-]/g, "").toUpperCase().slice(0, 8) || "01"
    : "01";

  const t = result.structuralTakeoff;
  const excavationVolM3 = r2(
    result.m15FootingsCount * t.pitLengthM * t.pitBreadthM * t.pitDepthM
  );
  const concreteVolM3 = result.m15ConcreteVolumeM3;
  const colTotalLenM = r2(gutterHeightM + t.pitDepthM); // includes concrete embedment
  const colPipeTotalM = t.columnPipeNetM;
  const archFrameCount = Math.max(1, t.numFrames * result.numSpansWidth);
  const archFrameLenM = r2(t.archAndTrussNetM / archFrameCount);
  const archTotalM = t.archAndTrussNetM;
  const purlinTotalM = t.longitudinalPurlinNetM;
  const st04NetM = Math.max(
    0,
    r2(result.totalPipeLengthM - colPipeTotalM - archTotalM - purlinTotalM)
  );
  const perimeterM = r2(2 * (lengthM + widthM));

  // =========================================================================
  // 1. MEASUREMENT BOOK (MB) ROWS — Traceable SI Engineering Formulas
  // =========================================================================
  const endAxisLetter = String.fromCharCode(
    65 + Math.min(25, Math.max(1, result.numSpansWidth))
  );
  const mbRows: MeasurementBookRow[] = [];
  let mbSn = 1;

  mbRows.push({
    sn: mbSn++,
    itemCode: "EW-01",
    description:
      "Earthwork in excavation for column foundation pits in ordinary/medium soil including dressing & disposal",
    location: `Grid A–${endAxisLetter} (All ${result.m15FootingsCount} column footings)`,
    nos: result.m15FootingsCount,
    lengthM: t.pitLengthM,
    breadthM: t.pitBreadthM,
    heightDepthM: t.pitDepthM,
    quantity: excavationVolM3,
    unit: "m³",
    formula: "N × L × B × D",
    remarks: `Assumed ${t.pitLengthM.toFixed(2)}×${t.pitBreadthM.toFixed(2)}×${t.pitDepthM.toFixed(2)}m excavation pit; verify soil strata on site`,
  });

  mbRows.push({
    sn: mbSn++,
    itemCode: "CC-01",
    description:
      t.pierShape === "circular"
        ? "Providing & laying M15 (1:2:4) Plain Cement Concrete (मसला) in cylindrical column foundation piers (NCPVS 2081 Annex 3)"
        : "Providing & laying M15 (1:2:4) Plain Cement Concrete (मसला) in column foundation piers with 20mm down aggregate",
    location: `Grid A–${endAxisLetter} (${result.m15FootingsCount} piers @ ≤${result.effectiveBaySpacingM}m c/c)`,
    nos: result.m15FootingsCount,
    lengthM: t.pierLengthM,
    breadthM: t.pierBreadthM,
    heightDepthM: t.pierDepthM,
    quantity: concreteVolM3,
    unit: "m³",
    formula: t.pierShape === "circular" ? "N × (π/4) × D² × H" : "N × L × B × D",
    remarks:
      t.pierShape === "circular"
        ? `Ø${t.pierLengthM.toFixed(2)}m × ${t.pierDepthM.toFixed(2)}m cylindrical pier (NCPVS 2081 Annex 3); approx. ${result.m15CementBags} bags OPC cement (50kg)`
        : `${t.pierLengthM.toFixed(2)}×${t.pierBreadthM.toFixed(2)}×${t.pierDepthM.toFixed(2)}m pier inside pit; approx. ${result.m15CementBags} bags OPC cement (50kg)`,
  });

  mbRows.push({
    sn: mbSn++,
    itemCode: "ST-01",
    description: `Vertical main columns using ${pipeMaterialType} (${t.columnPipeOdMm}mm OD) incl. ${t.pitDepthM.toFixed(2)}m concrete embedment`,
    location: `Perimeter & span lines (${result.numBaysLength} bays)`,
    nos: result.totalColumns,
    lengthM: colTotalLenM,
    breadthM: null,
    heightDepthM: null,
    quantity: colPipeTotalM,
    unit: "m",
    formula: "N × L_col",
    remarks: `Gutter Ht ${gutterHeightM}m + ${t.pitDepthM.toFixed(2)}m embedment`,
  });

  mbRows.push({
    sn: mbSn++,
    itemCode: "ST-02",
    description:
      t.bottomChordPipeOdMm !== t.trussPipeOdMm
        ? `${roofLabel} roof hoops/rafters (${t.trussPipeOdMm}mm OD) & bottom chords (${t.bottomChordPipeOdMm}mm OD) using ${pipeMaterialType}`
        : `${roofLabel} roof hoops/rafters using ${pipeMaterialType} (${t.trussPipeOdMm}mm OD) with tie chords & king posts`,
    location: `Roof frames 1 to ${t.numFrames} (${result.numSpansWidth} span${result.numSpansWidth > 1 ? "s" : ""})`,
    nos: t.numFrames * result.numSpansWidth,
    lengthM: archFrameLenM,
    breadthM: null,
    heightDepthM: null,
    quantity: archTotalM,
    unit: "m",
    formula:
      result.topShape === "InverseV"
        ? "N_f×N_s × (2√((S/2)²+h²) + S + h + 2√((S/4)²+(h/2)²))"
        : "N_f×N_s × (Arc(S,h) + S + h)",
    remarks: `${t.numFrames} frames × ${result.numSpansWidth} span(s); Ridge ${result.effectiveRidgeHeightM}m, Rise ${result.roofRiseM}m${t.trussWebsNetM > 0 ? `, incl. ${t.trussWebsNetM}m gable webs` : ""}`,
  });

  mbRows.push({
    sn: mbSn++,
    itemCode: "ST-03",
    description: `Longitudinal ridge, intermediate & gutter purlins using ${pipeMaterialType} (${t.purlinPipeOdMm}mm OD)`,
    location: `Full length (${t.purlinLinesCount} continuous runs)`,
    nos: t.purlinLinesCount,
    lengthM,
    breadthM: null,
    heightDepthM: null,
    quantity: purlinTotalM,
    unit: "m",
    formula: "N_runs × L",
    remarks: "Continuous along full greenhouse length",
  });

  mbRows.push({
    sn: mbSn++,
    itemCode: "ST-04",
    description: `End-wall girts (${t.endWallGirtsNetM}m), diagonal wind bracing (${t.bracingNetM}m), door frame (${t.doorFrameNetM}m), ${t.pipeWastagePct}% wastage & 6m pipe rounding (${result.totalPipes6mPcs} std 6m pcs)`,
    location: "Front/rear gables & corner bays",
    nos: 1,
    lengthM: st04NetM,
    breadthM: null,
    heightDepthM: null,
    quantity: st04NetM,
    unit: "m",
    formula: "ΣL_total − (ST-01+02+03)",
    remarks: `Total steel = ${result.totalPipeLengthM}m (${result.totalPipes6mPcs} pcs × 6m)`,
  });

  const polymerLabel = result.polymerName
    .toLowerCase()
    .includes(result.polymerSpecLabel.toLowerCase())
    ? `${result.polymerName} (${result.polymerCategory})`
    : `${result.polymerName} (${result.polymerCategory} · ${result.polymerSpecLabel})`;

  mbRows.push({
    sn: mbSn++,
    itemCode: "CV-01",
    description: `Roof cladding with ${polymerLabel} incl. ${t.effectivePolymerAllowancePct}% bending, overlap & C-profile locking`,
    location: "Full roof envelope",
    nos: 1,
    lengthM,
    breadthM: result.roofSurfaceWidthM,
    heightDepthM: null,
    quantity: result.totalPolymerAreaSqm,
    unit: "m²",
    formula: "L × W_roof × (1 + extra%)",
    remarks: `Net ${result.netPolymerAreaSqm} m² + ${result.extraBendingTighteningSqm} m² extra (min ${result.extraAllowancePct}% or physical tucking)${result.polymerNeedsSeam ? ` · WARN: ${result.requiredPolymerWidthM}m needed > ${result.polymerRollWidthM}m roll — detail longitudinal seam/overlap` : ""}`,
  });

  if (result.hasJali) {
    mbRows.push({
      sn: mbSn++,
      itemCode: "CV-02",
      description: `Sidewall & gable ventilation cladding with ${result.jaliName} (${result.jaliCategory})`,
      location: "All sidewalls & front/rear gables",
      nos: 1,
      lengthM: perimeterM,
      breadthM: null,
      heightDepthM: t.effectiveSidewallNetHeightM,
      quantity: t.jaliSidewallGableAreaSqm,
      unit: "m²",
      formula: `(P × H_net + Gables) × ${(1 + t.jaliOverlapPct / 100).toFixed(2)}`,
      remarks: `Sidewalls ${t.jaliSidewallNetM2} m² + Gables ${t.jaliGableNetM2} m² + ${t.jaliOverlapPct}% overlap`,
    });
  } else {
    mbRows.push({
      sn: mbSn++,
      itemCode: "CV-02",
      description: "Sidewall Jali / Insect Net (Optional — Excluded by Client)",
      location: "Sidewalls",
      nos: 0,
      lengthM: 0,
      breadthM: null,
      heightDepthM: 0,
      quantity: 0,
      unit: "m²",
      formula: "Excluded",
      remarks: "Not included in current scope",
    });
  }

  if (t.topVentHeightM > 0) {
    mbRows.push({
      sn: mbSn++,
      itemCode: "CV-03",
      description:
        t.topVentSides === 2
          ? "Double-sided top ridge ventilation opening (NCPVS 2081 Annex 3) — insect-net strips, vent riser posts & film flaps"
          : "Top ridge ventilation opening (NCPVS 2081 Annex 3) — insect-net strip, vent riser posts & film flap",
      location: `Full ridge (${result.numSpansWidth} span${result.numSpansWidth > 1 ? "s" : ""} × ${t.topVentSides} side${t.topVentSides > 1 ? "s" : ""})`,
      nos: result.numSpansWidth * t.topVentSides,
      lengthM,
      breadthM: null,
      heightDepthM: t.topVentHeightM,
      quantity: t.topVentNetAreaSqm,
      unit: "m²",
      formula:
        t.topVentSides === 2
          ? "2 × N_spans × L × H_vent × 1.08"
          : "N_spans × L × H_vent × 1.08",
      remarks: `H_vent=${t.topVentHeightM.toFixed(2)}m; vent framing ${t.topVentSteelNetM}m incl. in ST-03; roof flap +${t.topVentPolymerExtraSqm}m² incl. in CV-01`,
    });
  }

  if (result.rollupCurtainPolymerSqm > 0) {
    mbRows.push({
      sn: mbSn++,
      itemCode: "CV-04",
      description: `Roll-up UV poly curtains (${t.topVentSides}-sided ridge flaps, sidewalls & above-vent skirts) incl. +5% overlap`,
      location: "Perimeter walls & ridge vents",
      nos: 1,
      lengthM: perimeterM,
      breadthM: null,
      heightDepthM: null,
      quantity: result.rollupCurtainPolymerSqm,
      unit: "m²",
      formula: "(P×(H_c+0.2) + above-vent + vents) × 1.05",
      remarks: `Matches roof film rate @ NPR ${result.polymerRatePerSqmNPR}/m²`,
    });
  }

  if (result.internalShadeSqm > 0) {
    mbRows.push({
      sn: mbSn++,
      itemCode: "CV-05",
      description: "Internal 50% agro shade screen mounted beneath roof truss incl. +12% overlap & fixing",
      location: "Full interior canopy",
      nos: 1,
      lengthM,
      breadthM: widthM,
      heightDepthM: null,
      quantity: result.internalShadeSqm,
      unit: "m²",
      formula: "L × W × 1.12",
      remarks: "Retractable / fixed thermal & solar shade screen",
    });
  }

  if (result.antiHailNetSqm > 0) {
    mbRows.push({
      sn: mbSn++,
      itemCode: "CV-06",
      description: "External anti-hail stone protection net (70-75 GSM UV HDPE) over roof envelope incl. +8% margin",
      location: "Full exterior roof",
      nos: 1,
      lengthM,
      breadthM: result.roofSurfaceWidthM,
      heightDepthM: null,
      quantity: result.antiHailNetSqm,
      unit: "m²",
      formula: "L × W_roof × 1.08",
      remarks: "External hail impact protection layer",
    });
  }

  for (const hw of result.hardwareItems) {
    mbRows.push({
      sn: mbSn++,
      itemCode: hw.code,
      description: hw.label,
      location: "Structure & cladding assembly",
      nos: hw.quantity,
      lengthM: hw.unit === "m" ? hw.quantity : null,
      breadthM: null,
      heightDepthM: null,
      quantity: hw.quantity,
      unit: hw.unit,
      formula: "Takeoff",
      remarks: hw.note,
    });
  }

  mbRows.push({
    sn: mbSn++,
    itemCode: "IR-01",
    description: `Raised soil planting dams (ड्याङ) preparation with ${result.damGapCm}cm pedestrian walkways`,
    location: `Interior floor (${result.numDams} parallel beds)`,
    nos: result.numDams,
    lengthM: result.damLengthM,
    breadthM: result.damWidthM,
    heightDepthM: 0.25,
    quantity: result.totalDamAreaSqm,
    unit: "m²",
    formula: "N_dams × L_dam × W_dam",
    remarks: `${result.effectivePlantingPct}% net planting utilization`,
  });

  if (includeIrrigation) {
    mbRows.push({
      sn: mbSn++,
      itemCode: "IR-02",
      description: `16mm inline drip irrigation laterals (${dripLinesPerDam} lines/dam), sub-main header, filter & fittings`,
      location: `All ${result.numDams} raised dams`,
      nos: result.numDams * dripLinesPerDam,
      lengthM: result.damLengthM,
      breadthM: null,
      heightDepthM: null,
      quantity: result.dripLateralMeters,
      unit: "m",
      formula: "N_dams × Lines × L_dam × 1.05",
      remarks: "Includes 5% manifold & connection allowance",
    });
  }

  if (includeMotor) {
    mbRows.push({
      sn: mbSn++,
      itemCode: "IR-03",
      description: "1 HP pressurized irrigation water motor pump with plinth & suction/delivery fittings",
      location: "Headworks bay",
      nos: 1,
      lengthM: null,
      breadthM: null,
      heightDepthM: null,
      quantity: 1,
      unit: "set",
      formula: "Count",
      remarks: "Single-phase electric supply by client",
    });
  }

  if (includeAutoMixture) {
    mbRows.push({
      sn: mbSn++,
      itemCode: "IR-04",
      description: "Auto-mixture Venturi fertigation dosing unit with tank & bypass control valves",
      location: "Headworks bay",
      nos: 1,
      lengthM: null,
      breadthM: null,
      heightDepthM: null,
      quantity: 1,
      unit: "set",
      formula: "Count",
      remarks: "Integrated with drip mainline",
    });
  }

  if (result.foggerCostNPR > 0) {
    mbRows.push({
      sn: mbSn++,
      itemCode: "IR-05",
      description: `Overhead 4-way fogger/misting system (${result.foggerNozzlesCount} nozzles + ${result.foggerPipeMeters}m misting pipe)`,
      location: `All ${result.numSpansWidth} span${result.numSpansWidth > 1 ? "s" : ""}`,
      nos: result.foggerNozzlesCount,
      lengthM: result.foggerPipeMeters,
      breadthM: null,
      heightDepthM: null,
      quantity: result.foggerNozzlesCount,
      unit: "set",
      formula: "max(4, ceil(Area/12))",
      remarks: `${result.foggerPipeMeters}m lateral/header misting pipe incl.`,
    });
  }

  if (result.waterTankCostNPR > 0) {
    mbRows.push({
      sn: mbSn++,
      itemCode: "IR-06",
      description: `${result.waterTankLiters} L HDP poly water storage tank for irrigation headworks`,
      location: "Headworks bay",
      nos: 1,
      lengthM: null,
      breadthM: null,
      heightDepthM: null,
      quantity: 1,
      unit: "set",
      formula: "Count",
      remarks: `${result.waterTankLiters}L capacity`,
    });
  }

  if (result.sensorLines.length > 0) {
    const totalSensorQty = result.sensorLines.reduce((s, l) => s + l.qty, 0);
    mbRows.push({
      sn: mbSn++,
      itemCode: "EL-01",
      description: `Climate & soil monitoring sensors (${result.sensorLines.map((s) => `${s.name} ×${s.qty}`).join("; ")})`,
      location: "Interior canopy & root zone",
      nos: totalSensorQty,
      lengthM: null,
      breadthM: null,
      heightDepthM: null,
      quantity: totalSensorQty,
      unit: "pcs/set",
      formula: "Σ Selected Units",
      remarks: "Calibration & testing on commissioning",
    });
  }

  // =========================================================================
  // 2. DETAILED ENGINEERING COST ESTIMATE (BOQ) — Cross-Referenced to MB
  // =========================================================================
  const estimateRows: DetailedEstimateRow[] = [];
  let estSn = 1;

  // Part A: Civil & Foundation Works
  estimateRows.push({
    sn: estSn++,
    part: "A",
    itemCode: "CC-01",
    description: `Foundation pit excavation (EW-01: ${excavationVolM3} m³) & M15 (1:2:4) PCC footings (${result.m15FootingsCount} piers, ${concreteVolM3} m³, ~${result.m15CementBags} bags cement)`,
    mbRef: "MB EW-01 / CC-01",
    quantity: result.m15FootingsCount,
    unit: "pier",
    rateNPR: r2(result.m15CostNPR / Math.max(1, result.m15FootingsCount)),
    amountNPR: result.m15CostNPR,
    basis: "Assumed Prelim.",
  });

  // Part B: Structural Steel Works — Itemized per catalog pipe group (exact qty × rate = amount)
  for (const grp of t.pipeGroups) {
    const qty =
      grp.unit === "pcs" ? grp.pcs : grp.unit === "meter" ? grp.meters : grp.weightKg;
    estimateRows.push({
      sn: estSn++,
      part: "B",
      itemCode: grp.code,
      description: `${grp.label} — ${grp.note}`,
      mbRef: `MB ${grp.code === "ST-05" ? "ST-04" : grp.code === "ST-02b" ? "ST-02" : grp.code}`,
      quantity: qty,
      unit: grp.unit === "pcs" ? "pcs (6m)" : grp.unit,
      rateNPR: grp.rateNPR,
      amountNPR: grp.amountNPR,
      basis: "Calculated",
    });
  }

  // Part C: Cladding, Polymer & Sidewall Jali
  estimateRows.push({
    sn: estSn++,
    part: "C",
    itemCode: "CV-01",
    description: `Supply & fixing of ${polymerLabel} incl. ${t.effectivePolymerAllowancePct}% bending/locking allowance`,
    mbRef: "MB CV-01",
    quantity: result.totalPolymerAreaSqm,
    unit: "m²",
    rateNPR: result.polymerRatePerSqmNPR,
    amountNPR: result.polymerCostNPR,
    basis: "Calculated",
  });

  if (result.hasJali && t.jaliSidewallGableAreaSqm > 0) {
    estimateRows.push({
      sn: estSn++,
      part: "C",
      itemCode: "CV-02",
      description: `Supply & fixing of ${result.jaliName} (${result.jaliCategory}) on perimeter ventilation sidewalls`,
      mbRef: "MB CV-02",
      quantity: t.jaliSidewallGableAreaSqm,
      unit: "m²",
      rateNPR: result.jaliRatePerSqmNPR,
      amountNPR: r2(t.jaliSidewallGableAreaSqm * result.jaliRatePerSqmNPR),
      basis: "Calculated",
    });
  }

  if (t.topVentNetAreaSqm > 0) {
    const topVentNetAmountNPR = r2(t.topVentNetAreaSqm * result.jaliRatePerSqmNPR);
    estimateRows.push({
      sn: estSn++,
      part: "C",
      itemCode: "CV-03",
      description: `Supply & fixing of ${t.topVentSides === 2 ? "double-sided " : ""}top ridge ventilation insect-net strip (${t.topVentNetMeshName || result.jaliName})`,
      mbRef: "MB CV-03",
      quantity: t.topVentNetAreaSqm,
      unit: "m²",
      rateNPR: result.jaliRatePerSqmNPR,
      amountNPR: topVentNetAmountNPR,
      basis: "Calculated",
    });
  }

  if (result.rollupCurtainCostNPR > 0) {
    estimateRows.push({
      sn: estSn++,
      part: "C",
      itemCode: "CV-04",
      description: `Supply & fixing of roll-up UV poly curtains (sidewalls, above-vent & ${t.topVentSides}-sided ridge flaps)`,
      mbRef: "MB CV-04",
      quantity: result.rollupCurtainPolymerSqm,
      unit: "m²",
      rateNPR: result.polymerRatePerSqmNPR,
      amountNPR: result.rollupCurtainCostNPR,
      basis: "Calculated",
    });
  }

  if (result.internalShadeCostNPR > 0) {
    estimateRows.push({
      sn: estSn++,
      part: "C",
      itemCode: "CV-05",
      description: "Supply & fixing of internal 50% agro shade screen (+12% overlap & fixing)",
      mbRef: "MB CV-05",
      quantity: result.internalShadeSqm,
      unit: "m²",
      rateNPR: 100,
      amountNPR: result.internalShadeCostNPR,
      basis: "Calculated",
    });
  }

  if (result.antiHailNetCostNPR > 0) {
    const hailRate = r2(
      result.antiHailNetCostNPR / Math.max(1, result.antiHailNetSqm)
    );
    estimateRows.push({
      sn: estSn++,
      part: "C",
      itemCode: "CV-06",
      description: "Supply & fixing of external anti-hail stone protection net (70-75 GSM)",
      mbRef: "MB CV-06",
      quantity: result.antiHailNetSqm,
      unit: "m²",
      rateNPR: hailRate,
      amountNPR: result.antiHailNetCostNPR,
      basis: "Calculated",
    });
  }

  for (const hw of result.hardwareItems) {
    estimateRows.push({
      sn: estSn++,
      part: "C",
      itemCode: hw.code,
      description: `${hw.label} — ${hw.note}`,
      mbRef: `MB ${hw.code}`,
      quantity: hw.quantity,
      unit: hw.unit,
      rateNPR: hw.rateNPR,
      amountNPR: hw.amountNPR,
      basis: "Calculated",
    });
  }

  // Part D: Irrigation, Headworks & Sensors (package line avoids blended-rate rounding)
  if (includeIrrigation && result.irrigationCostNPR > 0) {
    estimateRows.push({
      sn: estSn++,
      part: "D",
      itemCode: "IR-02",
      description: `Complete drip irrigation package for ${result.numDams} dams (${dripLinesPerDam} laterals/dam, ${result.dripLateralMeters}m lateral, sub-main, 10m mainline, filter & fittings)`,
      mbRef: "MB IR-01 / IR-02",
      quantity: 1,
      unit: "set",
      rateNPR: result.irrigationCostNPR,
      amountNPR: result.irrigationCostNPR,
      basis: "Calculated",
    });
  }

  if (includeMotor && result.motorCostNPR > 0) {
    estimateRows.push({
      sn: estSn++,
      part: "D",
      itemCode: "IR-03",
      description: "Supply & installation of 1 HP pressurized irrigation water motor pump with fittings",
      mbRef: "MB IR-03",
      quantity: 1,
      unit: "set",
      rateNPR: result.motorCostNPR,
      amountNPR: result.motorCostNPR,
      basis: "User-Provided",
    });
  }

  if (includeAutoMixture && result.autoMixtureCostNPR > 0) {
    estimateRows.push({
      sn: estSn++,
      part: "D",
      itemCode: "IR-04",
      description: "Supply & installation of Auto-Mixture Venturi fertigation dosing unit",
      mbRef: "MB IR-04",
      quantity: 1,
      unit: "set",
      rateNPR: result.autoMixtureCostNPR,
      amountNPR: result.autoMixtureCostNPR,
      basis: "User-Provided",
    });
  }

  if (result.foggerCostNPR > 0) {
    estimateRows.push({
      sn: estSn++,
      part: "D",
      itemCode: "IR-05",
      description: `Complete 4-way fogger/misting kit (${result.foggerNozzlesCount} nozzles + ${result.foggerPipeMeters}m misting pipe)`,
      mbRef: "MB IR-05",
      quantity: 1,
      unit: "set",
      rateNPR: result.foggerCostNPR,
      amountNPR: result.foggerCostNPR,
      basis: "Calculated",
    });
  }

  if (result.waterTankCostNPR > 0) {
    estimateRows.push({
      sn: estSn++,
      part: "D",
      itemCode: "IR-06",
      description: `${result.waterTankLiters} L HDP poly water storage tank for irrigation`,
      mbRef: "MB IR-06",
      quantity: 1,
      unit: "set",
      rateNPR: result.waterTankCostNPR,
      amountNPR: result.waterTankCostNPR,
      basis: "User-Provided",
    });
  }

  result.sensorLines.forEach((sensor, i) => {
    estimateRows.push({
      sn: estSn++,
      part: "D",
      itemCode: `EL-0${i + 1}`,
      description: `${sensor.name} (${sensor.category} automation sensor)`,
      mbRef: "MB EL-01",
      quantity: sensor.qty,
      unit: sensor.unit,
      rateNPR: sensor.rateNPR,
      amountNPR: sensor.amountNPR,
      basis: "User-Provided",
    });
  });

  // Part E: Lumpsum Minor Items, Transport & Site Installation
  if (result.transportNPR > 0) {
    estimateRows.push({
      sn: estSn++,
      part: "E",
      itemCode: "TR-01",
      description: "Material transportation & unloading to project site",
      mbRef: "Transport Provision",
      quantity: 1,
      unit: "L.S.",
      rateNPR: result.transportNPR,
      amountNPR: result.transportNPR,
      basis: "User-Provided",
    });
  }

  if (result.lumpsumNPR > 0) {
    estimateRows.push({
      sn: estSn++,
      part: "E",
      itemCode: "MS-01",
      description: `Lumpsum (लमसम्) minor consumables: ${lumpsumNote.trim() || "Small irons, थाक्रा, binding wire, nuts, bolts & misc"}`,
      mbRef: "Lumpsum Provision",
      quantity: 1,
      unit: "L.S.",
      rateNPR: result.lumpsumNPR,
      amountNPR: result.lumpsumNPR,
      basis: "User-Provided",
    });
  }

  const isFlatLabor = settings.laborMode === "FLAT";
  estimateRows.push({
    sn: estSn++,
    part: "E",
    itemCode: "IN-01",
    description: `Site fabrication, welding/clamping, steel erection, polymer tensioning & commissioning (${result.areaSqm} m²)`,
    mbRef: isFlatLabor ? "Lumpsum Contract" : "Full Footprint",
    quantity: isFlatLabor ? 1 : result.areaSqm,
    unit: isFlatLabor ? "L.S." : "m²",
    rateNPR: isFlatLabor ? result.installationCostNPR : result.installationRatePerSqmNPR,
    amountNPR: result.installationCostNPR,
    basis: "Calculated",
  });

  const partTotals: Record<"A" | "B" | "C" | "D" | "E", number> = {
    A: 0,
    B: 0,
    C: 0,
    D: 0,
    E: 0,
  };
  estimateRows.forEach((row) => {
    partTotals[row.part] = r2(partTotals[row.part] + row.amountNPR);
  });

  return {
    docNumber: `AAG-EST-${year}-${docCodeSuffix}-${docInstanceId}`,
    mbNumber: `AAG-MB-${year}-${docCodeSuffix}-${docInstanceId}`,
    revision: isNe ? "संस्करण ०० (प्रारम्भिक)" : "Rev. 00 (Preliminary)",
    preparationDate: dateStr,
    projectName: isNe
      ? `${toDevanagariDigits(lengthM)} मि. × ${toDevanagariDigits(widthM)} मि. (${toDevanagariDigits(result.areaSqm)} व.मि.) ${translateRoofShape(result.topShape, lang)} कृषि ग्रीनहाउस निर्माण प्रस्ताव`
      : `Proposed Construction of ${lengthM}m × ${widthM}m (${result.areaSqm} m²) ${roofLabel} Agricultural Greenhouse`,
    projectLocation: isNe ? `${location}, नेपाल` : `${location}, Nepal`,
    clientName:
      customerName.trim() ||
      (isNe
        ? "[ग्राहक / फार्मको नाम भर्नुहोस्]"
        : "[To be filled — Client / Employer Name]"),
    clientPhone:
      customerPhone.trim() || (isNe ? "[भर्नुहोस्]" : "[To be filled]"),
    contractorName: translateCompanyName(settings.companyName, lang),
    contractorAddress: translateCompanyAddress(settings.companyAddress, lang),
    contractorPhone: settings.companyPhone,
    contractorEmail: settings.companyEmail,
    mbRows: isNe
      ? mbRows.map((row) => {
          const descMap: Record<string, string> = {
            "EW-01": "पिलर जगको लागि सामान्य/मध्यम माटोमा खाल्डो खन्ने र सफाइ गर्ने काम",
            "CC-01":
              t.pierShape === "circular"
                ? "गोलाकार पिलर जगमा M15 (१:२:४) सिमेन्ट मसला ढलान (NCPVS २०८१ Annex 3)"
                : "पिलर जगमा M15 (१:२:४) सिमेन्ट मसला ढलान (२० मि.मि. गिट्टी सहित)",
            "ST-01": `मुख्य ठाडा पिलर — ${translatePipeMaterial(pipeMaterialType, lang)} (${toDevanagariDigits(t.columnPipeOdMm)} मि.मि. OD), ${toDevanagariDigits(t.pitDepthM.toFixed(2))} मि. जगभित्र सहित`,
            "ST-02": `${translateRoofShape(result.topShape, lang)} छानोको हुप/र्‍याफ्टर, टाइ बिम र किङ पोस्ट — ${translatePipeMaterial(pipeMaterialType, lang)} (${toDevanagariDigits(t.trussPipeOdMm)} मि.मि. OD)`,
            "ST-03": `लामो पर्लिन (डाँडा, गटर र बीचका पाइप) — ${translatePipeMaterial(pipeMaterialType, lang)} (${toDevanagariDigits(t.purlinPipeOdMm)} मि.मि. OD)`,
            "ST-04": `ग्याबल गर्ट, छड्के हावा ब्रेसिङ, ढोका फ्रेम, ${toDevanagariDigits(t.pipeWastagePct)}% खेर र ६ मि. पाइप राउन्डिङ (${toDevanagariDigits(result.totalPipes6mPcs)} थान)`,
            "CV-01": `छानोमा ${translateCatalogItemName(result.polymerName, lang)} (${translatePolymerCategory(result.polymerCategory, lang)} · ${translateSpecLabel(result.polymerSpecLabel, lang)}) लगाउने काम (+${toDevanagariDigits(t.effectivePolymerAllowancePct)}% मोड्ने/कस्ने)`,
            "CV-02": result.hasJali
              ? `साइडवाल र ग्याबलमा ${translateCatalogItemName(result.jaliName, lang)} (${translateMeshCategory(result.jaliCategory, lang)}) लगाउने काम`
              : "साइडवाल जाली / किरा छेक्ने नेट (ग्राहकद्वारा हटाइएको)",
            "CV-03":
              t.topVentSides === 2
                ? "दुई-तर्फी माथिल्लो डाँडा भेन्टिलेसन (NCPVS २०८१ Annex 3) — जाली पट्टी, राइजर पोस्ट र फिल्म फ्ल्याप"
                : "माथिल्लो डाँडा भेन्टिलेसन (NCPVS २०८१ Annex 3) — जाली पट्टी, राइजर पोस्ट र फिल्म फ्ल्याप",
            "CV-04": "रोल-अप युभी पोली पर्दा (साइडवाल, माथिल्लो ग्याबल र टप-भेन्ट फ्ल्याप +५%)",
            "CV-05": "भित्री ५०% छहारी जाली (सेड नेट, +१२% ओभरल्याप सहित)",
            "CV-06": "बाहिरी असिना छेक्ने जाली (एन्टी-हेल नेट, ७०-७५ GSM, +८% मार्जिन)",
            "HW-01": "GI / आल्मुनियम C-प्रोफाइल लक च्यानल",
            "HW-02": "PVC कोटेड जिगज्याग स्प्रिङ तार",
            "HW-03": "GI पाइप क्ल्याम्प / क्रस कनेक्टर",
            "HW-04": "नट-बोल्ट, वासर र SDS स्क्रु",
            "HW-05": "युभी पोली एप्रोन सिट (३०० GSM सिलपोलिन)",
            "HW-06": "प्रवेश ढोका हार्डवेयर सेट (पूर्ण)",
            "HW-07": "रोल-अप गियरबक्स र कनेक्टिङ रड सेट",
            "HW-08": "GI वर्षा पानी गटर च्यानल",
            "IR-01": `उठाइएको माटो ड्याङ तयार गर्ने काम (${toDevanagariDigits(result.damGapCm)} से.मि. हिँड्ने बाटो सहित)`,
            "IR-02": `१६ मि.मि. थोपा सिँचाइ पाइप (प्रति ड्याङ ${toDevanagariDigits(dripLinesPerDam)} लाइन), सब-मेन, फिल्टर र फिटिङ्स`,
            "IR-03": "१ HP प्रेशर सिँचाइ मोटर पम्प र फिटिङ्स जडान",
            "IR-04": "अटो-मिक्सर भेन्चुरी फर्टिगेसन सेट र भल्भ जडान",
            "IR-05": `४-वे फगर / मिस्टिङ प्रणाली (${toDevanagariDigits(result.foggerNozzlesCount)} नोजल + ${toDevanagariDigits(result.foggerPipeMeters)} मि. पाइप)`,
            "IR-06": `${toDevanagariDigits(result.waterTankLiters)} लिटर HDP पानी भण्डारण ट्याङ्की`,
            "EL-01": `मौसम र माटो सेन्सर जडान (${result.sensorLines.map((s) => `${translateCatalogItemName(s.name, lang)} ×${toDevanagariDigits(s.qty)}`).join("; ")})`,
          };
          return {
            ...row,
            description: descMap[row.itemCode] ?? row.description,
            unit: translateUnit(row.unit, lang),
            location: row.location
              .replace(/Grid /g, "ग्रिड ")
              .replace(/All (\d+) column footings/g, "सबै $1 पिलर जग")
              .replace(/Perimeter & span lines/g, "बाहिरी र स्पान लाइन")
              .replace(/bays/g, "बे")
              .replace(/Roof frames/g, "छानो फ्रेम")
              .replace(/Full length/g, "पूरा लम्बाइ")
              .replace(/Front\/rear gables & corner bays/g, "अगाडि/पछाडि ग्याबल र कुना बे")
              .replace(/Full roof envelope/g, "पूरा छानो क्षेत्र")
              .replace(/All sidewalls & front\/rear gables/g, "सबै साइडवाल र ग्याबल")
              .replace(/Sidewalls/g, "साइडवाल")
              .replace(/Full ridge/g, "पूरा डाँडा")
              .replace(/Interior floor/g, "भित्री भुइँ")
              .replace(/parallel beds/g, "ड्याङ")
              .replace(/All (\d+) raised dams/g, "सबै $1 ड्याङ")
              .replace(/Headworks bay/g, "हेडवर्क्स कक्ष")
              .replace(/Interior canopy & root zone/g, "भित्री बाली र जरा क्षेत्र"),
            remarks: toDevanagariDigits(row.remarks)
              .replace(/bags OPC cement/g, "बोरा सिमेन्ट")
              .replace(/cylindrical pier/g, "गोलाकार जग")
              .replace(/pier inside pit/g, "जग")
              .replace(/approx\./g, "करिब"),
          };
        })
      : mbRows,
    estimateRows: isNe
      ? estimateRows.map((row) => {
          const basisNe =
            row.basis === "Calculated"
              ? "गणना गरिएको"
              : row.basis === "User-Provided"
                ? "ग्राहकले दिएको"
                : "प्रारम्भिक अनुमान";
          let desc = row.description;
          if (row.itemCode === "CC-01") {
            desc = `जग खाल्डो खन्ने (${toDevanagariDigits(excavationVolM3)} घ.मि.) र M15 (१:२:४) मसला ढलान (${toDevanagariDigits(result.m15FootingsCount)} जग, ${toDevanagariDigits(concreteVolM3)} घ.मि., करिब ${toDevanagariDigits(result.m15CementBags)} बोरा सिमेन्ट)`;
          } else if (row.itemCode.startsWith("ST-")) {
            const grp = t.pipeGroups.find((g) => g.code === row.itemCode);
            desc = grp ? `${grp.label} — ${grp.note}` : desc;
          } else if (row.itemCode === "CV-01") {
            desc = `${translateCatalogItemName(result.polymerName, lang)} (${translatePolymerCategory(result.polymerCategory, lang)} · ${translateSpecLabel(result.polymerSpecLabel, lang)}) आपूर्ति र जडान (+${toDevanagariDigits(t.effectivePolymerAllowancePct)}% मोड्ने/कस्ने)`;
          } else if (row.itemCode === "CV-02") {
            desc = `${translateCatalogItemName(result.jaliName, lang)} (${translateMeshCategory(result.jaliCategory, lang)}) साइडवाल र ग्याबल जडान`;
          } else if (row.itemCode === "CV-03") {
            desc = `${t.topVentSides === 2 ? "दुई-तर्फी " : ""}माथिल्लो डाँडा भेन्टिलेसन जाली पट्टी (${translateCatalogItemName(t.topVentNetMeshName || result.jaliName, lang)}) आपूर्ति र जडान`;
          } else if (row.itemCode === "CV-04") {
            desc = `रोल-अप युभी पोली पर्दा (साइडवाल, माथिल्लो ग्याबल र ${toDevanagariDigits(t.topVentSides)}-तर्फी भेन्ट फ्ल्याप) आपूर्ति र जडान`;
          } else if (row.itemCode === "CV-05") {
            desc = "भित्री ५०% छहारी जाली (सेड नेट, +१२% ओभरल्याप सहित) आपूर्ति र जडान";
          } else if (row.itemCode === "CV-06") {
            desc = "बाहिरी असिना छेक्ने जाली (एन्टी-हेल नेट, ७०-७५ GSM) आपूर्ति र जडान";
          } else if (row.itemCode.startsWith("HW-")) {
            const hw = result.hardwareItems.find((h) => h.code === row.itemCode);
            desc = hw ? `${hw.label} — ${hw.note}` : desc;
          } else if (row.itemCode === "IR-02") {
            desc = `${toDevanagariDigits(result.numDams)} ड्याङको पूर्ण थोपा सिँचाइ सेट (प्रति ड्याङ ${toDevanagariDigits(dripLinesPerDam)} लाइन, ${toDevanagariDigits(result.dripLateralMeters)} मि. पाइप, सब-मेन, मेनलाइन र फिल्टर)`;
          } else if (row.itemCode === "IR-03") {
            desc = "१ HP प्रेशर सिँचाइ मोटर पम्प आपूर्ति र जडान";
          } else if (row.itemCode === "IR-04") {
            desc = "अटो-मिक्सर भेन्चुरी फर्टिगेसन सेट आपूर्ति र जडान";
          } else if (row.itemCode === "IR-05") {
            desc = `४-वे फगर / मिस्टिङ किट (${toDevanagariDigits(result.foggerNozzlesCount)} नोजल + ${toDevanagariDigits(result.foggerPipeMeters)} मि. पाइप) आपूर्ति र जडान`;
          } else if (row.itemCode === "IR-06") {
            desc = `${toDevanagariDigits(result.waterTankLiters)} लिटर HDP पानी ट्याङ्की आपूर्ति र जडान`;
          } else if (row.itemCode === "TR-01") {
            desc = "निर्माण स्थलसम्म सामग्री ढुवानी तथा अनलोडिङ खर्च";
          } else if (row.itemCode.startsWith("EL-")) {
            desc = `${translateCatalogItemName(desc.replace(/\s*\(.*\)$/, ""), lang)} (स्मार्ट सेन्सर)`;
          } else if (row.itemCode === "MS-01") {
            desc = `लमसम् साना सामग्री: ${lumpsumNote.trim() || "साना फलाम, थाक्रा, बाइन्डिङ तार, नट-बोल्ट र फुटकर"}`;
          } else if (row.itemCode === "IN-01") {
            desc = `साइट फेब्रिकेसन, वेल्डिङ/क्ल्याम्पिङ, पाइप खडा, पोलिमर जडान र हस्तान्तरण (${toDevanagariDigits(result.areaSqm)} व.मि.)`;
          }
          return {
            ...row,
            description: desc,
            unit: translateUnit(row.unit, lang),
            mbRef: row.mbRef
              .replace("Lumpsum Provision", "लमसम् प्रावधान")
              .replace("Transport Provision", "ढुवानी प्रावधान")
              .replace("Lumpsum Contract", "लमसम् ठेक्का")
              .replace("Full Footprint", "पूरा क्षेत्रफल"),
            basis: basisNe,
          };
        })
      : estimateRows,
    partTotals,
  };
}
