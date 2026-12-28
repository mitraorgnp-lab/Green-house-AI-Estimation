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
  return Math.round(n * 100) / 100;
}

export function buildEngineeringEstimatePackage(params: {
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
    ridgeHeightM,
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

  const pitL = 0.45;
  const pitB = 0.45;
  const pitD = 0.6;
  const excavationVolM3 = r2(result.m15FootingsCount * pitL * pitB * pitD);
  const concreteVolM3 = result.m15ConcreteVolumeM3;
  const colTotalLenM = r2(gutterHeightM + 0.6); // includes 0.60m embedment
  const colPipeTotalM = r2(result.totalColumns * colTotalLenM);
  const numFrames = result.numBaysLength + 1;
  const roofRibLenM = result.roofSurfaceWidthM;
  const purlinLines = 5;
  const purlinTotalM = r2(purlinLines * lengthM);
  const bracingAndDoorM = Math.max(
    0,
    r2(result.totalPipeLengthM - colPipeTotalM - numFrames * roofRibLenM - purlinTotalM)
  );
  const perimeterM = r2(2 * (lengthM + widthM));
  const doorOpeningDeductM = 2.0; // standard double door opening width deduction
  const netJaliLengthM = Math.max(0, r2(perimeterM - doorOpeningDeductM));

  // =========================================================================
  // 1. MEASUREMENT BOOK (MB) ROWS — Traceable SI Engineering Formulas
  // =========================================================================
  const mbRows: MeasurementBookRow[] = [];
  let mbSn = 1;

  mbRows.push({
    sn: mbSn++,
    itemCode: "EW-01",
    description:
      "Earthwork in excavation for column foundation pits in ordinary/medium soil including dressing & disposal",
    location: `Grid A–B (All ${result.m15FootingsCount} column footings)`,
    nos: result.m15FootingsCount,
    lengthM: pitL,
    breadthM: pitB,
    heightDepthM: pitD,
    quantity: excavationVolM3,
    unit: "m³",
    formula: "N × L × B × D",
    remarks: "Assumed 0.45×0.45×0.60m pit; verify soil strata on site",
  });

  mbRows.push({
    sn: mbSn++,
    itemCode: "CC-01",
    description:
      "Providing & laying M15 (1:2:4) Plain Cement Concrete (मसला) in column foundation piers with 20mm down aggregate",
    location: `Grid A–B (${result.m15FootingsCount} piers @ ≤${result.effectiveBaySpacingM}m c/c)`,
    nos: result.m15FootingsCount,
    lengthM: pitL,
    breadthM: pitB,
    heightDepthM: pitD,
    quantity: concreteVolM3,
    unit: "m³",
    formula: "N × L × B × D",
    remarks: `Approx. ${result.m15CementBags} bags OPC cement (50kg)`,
  });

  mbRows.push({
    sn: mbSn++,
    itemCode: "ST-01",
    description: `Vertical main columns using ${pipeMaterialType} (60mm OD) incl. 0.60m concrete embedment`,
    location: `Perimeter & span lines (${result.numBaysLength} bays)`,
    nos: result.totalColumns,
    lengthM: colTotalLenM,
    breadthM: null,
    heightDepthM: null,
    quantity: colPipeTotalM,
    unit: "m",
    formula: "N × L_col",
    remarks: `Gutter Ht ${gutterHeightM}m + 0.60m embedment`,
  });

  mbRows.push({
    sn: mbSn++,
    itemCode: "ST-02",
    description: `${roofLabel} roof hoops/rafters using ${pipeMaterialType} (48mm OD) with tie chords & king posts`,
    location: `Roof frames 1 to ${numFrames}`,
    nos: numFrames,
    lengthM: roofRibLenM,
    breadthM: null,
    heightDepthM: null,
    quantity: r2(numFrames * roofRibLenM),
    unit: "m",
    formula:
      result.topShape === "InverseV"
        ? "N × 2√((W/2)² + (R-H)²)"
        : "N × Arc(W, R-H)",
    remarks: `Ridge Ht ${ridgeHeightM}m, Rise ${r2(ridgeHeightM - gutterHeightM)}m`,
  });

  mbRows.push({
    sn: mbSn++,
    itemCode: "ST-03",
    description: `Longitudinal ridge, intermediate & gutter purlins using ${pipeMaterialType} (33.7mm OD)`,
    location: `Full length (${purlinLines} continuous runs)`,
    nos: purlinLines,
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
    description: `End-wall framing, diagonal wind bracing, door frame & 5% cutting wastage (${result.totalPipes6mPcs} std 6m pipes total)`,
    location: "Front/rear gables & corner bays",
    nos: 1,
    lengthM: bracingAndDoorM,
    breadthM: null,
    heightDepthM: null,
    quantity: bracingAndDoorM,
    unit: "m",
    formula: "ΣL_total − (ST-01+02+03)",
    remarks: `Total steel = ${result.totalPipeLengthM}m (${result.totalPipes6mPcs} pcs × 6m)`,
  });

  mbRows.push({
    sn: mbSn++,
    itemCode: "CV-01",
    description: `Roof cladding with ${result.polymerName} (${result.polymerCategory} · ${result.polymerSpecLabel}) incl. ${result.extraAllowancePct}% bending, overlap & C-profile locking`,
    location: "Full roof envelope",
    nos: 1,
    lengthM,
    breadthM: roofRibLenM,
    heightDepthM: null,
    quantity: result.totalPolymerAreaSqm,
    unit: "m²",
    formula: "L × W_roof × (1 + extra%)",
    remarks: `Net ${result.netPolymerAreaSqm} m² + ${result.extraBendingTighteningSqm} m² extra`,
  });

  if (result.hasJali) {
    mbRows.push({
      sn: mbSn++,
      itemCode: "CV-02",
      description: `Sidewall ventilation cladding with ${result.jaliName} (${result.jaliCategory})`,
      location: "All sidewalls (excl. 2.0m door opening)",
      nos: 1,
      lengthM: netJaliLengthM,
      breadthM: null,
      heightDepthM: sidewallNetHeightM,
      quantity: result.jaliAreaSqm,
      unit: "m²",
      formula: "(Perimeter − Door) × H_net + 5%",
      remarks: `Deducted ${doorOpeningDeductM}m entry door width`,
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

  // Part B: Structural Steel Works
  estimateRows.push({
    sn: estSn++,
    part: "B",
    itemCode: "ST-01–04",
    description: `Supply of ${pipeMaterialType} structural framing (Columns, ${roofLabel} hoops/rafters, purlins, wind bracing & door frame — ${result.totalPipeLengthM}m total)`,
    mbRef: "MB ST-01 to ST-04",
    quantity: result.totalPipes6mPcs,
    unit: "pcs (6m)",
    rateNPR: r2(result.pipesCostNPR / Math.max(1, result.totalPipes6mPcs)),
    amountNPR: result.pipesCostNPR,
    basis: "Calculated",
  });

  // Part C: Cladding, Polymer & Sidewall Jali
  estimateRows.push({
    sn: estSn++,
    part: "C",
    itemCode: "CV-01",
    description: `Supply & fixing of ${result.polymerName} (${result.polymerCategory} · ${result.polymerSpecLabel}) incl. ${result.extraAllowancePct}% bending/locking allowance`,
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

  // Part D: Irrigation, Headworks & Sensors
  if (includeIrrigation && result.irrigationCostNPR > 0) {
    estimateRows.push({
      sn: estSn++,
      part: "D",
      itemCode: "IR-02",
      description: `Complete drip irrigation network for ${result.numDams} dams (${dripLinesPerDam} laterals/dam, sub-main, filter & fittings)`,
      mbRef: "MB IR-01 / IR-02",
      quantity: result.dripLateralMeters,
      unit: "m",
      rateNPR: r2(result.irrigationCostNPR / Math.max(1, result.dripLateralMeters)),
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

  estimateRows.push({
    sn: estSn++,
    part: "E",
    itemCode: "IN-01",
    description: `Site fabrication, welding/clamping, steel erection, polymer tensioning & commissioning (${result.areaSqm} m²)`,
    mbRef: "Full Footprint",
    quantity: result.areaSqm,
    unit: "m²",
    rateNPR: result.installationRatePerSqmNPR,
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
    docNumber: `AAG-EST-${year}-${docCodeSuffix}-01`,
    mbNumber: `AAG-MB-${year}-${docCodeSuffix}-01`,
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
