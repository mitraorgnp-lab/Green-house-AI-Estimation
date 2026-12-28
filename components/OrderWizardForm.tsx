"use client";

import React, { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Calculator,
  Check,
  CheckCircle2,
  Compass,
  Droplets,
  Layers,
  MapPin,
  Mountain,
  Save,
  ShieldCheck,
  Sprout,
  Truck,
  User,
  Wrench,
} from "lucide-react";
import {
  calculateGreenhouseEstimate,
  FIELD_ENGINEERING_PROFILES,
  MAX_COLUMN_SPACING_M,
} from "@/lib/calculator";
import {
  bighaKatthaToSqm,
  formatNPR,
  NEPAL_DISTRICTS,
  ropaniAanaToSqm,
  sqmToKatthaString,
  sqmToRopaniAanaString,
  sqmToSqft,
} from "@/lib/nepal-format";
import type {
  FieldType,
  MasterCatalog,
  PipeMaterialType,
} from "@/lib/types";
import {
  greenhouseOrderSchema,
  type GreenhouseOrderFormValues,
} from "@/lib/validation";
import { GreenhouseBlueprint } from "./GreenhouseBlueprint";

interface OrderWizardFormProps {
  catalog: MasterCatalog;
  mode?: "create" | "edit";
  orderId?: string;
  initialValues?: Partial<GreenhouseOrderFormValues>;
}

const STEPS = [
  { id: 0, title: "Client Details", icon: User },
  { id: 1, title: "Field & Structure", icon: Compass },
  { id: 2, title: "Materials & Drip", icon: Layers },
  { id: 3, title: "Logistics & VAT", icon: Truck },
] as const;

const FIELD_CARDS: Array<{
  type: FieldType;
  badge: string;
  desc: string;
}> = [
  {
    type: "Open Plain Field",
    badge: "Terai / Valley",
    desc: "0.60m footings • 1.15× open-field wind bracing",
  },
  {
    type: "Terraced / Hilly Land",
    badge: "Mid-Hills",
    desc: "0.75m deep footings • 1.50× slope & wind bracing",
  },
  {
    type: "Commercial Vegetable Farm",
    badge: "High Yield",
    desc: "Tomato/capsicum trellis-ready framing & chord ties",
  },
  {
    type: "Nursery / Seedling",
    badge: "Propagation",
    desc: "High ventilation clearance & fine insect exclusion",
  },
  {
    type: "Floriculture",
    badge: "Precision",
    desc: "0.65m reinforced footings for high-value flowers",
  },
];

function findDefaultPipeId(
  catalog: MasterCatalog,
  materialType: PipeMaterialType,
  role: string
): string {
  const exact = catalog.pipes.find(
    (p) => p.materialType === materialType && p.usageRole === role && p.isActive
  );
  if (exact) return exact.id;
  const fallback = catalog.pipes.find(
    (p) => p.materialType === materialType && p.isActive
  );
  return fallback?.id ?? catalog.pipes[0]?.id ?? "";
}

