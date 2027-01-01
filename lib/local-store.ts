import { calculateGreenhouseEstimate } from "./calculator";
import { DEFAULT_AGENT_CATALOG } from "./default-agent-catalog";
import type {
  CalculationInput,
  EstimateSummary,
  MasterCatalog,
  OrderVisualDTO,
  OverridesMap,
  StandardBoqItem,
  StructureBoqItem,
} from "./types";
import type { GreenhouseOrderFormValues } from "./validation";

export const LOCAL_CATALOG_KEY = "aagami_master_catalog_v1";
export const LEGACY_AGENT_RATES_KEY = "aagami_agent_admin_rates_v2";
export const LOCAL_ORDERS_KEY = "aagami_local_orders_v1";

export interface StoredLocalOrder {
  id: string;
  quoteNumber: string;
  status: "Draft" | "Quoted" | "Approved";
  clientName: string;
  clientPanNo: string | null;
  clientPhone: string;
  clientAddress: string;
  clientDistrict: string;
  orderDate: string;
  validityDays: number;
  fieldType: GreenhouseOrderFormValues["fieldType"];
  lengthM: number;
  widthM: number;
  areaSqm: number;
  gutterHeightM: number;
  ridgeHeightM: number;
  roofShape: "V" | "Curve";
  columnSpacingM: number;
  maxSpanWidthM: number;
  pipeMaterialType: "MS Pipe" | "GI Pipe";
  columnPipeId: string;
  trussPipeId: string;
  purlinPipeId: string;
  bracingPipeId: string;
  doorPipeId: string | null;
  polymerId: string;
  meshId: string;
  sidewallVentHeightM: number;
  apronHeightM: number;
  includeDrip: boolean;
  bedSpacingM: number;
  dripLinesPerBed: number;
  dripLateralId: string | null;
  mainlineDistanceM: number;
  includeFertigation: boolean;
  includeWaterTank: boolean;
  transportEnabled: boolean;
  transportMode: "FLAT" | "PER_KM" | "PERCENT";
  transportValue: number;
  insuranceEnabled: boolean;
  insuranceMode: "PERCENT" | "FLAT";
  insuranceValue: number;
  laborMode: "PER_SQM" | "FLAT";
  laborRateNPR: number;
  discountMode: "PERCENT" | "FLAT";
  discountValue: number;
  vatEnabled: boolean;
  vatRatePercent: number;
  notes: string | null;
  overrides: OverridesMap;
  structureBoq: StructureBoqItem[];
  coveringBoq: StandardBoqItem[];
  dripBoq: StandardBoqItem[];
  summary: EstimateSummary;
  selectedVisualId: string | null;
  visuals: OrderVisualDTO[];
  createdAt: string;
}

function isBrowser(): boolean {
  return typeof window !== "undefined" && typeof window.localStorage !== "undefined";
}

export function mergeCatalogWithDefaults(
  saved: Partial<MasterCatalog>,
  base: MasterCatalog = DEFAULT_AGENT_CATALOG
): MasterCatalog {
  const savedPipes = Array.isArray(saved.pipes) ? saved.pipes : [];
  const pipeIds = new Set(savedPipes.map((p) => p.id));
  const pipeSpecKey = (p: MasterCatalog["pipes"][number]) =>
    `${p.materialType}|${p.usageRole}|${p.outerDiameterMm.toFixed(1)}|${p.thicknessMm.toFixed(1)}`;
  const pipeSpecs = new Set(savedPipes.map(pipeSpecKey));
  const mergedPipes =
    savedPipes.length > 0
      ? [
          ...savedPipes,
          ...base.pipes.filter(
            (bp) => !pipeIds.has(bp.id) && !pipeSpecs.has(pipeSpecKey(bp))
          ),
        ]
      : base.pipes;

  const mergeById = <T extends { id: string }>(
    savedList: T[] | undefined,
    baseList: T[]
  ): T[] => {
    if (!Array.isArray(savedList) || savedList.length === 0) return baseList;
    const ids = new Set(savedList.map((item) => item.id));
    return [...savedList, ...baseList.filter((item) => !ids.has(item.id))];
  };

  return {
    pipes: mergedPipes,
    polymers: mergeById(saved.polymers, base.polymers),
    meshes: mergeById(saved.meshes, base.meshes),
    accessories: mergeById(saved.accessories, base.accessories),
    drips: mergeById(saved.drips, base.drips),
    sensors: mergeById(saved.sensors, base.sensors ?? []),
    settings: {
      ...base.settings,
      ...(saved.settings || {}),
    },
  };
}

