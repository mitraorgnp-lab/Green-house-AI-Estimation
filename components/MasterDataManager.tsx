"use client";

import React, { useState } from "react";
import {
  CheckCircle2,
  Droplets,
  Edit3,
  Grid3X3,
  Layers,
  Package,
  Plus,
  Save,
  Settings2,
  Trash2,
  Wrench,
  X,
} from "lucide-react";
import { formatNPR } from "@/lib/nepal-format";
import type {
  AccessoryMasterDTO,
  CompanySettingsDTO,
  DripMasterDTO,
  MasterCatalog,
  MeshMasterDTO,
  PipeMasterDTO,
  PolymerMasterDTO,
} from "@/lib/types";

type MasterTab =
  | "pipes"
  | "polymers"
  | "meshes"
  | "accessories"
  | "drips"
  | "settings";

interface MasterDataManagerProps {
  initialCatalog: MasterCatalog;
}

export function MasterDataManager({ initialCatalog }: MasterDataManagerProps) {
  const [catalog, setCatalog] = useState<MasterCatalog>(initialCatalog);
  const [activeTab, setActiveTab] = useState<MasterTab>("pipes");
  const [pipeFilter, setPipeFilter] = useState<"ALL" | "GI Pipe" | "MS Pipe">("ALL");
  const [toast, setToast] = useState<{ type: "success" | "error"; text: string } | null>(
    null
  );
  const [busy, setBusy] = useState(false);

  // Modal state for CRUD add/edit
  const [modalEntity, setModalEntity] = useState<Exclude<MasterTab, "settings"> | null>(
    null
  );
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formState, setFormState] = useState<Record<string, string | number | boolean>>({});

  // Settings local state
  const [settingsForm, setSettingsForm] = useState<CompanySettingsDTO>(
    initialCatalog.settings
  );

  const notify = (type: "success" | "error", text: string) => {
    setToast({ type, text });
    setTimeout(() => setToast(null), 3500);
  };

  const refreshCatalog = async () => {
    const res = await fetch("/api/master-data", { cache: "no-store" });
    if (res.ok) {
      const fresh: MasterCatalog = await res.json();
      setCatalog(fresh);
      setSettingsForm(fresh.settings);
    }
  };

  const openAddModal = (entity: Exclude<MasterTab, "settings">) => {
    setEditingId(null);
    setModalEntity(entity);
    if (entity === "pipes") {
      setFormState({
        materialType: pipeFilter === "MS Pipe" ? "MS Pipe" : "GI Pipe",
        name: "",
        outerDiameterMm: 48.3,
        thicknessMm: 2.0,
        standardLengthM: 6.0,
        weightPerMeterKg: 2.4,
        unit: "pcs",
        rateNPR: 2700,
        usageRole: "Arch / Truss",
      });
    } else if (entity === "polymers") {
      setFormState({
        name: "",
        thicknessMicron: 200,
        rollWidthM: 9.0,
        ratePerSqmNPR: 120,
        warrantyYears: 5,
        description: "",
      });
    } else if (entity === "meshes") {
      setFormState({
        name: "",
        meshCategory: "Insect Net",
        rollWidthM: 3.0,
        ratePerSqmNPR: 95,
        description: "",
      });
    } else if (entity === "accessories") {
      setFormState({
        code: "",
        name: "",
        unit: "pcs",
        rateNPR: 100,
        defaultFormulaRule: "CUSTOM_FIXED",
        formulaMultiplier: 1.0,
      });
    } else if (entity === "drips") {
      setFormState({
        code: "",
        name: "",
        unit: "meter",
        rateNPR: 30,
        category: "Lateral",
      });
    }
  };

  const openEditModal = (
    entity: Exclude<MasterTab, "settings">,
    item:
      | PipeMasterDTO
      | PolymerMasterDTO
      | MeshMasterDTO
      | AccessoryMasterDTO
      | DripMasterDTO
  ) => {
    setEditingId(item.id);
    setModalEntity(entity);
    const cleaned: Record<string, string | number | boolean> = {};
    Object.entries(item).forEach(([k, v]) => {
      if (v !== null && v !== undefined) {
        cleaned[k] = v as string | number | boolean;
      } else {
        cleaned[k] = "";
      }
    });
    setFormState(cleaned);
  };

  const handleSaveItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!modalEntity) return;
    setBusy(true);
    try {
      const url = editingId
        ? `/api/master-data/${modalEntity}/${editingId}`
        : `/api/master-data/${modalEntity}`;
      const method = editingId ? "PUT" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formState),
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || "Failed to save item");
      }

      await refreshCatalog();
      setModalEntity(null);
      notify(
        "success",
        editingId ? "Master item updated successfully." : "New master item added."
      );
    } catch (err) {
      notify("error", err instanceof Error ? err.message : "Error saving item");
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteItem = async (
    entity: Exclude<MasterTab, "settings">,
    id: string,
    name: string
  ) => {
    if (!confirm(`Delete "${name}" from Master Catalog?`)) return;
    setBusy(true);
    try {
      const res = await fetch(`/api/master-data/${entity}/${id}`, {
        method: "DELETE",
      });
      if (!res.ok) throw new Error("Failed to delete item");
      await refreshCatalog();
      notify("success", `Deleted "${name}".`);
    } catch (err) {
      notify("error", err instanceof Error ? err.message : "Delete failed");
    } finally {
      setBusy(false);
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await fetch("/api/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(settingsForm),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || "Failed to update settings");
      }
      await refreshCatalog();
      notify("success", "Company profile, logistics & VAT settings saved.");
    } catch (err) {
      notify("error", err instanceof Error ? err.message : "Save failed");
    } finally {
      setBusy(false);
    }
  };

  const tabs: Array<{
    id: MasterTab;
    label: string;
    count?: number;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    { id: "pipes", label: "Pipe Master (MS/GI)", count: catalog.pipes.length, icon: Wrench },
    { id: "polymers", label: "Polymer / UV Film", count: catalog.polymers.length, icon: Layers },
    { id: "meshes", label: "Mesh / जाली (Net)", count: catalog.meshes.length, icon: Grid3X3 },
    {
      id: "accessories",
      label: "Covering Accessories",
      count: catalog.accessories.length,
      icon: Package,
    },
    {
      id: "drips",
      label: "Drip Irrigation",
      count: catalog.drips.length,
      icon: Droplets,
    },
    { id: "settings", label: "Logistics, VAT & Company", icon: Settings2 },
  ];

  const filteredPipes =
    pipeFilter === "ALL"
      ? catalog.pipes
      : catalog.pipes.filter((p) => p.materialType === pipeFilter);

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Pipe &amp; Material Size Master Catalog
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Manage Nepal market material sizes, gauge weights, NPR unit rates, drip components, and default VAT/logistics rules.
          </p>
        </div>

        {activeTab !== "settings" && (
          <button
            type="button"
            onClick={() => openAddModal(activeTab)}
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-800"
          >
            <Plus className="h-4 w-4" />
            Add New Item
          </button>
        )}
      </div>

      {/* Toast Banner */}
      {toast && (
        <div
          className={`flex items-center gap-2 rounded-xl border px-4 py-3 text-sm font-medium ${
            toast.type === "success"
              ? "border-emerald-200 bg-emerald-50 text-emerald-800"
              : "border-red-200 bg-red-50 text-red-800"
          }`}
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{toast.text}</span>
        </div>
      )}

      {/* Category Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-sm font-semibold transition ${
                isActive
                  ? "bg-emerald-900 text-white shadow-sm"
                  : "bg-white text-slate-700 ring-1 ring-slate-200 hover:bg-slate-50"
              }`}
            >
              <Icon className="h-4 w-4" />
              <span>{tab.label}</span>
              {tab.count !== undefined && (
                <span
                  className={`rounded-full px-2 py-0.5 text-xs ${
                    isActive
                      ? "bg-emerald-700 text-emerald-100"
                      : "bg-slate-100 text-slate-600"
                  }`}
                >
                  {tab.count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* ================================================================= */}
      {/* TAB 1: PIPE MASTER */}
      {/* ================================================================= */}
      {activeTab === "pipes" && (
        <div className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-slate-50/70 px-5 py-3.5">
            <div className="flex items-center gap-2">
              {(["ALL", "GI Pipe", "MS Pipe"] as const).map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setPipeFilter(f)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                    pipeFilter === f
                      ? "bg-emerald-700 text-white"
                      : "bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-100"
                  }`}
                >
                  {f === "ALL" ? "All Pipes" : f}
                </button>
              ))}
            </div>
            <p className="text-xs text-slate-500">
              Standard pipe length defaults to 6.0m • Pricing supports per 6m piece (pcs), meter, or kg
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-600">
                <tr>
                  <th className="px-4 py-3">Material</th>
                  <th className="px-4 py-3">Pipe Specification</th>
                  <th className="px-4 py-3">Usage Role</th>
                  <th className="px-4 py-3 text-right">OD × Wall (mm)</th>
                  <th className="px-4 py-3 text-right">Std Len (m)</th>
                  <th className="px-4 py-3 text-right">Wt/m (kg)</th>
                  <th className="px-4 py-3 text-right">Rate (NPR)</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredPipes.map((pipe) => (
                  <tr key={pipe.id} className="hover:bg-slate-50/80">
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          pipe.materialType === "GI Pipe"
                            ? "bg-sky-50 text-sky-700 ring-1 ring-sky-200"
                            : "bg-slate-100 text-slate-700 ring-1 ring-slate-200"
                        }`}
                      >
                        {pipe.materialType}
                      </span>
                    </td>
                    <td className="px-4 py-3 font-medium text-slate-900">{pipe.name}</td>
                    <td className="px-4 py-3 text-slate-600">{pipe.usageRole}</td>
                    <td className="px-4 py-3 text-right tabular-nums text-slate-700">
                      {pipe.outerDiameterMm} × {pipe.thicknessMm}
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums text-slate-700">
                      {pipe.standardLengthM.toFixed(1)}
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums text-slate-700">
                      {pipe.weightPerMeterKg.toFixed(2)}
                    </td>
                    <td className="px-4 py-3 text-right font-semibold tabular-nums text-emerald-800">
                      {formatNPR(pipe.rateNPR, { decimals: 0 })} / {pipe.unit}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openEditModal("pipes", pipe)}
                          className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-emerald-700"
                          title="Edit"
                        >
                          <Edit3 className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteItem("pipes", pipe.id, pipe.name)}
                          className="rounded-lg p-1.5 text-slate-500 hover:bg-red-50 hover:text-red-600"
                          title="Delete"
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
        </div>
      )}

      {/* ================================================================= */}
      {/* TAB 2: POLYMER / UV FILM MASTER */}
      {/* ================================================================= */}
      {activeTab === "polymers" && (
        <div className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-600">
                <tr>
                  <th className="px-4 py-3">UV Polymer Film Type</th>
                  <th className="px-4 py-3 text-right">Thickness</th>
                  <th className="px-4 py-3 text-right">Roll Width</th>
                  <th className="px-4 py-3 text-right">Warranty</th>
                  <th className="px-4 py-3 text-right">Rate / sq.m (NPR)</th>
                  <th className="px-4 py-3">Description</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {catalog.polymers.map((poly) => (
                  <tr key={poly.id} className="hover:bg-slate-50/80">
                    <td className="px-4 py-3 font-medium text-slate-900">{poly.name}</td>
                    <td className="px-4 py-3 text-right tabular-nums text-slate-700">
                      {poly.thicknessMicron} µm
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums text-slate-700">
                      {poly.rollWidthM} m
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums text-slate-700">
                      {poly.warrantyYears} yrs
                    </td>
                    <td className="px-4 py-3 text-right font-semibold tabular-nums text-emerald-800">
                      {formatNPR(poly.ratePerSqmNPR, { decimals: 0 })} / sq.m
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-500 max-w-xs">
                      {poly.description || "—"}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openEditModal("polymers", poly)}
                          className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-emerald-700"
                        >
                          <Edit3 className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteItem("polymers", poly.id, poly.name)}
                          className="rounded-lg p-1.5 text-slate-500 hover:bg-red-50 hover:text-red-600"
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
        </div>
      )}

      {/* ================================================================= */}
      {/* TAB 3: MESH / जाली MASTER */}
      {/* ================================================================= */}
      {activeTab === "meshes" && (
        <div className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-600">
                <tr>
                  <th className="px-4 py-3">Mesh / जाली Type</th>
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3 text-right">Roll Width</th>
                  <th className="px-4 py-3 text-right">Rate / sq.m (NPR)</th>
                  <th className="px-4 py-3">Description</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {catalog.meshes.map((mesh) => (
                  <tr key={mesh.id} className="hover:bg-slate-50/80">
                    <td className="px-4 py-3 font-medium text-slate-900">{mesh.name}</td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          mesh.meshCategory === "Insect Net"
                            ? "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200"
                            : "bg-amber-50 text-amber-800 ring-1 ring-amber-200"
                        }`}
                      >
                        {mesh.meshCategory}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums text-slate-700">
                      {mesh.rollWidthM} m
                    </td>
                    <td className="px-4 py-3 text-right font-semibold tabular-nums text-emerald-800">
                      {formatNPR(mesh.ratePerSqmNPR, { decimals: 0 })} / sq.m
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-500 max-w-xs">
                      {mesh.description || "—"}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openEditModal("meshes", mesh)}
                          className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-emerald-700"
                        >
                          <Edit3 className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteItem("meshes", mesh.id, mesh.name)}
                          className="rounded-lg p-1.5 text-slate-500 hover:bg-red-50 hover:text-red-600"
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
        </div>
      )}

      {/* ================================================================= */}
      {/* TAB 4: COVERING ACCESSORIES MASTER */}
      {/* ================================================================= */}
      {activeTab === "accessories" && (
        <div className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-600">
                <tr>
                  <th className="px-4 py-3">Code</th>
                  <th className="px-4 py-3">Accessory Name</th>
                  <th className="px-4 py-3">Unit</th>
                  <th className="px-4 py-3">Auto-BOQ Formula Rule</th>
                  <th className="px-4 py-3 text-right">Multiplier</th>
                  <th className="px-4 py-3 text-right">Rate (NPR)</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {catalog.accessories.map((acc) => (
                  <tr key={acc.id} className="hover:bg-slate-50/80">
                    <td className="px-4 py-3 font-mono text-xs text-slate-600">
                      {acc.code}
                    </td>
                    <td className="px-4 py-3 font-medium text-slate-900">{acc.name}</td>
                    <td className="px-4 py-3 text-slate-600">{acc.unit}</td>
                    <td className="px-4 py-3 text-xs text-slate-600">
                      <span className="rounded bg-slate-100 px-2 py-0.5 font-mono">
                        {acc.defaultFormulaRule}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums text-slate-700">
                      {acc.formulaMultiplier}×
                    </td>
                    <td className="px-4 py-3 text-right font-semibold tabular-nums text-emerald-800">
                      {formatNPR(acc.rateNPR, { decimals: 0 })} / {acc.unit}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openEditModal("accessories", acc)}
                          className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-emerald-700"
                        >
                          <Edit3 className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteItem("accessories", acc.id, acc.name)}
                          className="rounded-lg p-1.5 text-slate-500 hover:bg-red-50 hover:text-red-600"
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
        </div>
      )}

      {/* ================================================================= */}
      {/* TAB 5: DRIP IRRIGATION MASTER */}
      {/* ================================================================= */}
      {activeTab === "drips" && (
        <div className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-600">
                <tr>
                  <th className="px-4 py-3">Code</th>
                  <th className="px-4 py-3">Drip Component Name</th>
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3">Unit</th>
                  <th className="px-4 py-3 text-right">Rate (NPR)</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {catalog.drips.map((d) => (
                  <tr key={d.id} className="hover:bg-slate-50/80">
                    <td className="px-4 py-3 font-mono text-xs text-slate-600">{d.code}</td>
                    <td className="px-4 py-3 font-medium text-slate-900">{d.name}</td>
                    <td className="px-4 py-3">
                      <span className="inline-flex rounded-full bg-sky-50 px-2.5 py-0.5 text-xs font-semibold text-sky-700 ring-1 ring-sky-200">
                        {d.category}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-slate-600">{d.unit}</td>
                    <td className="px-4 py-3 text-right font-semibold tabular-nums text-emerald-800">
                      {formatNPR(d.rateNPR, { decimals: 0 })} / {d.unit}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openEditModal("drips", d)}
                          className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-emerald-700"
                        >
                          <Edit3 className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteItem("drips", d.id, d.name)}
                          className="rounded-lg p-1.5 text-slate-500 hover:bg-red-50 hover:text-red-600"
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
        </div>
      )}

      {/* ================================================================= */}
      {/* TAB 6: LOGISTICS, OVERHEAD, VAT & COMPANY PROFILE SETTINGS */}
      {/* ================================================================= */}
      {activeTab === "settings" && (
        <form onSubmit={handleSaveSettings} className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {/* Company Header Info for Official Quotations */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
            <h2 className="text-base font-bold text-slate-900 border-b border-slate-100 pb-3">
              Company Letterhead &amp; PAN/VAT Profile (Printed on Bill/PDF)
            </h2>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Company Name
              </label>
              <input
                type="text"
                value={settingsForm.companyName}
                onChange={(e) =>
                  setSettingsForm({ ...settingsForm, companyName: e.target.value })
                }
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Tagline
              </label>
              <input
                type="text"
                value={settingsForm.companyTagline}
                onChange={(e) =>
                  setSettingsForm({ ...settingsForm, companyTagline: e.target.value })
                }
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-emerald-500 focus:outline-none"
              />
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Company PAN / VAT No. (9 digits)
                </label>
                <input
                  type="text"
                  maxLength={9}
                  value={settingsForm.companyPanVat}
                  onChange={(e) =>
                    setSettingsForm({ ...settingsForm, companyPanVat: e.target.value })
                  }
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2 font-mono text-sm focus:border-emerald-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Phone Number
                </label>
                <input
                  type="text"
                  value={settingsForm.companyPhone}
                  onChange={(e) =>
                    setSettingsForm({ ...settingsForm, companyPhone: e.target.value })
                  }
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-emerald-500 focus:outline-none"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Office Address
              </label>
              <input
                type="text"
                value={settingsForm.companyAddress}
                onChange={(e) =>
                  setSettingsForm({ ...settingsForm, companyAddress: e.target.value })
                }
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-emerald-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Email
              </label>
              <input
                type="email"
                value={settingsForm.companyEmail}
                onChange={(e) =>
                  setSettingsForm({ ...settingsForm, companyEmail: e.target.value })
                }
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-emerald-500 focus:outline-none"
              />
            </div>
          </div>

          {/* Logistics, Overhead, Wastage & VAT Defaults */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
            <h2 className="text-base font-bold text-slate-900 border-b border-slate-100 pb-3">
              Default Logistics, Labor, Wastage &amp; Nepal VAT Rules
            </h2>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Default Transportation Mode
                </label>
                <select
                  value={settingsForm.transportMode}
                  onChange={(e) =>
                    setSettingsForm({ ...settingsForm, transportMode: e.target.value })
                  }
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
                >
                  <option value="FLAT">Flat NPR</option>
                  <option value="PER_KM">Per km (NPR/km)</option>
                  <option value="PERCENT">% of Material Cost</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Default Transport Rate / Value
                </label>
                <input
                  type="number"
                  step="any"
                  value={settingsForm.transportRateNPR}
                  onChange={(e) =>
                    setSettingsForm({
                      ...settingsForm,
                      transportRateNPR: Number(e.target.value),
                    })
                  }
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm tabular-nums"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Default Insurance Mode
                </label>
                <select
                  value={settingsForm.insuranceMode}
                  onChange={(e) =>
                    setSettingsForm({ ...settingsForm, insuranceMode: e.target.value })
                  }
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
                >
                  <option value="PERCENT">% of Subtotal</option>
                  <option value="FLAT">Flat NPR</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Default Insurance Rate (% or NPR)
                </label>
                <input
                  type="number"
                  step="any"
                  value={settingsForm.insuranceRate}
                  onChange={(e) =>
                    setSettingsForm({
                      ...settingsForm,
                      insuranceRate: Number(e.target.value),
                    })
                  }
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm tabular-nums"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Default Labor / Installation Mode
                </label>
                <select
                  value={settingsForm.laborMode}
                  onChange={(e) =>
                    setSettingsForm({ ...settingsForm, laborMode: e.target.value })
                  }
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
                >
                  <option value="PER_SQM">Per sq.m (NPR/sq.m)</option>
                  <option value="FLAT">Flat Lump Sum (NPR)</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Default Labor Rate (NPR)
                </label>
                <input
                  type="number"
                  step="any"
                  value={settingsForm.laborRateNPR}
                  onChange={(e) =>
                    setSettingsForm({
                      ...settingsForm,
                      laborRateNPR: Number(e.target.value),
                    })
                  }
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm tabular-nums"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Default VAT Rate (%)
                </label>
                <input
                  type="number"
                  step="0.5"
                  value={settingsForm.vatRatePercent}
                  onChange={(e) =>
                    setSettingsForm({
                      ...settingsForm,
                      vatRatePercent: Number(e.target.value),
                    })
                  }
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Quotation Validity (Days)
                </label>
                <input
                  type="number"
                  value={settingsForm.defaultQuotationValidityDays}
                  onChange={(e) =>
                    setSettingsForm({
                      ...settingsForm,
                      defaultQuotationValidityDays: Number(e.target.value),
                    })
                  }
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm tabular-nums"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Steel Pipe Wastage Allowance (%)
                </label>
                <input
                  type="number"
                  step="0.5"
                  value={settingsForm.pipeWastagePercent}
                  onChange={(e) =>
                    setSettingsForm({
                      ...settingsForm,
                      pipeWastagePercent: Number(e.target.value),
                    })
                  }
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  UV Polymer Overlap / Wastage (%)
                </label>
                <input
                  type="number"
                  step="0.5"
                  value={settingsForm.filmWastagePercent}
                  onChange={(e) =>
                    setSettingsForm({
                      ...settingsForm,
                      filmWastagePercent: Number(e.target.value),
                    })
                  }
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm tabular-nums"
                />
              </div>
            </div>

            <label className="flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 cursor-pointer">
              <input
                type="checkbox"
                checked={settingsForm.vatEnabledByDefault}
                onChange={(e) =>
                  setSettingsForm({
                    ...settingsForm,
                    vatEnabledByDefault: e.target.checked,
                  })
                }
                className="h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
              />
              <span className="text-sm font-medium text-slate-800">
                Enable 13% Nepal VAT by default on new Greenhouse Orders
              </span>
            </label>

            <div className="pt-2 flex justify-end">
              <button
                type="submit"
                disabled={busy}
                className="inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-emerald-800 disabled:opacity-60"
              >
                <Save className="h-4 w-4" />
                {busy ? "Saving..." : "Save Company & Tax Defaults"}
              </button>
            </div>
          </div>
        </form>
      )}

      {/* ================================================================= */}
      {/* ADD / EDIT MODAL */}
      {/* ================================================================= */}
      {modalEntity && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-xs">
          <div className="w-full max-w-lg rounded-2xl bg-white shadow-2xl border border-slate-200 overflow-hidden">
            <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-5 py-4">
              <h3 className="text-base font-bold text-slate-900">
                {editingId ? "Edit" : "Add"} Master Record
              </h3>
              <button
                type="button"
                onClick={() => setModalEntity(null)}
                className="rounded-lg p-1 text-slate-500 hover:bg-slate-200"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSaveItem} className="p-5 space-y-4">
              {modalEntity === "pipes" && (
                <>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Material Type
                      </label>
                      <select
                        value={String(formState.materialType || "GI Pipe")}
                        onChange={(e) =>
                          setFormState({ ...formState, materialType: e.target.value })
                        }
                        className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
                      >
                        <option value="GI Pipe">GI Pipe</option>
                        <option value="MS Pipe">MS Pipe</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Usage Role
                      </label>
                      <select
                        value={String(formState.usageRole || "Main Column")}
                        onChange={(e) =>
                          setFormState({ ...formState, usageRole: e.target.value })
                        }
                        className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
                      >
                        <option value="Main Column">Main Column</option>
                        <option value="Arch / Truss">Arch / Truss</option>
                        <option value="Purlin">Purlin</option>
                        <option value="Bracing">Bracing</option>
                        <option value="Door Frame">Door Frame</option>
                      </select>
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Pipe Display Name
                    </label>
                    <input
                      type="text"
                      required
                      placeholder='e.g. GI Pipe 2" (60mm OD)'
                      value={String(formState.name || "")}
                      onChange={(e) =>
                        setFormState({ ...formState, name: e.target.value })
                      }
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        OD (mm)
                      </label>
                      <input
                        type="number"
                        step="0.1"
                        required
                        value={Number(formState.outerDiameterMm ?? 60)}
                        onChange={(e) =>
                          setFormState({
                            ...formState,
                            outerDiameterMm: Number(e.target.value),
                          })
                        }
                        className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm tabular-nums"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Wall (mm)
                      </label>
                      <input
                        type="number"
                        step="0.1"
                        required
                        value={Number(formState.thicknessMm ?? 2.0)}
                        onChange={(e) =>
                          setFormState({
                            ...formState,
                            thicknessMm: Number(e.target.value),
                          })
                        }
                        className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm tabular-nums"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Std Len (m)
                      </label>
                      <input
                        type="number"
                        step="0.5"
                        required
                        value={Number(formState.standardLengthM ?? 6.0)}
                        onChange={(e) =>
                          setFormState({
                            ...formState,
                            standardLengthM: Number(e.target.value),
                          })
                        }
                        className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm tabular-nums"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Wt/m (kg)
                      </label>
                      <input
                        type="number"
                        step="0.05"
                        required
                        value={Number(formState.weightPerMeterKg ?? 2.0)}
                        onChange={(e) =>
                          setFormState({
                            ...formState,
                            weightPerMeterKg: Number(e.target.value),
                          })
                        }
                        className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm tabular-nums"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Pricing Unit
                      </label>
                      <select
                        value={String(formState.unit || "pcs")}
                        onChange={(e) =>
                          setFormState({ ...formState, unit: e.target.value })
                        }
                        className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
                      >
                        <option value="pcs">pcs (per 6m pipe)</option>
                        <option value="meter">meter</option>
                        <option value="kg">kg</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Rate (NPR)
                      </label>
                      <input
                        type="number"
                        step="any"
                        required
                        value={Number(formState.rateNPR ?? 0)}
                        onChange={(e) =>
                          setFormState({ ...formState, rateNPR: Number(e.target.value) })
                        }
                        className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm tabular-nums"
                      />
                    </div>
                  </div>
                </>
              )}

              {modalEntity === "polymers" && (
                <>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Polymer Film Name
                    </label>
                    <input
                      type="text"
                      required
                      value={String(formState.name || "")}
                      onChange={(e) =>
                        setFormState({ ...formState, name: e.target.value })
                      }
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Micron
                      </label>
                      <input
                        type="number"
                        required
                        value={Number(formState.thicknessMicron ?? 200)}
                        onChange={(e) =>
                          setFormState({
                            ...formState,
                            thicknessMicron: Number(e.target.value),
                          })
                        }
                        className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Roll Width (m)
                      </label>
                      <input
                        type="number"
                        step="0.5"
                        required
                        value={Number(formState.rollWidthM ?? 9)}
                        onChange={(e) =>
                          setFormState({
                            ...formState,
                            rollWidthM: Number(e.target.value),
                          })
                        }
                        className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Warranty (yr)
                      </label>
                      <input
                        type="number"
                        required
                        value={Number(formState.warrantyYears ?? 5)}
                        onChange={(e) =>
                          setFormState({
                            ...formState,
                            warrantyYears: Number(e.target.value),
                          })
                        }
                        className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Rate/sq.m (NPR)
                      </label>
                      <input
                        type="number"
                        step="any"
                        required
                        value={Number(formState.ratePerSqmNPR ?? 115)}
                        onChange={(e) =>
                          setFormState({
                            ...formState,
                            ratePerSqmNPR: Number(e.target.value),
                          })
                        }
                        className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Description
                    </label>
                    <textarea
                      rows={2}
                      value={String(formState.description || "")}
                      onChange={(e) =>
                        setFormState({ ...formState, description: e.target.value })
                      }
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                    />
                  </div>
                </>
              )}

              {modalEntity === "meshes" && (
                <>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Mesh / जाली Name
                    </label>
                    <input
                      type="text"
                      required
                      value={String(formState.name || "")}
                      onChange={(e) =>
                        setFormState({ ...formState, name: e.target.value })
                      }
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                    />
                  </div>
                  <div className="grid grid-cols-3 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Category
                      </label>
                      <select
                        value={String(formState.meshCategory || "Insect Net")}
                        onChange={(e) =>
                          setFormState({ ...formState, meshCategory: e.target.value })
                        }
                        className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
                      >
                        <option value="Insect Net">Insect Net</option>
                        <option value="Shade Net">Shade Net</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Roll Width (m)
                      </label>
                      <input
                        type="number"
                        step="0.5"
                        required
                        value={Number(formState.rollWidthM ?? 3)}
                        onChange={(e) =>
                          setFormState({
                            ...formState,
                            rollWidthM: Number(e.target.value),
                          })
                        }
                        className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Rate/sq.m (NPR)
                      </label>
                      <input
                        type="number"
                        step="any"
                        required
                        value={Number(formState.ratePerSqmNPR ?? 95)}
                        onChange={(e) =>
                          setFormState({
                            ...formState,
                            ratePerSqmNPR: Number(e.target.value),
                          })
                        }
                        className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Description
                    </label>
                    <textarea
                      rows={2}
                      value={String(formState.description || "")}
                      onChange={(e) =>
                        setFormState({ ...formState, description: e.target.value })
                      }
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                    />
                  </div>
                </>
              )}

              {modalEntity === "accessories" && (
                <>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Unique Code (UPPER_SNAKE)
                      </label>
                      <input
                        type="text"
                        required
                        placeholder="e.g. ROLLUP_CRANK"
                        value={String(formState.code || "")}
                        onChange={(e) =>
                          setFormState({
                            ...formState,
                            code: e.target.value.toUpperCase().replace(/[^A-Z0-9_]/g, ""),
                          })
                        }
                        className="w-full rounded-xl border border-slate-300 px-3 py-2 font-mono text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Unit
                      </label>
                      <select
                        value={String(formState.unit || "pcs")}
                        onChange={(e) =>
                          setFormState({ ...formState, unit: e.target.value })
                        }
                        className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
                      >
                        <option value="meter">meter</option>
                        <option value="pcs">pcs</option>
                        <option value="kg">kg</option>
                        <option value="bag">bag</option>
                        <option value="set">set</option>
                        <option value="sqm">sqm</option>
                      </select>
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Accessory Name
                    </label>
                    <input
                      type="text"
                      required
                      value={String(formState.name || "")}
                      onChange={(e) =>
                        setFormState({ ...formState, name: e.target.value })
                      }
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                    />
                  </div>
                  <div className="grid grid-cols-3 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Formula Rule
                      </label>
                      <select
                        value={String(formState.defaultFormulaRule || "CUSTOM_FIXED")}
                        onChange={(e) =>
                          setFormState({
                            ...formState,
                            defaultFormulaRule: e.target.value,
                          })
                        }
                        className="w-full rounded-xl border border-slate-300 px-2.5 py-2 text-xs bg-white"
                      >
                        <option value="PERIMETER_AND_GABLES">PERIMETER_AND_GABLES</option>
                        <option value="LOCKING_WIRE_105PCT">LOCKING_WIRE_105PCT</option>
                        <option value="COLUMN_PURLIN_INTERSECTIONS">
                          COLUMN_PURLIN_INTERSECTIONS
                        </option>
                        <option value="HARDWARE_PER_COLUMN">HARDWARE_PER_COLUMN</option>
                        <option value="PERIMETER_APRON">PERIMETER_APRON</option>
                        <option value="FOOTINGS_PER_COLUMN">FOOTINGS_PER_COLUMN</option>
                        <option value="FIXED_PER_ORDER">FIXED_PER_ORDER</option>
                        <option value="MULTISPAN_VALLEY_LENGTH">
                          MULTISPAN_VALLEY_LENGTH
                        </option>
                        <option value="CUSTOM_PER_SQM">CUSTOM_PER_SQM</option>
                        <option value="CUSTOM_PER_PERIMETER">CUSTOM_PER_PERIMETER</option>
                        <option value="CUSTOM_PER_COLUMN">CUSTOM_PER_COLUMN</option>
                        <option value="CUSTOM_FIXED">CUSTOM_FIXED</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Multiplier
                      </label>
                      <input
                        type="number"
                        step="0.05"
                        required
                        value={Number(formState.formulaMultiplier ?? 1)}
                        onChange={(e) =>
                          setFormState({
                            ...formState,
                            formulaMultiplier: Number(e.target.value),
                          })
                        }
                        className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Rate (NPR)
                      </label>
                      <input
                        type="number"
                        step="any"
                        required
                        value={Number(formState.rateNPR ?? 0)}
                        onChange={(e) =>
                          setFormState({ ...formState, rateNPR: Number(e.target.value) })
                        }
                        className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                      />
                    </div>
                  </div>
                </>
              )}

              {modalEntity === "drips" && (
                <>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Unique Code
                      </label>
                      <input
                        type="text"
                        required
                        value={String(formState.code || "")}
                        onChange={(e) =>
                          setFormState({
                            ...formState,
                            code: e.target.value.toUpperCase().replace(/[^A-Z0-9_]/g, ""),
                          })
                        }
                        className="w-full rounded-xl border border-slate-300 px-3 py-2 font-mono text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Category
                      </label>
                      <select
                        value={String(formState.category || "Lateral")}
                        onChange={(e) =>
                          setFormState({ ...formState, category: e.target.value })
                        }
                        className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
                      >
                        <option value="Mainline">Mainline</option>
                        <option value="Sub-main">Sub-main</option>
                        <option value="Lateral">Lateral</option>
                        <option value="Filtration">Filtration</option>
                        <option value="Fertigation">Fertigation</option>
                        <option value="Valves">Valves</option>
                        <option value="Fittings">Fittings</option>
                        <option value="Pump & Tank">Pump &amp; Tank</option>
                      </select>
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Component Name
                    </label>
                    <input
                      type="text"
                      required
                      value={String(formState.name || "")}
                      onChange={(e) =>
                        setFormState({ ...formState, name: e.target.value })
                      }
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Unit
                      </label>
                      <select
                        value={String(formState.unit || "meter")}
                        onChange={(e) =>
                          setFormState({ ...formState, unit: e.target.value })
                        }
                        className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
                      >
                        <option value="meter">meter</option>
                        <option value="pcs">pcs</option>
                        <option value="set">set</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Rate (NPR)
                      </label>
                      <input
                        type="number"
                        step="any"
                        required
                        value={Number(formState.rateNPR ?? 0)}
                        onChange={(e) =>
                          setFormState({ ...formState, rateNPR: Number(e.target.value) })
                        }
                        className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                      />
                    </div>
                  </div>
                </>
              )}

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setModalEntity(null)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={busy}
                  className="inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-60"
                >
                  <Save className="h-4 w-4" />
                  {busy ? "Saving..." : "Save Record"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
