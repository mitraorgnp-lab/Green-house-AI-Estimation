"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BadgeCheck,
  Calculator,
  ClipboardList,
  Database,
  Edit3,
  HardDrive,
  Plus,
  Scan,
  TrendingUp,
  Search,
  Sprout,
  Trash2,
} from "lucide-react";
import {
  deleteLocalOrder,
  loadLocalCatalog,
  loadLocalOrders,
} from "@/lib/local-store";
import {
  formatDateLocalized,
  formatNPRLocalized,
  sqmToRopaniAanaLocalized,
  toDevanagariDigits,
} from "@/lib/nepal-format";
import {
  translateDistrictName,
  translateFieldType,
  translateOrderStatus,
  translatePipeMaterial,
  translateRoofShape,
} from "@/lib/nepal-i18n";
import { useLanguage } from "./LanguageProvider";

export interface DashboardOrderRow {
  id: string;
  quoteNumber: string;
  status: string;
  clientName: string;
  clientPanNo: string | null;
  clientPhone: string;
  clientAddress: string;
  clientDistrict: string;
  orderDate: string;
  fieldType: string;
  lengthM: number;
  widthM: number;
  areaSqm: number;
  roofShape: string;
  columnSpacingM: number;
  pipeMaterialType: string;
  includeDrip: boolean;
  vatEnabled: boolean;
  grandTotalNPR: number;
  costPerSqmNPR: number;
  visualCount: number;
}

interface OrdersDashboardProps {
  initialOrders: DashboardOrderRow[];
  databaseAvailable: boolean;
}

const STATUS_STYLE: Record<string, string> = {
  Draft: "bg-[#f0efe7] text-[#506557] border-[#dce4d8]",
  Quoted: "bg-[#fbf3df] text-[#7a5415] border-[#e8d5a8]",
  Approved: "bg-[#e4eddd] text-[#153d2b] border-[#c0d5bc]",
};