export function loadLocalCatalog(base: MasterCatalog = DEFAULT_AGENT_CATALOG): MasterCatalog {
  if (!isBrowser()) return base;
  try {
    const raw =
      window.localStorage.getItem(LOCAL_CATALOG_KEY) ||
      window.localStorage.getItem(LEGACY_AGENT_RATES_KEY);
    if (!raw) return base;
    const parsed = JSON.parse(raw) as Partial<MasterCatalog>;
    return mergeCatalogWithDefaults(parsed, base);
  } catch {
    return base;
  }
}

export function saveLocalCatalog(catalog: MasterCatalog): void {
  if (!isBrowser()) return;
  try {
    window.localStorage.setItem(LOCAL_CATALOG_KEY, JSON.stringify(catalog));
  } catch {
    // ignore storage quota errors
  }
}

export function resetLocalCatalog(): MasterCatalog {
  if (isBrowser()) {
    try {
      window.localStorage.removeItem(LOCAL_CATALOG_KEY);
      window.localStorage.removeItem(LEGACY_AGENT_RATES_KEY);
    } catch {
      // ignore
    }
  }
  return DEFAULT_AGENT_CATALOG;
}

export function buildSampleLocalOrders(
  catalog: MasterCatalog = DEFAULT_AGENT_CATALOG
): StoredLocalOrder[] {
  const input1: CalculationInput = {
    fieldType: "Terraced / Hilly Land",
    lengthM: 24,
    widthM: 8,
    gutterHeightM: 3.0,
    ridgeHeightM: 4.5,
    roofShape: "Curve",
    columnSpacingM: 3.0,
    maxSpanWidthM: 8.0,
    pipeMaterialType: "GI Pipe",
    columnPipeId: "default-gi-col",
    trussPipeId: "default-gi-arch",
    purlinPipeId: "default-gi-purlin",
    bracingPipeId: "default-gi-brace",
    doorPipeId: "default-gi-door",
    polymerId: "default-uv-200",
    meshId: "default-mesh-40",
    sidewallVentHeightM: 2.0,
    apronHeightM: 0.7,
    includeDrip: true,
    bedSpacingM: 1.2,
    dripLinesPerBed: 2,
    dripLateralId: "default-drip-lat",
    mainlineDistanceM: 15,
    includeFertigation: true,
    includeWaterTank: false,
    transportEnabled: true,
    transportMode: "FLAT",
    transportValue: 18000,
    insuranceEnabled: true,
    insuranceMode: "PERCENT",
    insuranceValue: 1.5,
    laborMode: "PER_SQM",
    laborRateNPR: 220,
    discountMode: "PERCENT",
    discountValue: 0,
    vatEnabled: true,
    vatRatePercent: 13,
  };
  const res1 = calculateGreenhouseEstimate(input1, catalog);

  const input2: CalculationInput = {
    fieldType: "Commercial Vegetable Farm",
    lengthM: 25,
    widthM: 16,
    gutterHeightM: 3.2,
    ridgeHeightM: 5.0,
    roofShape: "V",
    columnSpacingM: 2.5,
    maxSpanWidthM: 8.0,
    pipeMaterialType: "MS Pipe",
    columnPipeId: "default-ms-col",
    trussPipeId: "default-ms-arch",
    purlinPipeId: "default-ms-purlin",
    bracingPipeId: "default-ms-brace",
    doorPipeId: "default-ms-door",
    polymerId: "default-uv-200-diff",
    meshId: "default-mesh-50",
    sidewallVentHeightM: 2.2,
    apronHeightM: 0.7,
    includeDrip: true,
    bedSpacingM: 1.5,
    dripLinesPerBed: 2,
    dripLateralId: "default-drip-lat-40",
    mainlineDistanceM: 20,
    includeFertigation: true,
    includeWaterTank: true,
    transportEnabled: true,
    transportMode: "FLAT",
    transportValue: 26000,
    insuranceEnabled: true,
    insuranceMode: "PERCENT",
    insuranceValue: 1.5,
    laborMode: "PER_SQM",
    laborRateNPR: 210,
    discountMode: "PERCENT",
    discountValue: 3,
    vatEnabled: true,
    vatRatePercent: 13,
  };
  const res2 = calculateGreenhouseEstimate(input2, catalog);

  return [
    {
      id: "sample-order-pokhara-1",
      quoteNumber: "GH-2026-0001",
      status: "Quoted",
      clientName: "Hemja Commercial Vegetable Farm",
      clientPanNo: "609482315",
      clientPhone: "98460-55304",
      clientAddress: "Pokhara-25, Hemja",
      clientDistrict: "Kaski",
      orderDate: "2026-12-20T00:00:00.000Z",
      validityDays: 30,
      ...input1,
      maxSpanWidthM: input1.maxSpanWidthM ?? 8.0,
      areaSqm: res1.geometry.areaSqm,
      doorPipeId: input1.doorPipeId ?? null,
      dripLateralId: input1.dripLateralId ?? null,
      notes: "Off-season tomato & capsicum commercial production unit with wind-reinforced footings.",
      overrides: {},
      structureBoq: res1.structureBoq,
      coveringBoq: res1.coveringBoq,
      dripBoq: res1.dripBoq,
      summary: res1.summary,
      selectedVisualId: null,
      visuals: [],
      createdAt: "2026-12-20T09:00:00.000Z",
    },
    {
      id: "sample-order-chitwan-2",
      quoteNumber: "GH-2026-0002",
      status: "Approved",
      clientName: "Narayani Krishi Sahakari Sanstha",
      clientPanNo: "304518290",
      clientPhone: "98550-23145",
      clientAddress: "Bharatpur-18, Gunjanagar",
      clientDistrict: "Chitwan",
      orderDate: "2026-12-24T00:00:00.000Z",
      validityDays: 30,
      ...input2,
      maxSpanWidthM: input2.maxSpanWidthM ?? 8.0,
      areaSqm: res2.geometry.areaSqm,
      doorPipeId: input2.doorPipeId ?? null,
      dripLateralId: input2.dripLateralId ?? null,
      notes: "2-span V-shape commercial greenhouse with diffused UV film, 50-mesh anti-virus net & complete pump/tank drip setup.",
      overrides: {},
      structureBoq: res2.structureBoq,
      coveringBoq: res2.coveringBoq,
      dripBoq: res2.dripBoq,
      summary: res2.summary,
      selectedVisualId: null,
      visuals: [],
      createdAt: "2026-12-24T09:00:00.000Z",
    },
  ];
}

