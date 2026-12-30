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
    <main className="workspace-page orders-page">
      <div className="workspace-toolbar">
        <h1>Greenhouse Quotations</h1>
        <div className="workspace-actions">
          <Link href="/agent-estimation" className="ae-button">
            <Calculator size={16} aria-hidden /> Agent Estimation
          </Link>
          <Link href="/master-data" className="ae-button">
            <Database size={16} aria-hidden /> Material Rates
          </Link>
          <Link href="/orders/new" className="ae-button ae-primary">
            <Plus size={17} aria-hidden /> New Quotation
          </Link>
        </div>
      </div>

      <dl className="orders-metrics">
        <div className="ae-section">
          <dt><ClipboardList size={17} aria-hidden /> Total Quotations</dt>
          <dd>{stats.totalCount}</dd>
          <dd>Pipeline {formatNPR(stats.totalValue, { decimals: 0 })}</dd>
        </div>
        <div className="ae-section">
          <dt><BadgeCheck size={17} aria-hidden /> Approved Value</dt>
          <dd>{formatNPR(stats.approvedValue, { decimals: 0 })}</dd>
          <dd>{stats.approvedCount} approved order{stats.approvedCount === 1 ? "" : "s"}</dd>
        </div>
        <div className="ae-section">
          <dt><Scan size={17} aria-hidden /> Covered Area</dt>
          <dd>{stats.totalArea.toLocaleString()} m²</dd>
          <dd>{sqmToRopaniAanaString(stats.totalArea)}</dd>
        </div>
        <div className="ae-section">
          <dt><TrendingUp size={17} aria-hidden /> Average Rate</dt>
          <dd>{formatNPR(stats.avgPerSqm, { decimals: 0 })}<small>/m²</small></dd>
          <dd>Weighted turnkey average</dd>
        </div>
      </dl>

      <section className="workspace-panel" aria-label="Quotations">
        <div className="workspace-filters">
          <label className="orders-search">
            <Search size={17} aria-hidden />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search client, PAN, quotation or district"
              aria-label="Search quotations"
              className="ae-field"
            />
          </label>

          <div className="ae-modes" role="group" aria-label="Quotation status">
            {(["All", "Draft", "Quoted", "Approved"] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                aria-pressed={statusFilter === st}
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
              className="ae-button ae-primary mt-6"
            >
              <Plus className="h-4 w-4" />
              New Quotation
            </Link>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="workspace-table">
              <thead>
                <tr>
                  <th scope="col">Quotation</th>
                  <th scope="col">Client</th>
                  <th scope="col">Location</th>
                  <th scope="col">Specification</th>
                  <th scope="col">Status</th>
                  <th scope="col" className="text-right">Estimate (NPR)</th>
                  <th scope="col" className="text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredOrders.map((o) => (
                  <tr key={o.id}>
                    <td data-label="Quotation" className="whitespace-nowrap">
                      <Link
                        href={`/orders/${o.id}`}
                        className="font-mono text-xs font-bold text-[#153d2b] hover:text-[#287a50] hover:underline"
                      >
                        {o.quoteNumber}
                      </Link>
                      <div className="mt-1 text-xs text-[#617166]">
                        {new Date(o.orderDate).toLocaleDateString("en-NP", {
                          year: "numeric",
                          month: "short",
                          day: "numeric",
                        })}
                      </div>
                    </td>

                    <td data-label="Client">
                      <Link
                        href={`/orders/${o.id}`}
                        className="font-semibold text-[#153d2b] hover:text-[#287a50]"
                      >
                        {o.clientName}
                      </Link>
                      <div className="mt-1 text-xs text-[#617166]">
                        {o.clientPhone}
                        {o.clientPanNo ? ` · PAN ${o.clientPanNo}` : ""}
                      </div>
                    </td>

                    <td data-label="Location">
                      <div className="font-medium text-[#20352a]">
                        {o.clientDistrict}
                      </div>
                      <div className="mt-0.5 text-xs text-[#617166]">
                        {o.fieldType}
                      </div>
                    </td>

                    <td data-label="Specification">
                      <div className="font-semibold text-[#153d2b] tabular-nums">
                        {o.lengthM}m × {o.widthM}m{" "}
                        <span className="font-normal text-[#617263]">
                          ({o.areaSqm} m²)
                        </span>
                      </div>
                      <div className="mt-0.5 text-xs text-[#617166]">
                        {o.roofShape === "V" ? "V-Shape" : "Curved Arch"} ·{" "}
                        {o.pipeMaterialType} · ≤ {o.columnSpacingM}m
                        {o.includeDrip ? " · Drip" : ""}
                      </div>
                    </td>

                    <td data-label="Status" className="whitespace-nowrap">
                      <span
                        className={`inline-flex rounded-full border px-3 py-1 text-xs font-bold ${
                          STATUS_STYLE[o.status] ?? STATUS_STYLE.Draft
                        }`}
                      >
                        {o.status}
                      </span>
                    </td>

                    <td data-label="Estimate (NPR)" className="text-right whitespace-nowrap">
                      <div className="font-semibold text-[#153d2b] tabular-nums">
                        {formatNPR(o.grandTotalNPR, { decimals: 0 })}
                      </div>
                      <div className="mt-0.5 text-xs text-[#617166] tabular-nums">
                        {formatNPR(o.costPerSqmNPR, { decimals: 0 })}/m² ·{" "}
                        {o.vatEnabled ? "VAT incl." : "Excl. VAT"}
                      </div>
                    </td>

                    <td data-label="Actions" className="text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <Link
                          href={`/orders/${o.id}`}
                          className="ae-button orders-open"
                        >
                          Open
                          <ArrowRight className="h-3 w-3" />
                        </Link>
                        <Link
                          href={`/orders/${o.id}/edit`}
                          className="workspace-icon"
                          title="Edit specifications"
                        >
                          <Edit3 className="h-4 w-4" />
                        </Link>
                        <button
                          type="button"
                          disabled={deletingId === o.id}
                          onClick={() => handleDelete(o)}
                          className="rounded-full p-2 text-[#617166] transition hover:bg-[#fdf2f0] hover:text-[#991b1b] disabled:opacity-40"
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
      </section>
      {!databaseAvailable && (
        <p className="workspace-note" role="status">
          <HardDrive size={16} aria-hidden />
          Sample quotations and new BOQs are saved in this browser. Open a quotation to edit, export or print it.
        </p>
      )}
    </main>
  );
}