export function OrdersDashboard({
  initialOrders,
  databaseAvailable,
}: OrdersDashboardProps) {
  const { lang, isNe, tr } = useLanguage();
  const [orders, setOrders] = useState<DashboardOrderRow[]>(initialOrders);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<
    "All" | "Draft" | "Quoted" | "Approved"
  >("All");
  const [deletingId, setDeletingId] = useState<string | null>(null);

  useEffect(() => {
    if (databaseAvailable) return;
    const cat = loadLocalCatalog();
    const localOrders = loadLocalOrders(cat);
    setOrders(
      localOrders.map((o) => ({
        id: o.id,
        quoteNumber: o.quoteNumber,
        status: o.status,
        clientName: o.clientName,
        clientPanNo: o.clientPanNo,
        clientPhone: o.clientPhone,
        clientAddress: o.clientAddress,
        clientDistrict: o.clientDistrict,
        orderDate: o.orderDate,
        fieldType: o.fieldType,
        lengthM: o.lengthM,
        widthM: o.widthM,
        areaSqm: o.areaSqm,
        roofShape: o.roofShape,
        columnSpacingM: o.columnSpacingM,
        pipeMaterialType: o.pipeMaterialType,
        includeDrip: o.includeDrip,
        vatEnabled: o.vatEnabled,
        grandTotalNPR: o.summary.grandTotalNPR,
        costPerSqmNPR: o.summary.costPerSqmNPR,
        visualCount: o.visuals.length,
      }))
    );
  }, [databaseAvailable]);

  const filteredOrders = useMemo(() => {
    const q = search.trim().toLowerCase();
    return orders.filter((o) => {
      if (statusFilter !== "All" && o.status !== statusFilter) return false;
      if (!q) return true;
      return (
        o.clientName.toLowerCase().includes(q) ||
        (o.clientPanNo ?? "").toLowerCase().includes(q) ||
        o.quoteNumber.toLowerCase().includes(q) ||
        o.clientDistrict.toLowerCase().includes(q) ||
        o.clientAddress.toLowerCase().includes(q)
      );
    });
  }, [orders, search, statusFilter]);

  const stats = useMemo(() => {
    const totalCount = orders.length;
    const totalValue = orders.reduce((s, o) => s + o.grandTotalNPR, 0);
    const approvedCount = orders.filter((o) => o.status === "Approved").length;
    const approvedValue = orders
      .filter((o) => o.status === "Approved")
      .reduce((s, o) => s + o.grandTotalNPR, 0);
    const totalArea = orders.reduce((s, o) => s + o.areaSqm, 0);
    const avgPerSqm = totalArea > 0 ? totalValue / totalArea : 0;

    return {
      totalCount,
      totalValue,
      approvedCount,
      approvedValue,
      totalArea,
      avgPerSqm,
    };
  }, [orders]);

  const handleDelete = async (order: DashboardOrderRow) => {
    if (
      !confirm(
        isNe
          ? `ग्राहक "${order.clientName}" को कोटेशन ${order.quoteNumber} हटाउने हो? यो फिर्ता गर्न मिल्दैन।`
          : `Delete quotation ${order.quoteNumber} for "${order.clientName}"? This cannot be undone.`
      )
    ) {
      return;
    }
    setDeletingId(order.id);
    try {
      if (!databaseAvailable) {
        deleteLocalOrder(order.id);
        setOrders((prev) => prev.filter((item) => item.id !== order.id));
        return;
      }
      const res = await fetch(`/api/orders/${order.id}`, { method: "DELETE" });
      if (res.ok) {
        setOrders((prev) => prev.filter((item) => item.id !== order.id));
      }
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <main className="workspace-page orders-page">
      <div className="workspace-toolbar">
        <h1>{tr("Greenhouse Quotations", "ग्रीनहाउस कोटेशनहरू")}</h1>
        <div className="workspace-actions">
          <Link href="/agent-estimation" className="ae-button">
            <Calculator size={16} aria-hidden /> {tr("Agent Estimation", "एजेन्ट इस्टिमेसन")}
          </Link>
          <Link href="/master-data" className="ae-button">
            <Database size={16} aria-hidden /> {tr("Material Rates", "सामग्री दररेट")}
          </Link>
          <Link href="/orders/new" className="ae-button ae-primary">
            <Plus size={17} aria-hidden /> {tr("New Quotation", "नयाँ कोटेशन")}
          </Link>
        </div>
      </div>

      <dl className="orders-metrics">
        <div className="ae-section">
          <dt><ClipboardList size={17} aria-hidden /> {tr("Total Quotations", "कुल कोटेशन")}</dt>
          <dd>{isNe ? toDevanagariDigits(stats.totalCount) : stats.totalCount}</dd>
          <dd>{tr("Pipeline", "जम्मा रकम")} {formatNPRLocalized(stats.totalValue, lang, { decimals: 0 })}</dd>
        </div>
        <div className="ae-section">
          <dt><BadgeCheck size={17} aria-hidden /> {tr("Approved Value", "स्वीकृत रकम")}</dt>
          <dd>{formatNPRLocalized(stats.approvedValue, lang, { decimals: 0 })}</dd>
          <dd>
            {isNe
              ? `${toDevanagariDigits(stats.approvedCount)} स्वीकृत अर्डर`
              : `${stats.approvedCount} approved order${stats.approvedCount === 1 ? "" : "s"}`}
          </dd>
        </div>
        <div className="ae-section">
          <dt><Scan size={17} aria-hidden /> {tr("Covered Area", "कुल क्षेत्रफल")}</dt>
          <dd>{isNe ? `${toDevanagariDigits(stats.totalArea.toLocaleString())} व.मि.` : `${stats.totalArea.toLocaleString()} m²`}</dd>
          <dd>{sqmToRopaniAanaLocalized(stats.totalArea, lang)}</dd>
        </div>
        <div className="ae-section">
          <dt><TrendingUp size={17} aria-hidden /> {tr("Average Rate", "औसत दर")}</dt>
          <dd>{formatNPRLocalized(stats.avgPerSqm, lang, { decimals: 0 })}<small>/{tr("m²", "व.मि.")}</small></dd>
          <dd>{tr("Weighted turnkey average", "औसत प्रति वर्ग मिटर लागत")}</dd>
        </div>
      </dl>

      <section className="workspace-panel" aria-label={tr("Quotations", "कोटेशन सूची")}>
        <div className="workspace-filters">
          <label className="orders-search">
            <Search size={17} aria-hidden />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={tr("Search client, PAN, quotation or district", "ग्राहक, प्यान, कोटेशन वा जिल्ला खोज्नुहोस्")}
              aria-label={tr("Search quotations", "कोटेशन खोज्नुहोस्")}
              className="ae-field"
            />
          </label>

          <div className="ae-modes" role="group" aria-label={tr("Quotation status", "कोटेशन अवस्था")}>
            {(["All", "Draft", "Quoted", "Approved"] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                aria-pressed={statusFilter === st}
              >
                {translateOrderStatus(st, lang)}
              </button>
            ))}
          </div>
        </div>

        {filteredOrders.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-6 py-20 text-center">
            <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#eaf1e6] text-[#398052]">
              <Sprout className="h-6 w-6" />
            </span>
            <h3 className="mt-5 text-lg font-extrabold text-[#153d2b]">
              {tr("No quotations found", "कुनै कोटेशन फेला परेन")}
            </h3>
            <p className="mt-2 max-w-sm text-sm leading-6 text-[#68766a]">
              {orders.length === 0
                ? tr(
                    "Create your first greenhouse quotation to calculate pipes, cladding, drip lines, and printable NPR bills.",
                    "पाइप, पोलिमर, थोपा सिँचाइ र प्रिन्ट हुने नेपाली बिल तयार पार्न पहिलो कोटेशन बनाउनुहोस्।"
                  )
                : tr(
                    "Try clearing your search or choosing another status filter.",
                    "खोज खाली गर्नुहोस् वा अर्को अवस्था फिल्टर छान्नुहोस्।"
                  )}
            </p>
            <Link
              href="/orders/new"
              className="ae-button ae-primary mt-6"
            >
              <Plus className="h-4 w-4" />
              {tr("New Quotation", "नयाँ कोटेशन")}
            </Link>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="workspace-table">
              <thead>
                <tr>
                  <th scope="col">{tr("Quotation", "कोटेशन")}</th>
                  <th scope="col">{tr("Client", "ग्राहक")}</th>
                  <th scope="col">{tr("Location", "स्थान")}</th>
                  <th scope="col">{tr("Specification", "विवरण")}</th>
                  <th scope="col">{tr("Status", "अवस्था")}</th>
                  <th scope="col" className="text-right">{tr("Estimate (NPR)", "अनुमान (रू.)")}</th>
                  <th scope="col" className="text-right">{tr("Actions", "कार्य")}</th>
                </tr>
              </thead>
              <tbody>
                {filteredOrders.map((o) => (
                  <tr key={o.id}>
                    <td data-label={tr("Quotation", "कोटेशन")} className="whitespace-nowrap">
                      <Link
                        href={`/orders/${o.id}`}
                        className="font-mono text-xs font-bold text-[#153d2b] hover:text-[#287a50] hover:underline"
                      >
                        {o.quoteNumber}
                      </Link>
                      <div className="mt-1 text-xs text-[#617166]">
                        {formatDateLocalized(o.orderDate, lang)}
                      </div>
                    </td>

                    <td data-label={tr("Client", "ग्राहक")}>
                      <Link
                        href={`/orders/${o.id}`}
                        className="font-semibold text-[#153d2b] hover:text-[#287a50]"
                      >
                        {o.clientName}
                      </Link>
                      <div className="mt-1 text-xs text-[#617166]">
                        {o.clientPhone}
                        {o.clientPanNo ? ` · ${tr("PAN", "प्यान")} ${o.clientPanNo}` : ""}
                      </div>
                    </td>

                    <td data-label={tr("Location", "स्थान")}>
                      <div className="font-medium text-[#20352a]">
                        {translateDistrictName(o.clientDistrict, lang)}
                      </div>
                      <div className="mt-0.5 text-xs text-[#617166]">
                        {translateFieldType(o.fieldType, lang)}
                      </div>
                    </td>

                    <td data-label={tr("Specification", "विवरण")}>
                      <div className="font-semibold text-[#153d2b] tabular-nums">
                        {isNe ? `${toDevanagariDigits(o.lengthM)} मि. × ${toDevanagariDigits(o.widthM)} मि.` : `${o.lengthM}m × ${o.widthM}m`}{" "}
                        <span className="font-normal text-[#617263]">
                          ({isNe ? `${toDevanagariDigits(o.areaSqm)} व.मि.` : `${o.areaSqm} m²`})
                        </span>
                      </div>
                      <div className="mt-0.5 text-xs text-[#617166]">
                        {translateRoofShape(o.roofShape, lang)} ·{" "}
                        {translatePipeMaterial(o.pipeMaterialType, lang)} · ≤ {isNe ? `${toDevanagariDigits(o.columnSpacingM)} मि.` : `${o.columnSpacingM}m`}
                        {o.includeDrip ? tr(" · Drip", " · थोपा सिँचाइ") : ""}
                      </div>
                    </td>

                    <td data-label={tr("Status", "अवस्था")} className="whitespace-nowrap">
                      <span
                        className={`inline-flex rounded-full border px-3 py-1 text-xs font-bold ${
                          STATUS_STYLE[o.status] ?? STATUS_STYLE.Draft
                        }`}
                      >
                        {translateOrderStatus(o.status, lang)}
                      </span>
                    </td>

                    <td data-label={tr("Estimate (NPR)", "अनुमान (रू.)")} className="text-right whitespace-nowrap">
                      <div className="font-semibold text-[#153d2b] tabular-nums">
                        {formatNPRLocalized(o.grandTotalNPR, lang, { decimals: 0 })}
                      </div>
                      <div className="mt-0.5 text-xs text-[#617166] tabular-nums">
                        {formatNPRLocalized(o.costPerSqmNPR, lang, { decimals: 0 })}/{tr("m²", "व.मि.")} ·{" "}
                        {o.vatEnabled ? tr("VAT incl.", "भ्याट सहित") : tr("Excl. VAT", "भ्याट बाहेक")}
                      </div>
                    </td>

                    <td data-label={tr("Actions", "कार्य")} className="text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <Link
                          href={`/orders/${o.id}`}
                          className="ae-button orders-open"
                        >
                          {tr("Open", "खोल्नुहोस्")}
                          <ArrowRight className="h-3 w-3" />
                        </Link>
                        <Link
                          href={`/orders/${o.id}/edit`}
                          className="workspace-icon"
                          title={tr("Edit specifications", "विवरण सम्पादन")}
                        >
                          <Edit3 className="h-4 w-4" />
                        </Link>
                        <button
                          type="button"
                          disabled={deletingId === o.id}
                          onClick={() => handleDelete(o)}
                          className="rounded-full p-2 text-[#617166] transition hover:bg-[#fdf2f0] hover:text-[#991b1b] disabled:opacity-40"
                          title={tr("Delete quotation", "कोटेशन हटाउनुहोस्")}
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
      {!databaseAvailable && (
        <p className="workspace-note" role="status">
          <HardDrive size={16} aria-hidden />
          {tr(
            "Sample quotations and new BOQs are saved in this browser. Open a quotation to edit, export or print it.",
            "नमुना र नयाँ कोटेशनहरू यही ब्राउजरमा सुरक्षित छन्। सम्पादन, डाउनलोड वा प्रिन्ट गर्न कोटेशन खोल्नुहोस्।"
          )}
        </p>
      )}
    </main>
  );
}
