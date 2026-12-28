"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Edit3,
  Plus,
  Search,
  Sprout,
  Trash2,
} from "lucide-react";
import {
  deleteLocalOrder,
  loadLocalCatalog,
  loadLocalOrders,
} from "@/lib/local-store";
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

const STATUS_STYLE: Record<string, string> = {
  Draft: "bg-[#f0efe7] text-[#506557] border-[#dce4d8]",
  Quoted: "bg-[#fbf3df] text-[#7a5415] border-[#e8d5a8]",
  Approved: "bg-[#e4eddd] text-[#153d2b] border-[#c0d5bc]",
};

export function OrdersDashboard({
  initialOrders,
  databaseAvailable,
}: OrdersDashboardProps) {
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
        `Delete quotation ${order.quoteNumber} for "${order.clientName}"? This cannot be undone.`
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
    <div className="space-y-8">
      {!databaseAvailable && (
        <section
          role="status"
          className="rounded-2xl border border-[#cfe0cd] bg-[#eff5ec] px-5 py-3.5 text-sm text-[#244b32]"
        >
          <strong>Live Browser Workspace:</strong> Sample Nepal quotations and any new BOQs you create are saved in this browser and ready to edit, export to CSV, or print as official paper bills.
        </section>
      )}

      {/* Editorial Page Header */}
      <div className="flex flex-col justify-between gap-6 border-b border-[#dce4d8] pb-7 md:flex-row md:items-end">
        <div className="max-w-2xl">
          <p className="text-xs font-extrabold uppercase tracking-[0.2em] text-[#6c8b6c]">
            Estimation Workspace
          </p>
          <h1 className="mt-2.5 text-3xl font-extrabold tracking-tight text-[#153d2b] sm:text-4xl">
            Greenhouse Quotations
          </h1>
          <p className="mt-3 text-sm leading-7 text-[#617263] sm:text-base">
            Prepare structural BOQs, GI/MS pipe schedules, drip irrigation plans, and printable NPR quotations.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <Link
            href="/agent-estimation"
            className="inline-flex items-center justify-center rounded-full border border-[#b9cbb9] bg-[#eaf1e6] px-5 py-3 text-sm font-bold text-[#153d2b] transition hover:bg-[#dce9d5]"
          >
            Agent Estimation
          </Link>
          <Link
            href="/master-data"
            className="inline-flex items-center justify-center rounded-full border border-[#b9cbb9] bg-white/75 px-5 py-3 text-sm font-bold text-[#244b32] transition hover:bg-white"
          >
            Material Rates
          </Link>
          <Link
            href="/orders/new"
            className="inline-flex items-center justify-center gap-2 rounded-full bg-[#153d2b] px-6 py-3 text-sm font-bold text-white shadow-md shadow-[#153d2b]/10 transition hover:-translate-y-0.5 hover:bg-[#287a50]"
          >
            <Plus className="h-4 w-4" />
            New Quotation
          </Link>
        </div>
      </div>

      {/* Serene Metric Strip */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-[1.5rem] border border-[#e0e7dc] bg-[#f1f5ed] p-6">
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#6c8b6c]">
            Total Quotations
          </p>
          <p className="mt-3 text-3xl font-extrabold tracking-tight text-[#153d2b] tabular-nums">
            {stats.totalCount}
          </p>
          <p className="mt-2 text-xs text-[#617263] tabular-nums">
            Pipeline {formatNPR(stats.totalValue, { decimals: 0 })}
          </p>
        </div>

        <div className="rounded-[1.5rem] border border-[#e0e7dc] bg-[#f1f5ed] p-6">
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#6c8b6c]">
            Approved Value
          </p>
          <p className="mt-3 text-3xl font-extrabold tracking-tight text-[#287a50] tabular-nums">
            {formatNPR(stats.approvedValue, { decimals: 0 })}
          </p>
          <p className="mt-2 text-xs text-[#617263]">
            {stats.approvedCount} approved order{stats.approvedCount === 1 ? "" : "s"}
          </p>
        </div>

        <div className="rounded-[1.5rem] border border-[#e0e7dc] bg-[#f1f5ed] p-6">
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#6c8b6c]">
            Covered Area
          </p>
          <p className="mt-3 text-3xl font-extrabold tracking-tight text-[#153d2b] tabular-nums">
            {stats.totalArea.toLocaleString()} m²
          </p>
          <p className="mt-2 text-xs text-[#617263]">
            {sqmToRopaniAanaString(stats.totalArea)}
          </p>
        </div>

        <div className="rounded-[1.5rem] border border-[#e0e7dc] bg-[#f1f5ed] p-6">
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#6c8b6c]">
            Average Rate
          </p>
          <p className="mt-3 text-3xl font-extrabold tracking-tight text-[#153d2b] tabular-nums">
            {formatNPR(stats.avgPerSqm, { decimals: 0 })}
            <span className="text-base font-semibold text-[#617263]">/m²</span>
          </p>
          <p className="mt-2 text-xs text-[#617263]">Weighted turnkey average</p>
        </div>
      </div>

      {/* Orders Ledger */}
      <div className="overflow-hidden rounded-[1.75rem] border border-[#e0e7dc] bg-white/85 shadow-sm shadow-[#153d2b]/[0.03]">
        <div className="flex flex-col justify-between gap-4 border-b border-[#e5ebe0] px-6 py-5 sm:flex-row sm:items-center">
          <div className="relative flex-1 max-w-md">
            <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#718073]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search client, PAN no., quote #, or district..."
              className="w-full rounded-full border border-[#d6dfd2] bg-[#f6f4ec] py-2.5 pl-11 pr-4 text-sm text-[#153d2b] placeholder:text-[#829084] transition focus:border-[#398052] focus:bg-white focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {(["All", "Draft", "Quoted", "Approved"] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`rounded-full px-4 py-1.5 text-xs font-bold transition ${
                  statusFilter === st
                    ? "bg-[#153d2b] text-white"
                    : "bg-[#f6f4ec] text-[#506557] hover:bg-[#e4eddd] hover:text-[#153d2b]"
                }`}
              >
                {st}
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
              No quotations found
            </h3>
            <p className="mt-2 max-w-sm text-sm leading-6 text-[#68766a]">
              {orders.length === 0
                ? "Create your first greenhouse quotation to calculate pipes, cladding, drip lines, and printable NPR bills."
                : "Try clearing your search or choosing another status filter."}
            </p>
            <Link
              href="/orders/new"
              className="mt-6 inline-flex items-center gap-2 rounded-full bg-[#153d2b] px-6 py-3 text-sm font-bold text-white transition hover:bg-[#287a50]"
            >
              <Plus className="h-4 w-4" />
              New Quotation
            </Link>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-[15px]">
              <thead className="border-b border-[#e5ebe0] bg-[#f8f7f1] text-xs font-bold uppercase tracking-[0.12em] text-[#5c7061]">
                <tr>
                  <th className="px-6 py-4">Quotation</th>
                  <th className="px-6 py-4">Client</th>
                  <th className="px-6 py-4">Location</th>
                  <th className="px-6 py-4">Specification</th>
                  <th className="px-6 py-4">Status</th>
                  <th className="px-6 py-4 text-right">Estimate (NPR)</th>
                  <th className="px-6 py-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#edf1e9]">
                {filteredOrders.map((o) => (
                  <tr
                    key={o.id}
                    className="transition hover:bg-[#f6f4ec]/65"
                  >
                    <td className="px-6 py-4 whitespace-nowrap">
                      <Link
                        href={`/orders/${o.id}`}
                        className="font-mono text-xs font-bold text-[#153d2b] hover:text-[#287a50] hover:underline"
                      >
                        {o.quoteNumber}
                      </Link>
                      <div className="mt-1 text-xs text-[#718073]">
                        {new Date(o.orderDate).toLocaleDateString("en-NP", {
                          year: "numeric",
                          month: "short",
                          day: "numeric",
                        })}
                      </div>
                    </td>

                    <td className="px-6 py-4">
                      <Link
                        href={`/orders/${o.id}`}
                        className="font-bold text-[#153d2b] hover:text-[#287a50]"
                      >
                        {o.clientName}
                      </Link>
                      <div className="mt-1 text-xs text-[#718073]">
                        {o.clientPhone}
                        {o.clientPanNo ? ` · PAN ${o.clientPanNo}` : ""}
                      </div>
                    </td>

                    <td className="px-6 py-4">
                      <div className="font-medium text-[#20352a]">
                        {o.clientDistrict}
                      </div>
                      <div className="mt-0.5 text-xs text-[#718073]">
                        {o.fieldType}
                      </div>
                    </td>

                    <td className="px-6 py-4">
                      <div className="font-semibold text-[#153d2b] tabular-nums">
                        {o.lengthM}m × {o.widthM}m{" "}
                        <span className="font-normal text-[#617263]">
                          ({o.areaSqm} m²)
                        </span>
                      </div>
                      <div className="mt-0.5 text-xs text-[#718073]">
                        {o.roofShape === "V" ? "V-Shape" : "Curved Arch"} ·{" "}
                        {o.pipeMaterialType} · ≤ {o.columnSpacingM}m
                        {o.includeDrip ? " · Drip" : ""}
                      </div>
                    </td>

                    <td className="px-6 py-4 whitespace-nowrap">
                      <span
                        className={`inline-flex rounded-full border px-3 py-1 text-xs font-bold ${
                          STATUS_STYLE[o.status] ?? STATUS_STYLE.Draft
                        }`}
                      >
                        {o.status}
                      </span>
                    </td>

                    <td className="px-6 py-4 text-right whitespace-nowrap">
                      <div className="font-extrabold text-[#153d2b] tabular-nums">
                        {formatNPR(o.grandTotalNPR, { decimals: 0 })}
                      </div>
                      <div className="mt-0.5 text-xs text-[#718073] tabular-nums">
                        {formatNPR(o.costPerSqmNPR, { decimals: 0 })}/m² ·{" "}
                        {o.vatEnabled ? "VAT incl." : "Excl. VAT"}
                      </div>
                    </td>

                    <td className="px-6 py-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <Link
                          href={`/orders/${o.id}`}
                          className="inline-flex items-center gap-1.5 rounded-full bg-[#eaf1e6] px-3.5 py-1.5 text-xs font-bold text-[#153d2b] transition hover:bg-[#153d2b] hover:text-white"
                        >
                          Open
                          <ArrowRight className="h-3 w-3" />
                        </Link>
                        <Link
                          href={`/orders/${o.id}/edit`}
                          className="rounded-full p-2 text-[#68766a] transition hover:bg-[#eaf1e6] hover:text-[#153d2b]"
                          title="Edit specifications"
                        >
                          <Edit3 className="h-4 w-4" />
                        </Link>
                        <button
                          type="button"
                          disabled={deletingId === o.id}
                          onClick={() => handleDelete(o)}
                          className="rounded-full p-2 text-[#718073] transition hover:bg-[#fdf2f0] hover:text-[#991b1b] disabled:opacity-40"
                          title="Delete quotation"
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
