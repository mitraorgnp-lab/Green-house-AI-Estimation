"use client";

import React, { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Check,
  MapPin,
  Save,
  ShieldCheck,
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
  { id: 0, num: "01", title: "Client Details" },
  { id: 1, num: "02", title: "Structure & Size" },
  { id: 2, num: "03", title: "Materials & Drip" },
  { id: 3, num: "04", title: "Commercial & VAT" },
] as const;

const FIELD_CARDS: Array<{
  type: FieldType;
  badge: string;
  desc: string;
}> = [
  {
    type: "Open Plain Field",
    badge: "Terai / Valley",
    desc: "0.60m footings · 1.15× open wind bracing",
  },
  {
    type: "Terraced / Hilly Land",
    badge: "Mid-Hills",
    desc: "0.75m deep footings · 1.50× slope bracing",
  },
  {
    type: "Commercial Vegetable Farm",
    badge: "High Yield",
    desc: "Trellis-ready framing & chord tie support",
  },
  {
    type: "Nursery / Seedling",
    badge: "Propagation",
    desc: "Ventilation clearance & insect exclusion",
  },
  {
    type: "Floriculture",
    badge: "Precision",
    desc: "0.65m footings for climate-controlled bays",
  },
];

const inputCls =
  "w-full rounded-xl border border-[#d2dccf] bg-[#fcfbf7] px-3.5 py-2.5 text-sm text-[#153d2b] placeholder:text-[#8d9a8e] transition focus:border-[#398052] focus:bg-white focus:outline-none";

