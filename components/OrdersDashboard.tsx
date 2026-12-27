"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  Droplets,
  Edit3,
  Eye,
  FileSpreadsheet,
  Image as ImageIcon,
  Layers,
  MapPin,
  PlusCircle,
  Search,
  Sprout,
  Trash2,
  TrendingUp,
} from "lucide-react";
import { formatNPR, sqmToRopaniAanaString } from "@/lib/nepal-format";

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

const STATUS_BADGE: Record<string, string> = {
  Draft: "bg-slate-100 text-slate-700 ring-slate-300",
  Quoted: "bg-amber-50 text-amber-800 ring-amber-300",
  Approved: "bg-emerald-50 text-emerald-800 ring-emerald-300",
};

export function OrdersDashboard({ initialOrders, databaseAvailable }: OrdersDashboardProps) {
  const [orders, setOrders] = useState<DashboardOrderRow[]>(initialOrders);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"All" | "Draft" | "Quoted" | "Approved">(
    "All"
  );
  const [deletingId, setDeletingId] = useState<string | null>(null);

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
    const approvedValue = orders
      .filter((o) => o.status === "Approved")
      .reduce((s, o) => s + o.grandTotalNPR, 0);
    const totalArea = orders.reduce((s, o) => s + o.areaSqm, 0);
    const avgPerSqm =
      totalArea > 0 ? totalValue / totalArea : 0;

    return { totalCount, totalValue, approvedValue, totalArea, avgPerSqm };
  }, [orders]);

  const handleDelete = async (order: DashboardOrderRow) => {
    if (
      !confirm(
        `Delete quotation ${order.quoteNumber} for "${order.clientName}"? This cannot be undone.`
      )
    ) {
      return;
    }
    setDeletingId(order.id);
    try {
      const res = await fetch(`/api/orders/${order.id}`, { method: "DELETE" });
      if (res.ok) {
        setOrders((prev) => prev.filter((item) => item.id !== order.id));
      }
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="space-y-6">
      {!databaseAvailable && (
        <section
          role="status"
          className="rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-950"
        >
          <p className="font-semibold">Prototype preview — database connection pending</p>
          <p className="mt-1 text-amber-900">
            The dashboard is available to review, but customer records, material rates and quotation saving are not connected yet. No sample customer data or unverified company details are being displayed.
          </p>
        </section>
      )}
      {/* Hero Banner */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-emerald-950 via-emerald-900 to-teal-900 p-6 text-white shadow-lg sm:p-8">
        <div className="relative z-10 flex flex-col justify-between gap-6 md:flex-row md:items-center">
          <div className="max-w-2xl space-y-2">
            <div className="inline-flex items-center gap-2 rounded-full bg-emerald-500/20 px-3 py-1 text-xs font-semibold text-emerald-200 ring-1 ring-emerald-400/30">
              <Sprout className="h-3.5 w-3.5" />
              Nepal Protected Cultivation BOQ &amp; Estimation Platform
            </div>
            <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">
              Greenhouse Orders, Structural BOQs &amp; AI Proposals
            </h1>
            <p className="text-sm text-emerald-100/85">
              Auto-calculate MS/GI steel framing (≤ 3m pillar rule), V-shape vs. Curve roofs, UV polymer &amp; mesh (जाली), drip irrigation, 13% VAT bills, and photorealistic architectural visuals.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <Link
              href="/master-data"
              className="inline-flex items-center gap-2 rounded-xl bg-white/10 px-4 py-2.5 text-sm font-semibold text-white ring-1 ring-white/25 transition hover:bg-white/20"
            >
              Material Rates
            </Link>
            <Link
              href="/orders/new"
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-400 px-5 py-2.5 text-sm font-bold text-emerald-950 shadow-md transition hover:bg-emerald-300"
            >
              <PlusCircle className="h-4 w-4" />
              New Greenhouse Order
            </Link>
          </div>
        </div>
      </div>

      {/* Quick Stats */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-slate-500">
            <span>Total Quotations</span>
            <FileSpreadsheet className="h-4 w-4 text-emerald-600" />
          </div>
          <p className="mt-2 text-2xl font-extrabold text-slate-900 tabular-nums">
            {stats.totalCount}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Pipeline: {formatNPR(stats.totalValue, { decimals: 0 })}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-slate-500">
            <span>Approved Contracts</span>
            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
          </div>
          <p className="mt-2 text-2xl font-extrabold text-emerald-800 tabular-nums">
            {formatNPR(stats.approvedValue, { decimals: 0 })}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {orders.filter((o) => o.status === "Approved").length} approved order(s)
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-slate-500">
            <span>Total Covered Area</span>
            <Layers className="h-4 w-4 text-emerald-600" />
          </div>
          <p className="mt-2 text-2xl font-extrabold text-slate-900 tabular-nums">
            {stats.totalArea.toLocaleString()} sq.m
          </p>
          <p className="mt-1 text-xs text-slate-500">
            ≈ {sqmToRopaniAanaString(stats.totalArea)}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-slate-500">
            <span>Avg Turnkey Rate</span>
            <TrendingUp className="h-4 w-4 text-emerald-600" />
          </div>
          <p className="mt-2 text-2xl font-extrabold text-slate-900 tabular-nums">
            {formatNPR(stats.avgPerSqm, { decimals: 0 })}/m²
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Weighted avg incl. VAT &amp; drip
          </p>
        </div>
      </div>

      {/* Search & Filter Bar */}
      <div className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
        <div className="flex flex-col justify-between gap-3 border-b border-slate-200 bg-slate-50/70 p-4 sm:flex-row sm:items-center">
          <div className="relative flex-1 max-w-md">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by Client Name, 9-digit PAN No., Quote #, or District..."
              className="w-full rounded-xl border border-slate-300 bg-white py-2 pl-10 pr-4 text-sm focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
            />
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {(["All", "Draft", "Quoted", "Approved"] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  statusFilter === st
                    ? "bg-emerald-800 text-white"
                    : "bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-100"
                }`}
              >
                {st}
              </button>
            ))}
          </div>
        </div>

        {/* Orders Table */}
        {filteredOrders.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
            <Sprout className="h-10 w-10 text-emerald-300 mb-3" />
            <h3 className="text-base font-bold text-slate-900">
              No greenhouse orders match your filter
            </h3>
            <p className="mt-1 text-sm text-slate-500">
              Start a new quotation to auto-generate structural BOQs, blueprints, and AI visuals.
            </p>
            <Link
              href="/orders/new"
              className="mt-4 inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-800"
            >
              <PlusCircle className="h-4 w-4" />
              Create New Order
            </Link>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-600">
                <tr>
                  <th className="px-4 py-3">Quote # &amp; Date</th>
                  <th className="px-4 py-3">Client &amp; PAN No.</th>
                  <th className="px-4 py-3">Site &amp; Field</th>
                  <th className="px-4 py-3">Structure Specs</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Grand Total (NPR)</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredOrders.map((o) => (
                  <tr key={o.id} className="hover:bg-slate-50/80 transition">
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <Link
                        href={`/orders/${o.id}`}
                        className="font-mono text-xs font-bold text-emerald-800 hover:underline"
                      >
                        {o.quoteNumber}
                      </Link>
                      <div className="mt-0.5 text-xs text-slate-500">
                        {new Date(o.orderDate).toLocaleDateString("en-NP", {
                          year: "numeric",
                          month: "short",
                          day: "numeric",
                        })}
                      </div>
                    </td>

                    <td className="px-4 py-3.5">
                      <Link
                        href={`/orders/${o.id}`}
                        className="font-semibold text-slate-900 hover:text-emerald-700"
                      >
                        {o.clientName}
                      </Link>
                      <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                        <span>{o.clientPhone}</span>
                        {o.clientPanNo && (
                          <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[11px] text-slate-700">
                            PAN: {o.clientPanNo}
                          </span>
                        )}
                      </div>
                    </td>

                    <td className="px-4 py-3.5">
                      <div className="flex items-center gap-1 text-xs font-medium text-slate-800">
                        <MapPin className="h-3.5 w-3.5 text-slate-400" />
                        {o.clientDistrict}
                      </div>
                      <div className="mt-0.5 text-xs text-slate-500">{o.fieldType}</div>
                    </td>

                    <td className="px-4 py-3.5">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="rounded-md bg-emerald-50 px-2 py-0.5 text-xs font-bold text-emerald-900 ring-1 ring-emerald-200">
                          {o.lengthM}m × {o.widthM}m ({o.areaSqm} m²)
                        </span>
                        <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-700">
                          {o.roofShape === "V" ? "V-Shape" : "Curve"}
                        </span>
                        <span className="rounded-md bg-sky-50 px-2 py-0.5 text-xs font-semibold text-sky-800">
                          {o.pipeMaterialType}
                        </span>
                        {o.includeDrip && (
                          <span
                            title="Drip Irrigation Included"
                            className="inline-flex items-center gap-0.5 rounded-md bg-cyan-50 px-1.5 py-0.5 text-[11px] font-semibold text-cyan-800"
                          >
                            <Droplets className="h-3 w-3" />
                            Drip
                          </span>
                        )}
                      </div>
                      <div className="mt-1 flex items-center gap-2 text-[11px] text-slate-500">
                        <span>Spacing: ≤ {o.columnSpacingM}m</span>
                        {o.visualCount > 0 && (
                          <span className="inline-flex items-center gap-1 text-emerald-700 font-medium">
                            <ImageIcon className="h-3 w-3" />
                            {o.visualCount} visual{o.visualCount > 1 ? "s" : ""}
                          </span>
                        )}
                      </div>
                    </td>

                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ${
                          STATUS_BADGE[o.status] ?? STATUS_BADGE.Draft
                        }`}
                      >
                        {o.status}
                      </span>
                    </td>

                    <td className="px-4 py-3.5 text-right whitespace-nowrap">
                      <div className="font-bold text-slate-900 tabular-nums">
                        {formatNPR(o.grandTotalNPR, { decimals: 0 })}
                      </div>
                      <div className="text-[11px] text-slate-500 tabular-nums">
                        {formatNPR(o.costPerSqmNPR, { decimals: 0 })}/m² •{" "}
                        {o.vatEnabled ? "incl. 13% VAT" : "Excl. VAT"}
                      </div>
                    </td>

                    <td className="px-4 py-3.5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        <Link
                          href={`/orders/${o.id}`}
                          className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-2.5 py-1.5 text-xs font-semibold text-emerald-800 ring-1 ring-emerald-200 hover:bg-emerald-100"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          Bill &amp; AI
                        </Link>
                        <Link
                          href={`/orders/${o.id}/edit`}
                          className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                          title="Edit Order Specs"
                        >
                          <Edit3 className="h-4 w-4" />
                        </Link>
                        <button
                          type="button"
                          disabled={deletingId === o.id}
                          onClick={() => handleDelete(o)}
                          className="rounded-lg p-1.5 text-slate-500 hover:bg-red-50 hover:text-red-600 disabled:opacity-40"
                          title="Delete Order"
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
      </div>
    </div>
  );
}
