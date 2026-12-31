export type PipeMaterialType = "MS Pipe" | "GI Pipe";
export type PipeUsageRole =
  | "Main Column"
  | "Arch / Truss"
  | "Purlin"
  | "Bracing"
  | "Door Frame";
export type PipeUnit = "pcs" | "meter" | "kg";
export type RoofShape = "V" | "Curve";
export type FieldType =
  | "Open Plain Field"
  | "Terraced / Hilly Land"
  | "Commercial Vegetable Farm"
  | "Nursery / Seedling"
  | "Floriculture";

export type OrderStatus = "Draft" | "Quoted" | "Approved";
export type TransportMode = "FLAT" | "PER_KM" | "PERCENT";
export type InsuranceMode = "PERCENT" | "FLAT";
export type LaborMode = "PER_SQM" | "FLAT";
export type DiscountMode = "PERCENT" | "FLAT";

export interface PipeMasterDTO {
  id: string;
  materialType: string;
  name: string;
  outerDiameterMm: number;
  thicknessMm: number;
  standardLengthM: number;
  weightPerMeterKg: number;
  unit: string;
  rateNPR: number;
  usageRole: string;
  isActive: boolean;
}

export interface PolymerMasterDTO {
  id: string;
  name: string;
  polymerCategory?: string; // "Seal Polymer" | "UV Polymer"
  specValue?: number;       // e.g. 200 GSM or 200 micron
  specUnit?: string;        // "GSM" | "micron"
  thicknessMicron: number;
  rollWidthM: number;
  ratePerSqmNPR: number;
  warrantyYears: number;
  description?: string | null;
  isActive: boolean;
}

export interface MeshMasterDTO {
  id: string;
  name: string;
  meshCategory: string;
  rollWidthM: number;
  ratePerSqmNPR: number;
  description?: string | null;
  isActive: boolean;
}

export interface AccessoryMasterDTO {
  id: string;
  code: string;
  name: string;
  unit: string;
  rateNPR: number;
  defaultFormulaRule: string;
  formulaMultiplier: number;
  isActive: boolean;
}

export interface DripMasterDTO {
  id: string;
  code: string;
  name: string;
  unit: string;
  rateNPR: number;
  category: string;
  isActive: boolean;
}

export interface SensorMasterDTO {
  id: string;
  code: string;
  name: string;
  category: string; // "Climate" | "Soil" | "Control"
  unit: string;     // "pcs" | "set"
  rateNPR: number;
  description?: string | null;
  isActive: boolean;
}

export interface CompanySettingsDTO {
  id: string;
  companyName: string;
  companyTagline: string;
  companyAddress: string;
  companyPhone: string;
  companyEmail: string;
  companyOpeningHours?: string;
  companyPanVat: string;
  transportMode: string;
  transportRateNPR: number;
  insuranceMode: string;
  insuranceRate: number;
  laborMode: string;
  laborRateNPR: number;
  vatRatePercent: number;
  vatEnabledByDefault: boolean;
  pipeWastagePercent: number;
  filmWastagePercent: number;
  defaultQuotationValidityDays: number;
  m15RatePerFootingNPR?: number;
  polymerExtraAllowancePct?: number;
  defaultDamWidthM?: number;
  defaultDamGapCm?: number;
  motorPumpRateNPR?: number;
  autoMixtureRateNPR?: number;
}

export interface MasterCatalog {
  pipes: PipeMasterDTO[];
  polymers: PolymerMasterDTO[];
  meshes: MeshMasterDTO[];
  accessories: AccessoryMasterDTO[];
  drips: DripMasterDTO[];
  sensors?: SensorMasterDTO[];
  settings: CompanySettingsDTO;
}

export interface LineItemOverride {
  qty?: number;
  rateNPR?: number;
  note?: string;
}

export type OverridesMap = Record<string, LineItemOverride>;

export interface CalculationInput {
  fieldType: FieldType;
  lengthM: number;
  widthM: number;
  gutterHeightM: number;
  ridgeHeightM: number;
  roofShape: RoofShape;
  columnSpacingM: number;
  maxSpanWidthM?: number;