const labelCls = "block text-xs font-bold text-[#3f5547] mb-1.5";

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

  // Land area converter helper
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
    setSubmitError("Please fix the highlighted fields before generating the quotation.");
  };

  const spacingExceeded = Number(values.columnSpacingM) > MAX_COLUMN_SPACING_M;

  return (
    <div className="space-y-8">
      {/* Editorial Header */}
      <div className="flex flex-col justify-between gap-5 border-b border-[#dce4d8] pb-7 lg:flex-row lg:items-end">
        <div>
          <p className="text-xs font-extrabold uppercase tracking-[0.2em] text-[#6c8b6c]">
            {mode === "edit" ? "Update Quotation" : "New Quotation"}
          </p>
          <h1 className="mt-2.5 text-3xl font-extrabold tracking-tight text-[#153d2b]">
            {mode === "edit"
              ? "Edit Greenhouse Specifications"
              : "Plan Greenhouse & Live BOQ"}
          </h1>
          <p className="mt-2 text-sm leading-7 text-[#617263]">
            Every dimension, roof shape, pipe gauge, and drip choice recalculates the blueprint and NPR total in real time.
          </p>
        </div>

        {/* Calm Numbered Stepper */}
        <div className="flex flex-wrap items-center gap-1.5 rounded-full border border-[#dce4d8] bg-white/80 p-1.5">
          {STEPS.map((step) => {
            const isCurrent = activeStep === step.id;
            return (
              <button
                key={step.id}
                type="button"
                onClick={() => setActiveStep(step.id)}
                className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-bold transition ${
                  isCurrent
                    ? "bg-[#153d2b] text-white"
                    : "text-[#506557] hover:bg-[#f1f5ed] hover:text-[#153d2b]"
                }`}
              >
                <span
                  className={`font-mono text-[10px] ${
                    isCurrent ? "text-[#a9cba5]" : "text-[#8a9b8c]"
                  }`}
                >
                  {step.num}
                </span>
                <span>{step.title}</span>
              </button>
            );
          })}
        </div>
      </div>

      {submitError && (
        <div className="flex items-center gap-2.5 rounded-2xl border border-[#f2c6be] bg-[#fdf2f0] px-5 py-3.5 text-sm font-semibold text-[#991b1b]">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          <span>{submitError}</span>
        </div>
      )}

      {/* Split-Screen Grid */}
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 items-start">
        {/* LEFT COLUMN: Clean Form Sections */}
        <form
          onSubmit={form.handleSubmit(onSubmit, onInvalidSubmit)}
          className="lg:col-span-7 space-y-6"
        >
          {/* STEP 1: CLIENT INFORMATION */}
          <section
            className={`rounded-[1.75rem] border border-[#e0e7dc] bg-white/85 p-6 shadow-sm sm:p-8 space-y-6 ${
              activeStep === 0 ? "block" : "hidden"
            }`}
          >
            <div className="border-b border-[#e5ebe0] pb-4">
              <span className="text-[11px] font-extrabold uppercase tracking-[0.18em] text-[#6c8b6c]">
                01 · Client &amp; Site
              </span>
              <h2 className="mt-1 text-xl font-extrabold text-[#153d2b]">
                Client &amp; Quotation Details
              </h2>
              <p className="mt-1 text-xs text-[#68766a]">
                Printed directly on the official A4 quotation and bill.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className={labelCls}>Client / Agro Farm Name *</label>
                <input
                  type="text"
                  placeholder="e.g. Panchkhal Organic Agro Farm Pvt. Ltd."
                  {...form.register("clientName")}
                  className={inputCls}
                />
                {errors.clientName && (
                  <p className="mt-1.5 text-xs font-semibold text-[#991b1b]">
                    {errors.clientName.message}
                  </p>
                )}
              </div>

              <div>
                <label className={labelCls}>PAN No. (9 digits, optional)</label>
                <input
                  type="text"
                  maxLength={9}
                  placeholder="e.g. 609482315"
                  {...form.register("clientPanNo")}
                  className={`${inputCls} font-mono`}
                />
                {errors.clientPanNo && (
                  <p className="mt-1.5 text-xs font-semibold text-[#991b1b]">
                    {errors.clientPanNo.message}
                  </p>
                )}
              </div>

              <div>
                <label className={labelCls}>Phone Number *</label>
                <input
                  type="text"
                  placeholder="e.g. 98412-67890"
                  {...form.register("clientPhone")}
                  className={inputCls}
                />
                {errors.clientPhone && (
                  <p className="mt-1.5 text-xs font-semibold text-[#991b1b]">
                    {errors.clientPhone.message}
                  </p>
                )}
              </div>

              <div>
                <label className={labelCls}>District (Nepal) *</label>
                <select {...form.register("clientDistrict")} className={inputCls}>
                  {NEPAL_DISTRICTS.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className={labelCls}>Municipality / Ward / Address *</label>
                <input
                  type="text"
                  placeholder="e.g. Panchkhal-04, Tamaghat"
                  {...form.register("clientAddress")}
                  className={inputCls}
                />
                {errors.clientAddress && (
                  <p className="mt-1.5 text-xs font-semibold text-[#991b1b]">
                    {errors.clientAddress.message}
                  </p>
                )}
              </div>

              <div>
                <label className={labelCls}>Quotation Date *</label>
                <input type="date" {...form.register("orderDate")} className={inputCls} />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className={labelCls}>Validity (Days)</label>
                  <input
                    type="number"
                    min={1}
                    max={365}
                    {...form.register("validityDays")}
                    className={`${inputCls} tabular-nums`}
                  />
                </div>
                <div>
                  <label className={labelCls}>Status</label>
                  <select {...form.register("status")} className={inputCls}>
                    <option value="Draft">Draft</option>
                    <option value="Quoted">Quoted</option>
                    <option value="Approved">Approved</option>
                  </select>
                </div>
              </div>
            </div>
          </section>

          {/* STEP 2: FIELD & STRUCTURE */}
          <section
            className={`rounded-[1.75rem] border border-[#e0e7dc] bg-white/85 p-6 shadow-sm sm:p-8 space-y-7 ${
              activeStep === 1 ? "block" : "hidden"
            }`}
          >
            <div className="flex flex-wrap items-end justify-between gap-3 border-b border-[#e5ebe0] pb-4">
              <div>
                <span className="text-[11px] font-extrabold uppercase tracking-[0.18em] text-[#6c8b6c]">
                  02 · Structural Geometry
                </span>
                <h2 className="mt-1 text-xl font-extrabold text-[#153d2b]">
                  Field Context, Size &amp; Roof Shape
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setShowLandHelper(!showLandHelper)}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#cbd9c9] bg-[#f1f5ed] px-3.5 py-1.5 text-xs font-bold text-[#244b32] transition hover:bg-[#e4eddd]"
              >
                <MapPin className="h-3.5 w-3.5" />
                Ropani / Kattha Converter
              </button>
            </div>

            {showLandHelper && (
              <div className="rounded-2xl border border-[#cbd9c9] bg-[#f1f5ed] p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-extrabold uppercase tracking-[0.14em] text-[#153d2b]">
                    Convert Nepal Land Units to L × W
                  </span>
                  <div className="flex gap-1.5">
                    <button
                      type="button"
                      onClick={() => setLandMode("ropani")}
                      className={`rounded-full px-3 py-1 text-xs font-bold ${
                        landMode === "ropani"
                          ? "bg-[#153d2b] text-white"
                          : "bg-white text-[#506557]"
                      }`}
                    >
                      Ropani / Aana
                    </button>
                    <button
                      type="button"
                      onClick={() => setLandMode("kattha")}
                      className={`rounded-full px-3 py-1 text-xs font-bold ${
                        landMode === "kattha"
                          ? "bg-[#153d2b] text-white"
                          : "bg-white text-[#506557]"
                      }`}
                    >
                      Kattha
                    </button>
                  </div>
                </div>
                <div className="flex flex-wrap items-end gap-3">
                  {landMode === "ropani" ? (
                    <>
                      <div>
                        <label className={labelCls}>Ropani</label>
                        <input
                          type="number"
                          min={0}
                          step={0.5}
                          value={ropaniVal}
                          onChange={(e) => setRopaniVal(Number(e.target.value))}
                          className="w-24 rounded-xl border border-[#c4d2c0] bg-white px-3 py-2 text-sm tabular-nums"
                        />
                      </div>
                      <div>
                        <label className={labelCls}>Aana</label>
                        <input
                          type="number"
                          min={0}
                          step={0.5}
                          value={aanaVal}
                          onChange={(e) => setAanaVal(Number(e.target.value))}
                          className="w-24 rounded-xl border border-[#c4d2c0] bg-white px-3 py-2 text-sm tabular-nums"
                        />
                      </div>
                    </>
                  ) : (
                    <div>
                      <label className={labelCls}>Kattha</label>
                      <input
                        type="number"
                        min={0}
                        step={0.25}
                        value={katthaVal}
                        onChange={(e) => setKatthaVal(Number(e.target.value))}
                        className="w-28 rounded-xl border border-[#c4d2c0] bg-white px-3 py-2 text-sm tabular-nums"
                      />
                    </div>
                  )}
                  <div className="flex-1 text-xs text-[#244b32]">
                    Area:{" "}
                    <strong className="text-sm font-extrabold">
                      {convertedLandSqm.toFixed(1)} m²
                    </strong>{" "}
                    ({sqmToSqft(convertedLandSqm).toFixed(0)} ft²)
                  </div>
                  <button
                    type="button"
                    onClick={applyConvertedLand}
                    className="rounded-full bg-[#153d2b] px-4 py-2 text-xs font-bold text-white hover:bg-[#287a50]"
                  >
                    Apply Size
                  </button>
                </div>
              </div>
            )}

            {/* Field Type Cards */}
            <div>
              <label className={labelCls}>Field &amp; Site Context</label>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                {FIELD_CARDS.map((fc) => {
                  const selected = values.fieldType === fc.type;
                  return (
                    <button
                      key={fc.type}
                      type="button"
                      onClick={() => form.setValue("fieldType", fc.type)}
                      className={`rounded-2xl border p-3.5 text-left transition ${
                        selected
                          ? "border-[#153d2b] bg-[#eaf1e6]"
                          : "border-[#e0e7dc] bg-[#fcfbf7] hover:border-[#b6cdb6]"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-xs font-extrabold text-[#153d2b]">
                          {fc.type}
                        </span>
                      </div>
                      <p className="mt-1.5 text-[11px] leading-relaxed text-[#617263]">
                        {fc.desc}
                      </p>
                    </button>
                  );
                })}
              </div>
              <p className="mt-2 text-xs text-[#398052]">
                {FIELD_ENGINEERING_PROFILES[values.fieldType]?.note}
              </p>
            </div>

            {/* Dimensions */}
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
              <div>
                <label className={labelCls}>Length L (m) *</label>
                <input
                  type="number"
                  step="0.5"
                  {...form.register("lengthM")}
                  className={`${inputCls} font-bold tabular-nums`}
                />
                {errors.lengthM && (
                  <p className="mt-1 text-xs text-[#991b1b]">{errors.lengthM.message}</p>
                )}
              </div>

              <div>
                <label className={labelCls}>Width W (m) *</label>
                <input
                  type="number"
                  step="0.5"
                  {...form.register("widthM")}
                  className={`${inputCls} font-bold tabular-nums`}
                />
                {errors.widthM && (
                  <p className="mt-1 text-xs text-[#991b1b]">{errors.widthM.message}</p>
                )}
              </div>

              <div>
                <label className={labelCls}>Gutter Ht (m) *</label>
                <input
                  type="number"
                  step="0.1"
                  {...form.register("gutterHeightM")}
                  className={`${inputCls} font-bold tabular-nums`}
                />
                {errors.gutterHeightM && (
                  <p className="mt-1 text-xs text-[#991b1b]">
                    {errors.gutterHeightM.message}
                  </p>
                )}
              </div>

              <div>
                <label className={labelCls}>Ridge Ht (m) *</label>
                <input
                  type="number"
                  step="0.1"
                  {...form.register("ridgeHeightM")}
                  className={`${inputCls} font-bold tabular-nums`}
                />
                {errors.ridgeHeightM && (
                  <p className="mt-1 text-xs text-[#991b1b]">
                    {errors.ridgeHeightM.message}
                  </p>
                )}
              </div>
            </div>

            {Number(values.lengthM) > 0 && Number(values.widthM) > 0 && (
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 rounded-2xl bg-[#f1f5ed] px-4 py-3 text-xs text-[#506557]">
                <span>
                  Footprint{" "}
                  <strong className="text-[#153d2b]">
                    {(Number(values.lengthM) * Number(values.widthM)).toFixed(1)} m²
                  </strong>
                </span>
                <span>·</span>
                <span>
                  <strong className="text-[#153d2b]">
                    {sqmToSqft(
                      Number(values.lengthM) * Number(values.widthM)
                    ).toFixed(0)}{" "}
                    ft²
                  </strong>
                </span>
                <span>·</span>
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

            {/* Roof Shape Cards */}
            <div>
              <label className={labelCls}>Roof Geometry (V-Shape vs. Curve)</label>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {(
                  [
                    {
                      value: "V",
                      title: "V-Shape (Gable Truss)",
                      desc: "Pitched rafters with king-post & web struts for hail shedding and heavy loads.",
                    },
                    {
                      value: "Curve",
                      title: "Curve (Arch Tunnel)",
                      desc: "Bent arch hoops maximizing diffused daylight and smooth film tensioning.",
                    },
                  ] as const
                ).map((opt) => {
                  const selected = values.roofShape === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => form.setValue("roofShape", opt.value)}
                      className={`flex items-start gap-3.5 rounded-2xl border p-4 text-left transition ${
                        selected
                          ? "border-[#153d2b] bg-[#eaf1e6]"
                          : "border-[#e0e7dc] bg-[#fcfbf7] hover:border-[#b6cdb6]"
                      }`}
                    >
                      <svg
                        viewBox="0 0 80 56"
                        className="h-12 w-16 shrink-0 rounded-xl border border-[#dce4d8] bg-white p-1"
                      >
                        {opt.value === "V" ? (
                          <>
                            <path
                              d="M 10 48 L 10 26 L 40 8 L 70 26 L 70 48"
                              fill="none"
                              stroke={selected ? "#153d2b" : "#617263"}
                              strokeWidth="3"
                              strokeLinejoin="round"
                            />
                            <line
                              x1="10"
                              y1="26"
                              x2="70"
                              y2="26"
                              stroke={selected ? "#398052" : "#9aa89b"}
                              strokeWidth="2"
                            />
                            <line
                              x1="40"
                              y1="8"
                              x2="40"
                              y2="26"
                              stroke={selected ? "#398052" : "#9aa89b"}
                              strokeWidth="2"
                            />
                          </>
                        ) : (
                          <>
                            <path
                              d="M 10 48 L 10 28 Q 40 -2 70 28 L 70 48"
                              fill="none"
                              stroke={selected ? "#153d2b" : "#617263"}
                              strokeWidth="3"
                              strokeLinejoin="round"
                            />
                            <line
                              x1="10"
                              y1="28"
                              x2="70"
                              y2="28"
                              stroke={selected ? "#398052" : "#9aa89b"}
                              strokeWidth="2"
                            />
                            <line
                              x1="40"
                              y1="13"
                              x2="40"
                              y2="28"
                              stroke={selected ? "#398052" : "#9aa89b"}
                              strokeWidth="2"
                            />
                          </>
                        )}
                      </svg>
                      <div className="flex-1">
                        <div className="flex items-center justify-between">
                          <span className="text-sm font-extrabold text-[#153d2b]">
                            {opt.title}
                          </span>
                          {selected && <Check className="h-4 w-4 text-[#287a50]" />}
                        </div>
                        <p className="mt-1 text-xs leading-5 text-[#617263]">{opt.desc}</p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Pillar / Bay Spacing Rule (<= 3.0m) */}
            <div
              className={`rounded-2xl border p-5 space-y-4 ${
                spacingExceeded || errors.columnSpacingM
                  ? "border-[#f2c6be] bg-[#fdf2f0]"
                  : "border-[#d2dccf] bg-[#f1f5ed]"
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-xs font-extrabold text-[#153d2b]">
                    Pillar / Bay Spacing Rule (Max 3.0m) *
                  </p>
                  <p className="mt-0.5 text-xs text-[#617263]">
                    Use 2.0m or 2.5m for exposed ridges; never exceeds 3.0m.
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
                      className={`rounded-full px-3 py-1 text-xs font-bold transition ${
                        Number(values.columnSpacingM) === preset
                          ? "bg-[#153d2b] text-white"
                          : "bg-white text-[#506557] border border-[#dce4d8]"
                      }`}
                    >
                      {preset.toFixed(1)}m
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className={labelCls}>Column Spacing along Length (m)</label>
                  <input
                    type="number"
                    step="0.1"
                    {...form.register("columnSpacingM")}
                    className={`w-full rounded-xl border px-3.5 py-2.5 text-sm font-bold tabular-nums bg-white ${
                      spacingExceeded || errors.columnSpacingM
                        ? "border-[#c95344] text-[#991b1b]"
                        : "border-[#cbd9c9] text-[#153d2b]"
                    }`}
                  />
                  {(errors.columnSpacingM || spacingExceeded) && (
                    <p className="mt-1.5 flex items-center gap-1 text-xs font-bold text-[#991b1b]">
                      <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                      {errors.columnSpacingM?.message ||
                        "Pillar spacing cannot exceed 3.0m."}
                    </p>
                  )}
                </div>

                <div>
                  <label className={labelCls}>Max Single-Span Width (m)</label>
                  <select
                    {...form.register("maxSpanWidthM", { valueAsNumber: true })}
                    className="w-full rounded-xl border border-[#cbd9c9] bg-white px-3.5 py-2.5 text-sm text-[#153d2b]"
                  >
                    <option value={6}>6.0m per span</option>
                    <option value={8}>8.0m per span (Standard)</option>
                    <option value={10}>10.0m per span (Wide Truss)</option>
                  </select>
                </div>
              </div>

              {liveCalc.result && (
                <div className="flex items-center gap-2 rounded-xl bg-white/90 px-3.5 py-2.5 text-xs font-semibold text-[#153d2b] border border-[#dce4d8]">
                  <ShieldCheck className="h-4 w-4 text-[#287a50] shrink-0" />
                  <span>
                    {liveCalc.result.geometry.lengthM}m ÷{" "}
                    {liveCalc.result.geometry.effectiveBaySpacingM}m ={" "}
                    <strong>{liveCalc.result.geometry.numBaysLength} bays</strong> →{" "}
                    <strong>
                      {liveCalc.result.geometry.numPillarLinesLength} pillar lines
                    </strong>{" "}
                    ·{" "}
                    <strong className="text-[#287a50]">
                      {liveCalc.result.geometry.totalColumns} total columns
                    </strong>
                  </span>
                </div>
              )}
            </div>
          </section>

          {/* STEP 3: MATERIALS & DRIP */}
          <section
            className={`rounded-[1.75rem] border border-[#e0e7dc] bg-white/85 p-6 shadow-sm sm:p-8 space-y-7 ${
              activeStep === 2 ? "block" : "hidden"
            }`}
          >
            <div className="border-b border-[#e5ebe0] pb-4">
              <span className="text-[11px] font-extrabold uppercase tracking-[0.18em] text-[#6c8b6c]">
                03 · Specifications
              </span>
              <h2 className="mt-1 text-xl font-extrabold text-[#153d2b]">
                Pipes, Cladding &amp; Drip Irrigation
              </h2>
            </div>

            {/* GI vs MS Pipe Toggle */}
            <div>
              <label className={labelCls}>Structural Pipe Material</label>
              <div className="grid grid-cols-2 gap-3">
                {(["GI Pipe", "MS Pipe"] as const).map((mat) => {
                  const selected = values.pipeMaterialType === mat;
                  return (
                    <button
                      key={mat}
                      type="button"
                      onClick={() => handleMaterialTypeSwitch(mat)}
                      className={`rounded-2xl border p-4 text-left transition ${
                        selected
                          ? "border-[#153d2b] bg-[#eaf1e6]"
                          : "border-[#e0e7dc] bg-[#fcfbf7] hover:border-[#b6cdb6]"
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-extrabold text-[#153d2b]">
                          {mat}
                        </span>
                        {selected && <Check className="h-4 w-4 text-[#287a50]" />}
                      </div>
                      <p className="mt-1 text-xs text-[#617263]">
                        {mat === "GI Pipe"
                          ? "Hot-dip galvanized rust-proof steel"
                          : "Economical painted mild steel pipe"}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {(
                [
                  { field: "columnPipeId", label: "Main Column Pipe" },
                  { field: "trussPipeId", label: "Arch / Truss Pipe" },
                  { field: "purlinPipeId", label: "Purlin & End-Wall Pipe" },
                  { field: "bracingPipeId", label: "Wind Bracing Pipe" },
                  { field: "doorPipeId", label: "Door Frame Pipe" },
                ] as const
              ).map(({ field, label }) => (
                <div key={field}>
                  <label className={labelCls}>
                    {label} ({values.pipeMaterialType})
                  </label>
                  <select {...form.register(field)} className={inputCls}>
                    {pipesForMaterial.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} — {formatNPR(p.rateNPR, { decimals: 0 })}/{p.unit}
                      </option>
                    ))}
                  </select>
                </div>
              ))}
            </div>

            {/* Cladding */}
            <div className="border-t border-[#e5ebe0] pt-6 space-y-4">
              <h3 className="text-sm font-extrabold text-[#153d2b]">
                Roof UV Polymer &amp; Sidewall Mesh (जाली)
              </h3>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className={labelCls}>Roof UV Polymer Film *</label>
                  <select {...form.register("polymerId")} className={inputCls}>
                    {catalog.polymers.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} — {formatNPR(p.ratePerSqmNPR, { decimals: 0 })}/m²
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className={labelCls}>Sidewall &amp; Gable Mesh (जाली) *</label>
                  <select {...form.register("meshId")} className={inputCls}>
                    {catalog.meshes.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.name} — {formatNPR(m.ratePerSqmNPR, { decimals: 0 })}/m²
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className={labelCls}>Sidewall Net Height (m)</label>
                  <input
                    type="number"
                    step="0.1"
                    {...form.register("sidewallVentHeightM")}
                    className={`${inputCls} tabular-nums`}
                  />
                  {errors.sidewallVentHeightM && (
                    <p className="mt-1 text-xs text-[#991b1b]">
                      {errors.sidewallVentHeightM.message}
                    </p>
                  )}
                </div>

                <div>
                  <label className={labelCls}>Bottom Apron Height (m)</label>
                  <input
                    type="number"
                    step="0.1"
                    {...form.register("apronHeightM")}
                    className={`${inputCls} tabular-nums`}
                  />
                </div>
              </div>
            </div>

            {/* Drip Irrigation */}
            <div className="rounded-2xl border border-[#dce4d8] bg-[#f1f5ed] p-5 space-y-4">
              <label className="flex items-center justify-between cursor-pointer">
                <div>
                  <span className="block text-sm font-extrabold text-[#153d2b]">
                    Include Drip Irrigation &amp; Fertigation
                  </span>
                  <span className="text-xs text-[#617263]">
                    Calculates beds, 16mm inline laterals, sub-main, filter &amp; venturi
                  </span>
                </div>
                <input
                  type="checkbox"
                  {...form.register("includeDrip")}
                  className="h-5 w-5 rounded accent-[#153d2b]"
                />
              </label>

              {values.includeDrip && (
                <div className="grid grid-cols-1 gap-4 border-t border-[#dce4d8] pt-4 sm:grid-cols-2">
                  <div>
                    <label className={labelCls}>Bed Spacing (m)</label>
                    <div className="flex gap-2">
                      <input
                        type="number"
                        step="0.1"
                        {...form.register("bedSpacingM")}
                        className="w-full rounded-xl border border-[#cbd9c9] bg-white px-3 py-2 text-sm tabular-nums"
                      />
                      <button
                        type="button"
                        onClick={() => form.setValue("bedSpacingM", 1.2)}
                        className="rounded-xl border border-[#cbd9c9] bg-white px-2.5 text-xs font-bold text-[#244b32]"
                      >
                        1.2m
                      </button>
                      <button
                        type="button"
                        onClick={() => form.setValue("bedSpacingM", 1.5)}
                        className="rounded-xl border border-[#cbd9c9] bg-white px-2.5 text-xs font-bold text-[#244b32]"
                      >
                        1.5m
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className={labelCls}>Drip Lines per Bed</label>
                    <select
                      {...form.register("dripLinesPerBed", { valueAsNumber: true })}
                      className="w-full rounded-xl border border-[#cbd9c9] bg-white px-3 py-2 text-sm"
                    >
                      <option value={1}>1 Line / Bed</option>
                      <option value={2}>2 Lines / Bed (Standard)</option>
                      <option value={3}>3 Lines / Bed</option>
                    </select>
                  </div>

                  <div>
                    <label className={labelCls}>16mm Lateral Spec</label>
                    <select
                      {...form.register("dripLateralId")}
                      className="w-full rounded-xl border border-[#cbd9c9] bg-white px-3 py-2 text-sm"
                    >
                      {lateralOptions.map((d) => (
                        <option key={d.id} value={d.id}>
                          {d.name} — {formatNPR(d.rateNPR, { decimals: 0 })}/{d.unit}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className={labelCls}>Mainline Distance (m)</label>
                    <input
                      type="number"
                      step="1"
                      {...form.register("mainlineDistanceM")}
                      className="w-full rounded-xl border border-[#cbd9c9] bg-white px-3 py-2 text-sm tabular-nums"
                    />
                  </div>

                  <label className="flex items-center gap-2.5 rounded-xl bg-white px-3.5 py-2.5 border border-[#dce4d8] cursor-pointer">
                    <input
                      type="checkbox"
                      {...form.register("includeFertigation")}
                      className="h-4 w-4 rounded accent-[#153d2b]"
                    />
                    <span className="text-xs font-semibold text-[#153d2b]">
                      Screen Filter + Venturi Unit
                    </span>
                  </label>

                  <label className="flex items-center gap-2.5 rounded-xl bg-white px-3.5 py-2.5 border border-[#dce4d8] cursor-pointer">
                    <input
                      type="checkbox"
                      {...form.register("includeWaterTank")}
                      className="h-4 w-4 rounded accent-[#153d2b]"
                    />
                    <span className="text-xs font-semibold text-[#153d2b]">
                      2000L Water Tank + 1HP Pump
                    </span>
                  </label>
                </div>
              )}
            </div>
          </section>

          {/* STEP 4: COMMERCIAL, LOGISTICS & VAT */}
          <section
            className={`rounded-[1.75rem] border border-[#e0e7dc] bg-white/85 p-6 shadow-sm sm:p-8 space-y-6 ${
              activeStep === 3 ? "block" : "hidden"
            }`}
          >
            <div className="border-b border-[#e5ebe0] pb-4">
              <span className="text-[11px] font-extrabold uppercase tracking-[0.18em] text-[#6c8b6c]">
                04 · Commercial Terms
              </span>
              <h2 className="mt-1 text-xl font-extrabold text-[#153d2b]">
                Labor, Delivery, Discount &amp; Nepal VAT
              </h2>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className={labelCls}>Labor Calculation Mode</label>
                <select {...form.register("laborMode")} className={inputCls}>
                  <option value="PER_SQM">Per sq.m (NPR/m²)</option>
                  <option value="FLAT">Flat Lump Sum (NPR)</option>
                </select>
              </div>
              <div>
                <label className={labelCls}>
                  Labor Rate ({values.laborMode === "PER_SQM" ? "NPR/m²" : "Flat NPR"})
                </label>
                <input
                  type="number"
                  step="any"
                  {...form.register("laborRateNPR")}
                  className={`${inputCls} tabular-nums`}
                />
              </div>
            </div>

            <div className="rounded-2xl border border-[#dce4d8] bg-[#f8f7f1] p-4 space-y-3">
              <label className="flex items-center justify-between cursor-pointer">
                <span className="text-sm font-bold text-[#153d2b]">
                  Include Site Transportation &amp; Unloading
                </span>
                <input
                  type="checkbox"
                  {...form.register("transportEnabled")}
                  className="h-4 w-4 rounded accent-[#153d2b]"
                />
              </label>
              {values.transportEnabled && (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className={labelCls}>Mode</label>
                    <select
                      {...form.register("transportMode")}
                      className="w-full rounded-xl border border-[#d2dccf] bg-white px-3 py-2 text-sm"
                    >
                      <option value="FLAT">Flat NPR</option>
                      <option value="PER_KM">Distance (km)</option>
                      <option value="PERCENT">% of Material Subtotal</option>
                    </select>
                  </div>
                  <div>
                    <label className={labelCls}>
                      {values.transportMode === "FLAT"
                        ? "Amount (NPR)"
                        : values.transportMode === "PER_KM"
                          ? "Distance (km)"
                          : "Percentage (%)"}
                    </label>
                    <input
                      type="number"
                      step="any"
                      {...form.register("transportValue")}
                      className="w-full rounded-xl border border-[#d2dccf] bg-white px-3 py-2 text-sm tabular-nums"
                    />
                  </div>
                </div>
              )}
            </div>

            <div className="rounded-2xl border border-[#dce4d8] bg-[#f8f7f1] p-4 space-y-3">
              <label className="flex items-center justify-between cursor-pointer">
                <span className="text-sm font-bold text-[#153d2b]">
                  Include Transit &amp; Erection Insurance
                </span>
                <input
                  type="checkbox"
                  {...form.register("insuranceEnabled")}
                  className="h-4 w-4 rounded accent-[#153d2b]"
                />
              </label>
              {values.insuranceEnabled && (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className={labelCls}>Mode</label>
                    <select
                      {...form.register("insuranceMode")}
                      className="w-full rounded-xl border border-[#d2dccf] bg-white px-3 py-2 text-sm"
                    >
                      <option value="PERCENT">% of Subtotal</option>
                      <option value="FLAT">Flat NPR</option>
                    </select>
                  </div>
                  <div>
                    <label className={labelCls}>
                      {values.insuranceMode === "PERCENT"
                        ? "Rate (%)"
                        : "Flat NPR"}
                    </label>
                    <input
                      type="number"
                      step="0.1"
                      {...form.register("insuranceValue")}
                      className="w-full rounded-xl border border-[#d2dccf] bg-white px-3 py-2 text-sm tabular-nums"
                    />
                  </div>
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className={labelCls}>Discount Mode</label>
                <select {...form.register("discountMode")} className={inputCls}>
                  <option value="PERCENT">Percentage (%)</option>
                  <option value="FLAT">Flat NPR</option>
                </select>
              </div>
              <div>
                <label className={labelCls}>Discount Value</label>
                <input
                  type="number"
                  step="any"
                  {...form.register("discountValue")}
                  className={`${inputCls} tabular-nums`}
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#cbd9c9] bg-[#eaf1e6] p-4">
              <label className="flex items-center gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  {...form.register("vatEnabled")}
                  className="h-5 w-5 rounded accent-[#153d2b]"
                />
                <div>
                  <span className="block text-sm font-extrabold text-[#153d2b]">
                    Apply Nepal VAT (13%)
                  </span>
                  <span className="text-xs text-[#506557]">
                    Uncheck for VAT-exempt agricultural grants
                  </span>
                </div>
              </label>
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-[#3f5547]">VAT %</span>
                <input
                  type="number"
                  step="0.5"
                  {...form.register("vatRatePercent")}
                  className="w-20 rounded-xl border border-[#cbd9c9] bg-white px-2.5 py-1.5 text-sm font-bold tabular-nums"
                />
              </div>
            </div>

            <div>
              <label className={labelCls}>Project Notes / Special Terms</label>
              <textarea
                rows={3}
                placeholder="e.g. Delivery within 12 working days from advance confirmation."
                {...form.register("notes")}
                className={inputCls}
              />
            </div>
          </section>

          {/* Wizard Navigation Footer */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-[1.5rem] border border-[#e0e7dc] bg-white/85 px-5 py-4 shadow-sm">
            <button
              type="button"
              onClick={() => setActiveStep((s) => Math.max(0, s - 1))}
              disabled={activeStep === 0}
              className="inline-flex items-center gap-2 rounded-full border border-[#cbd9c9] px-5 py-2.5 text-sm font-bold text-[#506557] transition hover:bg-[#f6f4ec] disabled:opacity-35"
            >
              <ArrowLeft className="h-4 w-4" />
              Previous
            </button>

            <div className="flex flex-wrap items-center gap-2.5">
              {activeStep < STEPS.length - 1 && (
                <button
                  type="button"
                  onClick={() =>
                    setActiveStep((s) => Math.min(STEPS.length - 1, s + 1))
                  }
                  className="inline-flex items-center gap-2 rounded-full border border-[#153d2b] bg-white px-5 py-2.5 text-sm font-bold text-[#153d2b] transition hover:bg-[#eaf1e6]"
                >
                  Continue
                  <ArrowRight className="h-4 w-4" />
                </button>
              )}

              <button
                type="submit"
                disabled={submitting || spacingExceeded}
                className="inline-flex items-center gap-2 rounded-full bg-[#153d2b] px-6 py-2.5 text-sm font-bold text-white shadow-md shadow-[#153d2b]/10 transition hover:-translate-y-0.5 hover:bg-[#287a50] disabled:opacity-50"
              >
                <Save className="h-4 w-4" />
                {submitting
                  ? "Saving..."
                  : mode === "edit"
                    ? "Save & Recalculate"
                    : "Save & Open Bill"}
              </button>
            </div>
          </div>
        </form>

        {/* RIGHT COLUMN: Sticky Blueprint + Solid Forest Estimate Ledger */}
        <aside className="lg:col-span-5 lg:sticky lg:top-[96px] space-y-6">
          {/* Live Parametric Blueprint */}
          <div className="rounded-[1.75rem] border border-[#e0e7dc] bg-white/85 p-5 shadow-sm space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className="text-[10px] font-extrabold uppercase tracking-[0.18em] text-[#6c8b6c]">
                  Live Structural Preview
                </p>
                <h3 className="text-sm font-extrabold text-[#153d2b]">
                  {values.roofShape === "V" ? "V-Shape Gable" : "Curved Arch"} ·{" "}
                  {values.pipeMaterialType}
                </h3>
              </div>
              {liveCalc.result && (
                <span className="rounded-full bg-[#e4eddd] px-3 py-1 text-xs font-bold text-[#153d2b]">
                  {liveCalc.result.geometry.areaSqm} m²
                </span>
              )}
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
              <div className="flex h-48 flex-col items-center justify-center rounded-2xl border border-dashed border-[#e5b9b2] bg-[#fdf2f0] p-5 text-center">
                <AlertTriangle className="h-6 w-6 text-[#991b1b] mb-2" />
                <p className="text-xs font-semibold text-[#991b1b]">
                  {spacingExceeded
                    ? "Pillar spacing exceeds the 3.0m limit."
                    : "Enter positive dimensions (Ridge > Gutter, Spacing ≤ 3.0m)."}
                </p>
              </div>
            )}
          </div>

          {/* Solid Forest Estimate Ledger (inspired by AAGAMI's dark-green #approach block) */}
          <div className="rounded-[1.75rem] bg-[#153d2b] p-6 text-white shadow-xl shadow-[#153d2b]/10 space-y-5">
            <div className="flex items-baseline justify-between border-b border-white/15 pb-3.5">
              <div>
                <p className="text-[10px] font-extrabold uppercase tracking-[0.2em] text-[#a9cba5]">
                  Live Cost Ledger
                </p>
                <h3 className="mt-1 text-base font-extrabold text-white">
                  Estimated Breakdown (NPR)
                </h3>
              </div>
              {liveCalc.result && (
                <span className="text-xs font-semibold text-[#d7edc9] tabular-nums">
                  {liveCalc.result.summary.totalStandardPipesPcs} pipes ·{" "}
                  {liveCalc.result.summary.totalSteelWeightKg} kg
                </span>
              )}
            </div>

            {liveCalc.result ? (
              <>
                <div className="space-y-2.5 text-xs">
                  <div className="flex justify-between text-[#c2d2c3]">
                    <span>01 · Structure BOQ</span>
                    <span className="font-bold text-white tabular-nums">
                      {formatNPR(liveCalc.result.summary.structureSubtotalNPR, {
                        decimals: 0,
                      })}
                    </span>
                  </div>
                  <div className="flex justify-between text-[#c2d2c3]">
                    <span>02 · Covering &amp; Accessories</span>
                    <span className="font-bold text-white tabular-nums">
                      {formatNPR(liveCalc.result.summary.coveringSubtotalNPR, {
                        decimals: 0,
                      })}
                    </span>
                  </div>
                  <div className="flex justify-between text-[#c2d2c3]">
                    <span>
                      03 · Drip Irrigation{" "}
                      {values.includeDrip
                        ? `(${liveCalc.result.geometry.numDripBeds} beds)`
                        : "(Off)"}
                    </span>
                    <span className="font-bold text-white tabular-nums">
                      {formatNPR(liveCalc.result.summary.dripSubtotalNPR, {
                        decimals: 0,
                      })}
                    </span>
                  </div>
                  <div className="flex justify-between text-[#c2d2c3]">
                    <span>04 · Labor &amp; Installation</span>
                    <span className="font-bold text-white tabular-nums">
                      {formatNPR(liveCalc.result.summary.laborCostNPR, {
                        decimals: 0,
                      })}
                    </span>
                  </div>
                  <div className="flex justify-between text-[#c2d2c3]">
                    <span>05 · Transport &amp; Insurance</span>
                    <span className="font-bold text-white tabular-nums">
                      {formatNPR(liveCalc.result.summary.logisticsSubtotalNPR, {
                        decimals: 0,
                      })}
                    </span>
                  </div>

                  <div className="border-t border-white/15 pt-2.5 flex justify-between font-semibold text-white">
                    <span>Sub-Total</span>
                    <span className="tabular-nums">
                      {formatNPR(liveCalc.result.summary.subTotalNPR, { decimals: 0 })}
                    </span>
                  </div>

                  {liveCalc.result.summary.discountAmountNPR > 0 && (
                    <div className="flex justify-between text-[#f3d99a]">
                      <span>Discount</span>
                      <span className="tabular-nums">
                        -
                        {formatNPR(liveCalc.result.summary.discountAmountNPR, {
                          decimals: 0,
                        })}
                      </span>
                    </div>
                  )}

                  <div className="flex justify-between text-[#c2d2c3]">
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

                <div className="rounded-2xl bg-[#d7edc9] p-4 text-[#153d2b]">
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="text-[11px] font-extrabold uppercase tracking-[0.16em]">
                      Grand Total
                    </span>
                    <span className="text-2xl font-extrabold tracking-tight tabular-nums">
                      {formatNPR(liveCalc.result.summary.grandTotalNPR, {
                        decimals: 0,
                      })}
                    </span>
                  </div>
                  <div className="mt-1.5 flex items-center justify-between text-xs font-semibold text-[#28563a]">
                    <span>
                      {formatNPR(liveCalc.result.summary.costPerSqmNPR, {
                        decimals: 0,
                      })}
                      /m²
                    </span>
                    <span>
                      {formatNPR(liveCalc.result.summary.costPerSqftNPR, {
                        decimals: 0,
                      })}
                      /ft²
                    </span>
                  </div>
                  <p className="mt-2.5 border-t border-[#153d2b]/15 pt-2 text-[11px] leading-5 text-[#244b32]">
                    {liveCalc.result.summary.amountInWords}
                  </p>
                </div>
              </>
            ) : (
              <p className="text-xs text-[#c2d2c3]">
                Adjust dimensions to view live NPR cost summary.
              </p>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
