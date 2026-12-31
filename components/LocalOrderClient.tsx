"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { computeStructuralGeometry } from "@/lib/calculator";
import {
  getLocalOrderById,
  loadLocalCatalog,
  type StoredLocalOrder,
} from "@/lib/local-store";
import type { MasterCatalog } from "@/lib/types";
import type { GreenhouseOrderFormValues } from "@/lib/validation";
import { useLanguage } from "./LanguageProvider";
import { OrderDetailView } from "./OrderDetailView";
import { OrderWizardForm } from "./OrderWizardForm";

export function LocalOrderDetailClient({ orderId }: { orderId: string }) {
  const { tr } = useLanguage();
  const [loaded, setLoaded] = useState(false);
  const [catalog, setCatalog] = useState<MasterCatalog | null>(null);
  const [order, setOrder] = useState<StoredLocalOrder | null>(null);

  useEffect(() => {
    const cat = loadLocalCatalog();
    const found = getLocalOrderById(orderId, cat);
    setCatalog(cat);
    setOrder(found);
    setLoaded(true);
  }, [orderId]);

  if (!loaded) {
    return (
      <div className="mx-auto max-w-4xl py-16 text-center text-base font-medium text-[#526356]">
        {tr("Loading quotation & paper bill…", "कोटेशन र कागजी बिल लोड हुँदैछ…")}
      </div>
    );
  }

  if (!order || !catalog) {
    return (
      <div className="mx-auto max-w-2xl py-16 text-center space-y-5">
        <h1 className="text-2xl font-extrabold text-[#153d2b]">
          {tr("Quotation Not Found", "कोटेशन फेला परेन")}
        </h1>
        <p className="text-base text-[#526356]">
          {tr(
            "This quotation could not be found in this browser's saved workspace.",
            "यो कोटेशन यस ब्राउजरमा सुरक्षित सूचीमा फेला परेन।"
          )}
        </p>
        <div className="flex items-center justify-center gap-3">
          <Link
            href="/workspace"
            className="inline-flex items-center gap-2 rounded-full bg-[#153d2b] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#287a50]"
          >
            <ArrowLeft className="h-4 w-4" />
            {tr("Back to Orders", "अर्डर सूचीमा फर्कनुहोस्")}
          </Link>
          <Link
            href="/orders/new"
            className="inline-flex items-center gap-2 rounded-full border border-[#c7d3c4] bg-white px-5 py-2.5 text-sm font-bold text-[#153d2b] hover:bg-[#f1f5ed]"
          >
            {tr("Create New BOQ", "नयाँ पूर्ण BOQ बनाउनुहोस्")}
          </Link>
        </div>
      </div>
    );
  }

  const geometry = computeStructuralGeometry({
    fieldType: order.fieldType,
    lengthM: order.lengthM,
    widthM: order.widthM,
    gutterHeightM: order.gutterHeightM,
    ridgeHeightM: order.ridgeHeightM,
    roofShape: order.roofShape,
    columnSpacingM: order.columnSpacingM,
    maxSpanWidthM: order.maxSpanWidthM,
    pipeMaterialType: order.pipeMaterialType,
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
    transportMode: order.transportMode,
    transportValue: order.transportValue,
    insuranceEnabled: order.insuranceEnabled,
    insuranceMode: order.insuranceMode,
    insuranceValue: order.insuranceValue,
    laborMode: order.laborMode,
    laborRateNPR: order.laborRateNPR,
    discountMode: order.discountMode,
    discountValue: order.discountValue,
    vatEnabled: order.vatEnabled,
    vatRatePercent: order.vatRatePercent,
    overrides: order.overrides,
  });

  const polymer = catalog.polymers.find((p) => p.id === order.polymerId);
  const mesh = catalog.meshes.find((m) => m.id === order.meshId);

  return (
    <OrderDetailView
      databaseConnected={false}
      order={{
        id: order.id,
        quoteNumber: order.quoteNumber,
        status: order.status,
        clientName: order.clientName,
        clientPanNo: order.clientPanNo,
        clientPhone: order.clientPhone,
        clientAddress: order.clientAddress,
        clientDistrict: order.clientDistrict,
        orderDate: order.orderDate,
        validityDays: order.validityDays,
        fieldType: order.fieldType,
        lengthM: order.lengthM,
        widthM: order.widthM,
        areaSqm: order.areaSqm,
        gutterHeightM: order.gutterHeightM,
        ridgeHeightM: order.ridgeHeightM,
        roofShape: order.roofShape,
        columnSpacingM: order.columnSpacingM,
        pipeMaterialType: order.pipeMaterialType,
        polymerName: polymer?.name ?? "UV Polymer Film",
        meshName: mesh?.name ?? "Sidewall Mesh",
        sidewallVentHeightM: order.sidewallVentHeightM,
        apronHeightM: order.apronHeightM,
        includeDrip: order.includeDrip,
        bedSpacingM: order.bedSpacingM,
        dripLinesPerBed: order.dripLinesPerBed,
        vatEnabled: order.vatEnabled,
        vatRatePercent: order.vatRatePercent,
        notes: order.notes,
        selectedVisualId: order.selectedVisualId,
      }}
      settings={catalog.settings}
      geometry={geometry}
      initialStructureBoq={order.structureBoq}
      initialCoveringBoq={order.coveringBoq}
      initialDripBoq={order.dripBoq}
      initialSummary={order.summary}
      initialOverrides={order.overrides}
      initialVisuals={order.visuals}
    />
  );
}