  pipeMaterialType: PipeMaterialType;
  columnPipeId: string;
  trussPipeId: string;
  purlinPipeId: string;
  bracingPipeId: string;
  doorPipeId?: string | null;

  polymerId: string;
  meshId: string;
  sidewallVentHeightM: number;
  apronHeightM: number;

  includeDrip: boolean;
  bedSpacingM: number;
  dripLinesPerBed: number;
  dripLateralId?: string | null;
  mainlineDistanceM: number;
  includeFertigation: boolean;
  includeWaterTank: boolean;

  transportEnabled: boolean;
  transportMode: TransportMode;
  transportValue: number; // Flat NPR, km distance, or % of materials
  transportRatePerKmNPR?: number;

  insuranceEnabled: boolean;
  insuranceMode: InsuranceMode;
  insuranceValue: number; // % or Flat NPR

  laborMode: LaborMode;
  laborRateNPR: number;

  discountMode: DiscountMode;
  discountValue: number;

  vatEnabled: boolean;
  vatRatePercent: number;

  pipeWastagePercent?: number;
  filmWastagePercent?: number;

  overrides?: OverridesMap;
}

export interface StructuralGeometry {
  lengthM: number;
  widthM: number;
  areaSqm: number;
  areaSqft: number;
  gutterHeightM: number;
  ridgeHeightM: number;
  archRiseM: number;
  foundationDepthM: number;
  roofShape: RoofShape;
  requestedSpacingM: number;
  numBaysLength: number;
  effectiveBaySpacingM: number;
  numPillarLinesLength: number;
  numSpansWidth: number;
  spanWidthM: number;
  numPillarLinesWidth: number;
  totalColumns: number;
  roofSpanSurfaceLengthM: number;
  totalRoofSurfaceWidthM: number;
  gableAreaPerSpanM2: number;
  archRadiusM: number | null;
  roofSlopeAngleDeg: number | null;
  perimeterM: number;
  bracingFactor: number;
  numDripBeds: number;
  totalDripLines: number;
}

export interface StructureBoqItem {
  id: string;
  item: string;
  pipeId: string;
  pipeSpec: string;
  materialType: string;
  unit: string;
  netLengthM: number;
  qtyMeters: number; // Including wastage / standard pipe rounding
  standardLengthM: number;
  pieces6m: number;
  estimatedWeightKg: number;
  rateNPR: number;
  amountNPR: number;
  formulaNote: string;
  isOverridden: boolean;
  originalQty?: number;
  originalRateNPR?: number;
  overrideNote?: string;
}

export interface StandardBoqItem {
  id: string;
  section: "covering" | "drip";
  item: string;
  specification: string;
  unit: string;
  qty: number;
  rateNPR: number;
  amountNPR: number;
  formulaNote: string;
  isOverridden: boolean;
  originalQty?: number;
  originalRateNPR?: number;
  overrideNote?: string;
}

export interface EstimateSummary {
  structureSubtotalNPR: number;
  totalSteelWeightKg: number;
  installedSteelWeightKg?: number;
  totalStandardPipesPcs: number;
  coveringSubtotalNPR: number;
  dripSubtotalNPR: number;
  materialSubtotalNPR: number;
  laborCostNPR: number;
  laborDescription: string;
  transportCostNPR: number;
  transportDescription: string;
  insuranceCostNPR: number;
  insuranceDescription: string;
  logisticsSubtotalNPR: number;
  subTotalNPR: number;
  discountAmountNPR: number;
  discountDescription: string;
  taxableAmountNPR: number;
  vatEnabled: boolean;
  vatRatePercent: number;
  vatAmountNPR: number;
  grandTotalNPR: number;
  costPerSqmNPR: number;
  costPerSqftNPR: number;
  amountInWords: string;
  overriddenCount: number;
}

export interface CalculationResult {
  geometry: StructuralGeometry;
  structureBoq: StructureBoqItem[];
  coveringBoq: StandardBoqItem[];
  dripBoq: StandardBoqItem[];
  summary: EstimateSummary;
}

export interface OrderVisualDTO {
  id: string;
  orderId: string;
  prompt: string;
  imageUrl: string;
  provider: string;
  viewType: string;
  isSelected: boolean;
  createdAt: string;
}