export function loadLocalOrders(
  catalog: MasterCatalog = DEFAULT_AGENT_CATALOG
): StoredLocalOrder[] {
  if (!isBrowser()) return buildSampleLocalOrders(catalog);
  try {
    const raw = window.localStorage.getItem(LOCAL_ORDERS_KEY);
    if (!raw) {
      const seeded = buildSampleLocalOrders(catalog);
      window.localStorage.setItem(LOCAL_ORDERS_KEY, JSON.stringify(seeded));
      return seeded;
    }
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) return parsed as StoredLocalOrder[];
  } catch {
    // fallback
  }
  return buildSampleLocalOrders(catalog);
}

export function saveLocalOrders(orders: StoredLocalOrder[]): void {
  if (!isBrowser()) return;
  try {
    window.localStorage.setItem(LOCAL_ORDERS_KEY, JSON.stringify(orders));
  } catch {
    // ignore storage errors
  }
}

export function getLocalOrderById(
  id: string,
  catalog: MasterCatalog = DEFAULT_AGENT_CATALOG
): StoredLocalOrder | null {
  const all = loadLocalOrders(catalog);
  return all.find((o) => o.id === id) ?? null;
}

function nextLocalQuoteNumber(orders: StoredLocalOrder[]): string {
  const year = new Date().getFullYear();
  const prefix = `GH-${year}-`;
  let maxNum = 0;
  for (const o of orders) {
    if (o.quoteNumber.startsWith(prefix)) {
      const n = parseInt(o.quoteNumber.slice(prefix.length), 10);
      if (Number.isFinite(n) && n > maxNum) maxNum = n;
    }
  }
  return `${prefix}${String(maxNum + 1).padStart(4, "0")}`;
}

