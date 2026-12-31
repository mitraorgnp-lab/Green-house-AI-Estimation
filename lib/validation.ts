import { z } from "zod";
import { MAX_COLUMN_SPACING_M } from "./calculator";

export const panSchema = z
  .string()
  .trim()
  .refine((val) => val === "" || /^\d{9}$/.test(val), {
    message: "Nepal PAN No. must be exactly 9 digits (or leave blank for individuals)",
  });

export const pipeMasterSchema = z.object({
  materialType: z.enum(["MS Pipe", "GI Pipe"]),
  name: z.string().trim().min(2, "Pipe name is required"),
  outerDiameterMm: z.coerce.number().positive("OD must be > 0 mm"),
  thicknessMm: z.coerce.number().positive("Thickness must be > 0 mm"),
  standardLengthM: z.coerce.number().positive("Standard length must be > 0 m").default(6.0),
  weightPerMeterKg: z.coerce.number().positive("Weight per meter must be > 0 kg"),
  unit: z.enum(["pcs", "meter", "kg"]),
  rateNPR: z.coerce.number().nonnegative("Rate must be ≥ 0 NPR"),
  usageRole: z.enum(["Main Column", "Arch / Truss", "Purlin", "Bracing", "Door Frame"]),
  isActive: z.boolean().optional().default(true),
});

export const polymerMasterSchema = z.object({
  name: z.string().trim().min(2, "Polymer film name is required"),
  polymerCategory: z.enum(["Seal Polymer", "UV Polymer"]).optional().default("UV Polymer"),
  specValue: z.coerce.number().positive("Spec value must be > 0").optional().default(200),
  specUnit: z.enum(["GSM", "micron"]).optional().default("micron"),
  thicknessMicron: z.coerce.number().int().positive("Thickness must be > 0"),
  rollWidthM: z.coerce.number().positive("Roll width must be > 0 m"),
  ratePerSqmNPR: z.coerce.number().nonnegative("Rate must be ≥ 0 NPR"),
  warrantyYears: z.coerce.number().int().nonnegative().default(3),
  description: z.string().trim().optional().nullable(),
  isActive: z.boolean().optional().default(true),
});

export const sensorMasterSchema = z.object({
  code: z
    .string()
    .trim()
    .min(2, "Code is required")
    .regex(/^[A-Z0-9_]+$/, "Code must be UPPERCASE letters, numbers, or underscores"),
  name: z.string().trim().min(2, "Sensor name is required"),
  category: z.enum(["Climate", "Soil", "Control"]).default("Climate"),
  unit: z.enum(["pcs", "set"]).default("pcs"),
  rateNPR: z.coerce.number().nonnegative("Rate must be ≥ 0 NPR"),
  description: z.string().trim().optional().nullable(),
  isActive: z.boolean().optional().default(true),
});

export const meshMasterSchema = z.object({
  name: z.string().trim().min(2, "Mesh/Net name is required"),
  meshCategory: z.enum(["Insect Net", "Shade Net"]),
  rollWidthM: z.coerce.number().positive("Roll width must be > 0 m"),
  ratePerSqmNPR: z.coerce.number().nonnegative("Rate must be ≥ 0 NPR"),
  description: z.string().trim().optional().nullable(),
  isActive: z.boolean().optional().default(true),
});

export const accessoryMasterSchema = z.object({
  code: z
    .string()
    .trim()
    .min(2, "Code is required")
    .regex(/^[A-Z0-9_]+$/, "Code must be UPPERCASE letters, numbers, or underscores"),
  name: z.string().trim().min(2, "Accessory name is required"),
  unit: z.enum(["meter", "pcs", "kg", "bag", "set", "sqm"]),
  rateNPR: z.coerce.number().nonnegative("Rate must be ≥ 0 NPR"),
  defaultFormulaRule: z.string().trim().min(2, "Formula rule is required"),
  formulaMultiplier: z.coerce.number().positive("Multiplier must be > 0").default(1.0),
  isActive: z.boolean().optional().default(true),
});

export const dripMasterSchema = z.object({
  code: z
    .string()
    .trim()
    .min(2, "Code is required")
    .regex(/^[A-Z0-9_]+$/, "Code must be UPPERCASE letters, numbers, or underscores"),
  name: z.string().trim().min(2, "Item name is required"),
  unit: z.enum(["meter", "pcs", "set"]),
  rateNPR: z.coerce.number().nonnegative("Rate must be ≥ 0 NPR"),
  category: z.enum([
    "Mainline",
    "Sub-main",
    "Lateral",
    "Filtration",
    "Fertigation",
    "Valves",
    "Fittings",
    "Pump & Tank",
  ]),
  isActive: z.boolean().optional().default(true),
});