export function OrderWizardForm({
  catalog,
  mode = "create",
  orderId,
  initialValues,
}: OrderWizardFormProps) {
  const router = useRouter();
  const [activeStep, setActiveStep] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  // Land area converter helper state
  const [showLandHelper, setShowLandHelper] = useState(false);
  const [landMode, setLandMode] = useState<"ropani" | "kattha">("ropani");
  const [ropaniVal, setRopaniVal] = useState(0);
  const [aanaVal, setAanaVal] = useState(6);
  const [katthaVal, setKatthaVal] = useState(1);

  const defaultMaterial: PipeMaterialType =
    (initialValues?.pipeMaterialType as PipeMaterialType) ?? "GI Pipe";

  const todayIso = new Date().toISOString().slice(0, 10);

  const form = useForm<GreenhouseOrderFormValues>({
    resolver: zodResolver(greenhouseOrderSchema),
    mode: "onChange",
    defaultValues: {
      clientName: initialValues?.clientName ?? "",
      clientPanNo: initialValues?.clientPanNo ?? "",
      clientPhone: initialValues?.clientPhone ?? "",
      clientAddress: initialValues?.clientAddress ?? "",
      clientDistrict: initialValues?.clientDistrict ?? "Kavrepalanchok",
      orderDate: initialValues?.orderDate ?? todayIso,
      validityDays:
        initialValues?.validityDays ?? catalog.settings.defaultQuotationValidityDays,
      status: initialValues?.status ?? "Quoted",

      fieldType: initialValues?.fieldType ?? "Commercial Vegetable Farm",
      lengthM: initialValues?.lengthM ?? 24,
      widthM: initialValues?.widthM ?? 8,
      gutterHeightM: initialValues?.gutterHeightM ?? 3.0,
      ridgeHeightM: initialValues?.ridgeHeightM ?? 4.5,
      roofShape: initialValues?.roofShape ?? "Curve",
      columnSpacingM: initialValues?.columnSpacingM ?? 3.0,
      maxSpanWidthM: initialValues?.maxSpanWidthM ?? 8.0,

      pipeMaterialType: defaultMaterial,
      columnPipeId:
        initialValues?.columnPipeId ??
        findDefaultPipeId(catalog, defaultMaterial, "Main Column"),
      trussPipeId:
        initialValues?.trussPipeId ??
        findDefaultPipeId(catalog, defaultMaterial, "Arch / Truss"),
      purlinPipeId:
        initialValues?.purlinPipeId ??
        findDefaultPipeId(catalog, defaultMaterial, "Purlin"),
      bracingPipeId:
        initialValues?.bracingPipeId ??
        findDefaultPipeId(catalog, defaultMaterial, "Bracing"),
      doorPipeId:
        initialValues?.doorPipeId ??
        findDefaultPipeId(catalog, defaultMaterial, "Door Frame"),

      polymerId: initialValues?.polymerId ?? catalog.polymers[0]?.id ?? "",
      meshId: initialValues?.meshId ?? catalog.meshes[0]?.id ?? "",
      sidewallVentHeightM: initialValues?.sidewallVentHeightM ?? 2.0,
      apronHeightM: initialValues?.apronHeightM ?? 0.7,

      includeDrip: initialValues?.includeDrip ?? true,
      bedSpacingM: initialValues?.bedSpacingM ?? 1.2,
      dripLinesPerBed: initialValues?.dripLinesPerBed ?? 2,
      dripLateralId:
        initialValues?.dripLateralId ??
        catalog.drips.find((d) => d.category === "Lateral")?.id ??
        "",
      mainlineDistanceM: initialValues?.mainlineDistanceM ?? 10,
      includeFertigation: initialValues?.includeFertigation ?? true,
      includeWaterTank: initialValues?.includeWaterTank ?? false,

      transportEnabled: initialValues?.transportEnabled ?? true,
      transportMode:
        (initialValues?.transportMode as "FLAT" | "PER_KM" | "PERCENT") ??
        (catalog.settings.transportMode as "FLAT" | "PER_KM" | "PERCENT"),
      transportValue:
        initialValues?.transportValue ?? catalog.settings.transportRateNPR,
      insuranceEnabled: initialValues?.insuranceEnabled ?? true,
      insuranceMode:
        (initialValues?.insuranceMode as "PERCENT" | "FLAT") ??
        (catalog.settings.insuranceMode as "PERCENT" | "FLAT"),
      insuranceValue:
        initialValues?.insuranceValue ?? catalog.settings.insuranceRate,
      laborMode:
        (initialValues?.laborMode as "PER_SQM" | "FLAT") ??
        (catalog.settings.laborMode as "PER_SQM" | "FLAT"),
      laborRateNPR:
        initialValues?.laborRateNPR ?? catalog.settings.laborRateNPR,
      discountMode: initialValues?.discountMode ?? "PERCENT",
      discountValue: initialValues?.discountValue ?? 0,
      vatEnabled:
        initialValues?.vatEnabled ?? catalog.settings.vatEnabledByDefault,
      vatRatePercent:
        initialValues?.vatRatePercent ?? catalog.settings.vatRatePercent,
      notes: initialValues?.notes ?? "",
      overrides: initialValues?.overrides ?? {},
    },
  });

  const values = form.watch();
  const { errors } = form.formState;

  // Filter pipes by selected MS vs GI type
  const pipesForMaterial = useMemo(
    () =>
      catalog.pipes.filter(
        (p) => p.materialType === values.pipeMaterialType && p.isActive
      ),
    [catalog.pipes, values.pipeMaterialType]
  );

  const lateralOptions = useMemo(
    () => catalog.drips.filter((d) => d.category === "Lateral" && d.isActive),
    [catalog.drips]
  );

  const handleMaterialTypeSwitch = (nextType: PipeMaterialType) => {
    form.setValue("pipeMaterialType", nextType, { shouldValidate: true });
    form.setValue(
      "columnPipeId",
      findDefaultPipeId(catalog, nextType, "Main Column")
    );
    form.setValue(
      "trussPipeId",
      findDefaultPipeId(catalog, nextType, "Arch / Truss")
    );
    form.setValue("purlinPipeId", findDefaultPipeId(catalog, nextType, "Purlin"));
    form.setValue("bracingPipeId", findDefaultPipeId(catalog, nextType, "Bracing"));
    form.setValue("doorPipeId", findDefaultPipeId(catalog, nextType, "Door Frame"));
  };

  // Live BOQ & Estimate preview calculation
  const liveCalc = useMemo(() => {
    try {
      const lengthM = Number(values.lengthM);
      const widthM = Number(values.widthM);
      const gutterHeightM = Number(values.gutterHeightM);
      const ridgeHeightM = Number(values.ridgeHeightM);
      const columnSpacingM = Number(values.columnSpacingM);

      if (
        !Number.isFinite(lengthM) ||
        lengthM <= 0 ||
        !Number.isFinite(widthM) ||
        widthM <= 0 ||
        !Number.isFinite(gutterHeightM) ||
        gutterHeightM <= 0 ||
        !Number.isFinite(ridgeHeightM) ||
        ridgeHeightM <= gutterHeightM ||
        !Number.isFinite(columnSpacingM) ||
        columnSpacingM <= 0 ||
        columnSpacingM > MAX_COLUMN_SPACING_M
      ) {
        return { result: null, error: null };
      }

      const result = calculateGreenhouseEstimate(
        {
          fieldType: values.fieldType,
          lengthM,
          widthM,
          gutterHeightM,
          ridgeHeightM,
          roofShape: values.roofShape,
          columnSpacingM,
          maxSpanWidthM: Number(values.maxSpanWidthM) || 8.0,
          pipeMaterialType: values.pipeMaterialType,
          columnPipeId: values.columnPipeId,
          trussPipeId: values.trussPipeId,
          purlinPipeId: values.purlinPipeId,
          bracingPipeId: values.bracingPipeId,
          doorPipeId: values.doorPipeId,
          polymerId: values.polymerId,
          meshId: values.meshId,
          sidewallVentHeightM: Number(values.sidewallVentHeightM) || 1.8,
          apronHeightM: Number(values.apronHeightM) || 0.7,
          includeDrip: Boolean(values.includeDrip),
          bedSpacingM: Number(values.bedSpacingM) || 1.2,
          dripLinesPerBed: Number(values.dripLinesPerBed) || 2,
          dripLateralId: values.dripLateralId,
          mainlineDistanceM: Number(values.mainlineDistanceM) || 10,
          includeFertigation: Boolean(values.includeFertigation),
          includeWaterTank: Boolean(values.includeWaterTank),
          transportEnabled: Boolean(values.transportEnabled),
          transportMode: values.transportMode,
          transportValue: Number(values.transportValue) || 0,
          insuranceEnabled: Boolean(values.insuranceEnabled),
          insuranceMode: values.insuranceMode,
          insuranceValue: Number(values.insuranceValue) || 0,
          laborMode: values.laborMode,
          laborRateNPR: Number(values.laborRateNPR) || 0,
          discountMode: values.discountMode,
          discountValue: Number(values.discountValue) || 0,
          vatEnabled: Boolean(values.vatEnabled),
          vatRatePercent: Number(values.vatRatePercent) || 13,
          overrides: values.overrides,
        },
        catalog
      );

      return { result, error: null };
    } catch (e) {
      return {
        result: null,
        error: e instanceof Error ? e.message : "Invalid inputs",
      };
    }
  }, [values, catalog]);

  const convertedLandSqm =
    landMode === "ropani"
      ? ropaniAanaToSqm(ropaniVal, aanaVal, 0)
      : bighaKatthaToSqm(0, katthaVal, 0);

  const applyConvertedLand = () => {
    if (convertedLandSqm <= 0) return;
    // Choose clean standard 8m span width (or 6m for smaller plots)
    const suggestedW = convertedLandSqm < 120 ? 6 : convertedLandSqm > 380 ? 16 : 8;
    const suggestedL = Math.max(6, Math.round(convertedLandSqm / suggestedW));
    form.setValue("widthM", suggestedW, { shouldValidate: true });
    form.setValue("lengthM", suggestedL, { shouldValidate: true });
    setShowLandHelper(false);
  };

  const onSubmit = async (data: GreenhouseOrderFormValues) => {
    setSubmitting(true);
    setSubmitError(null);
    try {
      const url = mode === "edit" && orderId ? `/api/orders/${orderId}` : "/api/orders";
      const method = mode === "edit" && orderId ? "PUT" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });

      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || "Failed to save greenhouse order");
      }

      router.push(`/orders/${json.id}`);
      router.refresh();
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : "Failed to save order");
      setSubmitting(false);
    }
  };

  const onInvalidSubmit = () => {
    // Jump automatically to the first step with validation errors
    if (
      errors.clientName ||
      errors.clientPanNo ||
      errors.clientPhone ||
      errors.clientAddress ||
      errors.clientDistrict
    ) {
      setActiveStep(0);
    } else if (
      errors.lengthM ||
      errors.widthM ||
      errors.gutterHeightM ||
      errors.ridgeHeightM ||
      errors.columnSpacingM
    ) {
      setActiveStep(1);
    } else if (
      errors.columnPipeId ||
      errors.trussPipeId ||
      errors.polymerId ||
      errors.meshId ||
      errors.sidewallVentHeightM
    ) {
      setActiveStep(2);
    } else {
      setActiveStep(3);
    }
    setSubmitError("Please review highlighted validation errors before saving.");
  };

  const spacingExceeded = Number(values.columnSpacingM) > MAX_COLUMN_SPACING_M;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            {mode === "edit"
              ? "Edit Greenhouse Order & Recalculate BOQ"
              : "New Greenhouse Order & Live BOQ Estimator"}
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Configure site dimensions, roof geometry (V vs Curve), pillar spacing (≤ 3.0m), steel pipes, covering &amp; drip irrigation with instant NPR pricing.
          </p>
        </div>

        {/* Stepper Pills */}
        <div className="flex flex-wrap items-center gap-1.5 rounded-2xl bg-white p-1.5 shadow-sm ring-1 ring-slate-200">
          {STEPS.map((step) => {
            const Icon = step.icon;
            const isCurrent = activeStep === step.id;
            return (
              <button
                key={step.id}
                type="button"
                onClick={() => setActiveStep(step.id)}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                  isCurrent
                    ? "bg-emerald-800 text-white shadow-xs"
                    : "text-slate-600 hover:bg-slate-100"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>
                  {step.id + 1}. {step.title}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {submitError && (
        <div className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-800">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          <span>{submitError}</span>
        </div>
      )}

      {/* Split-Screen Main Grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
        {/* LEFT COLUMN: Interactive Order Input Wizard */}
        <form
          onSubmit={form.handleSubmit(onSubmit, onInvalidSubmit)}
          className="lg:col-span-7 space-y-6"
        >
          {/* =============================================================== */}
          {/* STEP 1: CLIENT INFORMATION */}
          {/* =============================================================== */}
          <section
            className={`rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-5 ${
              activeStep === 0 ? "block" : "hidden"
            }`}
          >
            <div className="flex items-center gap-2.5 border-b border-slate-100 pb-3.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-100 text-emerald-800">
                <User className="h-4 w-4" />
              </div>
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  1. Client &amp; Quotation Details
                </h2>
                <p className="text-xs text-slate-500">
                  Appears on the Official A4 Quotation / Tax Invoice (Nepal PAN localized)
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Client / Agro Farm Name *
                </label>
                <input
                  type="text"
                  placeholder="e.g. Panchkhal Organic Agro Farm Pvt. Ltd."
                  {...form.register("clientName")}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                />
                {errors.clientName && (
                  <p className="mt-1 text-xs font-medium text-red-600">
                    {errors.clientName.message}
                  </p>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  PAN No. (9 digits — optional for individuals)
                </label>
                <input
                  type="text"
                  maxLength={9}
                  placeholder="e.g. 609482315"
                  {...form.register("clientPanNo")}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 font-mono text-sm focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                />
                {errors.clientPanNo && (
                  <p className="mt-1 text-xs font-medium text-red-600">
                    {errors.clientPanNo.message}
                  </p>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Phone Number *
                </label>
                <input
                  type="text"
                  placeholder="e.g. 98412-67890"
                  {...form.register("clientPhone")}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                />
                {errors.clientPhone && (
                  <p className="mt-1 text-xs font-medium text-red-600">
                    {errors.clientPhone.message}
                  </p>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  District (Nepal) *
                </label>
                <select
                  {...form.register("clientDistrict")}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm focus:border-emerald-600 focus:outline-none"
                >
                  {NEPAL_DISTRICTS.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Site Municipality / Ward / Address *
                </label>
                <input
                  type="text"
                  placeholder="e.g. Panchkhal-04, Tamaghat"
                  {...form.register("clientAddress")}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                />
                {errors.clientAddress && (
                  <p className="mt-1 text-xs font-medium text-red-600">
                    {errors.clientAddress.message}
                  </p>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Order / Quotation Date *
                </label>
                <input
                  type="date"
                  {...form.register("orderDate")}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Validity (Days)
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={365}
                    {...form.register("validityDays")}
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Status
                  </label>
                  <select
                    {...form.register("status")}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm"
                  >
                    <option value="Draft">Draft</option>
                    <option value="Quoted">Quoted</option>
                    <option value="Approved" disabled>Approved · Engineer review required</option>
                  </select>
                </div>
              </div>
            </div>
          </section>

          {/* =============================================================== */}
          {/* STEP 2: FIELD & STRUCTURE SELECTION */}
          {/* =============================================================== */}
          <section
            className={`rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-6 ${
              activeStep === 1 ? "block" : "hidden"
            }`}
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3.5">
              <div className="flex items-center gap-2.5">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-100 text-emerald-800">
                  <Mountain className="h-4 w-4" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-slate-900">
                    2. Field Context, Dimensions, Roof Shape &amp; Pillar Spacing
                  </h2>
                  <p className="text-xs text-slate-500">
                    All structural steel quantities &amp; SVG blueprints react live to every change
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowLandHelper(!showLandHelper)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-800 ring-1 ring-emerald-200 hover:bg-emerald-100"
              >
                <MapPin className="h-3.5 w-3.5" />
                Ropani / Kattha Helper
              </button>
            </div>

            {/* Optional Nepal Land Area Converter */}
            {showLandHelper && (
              <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-emerald-900">
                    Nepal Land Area to Dimensions Converter
                  </span>
                  <div className="flex gap-1">
                    <button
                      type="button"
                      onClick={() => setLandMode("ropani")}
                      className={`rounded-lg px-2.5 py-1 text-xs font-semibold ${
                        landMode === "ropani"
                          ? "bg-emerald-700 text-white"
                          : "bg-white text-slate-600"
                      }`}
                    >
                      Ropani / Aana (Hills)
                    </button>
                    <button
                      type="button"
                      onClick={() => setLandMode("kattha")}
                      className={`rounded-lg px-2.5 py-1 text-xs font-semibold ${
                        landMode === "kattha"
                          ? "bg-emerald-700 text-white"
                          : "bg-white text-slate-600"
                      }`}
                    >
                      Kattha (Terai)
                    </button>
                  </div>
                </div>
                <div className="flex flex-wrap items-end gap-3">
                  {landMode === "ropani" ? (
                    <>
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                          Ropani
                        </label>
                        <input
                          type="number"
                          min={0}
                          step={0.5}
                          value={ropaniVal}
                          onChange={(e) => setRopaniVal(Number(e.target.value))}
                          className="w-24 rounded-lg border border-emerald-300 bg-white px-3 py-1.5 text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                          Aana
                        </label>
                        <input
                          type="number"
                          min={0}
                          step={0.5}
                          value={aanaVal}
                          onChange={(e) => setAanaVal(Number(e.target.value))}
                          className="w-24 rounded-lg border border-emerald-300 bg-white px-3 py-1.5 text-sm"
                        />
                      </div>
                    </>
                  ) : (
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                        Kattha
                      </label>
                      <input
                        type="number"
                        min={0}
                        step={0.25}
                        value={katthaVal}
                        onChange={(e) => setKatthaVal(Number(e.target.value))}
                        className="w-28 rounded-lg border border-emerald-300 bg-white px-3 py-1.5 text-sm"
                      />
                    </div>
                  )}
                  <div className="flex-1 text-xs text-emerald-900">
                    Equivalent Area:{" "}
                    <strong className="text-sm">
                      {convertedLandSqm.toFixed(1)} sq.m
                    </strong>{" "}
                    ({sqmToSqft(convertedLandSqm).toFixed(0)} sq.ft)
                  </div>
                  <button
                    type="button"
                    onClick={applyConvertedLand}
                    className="rounded-lg bg-emerald-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-800"
                  >
                    Apply to L × W
                  </button>
                </div>
              </div>
            )}

            {/* Field Selection Cards */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-2">
                Field Selection (Site &amp; Crop Context)
              </label>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                {FIELD_CARDS.map((fc) => {
                  const selected = values.fieldType === fc.type;
                  return (
                    <button
                      key={fc.type}
                      type="button"
                      onClick={() => form.setValue("fieldType", fc.type)}
                      className={`rounded-xl border p-3 text-left transition ${
                        selected
                          ? "border-emerald-600 bg-emerald-50/70 ring-2 ring-emerald-500/20"
                          : "border-slate-200 bg-white hover:border-slate-300"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-xs font-bold text-slate-900">
                          {fc.type}
                        </span>
                        <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600">
                          {fc.badge}
                        </span>
                      </div>
                      <p className="mt-1 text-[11px] leading-snug text-slate-500">
                        {fc.desc}
                      </p>
                    </button>
                  );
                })}
              </div>
              <p className="mt-1.5 text-xs text-emerald-800">
                Engineering adjustment:{" "}
                {FIELD_ENGINEERING_PROFILES[values.fieldType]?.note}
              </p>
            </div>

            {/* Dimensions Input */}
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Length L (m) *
                </label>
                <input
                  type="number"
                  step="0.5"
                  {...form.register("lengthM")}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-semibold tabular-nums"
                />
                {errors.lengthM && (
                  <p className="mt-1 text-xs text-red-600">{errors.lengthM.message}</p>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Width W (m) *
                </label>
                <input
                  type="number"
                  step="0.5"
                  {...form.register("widthM")}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-semibold tabular-nums"
                />
                {errors.widthM && (
                  <p className="mt-1 text-xs text-red-600">{errors.widthM.message}</p>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Gutter Height (m) *
                </label>
                <input
                  type="number"
                  step="0.1"
                  {...form.register("gutterHeightM")}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-semibold tabular-nums"
                />
                {errors.gutterHeightM && (
                  <p className="mt-1 text-xs text-red-600">
                    {errors.gutterHeightM.message}
                  </p>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Ridge Height (m) *
                </label>
                <input
                  type="number"
                  step="0.1"
                  {...form.register("ridgeHeightM")}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-semibold tabular-nums"
                />
                {errors.ridgeHeightM && (
                  <p className="mt-1 text-xs text-red-600">
                    {errors.ridgeHeightM.message}
                  </p>
                )}
              </div>
            </div>

            {/* Auto-calculated Area Strip */}
            {Number(values.lengthM) > 0 && Number(values.widthM) > 0 && (
              <div className="flex flex-wrap items-center gap-4 rounded-xl bg-slate-50 px-4 py-2.5 text-xs text-slate-700 ring-1 ring-slate-200">
                <span>
                  Footprint Area:{" "}
                  <strong className="text-slate-900">
                    {(Number(values.lengthM) * Number(values.widthM)).toFixed(1)} sq.m
                  </strong>
                </span>
                <span className="text-slate-300">|</span>
                <span>
                  <strong>
                    {sqmToSqft(
                      Number(values.lengthM) * Number(values.widthM)
                    ).toFixed(0)}{" "}
                    sq.ft
                  </strong>
                </span>
                <span className="text-slate-300">|</span>
                <span>
                  {sqmToRopaniAanaString(
                    Number(values.lengthM) * Number(values.widthM)
                  )}{" "}
                  /{" "}
                  {sqmToKatthaString(
                    Number(values.lengthM) * Number(values.widthM)
                  )}
                </span>
              </div>
            )}

            {/* Roof Shape Visual Radio Cards (V vs Curve) */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-2">
                Roof Geometry Selection (V-Shape vs. Curve)
              </label>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {(
                  [
                    {
                      value: "V",
                      title: "V-Shape (Gable Truss Roof)",
                      desc: "Pitched straight rafters with king-post & web struts. Ideal for hail shedding & high structural load.",
                    },
                    {
                      value: "Curve",
                      title: "Curve (Curved Arch / Tunnel)",
                      desc: "Aerodynamic bent GI/MS hoops maximizing natural light diffusion & smooth film tensioning.",
                    },
                  ] as const
                ).map((opt) => {
                  const selected = values.roofShape === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => form.setValue("roofShape", opt.value)}
                      className={`flex items-start gap-3.5 rounded-xl border p-4 text-left transition ${
                        selected
                          ? "border-emerald-600 bg-emerald-50/70 ring-2 ring-emerald-500/20"
                          : "border-slate-200 bg-white hover:border-slate-300"
                      }`}
                    >
                      <svg
                        viewBox="0 0 80 56"
                        className="h-12 w-16 shrink-0 rounded-lg border border-slate-200 bg-white p-1"
                      >
                        {opt.value === "V" ? (
                          <>
                            <path
                              d="M 10 48 L 10 26 L 40 8 L 70 26 L 70 48"
                              fill="none"
                              stroke={selected ? "#047857" : "#475569"}
                              strokeWidth="3"
                              strokeLinejoin="round"
                            />
                            <line
                              x1="10"
                              y1="26"
                              x2="70"
                              y2="26"
                              stroke={selected ? "#059669" : "#94a3b8"}
                              strokeWidth="2"
                            />
                            <line
                              x1="40"
                              y1="8"
                              x2="40"
                              y2="26"
                              stroke={selected ? "#059669" : "#94a3b8"}
                              strokeWidth="2"
                            />
                          </>
                        ) : (
                          <>
                            <path
                              d="M 10 48 L 10 28 Q 40 -2 70 28 L 70 48"
                              fill="none"
                              stroke={selected ? "#047857" : "#475569"}
                              strokeWidth="3"
                              strokeLinejoin="round"
                            />
                            <line
                              x1="10"
                              y1="28"
                              x2="70"
                              y2="28"
                              stroke={selected ? "#059669" : "#94a3b8"}
                              strokeWidth="2"
                            />
                            <line
                              x1="40"
                              y1="13"
                              x2="40"
                              y2="28"
                              stroke={selected ? "#059669" : "#94a3b8"}
                              strokeWidth="2"
                            />
                          </>
                        )}
                      </svg>
                      <div className="flex-1">
                        <div className="flex items-center justify-between">
                          <span className="text-sm font-bold text-slate-900">
                            {opt.title}
                          </span>
                          {selected && (
                            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                          )}
                        </div>
                        <p className="mt-1 text-xs text-slate-600">{opt.desc}</p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Pillar / Bay Spacing Rule (Hard Constraint <= 3.0m) */}
            <div
              className={`rounded-xl border p-4 space-y-3 ${
                spacingExceeded || errors.columnSpacingM
                  ? "border-red-300 bg-red-50/70"
                  : "border-emerald-200 bg-emerald-50/40"
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <label className="block text-xs font-bold text-slate-900">
                    Pillar / Bay Spacing Rule (Maximum 3.0m Hard Limit) *
                  </label>
                  <p className="text-xs text-slate-600">
                    Reduce to 2.0m or 2.5m for windy mountain ridges or snow zones; never exceeds 3.0m.
                  </p>
                </div>
                <div className="flex items-center gap-1.5">
                  {[2.0, 2.5, 3.0].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() =>
                        form.setValue("columnSpacingM", preset, {
                          shouldValidate: true,
                        })
                      }
                      className={`rounded-lg px-2.5 py-1 text-xs font-bold transition ${
                        Number(values.columnSpacingM) === preset
                          ? "bg-emerald-700 text-white"
                          : "bg-white text-slate-700 ring-1 ring-slate-200 hover:bg-slate-50"
                      }`}
                    >
                      {preset.toFixed(1)}m
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                    Column Spacing along Length (m)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    {...form.register("columnSpacingM")}
                    className={`w-full rounded-xl border px-3 py-2 text-sm font-bold tabular-nums bg-white ${
                      spacingExceeded || errors.columnSpacingM
                        ? "border-red-500 text-red-700 focus:ring-red-500/20"
                        : "border-slate-300 text-slate-900"
                    }`}
                  />
                  {(errors.columnSpacingM || spacingExceeded) && (
                    <p className="mt-1 flex items-center gap-1 text-xs font-semibold text-red-700">
                      <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                      {errors.columnSpacingM?.message ||
                        "Pillar spacing cannot exceed 3.0m (structural engineering limit)."}
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                    Max Single-Span Width before Multi-Span (m)
                  </label>
                  <select
                    {...form.register("maxSpanWidthM", { valueAsNumber: true })}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
                  >
                    <option value={6}>6.0m per span</option>
                    <option value={8}>8.0m per span (Standard)</option>
                    <option value={10}>10.0m per span (Wide Truss)</option>
                  </select>
                </div>
              </div>

              {/* Live Structural Grid Badge */}
              {liveCalc.result && (
                <div className="flex flex-wrap items-center gap-2 rounded-lg bg-white px-3 py-2 text-xs font-semibold text-emerald-900 ring-1 ring-emerald-200">
                  <ShieldCheck className="h-4 w-4 text-emerald-600 shrink-0" />
                  <span>
                    Length {liveCalc.result.geometry.lengthM}m ÷{" "}
                    {liveCalc.result.geometry.effectiveBaySpacingM}m ={" "}
                    <strong>{liveCalc.result.geometry.numBaysLength} bays</strong> →{" "}
                    <strong>
                      {liveCalc.result.geometry.numPillarLinesLength} pillar lines
                    </strong>{" "}
                    × {liveCalc.result.geometry.numPillarLinesWidth} rows (
                    {liveCalc.result.geometry.numSpansWidth} span
                    {liveCalc.result.geometry.numSpansWidth > 1 ? "s" : ""}) ={" "}
                    <strong className="text-emerald-700">
                      {liveCalc.result.geometry.totalColumns} total columns
                    </strong>
                  </span>
                </div>
              )}
            </div>
          </section>

          {/* =============================================================== */}
          {/* STEP 3: MATERIALS & DRIP IRRIGATION */}
          {/* =============================================================== */}
          <section
            className={`rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-6 ${
              activeStep === 2 ? "block" : "hidden"
            }`}
          >
            <div className="flex items-center gap-2.5 border-b border-slate-100 pb-3.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-100 text-emerald-800">
                <Wrench className="h-4 w-4" />
              </div>
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  3. Steel Pipes (MS/GI), UV Polymer, Mesh (जाली) &amp; Drip Irrigation
                </h2>
                <p className="text-xs text-slate-500">
                  Rates are loaded live from the Material Master Catalog
                </p>
              </div>
            </div>

            {/* MS Pipe vs GI Pipe Toggle */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-2">
                Primary Structural Pipe Material
              </label>
              <div className="grid grid-cols-2 gap-3">
                {(["GI Pipe", "MS Pipe"] as const).map((mat) => {
                  const selected = values.pipeMaterialType === mat;
                  return (
                    <button
                      key={mat}
                      type="button"
                      onClick={() => handleMaterialTypeSwitch(mat)}
                      className={`rounded-xl border px-4 py-3 text-left transition ${
                        selected
                          ? "border-emerald-600 bg-emerald-50 ring-2 ring-emerald-500/20"
                          : "border-slate-200 bg-white hover:border-slate-300"
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-bold text-slate-900">{mat}</span>
                        {selected && <Check className="h-4 w-4 text-emerald-700" />}
                      </div>
                      <p className="mt-0.5 text-xs text-slate-500">
                        {mat === "GI Pipe"
                          ? "Hot-dip galvanized rust-proof steel (15–20 yr life)"
                          : "Economical mild steel black pipe (paint-coated)"}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Pipe Dropdowns filtered by MS/GI */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {(
                [
                  { field: "columnPipeId", label: "Main Column Pipe" },
                  { field: "trussPipeId", label: "Arch / Truss Pipe" },
                  { field: "purlinPipeId", label: "Purlin & End-Wall Pipe" },
                  { field: "bracingPipeId", label: "Wind Bracing Pipe" },
                  { field: "doorPipeId", label: "Entry Door Frame Pipe" },
                ] as const
              ).map(({ field, label }) => (
                <div key={field}>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    {label} ({values.pipeMaterialType})
                  </label>
                  <select
                    {...form.register(field)}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
                  >
                    {pipesForMaterial.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} — {formatNPR(p.rateNPR, { decimals: 0 })}/{p.unit}
                      </option>
                    ))}
                  </select>
                </div>
              ))}
            </div>

            {/* Polymer & Mesh Selection */}
            <div className="border-t border-slate-100 pt-5 space-y-4">
              <h3 className="text-sm font-bold text-slate-900">
                Cladding: UV Polymer Film &amp; Sidewall Mesh (जाली)
              </h3>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Roof Polymer / UV Film Type *
                  </label>
                  <select
                    {...form.register("polymerId")}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm"
                  >
                    {catalog.polymers.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} — {formatNPR(p.ratePerSqmNPR, { decimals: 0 })}/sq.m
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Sidewall &amp; Gable Mesh / जाली Type *
                  </label>
                  <select
                    {...form.register("meshId")}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm"
                  >
                    {catalog.meshes.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.name} — {formatNPR(m.ratePerSqmNPR, { decimals: 0 })}/sq.m
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Sidewall Ventilation Net Height (m)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    {...form.register("sidewallVentHeightM")}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm tabular-nums"
                  />
                  {errors.sidewallVentHeightM && (
                    <p className="mt-1 text-xs text-red-600">
                      {errors.sidewallVentHeightM.message}
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Bottom Apron Skirt Height (m)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    {...form.register("apronHeightM")}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm tabular-nums"
                  />
                </div>
              </div>
            </div>

            {/* Drip Irrigation Toggle & Options */}
            <div className="rounded-2xl border border-sky-200 bg-sky-50/50 p-4 space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <Droplets className="h-5 w-5 text-sky-600" />
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">
                      Drip Irrigation &amp; Fertigation System
                    </h3>
                    <p className="text-xs text-slate-600">
                      Auto-calculates crop beds, inline laterals, sub-main, mainline, filter &amp; venturi
                    </p>
                  </div>
                </div>
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    {...form.register("includeDrip")}
                    className="h-5 w-5 rounded border-slate-300 text-sky-600 focus:ring-sky-500"
                  />
                  <span className="text-xs font-bold text-slate-800">
                    {values.includeDrip ? "Enabled" : "Disabled"}
                  </span>
                </label>
              </div>

              {values.includeDrip && (
                <div className="grid grid-cols-1 gap-4 pt-2 sm:grid-cols-2 border-t border-sky-200/70">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Crop Bed Spacing Center-to-Center (m)
                    </label>
                    <div className="flex gap-2">
                      <input
                        type="number"
                        step="0.1"
                        {...form.register("bedSpacingM")}
                        className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm tabular-nums"
                      />
                      <button
                        type="button"
                        onClick={() => form.setValue("bedSpacingM", 1.2)}
                        className="rounded-lg bg-white px-2.5 text-xs font-semibold text-slate-700 ring-1 ring-slate-200"
                      >
                        1.2m
                      </button>
                      <button
                        type="button"
                        onClick={() => form.setValue("bedSpacingM", 1.5)}
                        className="rounded-lg bg-white px-2.5 text-xs font-semibold text-slate-700 ring-1 ring-slate-200"
                      >
                        1.5m
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Drip Lateral Lines per Bed
                    </label>
                    <select
                      {...form.register("dripLinesPerBed", { valueAsNumber: true })}
                      className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
                    >
                      <option value={1}>1 Drip Line per Bed</option>
                      <option value={2}>2 Drip Lines per Bed (Standard)</option>
                      <option value={3}>3 Drip Lines per Bed (Dense)</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      16mm Inline Drip Lateral Spec
                    </label>
                    <select
                      {...form.register("dripLateralId")}
                      className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
                    >
                      {lateralOptions.map((d) => (
                        <option key={d.id} value={d.id}>
                          {d.name} — {formatNPR(d.rateNPR, { decimals: 0 })}/{d.unit}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Mainline Distance from Water Source (m)
                    </label>
                    <input
                      type="number"
                      step="1"
                      {...form.register("mainlineDistanceM")}
                      className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm tabular-nums"
                    />
                  </div>

                  <label className="flex items-center gap-2.5 rounded-xl bg-white px-3.5 py-2.5 ring-1 ring-sky-200 cursor-pointer">
                    <input
                      type="checkbox"
                      {...form.register("includeFertigation")}
                      className="h-4 w-4 rounded text-sky-600"
                    />
                    <span className="text-xs font-semibold text-slate-800">
                      Include Screen Filter + Venturi Fertigation Unit
                    </span>
                  </label>

                  <label className="flex items-center gap-2.5 rounded-xl bg-white px-3.5 py-2.5 ring-1 ring-sky-200 cursor-pointer">
                    <input
                      type="checkbox"
                      {...form.register("includeWaterTank")}
                      className="h-4 w-4 rounded text-sky-600"
                    />
                    <span className="text-xs font-semibold text-slate-800">
                      Include Optional 2000L Water Tank &amp; Booster Pump
                    </span>
                  </label>
                </div>
              )}
            </div>
          </section>

          {/* =============================================================== */}
          {/* STEP 4: LOGISTICS, LABOR, DISCOUNT & 13% VAT */}
          {/* =============================================================== */}
          <section
            className={`rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-6 ${
              activeStep === 3 ? "block" : "hidden"
            }`}
          >
            <div className="flex items-center gap-2.5 border-b border-slate-100 pb-3.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-100 text-emerald-800">
                <Truck className="h-4 w-4" />
              </div>
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  4. Labor, Transportation, Insurance, Discount &amp; Nepal 13% VAT
                </h2>
                <p className="text-xs text-slate-500">
                  Fine-tune commercial terms before saving and generating the A4 Bill &amp; AI Visuals
                </p>
              </div>
            </div>

            {/* Labor */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Labor / Installation Calculation Mode
                </label>
                <select
                  {...form.register("laborMode")}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
                >
                  <option value="PER_SQM">Per sq.m (NPR / sq.m)</option>
                  <option value="FLAT">Flat Turnkey Amount (NPR)</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Labor Rate ({values.laborMode === "PER_SQM" ? "NPR/sq.m" : "Flat NPR"})
                </label>
                <input
                  type="number"
                  step="any"
                  {...form.register("laborRateNPR")}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm tabular-nums"
                />
              </div>
            </div>

            {/* Transportation */}
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-3">
              <label className="flex items-center justify-between cursor-pointer">
                <span className="text-sm font-bold text-slate-900">
                  Include Site Transportation &amp; Unloading
                </span>
                <input
                  type="checkbox"
                  {...form.register("transportEnabled")}
                  className="h-4 w-4 rounded text-emerald-600"
                />
              </label>
              {values.transportEnabled && (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Mode
                    </label>
                    <select
                      {...form.register("transportMode")}
                      className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
                    >
                      <option value="FLAT">Flat NPR</option>
                      <option value="PER_KM">Distance (km × NPR/km)</option>
                      <option value="PERCENT">% of Material Subtotal</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      {values.transportMode === "FLAT"
                        ? "Flat Amount (NPR)"
                        : values.transportMode === "PER_KM"
                          ? "Distance (km)"
                          : "Percentage (%)"}
                    </label>
                    <input
                      type="number"
                      step="any"
                      {...form.register("transportValue")}
                      className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm tabular-nums"
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Insurance */}
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-3">
              <label className="flex items-center justify-between cursor-pointer">
                <span className="text-sm font-bold text-slate-900">
                  Include Transit &amp; Erection Insurance
                </span>
                <input
                  type="checkbox"
                  {...form.register("insuranceEnabled")}
                  className="h-4 w-4 rounded text-emerald-600"
                />
              </label>
              {values.insuranceEnabled && (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Mode
                    </label>
                    <select
                      {...form.register("insuranceMode")}
                      className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
                    >
                      <option value="PERCENT">% of Subtotal</option>
                      <option value="FLAT">Flat NPR</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      {values.insuranceMode === "PERCENT"
                        ? "Insurance Rate (%)"
                        : "Flat Insurance (NPR)"}
                    </label>
                    <input
                      type="number"
                      step="0.1"
                      {...form.register("insuranceValue")}
                      className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm tabular-nums"
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Discount & VAT */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Discount Mode
                </label>
                <select
                  {...form.register("discountMode")}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
                >
                  <option value="PERCENT">Percentage (%)</option>
                  <option value="FLAT">Flat Amount (NPR)</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Discount Value
                </label>
                <input
                  type="number"
                  step="any"
                  {...form.register("discountValue")}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm tabular-nums"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-emerald-200 bg-emerald-50/70 p-4">
              <label className="flex items-center gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  {...form.register("vatEnabled")}
                  className="h-5 w-5 rounded border-slate-300 text-emerald-700"
                />
                <div>
                  <span className="block text-sm font-bold text-emerald-950">
                    Apply Nepal VAT (13%)
                  </span>
                  <span className="text-xs text-emerald-800">
                    Toggle OFF for agricultural subsidy / VAT-exempt quotations
                  </span>
                </div>
              </label>
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-slate-700">VAT %</span>
                <input
                  type="number"
                  step="0.5"
                  {...form.register("vatRatePercent")}
                  className="w-20 rounded-lg border border-emerald-300 bg-white px-2.5 py-1.5 text-sm font-bold tabular-nums"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Project Notes / Special Terms (Shown on Quotation)
              </label>
              <textarea
                rows={3}
                placeholder="e.g. Delivery within 12 working days from advance confirmation. Client provides leveled ground & water source."
                {...form.register("notes")}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
              />
            </div>
          </section>

          {/* Wizard Navigation Footer */}
          <div className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white px-5 py-4 shadow-sm">
            <button
              type="button"
              onClick={() => setActiveStep((s) => Math.max(0, s - 1))}
              disabled={activeStep === 0}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40"
            >
              <ArrowLeft className="h-4 w-4" />
              Previous
            </button>

            <div className="flex items-center gap-3">
              {activeStep < STEPS.length - 1 ? (
                <button
                  type="button"
                  onClick={() => setActiveStep((s) => Math.min(STEPS.length - 1, s + 1))}
                  className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-slate-800"
                >
                  Next Step
                  <ArrowRight className="h-4 w-4" />
                </button>
              ) : null}

              <button
                type="submit"
                disabled={submitting || spacingExceeded}
                className="inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-emerald-800 disabled:opacity-50"
              >
                <Save className="h-4 w-4" />
                {submitting
                  ? "Generating BOQ..."
                  : mode === "edit"
                    ? "Save & Recalculate Bill"
                    : "Save Order & Open Bill + AI Visuals"}
              </button>
            </div>
          </div>
        </form>

        {/* RIGHT COLUMN: Sticky Live Parametric SVG Preview & Live Cost Summary */}
        <aside className="lg:col-span-5 lg:sticky lg:top-20 space-y-5">
          {/* Live Parametric Structural Blueprint Card */}
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Sprout className="h-4 w-4 text-emerald-600" />
                <h3 className="text-sm font-bold text-slate-900">
                  Live Parametric Blueprint
                </h3>
              </div>
              <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-800 ring-1 ring-emerald-200">
                {values.roofShape === "V" ? "V-Shape Gable" : "Curved Arch"} •{" "}
                {values.pipeMaterialType}
              </span>
            </div>

            {liveCalc.result ? (
              <GreenhouseBlueprint
                geometry={liveCalc.result.geometry}
                pipeMaterialType={values.pipeMaterialType}
                sidewallVentHeightM={Number(values.sidewallVentHeightM) || 1.8}
                apronHeightM={Number(values.apronHeightM) || 0.7}
                includeDrip={Boolean(values.includeDrip)}
                dripLinesPerBed={Number(values.dripLinesPerBed) || 2}
                bedSpacingM={Number(values.bedSpacingM) || 1.2}
                mode="compact"
              />
            ) : (
              <div className="flex h-48 flex-col items-center justify-center rounded-xl border border-dashed border-red-300 bg-red-50/60 p-4 text-center">
                <AlertTriangle className="h-6 w-6 text-red-500 mb-2" />
                <p className="text-xs font-semibold text-red-800">
                  {spacingExceeded
                    ? "Pillar spacing exceeds the 3.0m maximum engineering limit."
                    : "Enter valid positive dimensions (Ridge > Gutter, Spacing ≤ 3.0m) to render blueprint."}
                </p>
              </div>
            )}
          </div>

          {/* Live Detailed Estimate Sidebar */}
          <div className="rounded-2xl border border-emerald-900/15 bg-gradient-to-b from-emerald-950 to-slate-900 p-5 text-white shadow-lg space-y-4">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <div className="flex items-center gap-2">
                <Calculator className="h-4 w-4 text-emerald-400" />
                <h3 className="text-sm font-bold tracking-tight">
                  Live Estimate Summary (NPR)
                </h3>
              </div>
              {liveCalc.result && (
                <span className="text-xs text-emerald-300 font-semibold">
                  {liveCalc.result.geometry.areaSqm} sq.m
                </span>
              )}
            </div>

            {liveCalc.result ? (
              <>
                <div className="space-y-2 text-xs">
                  <div className="flex justify-between text-slate-300">
                    <span>
                      1. Structure BOQ ({liveCalc.result.summary.totalStandardPipesPcs}{" "}
                      pipes • {liveCalc.result.summary.totalSteelWeightKg} kg)
                    </span>
                    <span className="font-semibold text-white tabular-nums">
                      {formatNPR(liveCalc.result.summary.structureSubtotalNPR, {
                        decimals: 0,
                      })}
                    </span>
                  </div>
                  <div className="flex justify-between text-slate-300">
                    <span>2. Covering &amp; Accessories</span>
                    <span className="font-semibold text-white tabular-nums">
                      {formatNPR(liveCalc.result.summary.coveringSubtotalNPR, {
                        decimals: 0,
                      })}
                    </span>
                  </div>
                  <div className="flex justify-between text-slate-300">
                    <span>
                      3. Drip Irrigation{" "}
                      {values.includeDrip
                        ? `(${liveCalc.result.geometry.numDripBeds} beds)`
                        : "(Off)"}
                    </span>
                    <span className="font-semibold text-white tabular-nums">
                      {formatNPR(liveCalc.result.summary.dripSubtotalNPR, {
                        decimals: 0,
                      })}
                    </span>
                  </div>
                  <div className="flex justify-between text-slate-300">
                    <span>4. Labor / Installation</span>
                    <span className="font-semibold text-white tabular-nums">
                      {formatNPR(liveCalc.result.summary.laborCostNPR, {
                        decimals: 0,
                      })}
                    </span>
                  </div>
                  <div className="flex justify-between text-slate-300">
                    <span>5. Transport &amp; Insurance</span>
                    <span className="font-semibold text-white tabular-nums">
                      {formatNPR(liveCalc.result.summary.logisticsSubtotalNPR, {
                        decimals: 0,
                      })}
                    </span>
                  </div>

                  <div className="my-2 border-t border-white/10 pt-2 flex justify-between text-slate-200 font-medium">
                    <span>Sub-Total</span>
                    <span className="tabular-nums">
                      {formatNPR(liveCalc.result.summary.subTotalNPR, { decimals: 0 })}
                    </span>
                  </div>

                  {liveCalc.result.summary.discountAmountNPR > 0 && (
                    <div className="flex justify-between text-amber-300">
                      <span>Discount</span>
                      <span className="tabular-nums">
                        -
                        {formatNPR(liveCalc.result.summary.discountAmountNPR, {
                          decimals: 0,
                        })}
                      </span>
                    </div>
                  )}

                  <div className="flex justify-between text-slate-300">
                    <span>
                      VAT (
                      {liveCalc.result.summary.vatEnabled
                        ? `${liveCalc.result.summary.vatRatePercent}%`
                        : "Exempt"}
                      )
                    </span>
                    <span className="tabular-nums">
                      {formatNPR(liveCalc.result.summary.vatAmountNPR, { decimals: 0 })}
                    </span>
                  </div>
                </div>

                <div className="rounded-xl bg-emerald-500/15 p-3.5 ring-1 ring-emerald-400/30">
                  <div className="flex items-baseline justify-between">
                    <span className="text-xs font-semibold uppercase tracking-wider text-emerald-200">
                      Grand Total
                    </span>
                    <span className="text-xl font-extrabold tracking-tight text-white tabular-nums">
                      {formatNPR(liveCalc.result.summary.grandTotalNPR, {
                        decimals: 0,
                      })}
                    </span>
                  </div>
                  <div className="mt-1.5 flex items-center justify-between text-[11px] text-emerald-200/90">
                    <span>
                      {formatNPR(liveCalc.result.summary.costPerSqmNPR, {
                        decimals: 0,
                      })}
                      /sq.m
                    </span>
                    <span>
                      {formatNPR(liveCalc.result.summary.costPerSqftNPR, {
                        decimals: 0,
                      })}
                      /sq.ft
                    </span>
                  </div>
                  <p className="mt-2 border-t border-emerald-400/20 pt-2 text-[11px] italic text-emerald-100/80">
                    {liveCalc.result.summary.amountInWords}
                  </p>
                </div>
              </>
            ) : (
              <p className="text-xs text-slate-300">
                Fix structural dimensions to see live NPR cost breakdown.
              </p>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