export function createLocalOrderFromForm(
  data: GreenhouseOrderFormValues,
  catalog: MasterCatalog
): StoredLocalOrder {
  const existing = loadLocalOrders(catalog);
  const calcResult = calculateGreenhouseEstimate(
    {
      fieldType: data.fieldType,
      lengthM: data.lengthM,
      widthM: data.widthM,
      gutterHeightM: data.gutterHeightM,
      ridgeHeightM: data.ridgeHeightM,
      roofShape: data.roofShape,
      columnSpacingM: data.columnSpacingM,
      maxSpanWidthM: data.maxSpanWidthM,
      pipeMaterialType: data.pipeMaterialType,
      columnPipeId: data.columnPipeId,
      trussPipeId: data.trussPipeId,
      purlinPipeId: data.purlinPipeId,
      bracingPipeId: data.bracingPipeId,
      doorPipeId: data.doorPipeId ?? null,
      polymerId: data.polymerId,
      meshId: data.meshId,
      sidewallVentHeightM: data.sidewallVentHeightM,
      apronHeightM: data.apronHeightM,
      includeDrip: data.includeDrip,
      bedSpacingM: data.bedSpacingM,
      dripLinesPerBed: data.dripLinesPerBed,
      dripLateralId: data.dripLateralId ?? null,
      mainlineDistanceM: data.mainlineDistanceM,
      includeFertigation: data.includeFertigation,
      includeWaterTank: data.includeWaterTank,
      transportEnabled: data.transportEnabled,
      transportMode: data.transportMode,
      transportValue: data.transportValue,
      insuranceEnabled: data.insuranceEnabled,
      insuranceMode: data.insuranceMode,
      insuranceValue: data.insuranceValue,
      laborMode: data.laborMode,
      laborRateNPR: data.laborRateNPR,
      discountMode: data.discountMode,
      discountValue: data.discountValue,
      vatEnabled: data.vatEnabled,
      vatRatePercent: data.vatRatePercent,
      overrides: data.overrides,
    },
    catalog
  );

  const created: StoredLocalOrder = {
    id: `local-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    quoteNumber: nextLocalQuoteNumber(existing),
    status: data.status,
    clientName: data.clientName,
    clientPanNo: data.clientPanNo || null,
    clientPhone: data.clientPhone,
    clientAddress: data.clientAddress,
    clientDistrict: data.clientDistrict,
    orderDate: new Date(data.orderDate).toISOString(),
    validityDays: data.validityDays,
    fieldType: data.fieldType,
    lengthM: data.lengthM,
    widthM: data.widthM,
    areaSqm: calcResult.geometry.areaSqm,
    gutterHeightM: data.gutterHeightM,
    ridgeHeightM: data.ridgeHeightM,
    roofShape: data.roofShape,
    columnSpacingM: data.columnSpacingM,
    maxSpanWidthM: data.maxSpanWidthM,
    pipeMaterialType: data.pipeMaterialType,
    columnPipeId: data.columnPipeId,
    trussPipeId: data.trussPipeId,
    purlinPipeId: data.purlinPipeId,
    bracingPipeId: data.bracingPipeId,
    doorPipeId: data.doorPipeId ?? null,
    polymerId: data.polymerId,
    meshId: data.meshId,
    sidewallVentHeightM: data.sidewallVentHeightM,
    apronHeightM: data.apronHeightM,
    includeDrip: data.includeDrip,
    bedSpacingM: data.bedSpacingM,
    dripLinesPerBed: data.dripLinesPerBed,
    dripLateralId: data.dripLateralId ?? null,
    mainlineDistanceM: data.mainlineDistanceM,
    includeFertigation: data.includeFertigation,
    includeWaterTank: data.includeWaterTank,
    transportEnabled: data.transportEnabled,
    transportMode: data.transportMode,
    transportValue: data.transportValue,
    insuranceEnabled: data.insuranceEnabled,
    insuranceMode: data.insuranceMode,
    insuranceValue: data.insuranceValue,
    laborMode: data.laborMode,
    laborRateNPR: data.laborRateNPR,
    discountMode: data.discountMode,
    discountValue: data.discountValue,
    vatEnabled: data.vatEnabled,
    vatRatePercent: data.vatRatePercent,
    notes: data.notes || null,
    overrides: data.overrides || {},
    structureBoq: calcResult.structureBoq,
    coveringBoq: calcResult.coveringBoq,
    dripBoq: calcResult.dripBoq,
    summary: calcResult.summary,
    selectedVisualId: null,
    visuals: [],
    createdAt: new Date().toISOString(),
  };

  saveLocalOrders([created, ...existing]);
  return created;
}

export function updateLocalOrderFromForm(
  orderId: string,
  data: GreenhouseOrderFormValues,
  catalog: MasterCatalog
): StoredLocalOrder | null {
  const existing = loadLocalOrders(catalog);
  const idx = existing.findIndex((o) => o.id === orderId);
  if (idx === -1) return null;

  const prev = existing[idx];
  const calcResult = calculateGreenhouseEstimate(
    {
      fieldType: data.fieldType,
      lengthM: data.lengthM,
      widthM: data.widthM,
      gutterHeightM: data.gutterHeightM,
      ridgeHeightM: data.ridgeHeightM,
      roofShape: data.roofShape,
      columnSpacingM: data.columnSpacingM,
      maxSpanWidthM: data.maxSpanWidthM,
      pipeMaterialType: data.pipeMaterialType,
      columnPipeId: data.columnPipeId,
      trussPipeId: data.trussPipeId,
      purlinPipeId: data.purlinPipeId,
      bracingPipeId: data.bracingPipeId,
      doorPipeId: data.doorPipeId ?? null,
      polymerId: data.polymerId,
      meshId: data.meshId,
      sidewallVentHeightM: data.sidewallVentHeightM,
      apronHeightM: data.apronHeightM,
      includeDrip: data.includeDrip,
      bedSpacingM: data.bedSpacingM,
      dripLinesPerBed: data.dripLinesPerBed,
      dripLateralId: data.dripLateralId ?? null,
      mainlineDistanceM: data.mainlineDistanceM,
      includeFertigation: data.includeFertigation,
      includeWaterTank: data.includeWaterTank,
      transportEnabled: data.transportEnabled,
      transportMode: data.transportMode,
      transportValue: data.transportValue,
      insuranceEnabled: data.insuranceEnabled,
      insuranceMode: data.insuranceMode,
      insuranceValue: data.insuranceValue,
      laborMode: data.laborMode,
      laborRateNPR: data.laborRateNPR,
      discountMode: data.discountMode,
      discountValue: data.discountValue,
      vatEnabled: data.vatEnabled,
      vatRatePercent: data.vatRatePercent,
      overrides: data.overrides,
    },
    catalog
  );

  const updated: StoredLocalOrder = {
    ...prev,
    status: data.status,
    clientName: data.clientName,
    clientPanNo: data.clientPanNo || null,
    clientPhone: data.clientPhone,
    clientAddress: data.clientAddress,
    clientDistrict: data.clientDistrict,
    orderDate: new Date(data.orderDate).toISOString(),
    validityDays: data.validityDays,
    fieldType: data.fieldType,
    lengthM: data.lengthM,
    widthM: data.widthM,
    areaSqm: calcResult.geometry.areaSqm,
    gutterHeightM: data.gutterHeightM,
    ridgeHeightM: data.ridgeHeightM,
    roofShape: data.roofShape,
    columnSpacingM: data.columnSpacingM,
    maxSpanWidthM: data.maxSpanWidthM,
    pipeMaterialType: data.pipeMaterialType,
    columnPipeId: data.columnPipeId,
    trussPipeId: data.trussPipeId,
    purlinPipeId: data.purlinPipeId,
    bracingPipeId: data.bracingPipeId,
    doorPipeId: data.doorPipeId ?? null,
    polymerId: data.polymerId,
    meshId: data.meshId,
    sidewallVentHeightM: data.sidewallVentHeightM,
    apronHeightM: data.apronHeightM,
    includeDrip: data.includeDrip,
    bedSpacingM: data.bedSpacingM,
    dripLinesPerBed: data.dripLinesPerBed,
    dripLateralId: data.dripLateralId ?? null,
    mainlineDistanceM: data.mainlineDistanceM,
    includeFertigation: data.includeFertigation,
    includeWaterTank: data.includeWaterTank,
    transportEnabled: data.transportEnabled,
    transportMode: data.transportMode,
    transportValue: data.transportValue,
    insuranceEnabled: data.insuranceEnabled,
    insuranceMode: data.insuranceMode,
    insuranceValue: data.insuranceValue,
    laborMode: data.laborMode,
    laborRateNPR: data.laborRateNPR,
    discountMode: data.discountMode,
    discountValue: data.discountValue,
    vatEnabled: data.vatEnabled,
    vatRatePercent: data.vatRatePercent,
    notes: data.notes || null,
    overrides: data.overrides || {},
    structureBoq: calcResult.structureBoq,
    coveringBoq: calcResult.coveringBoq,
    dripBoq: calcResult.dripBoq,
    summary: calcResult.summary,
  };

  const next = [...existing];
  next[idx] = updated;
  saveLocalOrders(next);
  return updated;
}

export function patchLocalOrder(
  orderId: string,
  patch: {
    status?: "Draft" | "Quoted" | "Approved";
    vatEnabled?: boolean;
    overrides?: OverridesMap;
    selectedVisualId?: string | null;
    notes?: string | null;
  },
  catalog: MasterCatalog
): StoredLocalOrder | null {
  const existing = loadLocalOrders(catalog);
  const idx = existing.findIndex((o) => o.id === orderId);
  if (idx === -1) return null;

  const prev = existing[idx];
  const nextVatEnabled = patch.vatEnabled !== undefined ? patch.vatEnabled : prev.vatEnabled;
  const nextOverrides = patch.overrides !== undefined ? patch.overrides : prev.overrides;

  const calcResult = calculateGreenhouseEstimate(
    {
      fieldType: prev.fieldType,
      lengthM: prev.lengthM,
      widthM: prev.widthM,
      gutterHeightM: prev.gutterHeightM,
      ridgeHeightM: prev.ridgeHeightM,
      roofShape: prev.roofShape,
      columnSpacingM: prev.columnSpacingM,
      maxSpanWidthM: prev.maxSpanWidthM,
      pipeMaterialType: prev.pipeMaterialType,
      columnPipeId: prev.columnPipeId,
      trussPipeId: prev.trussPipeId,
      purlinPipeId: prev.purlinPipeId,
      bracingPipeId: prev.bracingPipeId,
      doorPipeId: prev.doorPipeId,
      polymerId: prev.polymerId,
      meshId: prev.meshId,
      sidewallVentHeightM: prev.sidewallVentHeightM,
      apronHeightM: prev.apronHeightM,
      includeDrip: prev.includeDrip,
      bedSpacingM: prev.bedSpacingM,
      dripLinesPerBed: prev.dripLinesPerBed,
      dripLateralId: prev.dripLateralId,
      mainlineDistanceM: prev.mainlineDistanceM,
      includeFertigation: prev.includeFertigation,
      includeWaterTank: prev.includeWaterTank,
      transportEnabled: prev.transportEnabled,
      transportMode: prev.transportMode,
      transportValue: prev.transportValue,
      insuranceEnabled: prev.insuranceEnabled,
      insuranceMode: prev.insuranceMode,
      insuranceValue: prev.insuranceValue,
      laborMode: prev.laborMode,
      laborRateNPR: prev.laborRateNPR,
      discountMode: prev.discountMode,
      discountValue: prev.discountValue,
      vatEnabled: nextVatEnabled,
      vatRatePercent: prev.vatRatePercent,
      overrides: nextOverrides,
    },
    catalog
  );

  const nextVisuals =
    patch.selectedVisualId !== undefined
      ? prev.visuals.map((v) => ({
          ...v,
          isSelected: v.id === patch.selectedVisualId,
        }))
      : prev.visuals;

  const updated: StoredLocalOrder = {
    ...prev,
    status: patch.status ?? prev.status,
    vatEnabled: nextVatEnabled,
    overrides: nextOverrides,
    notes: patch.notes !== undefined ? patch.notes : prev.notes,
    selectedVisualId:
      patch.selectedVisualId !== undefined ? patch.selectedVisualId : prev.selectedVisualId,
    visuals: nextVisuals,
    structureBoq: calcResult.structureBoq,
    coveringBoq: calcResult.coveringBoq,
    dripBoq: calcResult.dripBoq,
    summary: calcResult.summary,
  };

  const next = [...existing];
  next[idx] = updated;
  saveLocalOrders(next);
  return updated;
}

export function addLocalOrderVisual(
  orderId: string,
  visual: OrderVisualDTO,
  catalog: MasterCatalog
): StoredLocalOrder | null {
  const existing = loadLocalOrders(catalog);
  const idx = existing.findIndex((o) => o.id === orderId);
  if (idx === -1) return null;

  const prev = existing[idx];
  const isFirst = prev.visuals.length === 0;
  const savedVis: OrderVisualDTO = {
    ...visual,
    isSelected: isFirst || visual.isSelected,
  };
  const updated: StoredLocalOrder = {
    ...prev,
    selectedVisualId: isFirst ? savedVis.id : prev.selectedVisualId,
    visuals: [savedVis, ...prev.visuals],
  };

  const next = [...existing];
  next[idx] = updated;
  saveLocalOrders(next);
  return updated;
}

export function deleteLocalOrder(
  orderId: string,
  catalog: MasterCatalog = DEFAULT_AGENT_CATALOG
): void {
  const existing = loadLocalOrders(catalog);
  saveLocalOrders(existing.filter((o) => o.id !== orderId));
}