export const companySettingsSchema = z.object({
  companyName: z.string().trim().min(2, "Company name is required"),
  companyTagline: z.string().trim().min(2),
  companyAddress: z.string().trim().min(2),
  companyPhone: z.string().trim().min(5),
  companyEmail: z.string().trim().email("Valid email required"),
  companyOpeningHours: z
    .string()
    .trim()
    .optional()
    .default("Sunday to Friday, 7 am to 8 pm · Closed on Saturday"),
  companyPanVat: panSchema,
  transportMode: z.enum(["FLAT", "PER_KM", "PERCENT"]),
  transportRateNPR: z.coerce.number().nonnegative(),
  insuranceMode: z.enum(["PERCENT", "FLAT"]),
  insuranceRate: z.coerce.number().nonnegative(),
  laborMode: z.enum(["PER_SQM", "FLAT"]),
  laborRateNPR: z.coerce.number().nonnegative(),
  vatRatePercent: z.coerce.number().min(0).max(50),
  vatEnabledByDefault: z.boolean(),
  pipeWastagePercent: z.coerce.number().min(0).max(30),
  filmWastagePercent: z.coerce.number().min(0).max(30),
  defaultQuotationValidityDays: z.coerce.number().int().min(1).max(365),
  m15RatePerFootingNPR: z.coerce.number().nonnegative().optional().default(650),
  polymerExtraAllowancePct: z.coerce.number().min(0).max(40).optional().default(12),
  defaultDamWidthM: z.coerce.number().positive().max(5).optional().default(1.0),
  defaultDamGapCm: z.coerce.number().positive().max(200).optional().default(40),
  motorPumpRateNPR: z.coerce.number().nonnegative().optional().default(18500),
  autoMixtureRateNPR: z.coerce.number().nonnegative().optional().default(24000),
});

export const greenhouseOrderSchema = z
  .object({
    // Client Info
    clientName: z.string().trim().min(2, "Client / Farm name is required"),
    clientPanNo: panSchema.optional().default(""),
    clientPhone: z.string().trim().min(7, "Valid phone number is required"),
    clientAddress: z.string().trim().min(2, "Site address is required"),
    clientDistrict: z.string().trim().min(2, "District is required"),
    orderDate: z.string().min(1, "Order date is required"),
    validityDays: z.coerce.number().int().min(1).max(365).default(30),
    status: z.enum(["Draft", "Quoted", "Approved"]).default("Quoted"),

    // Field & Structure
    fieldType: z.enum([
      "Open Plain Field",
      "Terraced / Hilly Land",
      "Commercial Vegetable Farm",
      "Nursery / Seedling",
      "Floriculture",
    ]),
    lengthM: z.coerce
      .number()
      .positive("Length must be greater than 0m")
      .max(200, "Length cannot exceed 200m"),
    widthM: z.coerce
      .number()
      .positive("Width must be greater than 0m")
      .max(100, "Width cannot exceed 100m"),
    gutterHeightM: z.coerce
      .number()
      .min(1.8, "Gutter height should be at least 1.8m")
      .max(6.0, "Gutter height cannot exceed 6.0m"),
    ridgeHeightM: z.coerce
      .number()
      .min(2.4, "Ridge height should be at least 2.4m")
      .max(8.5, "Ridge height cannot exceed 8.5m"),
    roofShape: z.enum(["V", "Curve"]),
    columnSpacingM: z.coerce
      .number()
      .positive("Pillar spacing must be greater than 0m")
      .max(
        MAX_COLUMN_SPACING_M,
        `Pillar spacing cannot exceed ${MAX_COLUMN_SPACING_M.toFixed(1)}m (structural limit)`
      ),
    maxSpanWidthM: z.coerce.number().min(4).max(12).default(8.0),

    // Material Selections
    pipeMaterialType: z.enum(["MS Pipe", "GI Pipe"]),
    columnPipeId: z.string().min(1, "Select column pipe"),
    trussPipeId: z.string().min(1, "Select arch/truss pipe"),
    purlinPipeId: z.string().min(1, "Select purlin pipe"),
    bracingPipeId: z.string().min(1, "Select bracing pipe"),
    doorPipeId: z.string().optional().nullable(),
    polymerId: z.string().min(1, "Select UV polymer film"),
    meshId: z.string().min(1, "Select sidewall mesh/net"),
    sidewallVentHeightM: z.coerce.number().min(0.5).max(5.0).default(1.8),
    apronHeightM: z.coerce.number().min(0).max(2.0).default(0.7),

    // Drip Irrigation
    includeDrip: z.boolean().default(true),
    bedSpacingM: z.coerce.number().min(0.5).max(3.0).default(1.2),
    dripLinesPerBed: z.coerce.number().int().min(1).max(3).default(2),
    dripLateralId: z.string().optional().nullable(),
    mainlineDistanceM: z.coerce.number().min(0).max(500).default(10),
    includeFertigation: z.boolean().default(true),
    includeWaterTank: z.boolean().default(false),

    // Commercial / Logistics / Tax
    transportEnabled: z.boolean().default(true),
    transportMode: z.enum(["FLAT", "PER_KM", "PERCENT"]).default("FLAT"),
    transportValue: z.coerce.number().min(0).default(15000),
    insuranceEnabled: z.boolean().default(true),
    insuranceMode: z.enum(["PERCENT", "FLAT"]).default("PERCENT"),
    insuranceValue: z.coerce.number().min(0).default(1.5),
    laborMode: z.enum(["PER_SQM", "FLAT"]).default("PER_SQM"),
    laborRateNPR: z.coerce.number().min(0).default(220),
    discountMode: z.enum(["PERCENT", "FLAT"]).default("PERCENT"),
    discountValue: z.coerce.number().min(0).default(0),
    vatEnabled: z.boolean().default(true),
    vatRatePercent: z.coerce.number().min(0).max(50).default(13),

    notes: z.string().optional().nullable(),
    overrides: z
      .record(
        z.string(),
        z.object({
          qty: z.number().nonnegative().optional(),
          rateNPR: z.number().nonnegative().optional(),
          note: z.string().optional(),
        })
      )
      .optional()
      .default({}),
  })
  .refine((data) => data.ridgeHeightM > data.gutterHeightM, {
    message: "Ridge / Center height must be strictly greater than Gutter height",
    path: ["ridgeHeightM"],
  })
  .refine((data) => data.sidewallVentHeightM + data.apronHeightM <= data.gutterHeightM + 0.3, {
    message: "Sidewall ventilation height + apron height should not exceed gutter height",
    path: ["sidewallVentHeightM"],
  })
  .refine((data) => !(data.discountMode === "PERCENT" && data.discountValue > 100), {
    message: "Percentage discount cannot exceed 100%",
    path: ["discountValue"],
  })
  .refine((data) => !Number.isNaN(Date.parse(data.orderDate)), {
    message: "Valid order date is required",
    path: ["orderDate"],
  });

