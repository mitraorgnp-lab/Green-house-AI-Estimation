import type { AgentEstimationResult } from "./agent-calculator";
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
  basis: "Calculated" | "User-Provided" | "Assumed Prelim.";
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

  const year = new Date().getFullYear();
  const dateStr = new Date().toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });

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
    description: `${roofLabel} roof hoops/rafters using ${pipeMaterialType} (${t.trussPipeOdMm}mm OD) with tie chords & king posts`,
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
      quantity: result.jaliAreaSqm,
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
        "Top ridge ventilation opening (NCPVS 2081 Annex 3) — insect-net strip, vent riser posts & film flap",
      location: `Full ridge (${result.numSpansWidth} span${result.numSpansWidth > 1 ? "s" : ""})`,
      nos: result.numSpansWidth,
      lengthM,
      breadthM: null,
      heightDepthM: t.topVentHeightM,
      quantity: t.topVentNetAreaSqm,
      unit: "m²",
      formula: "N_spans × L × H_vent × 1.08",
      remarks: `H_vent=${t.topVentHeightM.toFixed(2)}m; vent framing ${t.topVentSteelNetM}m incl. in ST-03; roof flap +${t.topVentPolymerExtraSqm}m² incl. in CV-01`,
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
      mbRef: `MB ${grp.code === "ST-05" ? "ST-04" : grp.code}`,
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

  if (result.hasJali && result.jaliCostNPR > 0) {
    estimateRows.push({
      sn: estSn++,
      part: "C",
      itemCode: "CV-02",
      description: `Supply & fixing of ${result.jaliName} (${result.jaliCategory}) on perimeter ventilation sidewalls`,
      mbRef: "MB CV-02",
      quantity: result.jaliAreaSqm,
      unit: "m²",
      rateNPR: result.jaliRatePerSqmNPR,
      amountNPR: result.jaliCostNPR,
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

  // Part E: Lumpsum Minor Items & Site Installation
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
    revision: "Rev. 00 (Preliminary)",
    preparationDate: dateStr,
    projectName: `Proposed Construction of ${lengthM}m × ${widthM}m (${result.areaSqm} m²) ${roofLabel} Agricultural Greenhouse`,
    projectLocation: `${location}, Nepal`,
    clientName: customerName.trim() || "[To be filled — Client / Employer Name]",
    clientPhone: customerPhone.trim() || "[To be filled]",
    contractorName: settings.companyName,
    contractorAddress: settings.companyAddress,
    contractorPhone: settings.companyPhone,
    contractorEmail: settings.companyEmail,
    mbRows,
    estimateRows,
    partTotals,
  };
}