export function LocalOrderEditClient({ orderId }: { orderId: string }) {
  const [loaded, setLoaded] = useState(false);
  const [catalog, setCatalog] = useState<MasterCatalog | null>(null);
  const [order, setOrder] = useState<StoredLocalOrder | null>(null);

  useEffect(() => {
    const cat = loadLocalCatalog();
    const found = getLocalOrderById(orderId, cat);
    setCatalog(cat);
    setOrder(found);
    setLoaded(true);
  }, [orderId]);

  if (!loaded) {
    return (
      <div className="mx-auto max-w-4xl py-16 text-center text-base font-medium text-[#526356]">
        Loading quotation specifications…
      </div>
    );
  }

  if (!order || !catalog) {
    return (
      <div className="mx-auto max-w-2xl py-16 text-center space-y-5">
        <h1 className="text-2xl font-extrabold text-[#153d2b]">Quotation Not Found</h1>
        <Link
          href="/workspace"
          className="inline-flex items-center gap-2 rounded-full bg-[#153d2b] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#287a50]"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Orders
        </Link>
      </div>
    );
  }

  const initialValues: Partial<GreenhouseOrderFormValues> = {
    clientName: order.clientName,
    clientPanNo: order.clientPanNo ?? "",
    clientPhone: order.clientPhone,
    clientAddress: order.clientAddress,
    clientDistrict: order.clientDistrict,
    orderDate: order.orderDate.slice(0, 10),
    validityDays: order.validityDays,
    status: order.status,
    fieldType: order.fieldType,
    lengthM: order.lengthM,
    widthM: order.widthM,
    gutterHeightM: order.gutterHeightM,
    ridgeHeightM: order.ridgeHeightM,
    roofShape: order.roofShape,
    columnSpacingM: order.columnSpacingM,
    maxSpanWidthM: order.maxSpanWidthM,
    pipeMaterialType: order.pipeMaterialType,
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
    transportMode: order.transportMode,
    transportValue: order.transportValue,
    insuranceEnabled: order.insuranceEnabled,
    insuranceMode: order.insuranceMode,
    insuranceValue: order.insuranceValue,
    laborMode: order.laborMode,
    laborRateNPR: order.laborRateNPR,
    discountMode: order.discountMode,
    discountValue: order.discountValue,
    vatEnabled: order.vatEnabled,
    vatRatePercent: order.vatRatePercent,
    notes: order.notes ?? "",
    overrides: order.overrides,
  };

  return (
    <OrderWizardForm
      catalog={catalog}
      mode="edit"
      orderId={order.id}
      initialValues={initialValues}
      databaseConnected={false}
    />
  );
}