export const quickOrderPatchSchema = z.object({
  _patchMode: z.literal("quick"),
  status: z.enum(["Draft", "Quoted", "Approved"]).optional(),
  selectedVisualId: z.string().trim().max(120).nullable().optional(),
  notes: z.string().max(2000).nullable().optional(),
  vatEnabled: z.boolean().optional(),
  overrides: z
    .record(
      z.string().max(100),
      z.object({
        qty: z.number().finite().nonnegative().optional(),
        rateNPR: z.number().finite().nonnegative().optional(),
        note: z.string().max(500).optional(),
      })
    )
    .optional(),
});

export const generateVisualSchema = z.object({
  orderId: z.string().trim().min(1, "orderId is required").max(120),
  viewType: z
    .enum(["exterior-cutaway", "interior-drip", "aerial-site"])
    .optional()
    .default("exterior-cutaway"),
  customPrompt: z.string().trim().max(2000).optional(),
  stateless: z.boolean().optional().default(false),
  orderSpec: z
    .object({
      quoteNumber: z.string().max(100),
      clientName: z.string().max(200),
      clientDistrict: z.string().max(100),
      fieldType: z.string().max(100),
      lengthM: z.number().finite().positive().max(200),
      widthM: z.number().finite().positive().max(100),
      areaSqm: z.number().finite().positive().max(20000),
      gutterHeightM: z.number().finite().positive().max(10),
      ridgeHeightM: z.number().finite().positive().max(15),
      roofShape: z.enum(["V", "Curve"]),
      columnSpacingM: z.number().finite().positive().max(10),
      numBaysLength: z.number().int().positive().max(200),
      numSpansWidth: z.number().int().positive().max(50),
      pipeMaterialType: z.string().max(50),
      polymerName: z.string().max(200),
      meshName: z.string().max(200),
      includeDrip: z.boolean(),
      numDripBeds: z.number().int().nonnegative().max(200),
      dripLinesPerBed: z.number().int().nonnegative().max(10),
    })
    .optional(),
});

export type GreenhouseOrderFormValues = z.infer<typeof greenhouseOrderSchema>;
