import { prisma } from "./prisma";
import type {
  CalculationInput,
  DiscountMode,
  FieldType,
  InsuranceMode,
  LaborMode,
  MasterCatalog,
  OverridesMap,
  PipeMaterialType,
  RoofShape,
  TransportMode,
} from "./types";

export async function getMasterCatalog(): Promise<MasterCatalog> {
  const [pipes, polymers, meshes, accessories, drips, sensors, existingSettings] =
    await Promise.all([
      prisma.pipeMaster.findMany({ orderBy: [{ materialType: "asc" }, { usageRole: "asc" }, { outerDiameterMm: "desc" }] }),
      prisma.polymerMaster.findMany({ orderBy: [{ polymerCategory: "asc" }, { specValue: "desc" }, { ratePerSqmNPR: "asc" }] }),
      prisma.meshMaster.findMany({ orderBy: [{ meshCategory: "asc" }, { ratePerSqmNPR: "asc" }] }),
      prisma.accessoryMaster.findMany({ orderBy: { name: "asc" } }),
      prisma.dripMaster.findMany({ orderBy: [{ category: "asc" }, { name: "asc" }] }),
      prisma.sensorMaster.findMany({ orderBy: [{ category: "asc" }, { name: "asc" }] }),
      prisma.companySettings.findUnique({ where: { id: "default" } }),
    ]);

  const settings =
    existingSettings ??
    (await prisma.companySettings.create({
      data: { id: "default" },
    }));

  return {
    pipes,
    polymers,
    meshes,
    accessories,
    drips,
    sensors,
    settings,
  };
}

export async function generateNextQuoteNumber(): Promise<string> {
  const year = new Date().getFullYear();
  const prefix = `GH-${year}-`;
  const latest = await prisma.greenhouseOrder.findFirst({
    where: { quoteNumber: { startsWith: prefix } },
    orderBy: { quoteNumber: "desc" },
    select: { quoteNumber: true },
  });

  if (!latest) return `${prefix}0001`;
  const tail = parseInt(latest.quoteNumber.replace(prefix, ""), 10);
  const nextNum = Number.isFinite(tail) ? tail + 1 : 1;
  return `${prefix}${String(nextNum).padStart(4, "0")}`;
}

export function orderRecordToCalculationInput(
  order: {
    fieldType: string;
    lengthM: number;
    widthM: number;
    gutterHeightM: number;
    ridgeHeightM: number;
    roofShape: string;
    columnSpacingM: number;
    maxSpanWidthM: number;
    pipeMaterialType: string;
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
    transportMode: string;
    transportValue: number;
    insuranceEnabled: boolean;
    insuranceMode: string;
    insuranceValue: number;
    laborMode: string;
    laborRateNPR: number;
    discountMode: string;
    discountValue: number;
    vatEnabled: boolean;
    vatRatePercent: number;
    overridesJson: string;
  },
  overrideReplacement?: OverridesMap
): CalculationInput {
  let overrides: OverridesMap = {};
  if (overrideReplacement) {
    overrides = overrideReplacement;
  } else {
    try {
      overrides = JSON.parse(order.overridesJson || "{}");
    } catch {
      overrides = {};
    }
  }

  return {
    fieldType: order.fieldType as FieldType,
    lengthM: order.lengthM,
    widthM: order.widthM,
    gutterHeightM: order.gutterHeightM,
    ridgeHeightM: order.ridgeHeightM,
    roofShape: order.roofShape as RoofShape,
    columnSpacingM: order.columnSpacingM,
    maxSpanWidthM: order.maxSpanWidthM,
    pipeMaterialType: order.pipeMaterialType as PipeMaterialType,
    columnPipeId: order.columnPipeId,
    trussPipeId: order.trussPipeId,
    purlinPipeId: order.purlinPipeId,
    bracingPipeId: order.bracingPipeId,
    doorPipeId: order.doorPipeId,
    polymerId: order.polymerId,
    meshId: order.meshId,
    sidewallVentHeightM: order.sidewallVentHeightM,
    apronHeightM: order.apronHeightM,
    includeDrip: order.includeDrip,
    bedSpacingM: order.bedSpacingM,
    dripLinesPerBed: order.dripLinesPerBed,
    dripLateralId: order.dripLateralId,
    mainlineDistanceM: order.mainlineDistanceM,
    includeFertigation: order.includeFertigation,
    includeWaterTank: order.includeWaterTank,
    transportEnabled: order.transportEnabled,
    transportMode: order.transportMode as TransportMode,
    transportValue: order.transportValue,
    insuranceEnabled: order.insuranceEnabled,
    insuranceMode: order.insuranceMode as InsuranceMode,
    insuranceValue: order.insuranceValue,
    laborMode: order.laborMode as LaborMode,
    laborRateNPR: order.laborRateNPR,
    discountMode: order.discountMode as DiscountMode,
    discountValue: order.discountValue,
    vatEnabled: order.vatEnabled,
    vatRatePercent: order.vatRatePercent,
    overrides,
  };
}
