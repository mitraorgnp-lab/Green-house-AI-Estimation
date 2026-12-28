"use client";

import React, { useEffect, useState } from "react";
import { CheckCircle2, Edit3, Plus, RotateCcw, Save, Trash2, X } from "lucide-react";
import { loadLocalCatalog, resetLocalCatalog, saveLocalCatalog } from "@/lib/local-store";
import { formatNPR } from "@/lib/nepal-format";
import type {
  AccessoryMasterDTO,
  CompanySettingsDTO,
  DripMasterDTO,
  MasterCatalog,
  MeshMasterDTO,
  PipeMasterDTO,
  PolymerMasterDTO,
  SensorMasterDTO,
} from "@/lib/types";

type MasterTab =
  | "pipes"
  | "polymers"
  | "meshes"
  | "accessories"
  | "drips"
  | "sensors"
  | "settings";

interface MasterDataManagerProps {
  initialCatalog: MasterCatalog;
  databaseConnected?: boolean;
}

const inputCls =
  "w-full rounded-xl border border-[#c7d3c4] bg-[#fcfbf7] px-4 py-3 text-base text-[#153d2b] placeholder:text-[#7f8f81] transition focus:border-[#287a50] focus:bg-white focus:outline-none";

const labelCls = "block text-sm font-bold text-[#2c4234] mb-1.5";

export function MasterDataManager({
  initialCatalog,
  databaseConnected = true,
}: MasterDataManagerProps) {
  const [catalog, setCatalog] = useState<MasterCatalog>(initialCatalog);
  const [activeTab, setActiveTab] = useState<MasterTab>("pipes");
  const [pipeFilter, setPipeFilter] = useState<"ALL" | "GI Pipe" | "MS Pipe">("ALL");
  const [toast, setToast] = useState<{ type: "success" | "error"; text: string } | null>(
    null
  );
  const [busy, setBusy] = useState(false);

  const [modalEntity, setModalEntity] = useState<Exclude<MasterTab, "settings"> | null>(
    null
  );
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formState, setFormState] = useState<Record<string, string | number | boolean>>({});
  const [settingsForm, setSettingsForm] = useState<CompanySettingsDTO>(
    initialCatalog.settings
  );

  useEffect(() => {
    if (databaseConnected) return;
    const localCat = loadLocalCatalog(initialCatalog);
    setCatalog(localCat);
    setSettingsForm(localCat.settings);
  }, [databaseConnected, initialCatalog]);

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
        polymerCategory: "UV Polymer",
        specValue: 200,
        specUnit: "micron",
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
    } else if (entity === "sensors") {
      setFormState({
        code: "",
        name: "",
        category: "Climate",
        unit: "pcs",
        rateNPR: 3000,
        description: "",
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
      | SensorMasterDTO
  ) => {
    setEditingId(item.id);
    setModalEntity(entity);
    const cleaned: Record<string, string | number | boolean> = {};
    Object.entries(item).forEach(([k, v]) => {
      cleaned[k] = v !== null && v !== undefined ? (v as string | number | boolean) : "";
    });
    setFormState(cleaned);
  };

  const handleSaveItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!modalEntity) return;
    setBusy(true);
    try {
      if (!databaseConnected) {
        const numericKeys = new Set([
          "outerDiameterMm",
          "thicknessMm",
          "standardLengthM",
          "weightPerMeterKg",
          "rateNPR",
          "specValue",
          "thicknessMicron",
          "rollWidthM",
          "ratePerSqmNPR",
          "warrantyYears",
          "formulaMultiplier",
        ]);
        const normalized: Record<string, unknown> = { isActive: true };
        Object.entries(formState).forEach(([k, v]) => {
          normalized[k] = numericKeys.has(k) ? Number(v) || 0 : v;
        });
        if (modalEntity === "polymers") {
          normalized.thicknessMicron = Number(normalized.specValue ?? normalized.thicknessMicron ?? 200);
        }
        const itemId =
          editingId || `local-${modalEntity}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
        const record = { ...normalized, id: itemId };

        const currentList = (catalog[modalEntity] ?? []) as Array<{ id: string }>;
        const nextList = editingId
          ? currentList.map((item) => (item.id === editingId ? record : item))
          : [...currentList, record];

        const nextCatalog: MasterCatalog = {
          ...catalog,
          [modalEntity]: nextList,
        };
        setCatalog(nextCatalog);
        saveLocalCatalog(nextCatalog);
        setModalEntity(null);
        notify(
          "success",
          editingId
            ? "Rate updated and synced across Estimator & BOQ."
            : "New item added to catalogue."
        );
        return;
      }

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
        editingId ? "Rate record updated." : "New catalogue item added."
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
    if (!confirm(`Delete "${name}" from Material Master?`)) return;
    setBusy(true);
    try {
      if (!databaseConnected) {
        const currentList = (catalog[entity] ?? []) as Array<{ id: string }>;
        const nextCatalog: MasterCatalog = {
          ...catalog,
          [entity]: currentList.filter((item) => item.id !== id),
        };
        setCatalog(nextCatalog);
        saveLocalCatalog(nextCatalog);
        notify("success", `Removed "${name}".`);
        return;
      }

      const res = await fetch(`/api/master-data/${entity}/${id}`, {
        method: "DELETE",
      });
      if (!res.ok) throw new Error("Failed to delete item");
      await refreshCatalog();
      notify("success", `Removed "${name}".`);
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
      if (!databaseConnected) {
        const nextCatalog: MasterCatalog = {
          ...catalog,
          settings: settingsForm,
        };
        setCatalog(nextCatalog);
        saveLocalCatalog(nextCatalog);
        notify(
          "success",
          "Company profile, Agent defaults, and VAT settings saved."
        );
        return;
      }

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
      notify("success", "Company profile, logistics, and VAT settings saved.");
    } catch (err) {
      notify("error", err instanceof Error ? err.message : "Save failed");
    } finally {
      setBusy(false);
    }
  };

  const handleResetDefaults = () => {
    if (!confirm("Reset all browser-saved rates back to Aagami default Nepal rates?")) return;
    const defaults = resetLocalCatalog();
    setCatalog(defaults);
    setSettingsForm(defaults.settings);
    notify("success", "Restored Aagami default Nepal material rates.");
  };

  const tabs: Array<{ id: MasterTab; label: string; count?: number }> = [
    { id: "pipes", label: "Pipes (MS/GI)", count: catalog.pipes.length },
    { id: "polymers", label: "Polymer (GSM/Micron)", count: catalog.polymers.length },
    { id: "meshes", label: "Jali / Mesh", count: catalog.meshes.length },
    { id: "accessories", label: "Accessories", count: catalog.accessories.length },
    { id: "drips", label: "Drip Irrigation", count: catalog.drips.length },
    { id: "sensors", label: "Sensors", count: catalog.sensors?.length ?? 0 },
    { id: "settings", label: "Agent Defaults & VAT" },
  ];

  const filteredPipes =
    pipeFilter === "ALL"
      ? catalog.pipes
      : catalog.pipes.filter((p) => p.materialType === pipeFilter);

  return (
    <div className="space-y-8">
      {/* Editorial Header */}
      <div className="flex flex-col justify-between gap-5 border-b border-[#dce4d8] pb-7 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-extrabold uppercase tracking-[0.2em] text-[#6c8b6c]">
            Material Catalogue
          </p>
          <h1 className="mt-2.5 text-3xl font-extrabold tracking-tight text-[#153d2b]">
            Pipes, Cladding &amp; Rates
          </h1>
          <p className="mt-2.5 max-w-2xl text-sm leading-7 text-[#617263]">
            Maintain GI/MS pipe gauges, polymer rolls, insect nets, drip components, and default NPR costing rules used in every quotation.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {!databaseConnected && (
            <button
              type="button"
              onClick={handleResetDefaults}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#c7d3c4] bg-white px-4 py-2.5 text-sm font-bold text-[#3f5947] transition hover:bg-[#f1f5ed]"
            >
              <RotateCcw className="h-4 w-4" />
              Reset Defaults
            </button>
          )}
          {activeTab !== "settings" && (
            <button
              type="button"
              onClick={() => openAddModal(activeTab)}
              className="inline-flex items-center gap-2 rounded-full bg-[#153d2b] px-6 py-3 text-sm font-bold text-white shadow-md shadow-[#153d2b]/10 transition hover:-translate-y-0.5 hover:bg-[#287a50]"
            >
              <Plus className="h-4 w-4" />
              Add Item
            </button>
          )}
        </div>
      </div>

      {!databaseConnected && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#cfe0cd] bg-[#eff5ec] px-5 py-3 text-sm text-[#244b32]">
          <span>
            <strong>Live Nepal Rate Catalogue Active:</strong> All edits, custom prices, and VAT defaults save directly in this browser and apply immediately across <strong>Estimation Agent</strong> and <strong>Full BOQ</strong>.
          </span>
        </div>
      )}

      {/* Toast */}
      {toast && (
        <div
          className={`flex items-center gap-2.5 rounded-2xl border px-5 py-3.5 text-sm font-semibold ${
            toast.type === "success"
              ? "border-[#c0d5bc] bg-[#e4eddd] text-[#153d2b]"
              : "border-[#f2c6be] bg-[#fdf2f0] text-[#991b1b]"
          }`}
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{toast.text}</span>
        </div>
      )}

      {/* Calm Category Pill Switcher */}
      <div className="flex flex-wrap gap-2">
        {tabs.map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-bold transition ${
                isActive
                  ? "bg-[#153d2b] text-white"
                  : "border border-[#dce4d8] bg-white/75 text-[#506557] hover:bg-white hover:text-[#153d2b]"
              }`}
            >
              <span>{tab.label}</span>
              {tab.count !== undefined && (
                <span
                  className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                    isActive
                      ? "bg-white/15 text-[#d7edc9]"
                      : "bg-[#f1f5ed] text-[#68766a]"
                  }`}
                >
                  {tab.count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* TAB 1: PIPE MASTER */}
      {activeTab === "pipes" && (
        <div className="overflow-hidden rounded-[1.75rem] border border-[#e0e7dc] bg-white/85 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#e5ebe0] bg-[#f8f7f1] px-6 py-4">
            <div className="flex items-center gap-1.5">
              {(["ALL", "GI Pipe", "MS Pipe"] as const).map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setPipeFilter(f)}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                    pipeFilter === f
                      ? "bg-[#153d2b] text-white"
                      : "bg-white text-[#506557] border border-[#dce4d8] hover:text-[#153d2b]"
                  }`}
                >
                  {f === "ALL" ? "All Pipes" : f}
                </button>
              ))}
            </div>
            <p className="text-xs text-[#68766a]">
              Standard length 6.0m · Supports per-piece, per-meter, or per-kg pricing
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[#e5ebe0] bg-[#f8f7f1] text-[11px] font-bold uppercase tracking-[0.12em] text-[#68766a]">
                <tr>
                  <th className="px-6 py-3.5">Material</th>
                  <th className="px-6 py-3.5">Pipe Specification</th>
                  <th className="px-6 py-3.5">Role</th>
                  <th className="px-6 py-3.5 text-right">OD × Wall (mm)</th>
                  <th className="px-6 py-3.5 text-right">Length</th>
                  <th className="px-6 py-3.5 text-right">Weight/m</th>
                  <th className="px-6 py-3.5 text-right">Rate (NPR)</th>
                  <th className="px-6 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#edf1e9]">
                {filteredPipes.map((pipe) => (
                  <tr key={pipe.id} className="transition hover:bg-[#f6f4ec]/65">
                    <td className="px-6 py-4">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-bold ${
                          pipe.materialType === "GI Pipe"
                            ? "bg-[#e4eddd] text-[#153d2b]"
                            : "bg-[#f0efe7] text-[#506557]"
                        }`}
                      >
                        {pipe.materialType}
                      </span>
                    </td>
                    <td className="px-6 py-4 font-bold text-[#153d2b]">{pipe.name}</td>
                    <td className="px-6 py-4 text-[#506557]">{pipe.usageRole}</td>
                    <td className="px-6 py-4 text-right tabular-nums text-[#506557]">
                      {pipe.outerDiameterMm} × {pipe.thicknessMm}
                    </td>
                    <td className="px-6 py-4 text-right tabular-nums text-[#506557]">
                      {pipe.standardLengthM.toFixed(1)}m
                    </td>
                    <td className="px-6 py-4 text-right tabular-nums text-[#506557]">
                      {pipe.weightPerMeterKg.toFixed(2)} kg
                    </td>
                    <td className="px-6 py-4 text-right font-extrabold tabular-nums text-[#287a50]">
                      {formatNPR(pipe.rateNPR, { decimals: 0 })}{" "}
                      <span className="font-normal text-[#718073]">/{pipe.unit}</span>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openEditModal("pipes", pipe)}
                          className="rounded-full p-2 text-[#68766a] transition hover:bg-[#eaf1e6] hover:text-[#153d2b]"
                          title="Edit"
                        >
                          <Edit3 className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteItem("pipes", pipe.id, pipe.name)}
                          className="rounded-full p-2 text-[#718073] transition hover:bg-[#fdf2f0] hover:text-[#991b1b]"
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

      {/* TAB 2: POLYMER FILM (SEAL GSM & UV MICRON) */}
      {activeTab === "polymers" && (
        <div className="overflow-hidden rounded-[1.75rem] border border-[#e0e7dc] bg-white/85 shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[#e5ebe0] bg-[#f8f7f1] text-[11px] font-bold uppercase tracking-[0.12em] text-[#68766a]">
                <tr>
                  <th className="px-6 py-4">Category</th>
                  <th className="px-6 py-4">Polymer Film</th>
                  <th className="px-6 py-4 text-right">Grade / Unit</th>
                  <th className="px-6 py-4 text-right">Roll Width</th>
                  <th className="px-6 py-4 text-right">Warranty</th>
                  <th className="px-6 py-4 text-right">Rate (NPR)</th>
                  <th className="px-6 py-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#edf1e9]">
                {catalog.polymers.map((poly) => {
                  const cat =
                    poly.polymerCategory ||
                    (poly.specUnit === "GSM" ? "Seal Polymer" : "UV Polymer");
                  const specVal = poly.specValue ?? poly.thicknessMicron;
                  const specUnit =
                    poly.specUnit || (cat === "Seal Polymer" ? "GSM" : "micron");
                  return (
                    <tr key={poly.id} className="transition hover:bg-[#f6f4ec]/65">
                      <td className="px-6 py-4">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-bold ${
                            cat === "Seal Polymer"
                              ? "bg-[#fbf3df] text-[#7a5415]"
                              : "bg-[#e4eddd] text-[#153d2b]"
                          }`}
                        >
                          {cat}
                        </span>
                      </td>
                      <td className="px-6 py-4 font-bold text-[#153d2b]">{poly.name}</td>
                      <td className="px-6 py-4 text-right font-mono text-xs font-bold text-[#506557]">
                        {specVal} {specUnit}
                      </td>
                      <td className="px-6 py-4 text-right tabular-nums text-[#506557]">
                        {poly.rollWidthM} m
                      </td>
                      <td className="px-6 py-4 text-right tabular-nums text-[#506557]">
                        {poly.warrantyYears} yrs
                      </td>
                      <td className="px-6 py-4 text-right font-extrabold tabular-nums text-[#287a50]">
                        {formatNPR(poly.ratePerSqmNPR, { decimals: 0 })}{" "}
                        <span className="font-normal text-[#718073]">/m²</span>
                      </td>
                      <td className="px-6 py-4 text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => openEditModal("polymers", poly)}
                            className="rounded-full p-2 text-[#68766a] hover:bg-[#eaf1e6] hover:text-[#153d2b]"
                          >
                            <Edit3 className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteItem("polymers", poly.id, poly.name)}
                            className="rounded-full p-2 text-[#718073] hover:bg-[#fdf2f0] hover:text-[#991b1b]"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: MESH / जाली */}
      {activeTab === "meshes" && (
        <div className="overflow-hidden rounded-[1.75rem] border border-[#e0e7dc] bg-white/85 shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[#e5ebe0] bg-[#f8f7f1] text-[11px] font-bold uppercase tracking-[0.12em] text-[#68766a]">
                <tr>
                  <th className="px-6 py-4">Mesh / जाली Type</th>
                  <th className="px-6 py-4">Category</th>
                  <th className="px-6 py-4 text-right">Roll Width</th>
                  <th className="px-6 py-4 text-right">Rate (NPR)</th>
                  <th className="px-6 py-4">Notes</th>
                  <th className="px-6 py-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#edf1e9]">
                {catalog.meshes.map((mesh) => (
                  <tr key={mesh.id} className="transition hover:bg-[#f6f4ec]/65">
                    <td className="px-6 py-4 font-bold text-[#153d2b]">{mesh.name}</td>
                    <td className="px-6 py-4">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-bold ${
                          mesh.meshCategory === "Insect Net"
                            ? "bg-[#e4eddd] text-[#153d2b]"
                            : "bg-[#fbf3df] text-[#7a5415]"
                        }`}
                      >
                        {mesh.meshCategory}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right tabular-nums text-[#506557]">
                      {mesh.rollWidthM} m
                    </td>
                    <td className="px-6 py-4 text-right font-extrabold tabular-nums text-[#287a50]">
                      {formatNPR(mesh.ratePerSqmNPR, { decimals: 0 })}{" "}
                      <span className="font-normal text-[#718073]">/m²</span>
                    </td>
                    <td className="px-6 py-4 text-xs leading-5 text-[#718073] max-w-xs">
                      {mesh.description || "—"}
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openEditModal("meshes", mesh)}
                          className="rounded-full p-2 text-[#68766a] hover:bg-[#eaf1e6] hover:text-[#153d2b]"
                        >
                          <Edit3 className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteItem("meshes", mesh.id, mesh.name)}
                          className="rounded-full p-2 text-[#718073] hover:bg-[#fdf2f0] hover:text-[#991b1b]"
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

      {/* TAB 4: COVERING ACCESSORIES */}
      {activeTab === "accessories" && (
        <div className="overflow-hidden rounded-[1.75rem] border border-[#e0e7dc] bg-white/85 shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[#e5ebe0] bg-[#f8f7f1] text-[11px] font-bold uppercase tracking-[0.12em] text-[#68766a]">
                <tr>
                  <th className="px-6 py-4">Code</th>
                  <th className="px-6 py-4">Accessory</th>
                  <th className="px-6 py-4">Unit</th>
                  <th className="px-6 py-4">Formula Rule</th>
                  <th className="px-6 py-4 text-right">Multiplier</th>
                  <th className="px-6 py-4 text-right">Rate (NPR)</th>
                  <th className="px-6 py-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#edf1e9]">
                {catalog.accessories.map((acc) => (
                  <tr key={acc.id} className="transition hover:bg-[#f6f4ec]/65">
                    <td className="px-6 py-4 font-mono text-xs text-[#68766a]">
                      {acc.code}
                    </td>
                    <td className="px-6 py-4 font-bold text-[#153d2b]">{acc.name}</td>
                    <td className="px-6 py-4 text-[#506557]">{acc.unit}</td>
                    <td className="px-6 py-4">
                      <span className="rounded-lg bg-[#f1f5ed] px-2.5 py-1 font-mono text-[11px] text-[#47704f]">
                        {acc.defaultFormulaRule}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right tabular-nums text-[#506557]">
                      {acc.formulaMultiplier}×
                    </td>
                    <td className="px-6 py-4 text-right font-extrabold tabular-nums text-[#287a50]">
                      {formatNPR(acc.rateNPR, { decimals: 0 })}{" "}
                      <span className="font-normal text-[#718073]">/{acc.unit}</span>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openEditModal("accessories", acc)}
                          className="rounded-full p-2 text-[#68766a] hover:bg-[#eaf1e6] hover:text-[#153d2b]"
                        >
                          <Edit3 className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteItem("accessories", acc.id, acc.name)}
                          className="rounded-full p-2 text-[#718073] hover:bg-[#fdf2f0] hover:text-[#991b1b]"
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

      {/* TAB 5: DRIP IRRIGATION */}
      {activeTab === "drips" && (
        <div className="overflow-hidden rounded-[1.75rem] border border-[#e0e7dc] bg-white/85 shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[#e5ebe0] bg-[#f8f7f1] text-[11px] font-bold uppercase tracking-[0.12em] text-[#68766a]">
                <tr>
                  <th className="px-6 py-4">Code</th>
                  <th className="px-6 py-4">Drip Component</th>
                  <th className="px-6 py-4">Category</th>
                  <th className="px-6 py-4">Unit</th>
                  <th className="px-6 py-4 text-right">Rate (NPR)</th>
                  <th className="px-6 py-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#edf1e9]">
                {catalog.drips.map((d) => (
                  <tr key={d.id} className="transition hover:bg-[#f6f4ec]/65">
                    <td className="px-6 py-4 font-mono text-xs text-[#68766a]">{d.code}</td>
                    <td className="px-6 py-4 font-bold text-[#153d2b]">{d.name}</td>
                    <td className="px-6 py-4">
                      <span className="inline-flex rounded-full bg-[#eaf1e6] px-2.5 py-0.5 text-xs font-bold text-[#244b32]">
                        {d.category}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-[#506557]">{d.unit}</td>
                    <td className="px-6 py-4 text-right font-extrabold tabular-nums text-[#287a50]">
                      {formatNPR(d.rateNPR, { decimals: 0 })}{" "}
                      <span className="font-normal text-[#718073]">/{d.unit}</span>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openEditModal("drips", d)}
                          className="rounded-full p-2 text-[#68766a] hover:bg-[#eaf1e6] hover:text-[#153d2b]"
                        >
                          <Edit3 className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteItem("drips", d.id, d.name)}
                          className="rounded-full p-2 text-[#718073] hover:bg-[#fdf2f0] hover:text-[#991b1b]"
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

      {/* TAB 5B: SENSORS MASTER */}
      {activeTab === "sensors" && (
        <div className="overflow-hidden rounded-[1.75rem] border border-[#e0e7dc] bg-white/85 shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[#e5ebe0] bg-[#f8f7f1] text-[11px] font-bold uppercase tracking-[0.12em] text-[#68766a]">
                <tr>
                  <th className="px-6 py-4">Code</th>
                  <th className="px-6 py-4">Sensor / Controller Name</th>
                  <th className="px-6 py-4">Category</th>
                  <th className="px-6 py-4">Unit</th>
                  <th className="px-6 py-4 text-right">Default Rate (NPR)</th>
                  <th className="px-6 py-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#edf1e9]">
                {(catalog.sensors ?? []).map((s) => (
                  <tr key={s.id} className="transition hover:bg-[#f6f4ec]/65">
                    <td className="px-6 py-4 font-mono text-xs text-[#68766a]">{s.code}</td>
                    <td className="px-6 py-4 font-bold text-[#153d2b]">{s.name}</td>
                    <td className="px-6 py-4">
                      <span className="inline-flex rounded-full bg-[#eaf1e6] px-2.5 py-0.5 text-xs font-bold text-[#244b32]">
                        {s.category}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-[#506557]">{s.unit}</td>
                    <td className="px-6 py-4 text-right font-extrabold tabular-nums text-[#287a50]">
                      {formatNPR(s.rateNPR, { decimals: 0 })}{" "}
                      <span className="font-normal text-[#718073]">/{s.unit}</span>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openEditModal("sensors", s)}
                          className="rounded-full p-2 text-[#68766a] hover:bg-[#eaf1e6] hover:text-[#153d2b]"
                        >
                          <Edit3 className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteItem("sensors", s.id, s.name)}
                          className="rounded-full p-2 text-[#718073] hover:bg-[#fdf2f0] hover:text-[#991b1b]"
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

      {/* TAB 6: COMPANY & TAX SETTINGS */}
      {activeTab === "settings" && (
        <form onSubmit={handleSaveSettings} className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div className="rounded-[1.75rem] border border-[#e0e7dc] bg-white/85 p-7 shadow-sm space-y-5">
            <div className="border-b border-[#e5ebe0] pb-4">
              <span className="text-[11px] font-extrabold uppercase tracking-[0.18em] text-[#6c8b6c]">
                01 · Letterhead
              </span>
              <h2 className="mt-1 text-lg font-extrabold text-[#153d2b]">
                Company Profile &amp; PAN/VAT
              </h2>
            </div>

            <div>
              <label className={labelCls}>Company Name</label>
              <input
                type="text"
                value={settingsForm.companyName}
                onChange={(e) =>
                  setSettingsForm({ ...settingsForm, companyName: e.target.value })
                }
                className={inputCls}
                required
              />
            </div>

            <div>
              <label className={labelCls}>Tagline</label>
              <input
                type="text"
                value={settingsForm.companyTagline}
                onChange={(e) =>
                  setSettingsForm({ ...settingsForm, companyTagline: e.target.value })
                }
                className={inputCls}
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className={labelCls}>Company PAN / VAT No. (9 digits)</label>
                <input
                  type="text"
                  maxLength={9}
                  value={settingsForm.companyPanVat}
                  onChange={(e) =>
                    setSettingsForm({ ...settingsForm, companyPanVat: e.target.value })
                  }
                  className={`${inputCls} font-mono`}
                />
              </div>
              <div>
                <label className={labelCls}>Phone Number</label>
                <input
                  type="text"
                  value={settingsForm.companyPhone}
                  onChange={(e) =>
                    setSettingsForm({ ...settingsForm, companyPhone: e.target.value })
                  }
                  className={inputCls}
                />
              </div>
            </div>

            <div>
              <label className={labelCls}>Office Address</label>
              <input
                type="text"
                value={settingsForm.companyAddress}
                onChange={(e) =>
                  setSettingsForm({ ...settingsForm, companyAddress: e.target.value })
                }
                className={inputCls}
              />
            </div>

            <div>
              <label className={labelCls}>Email Address</label>
              <input
                type="email"
                value={settingsForm.companyEmail}
                onChange={(e) =>
                  setSettingsForm({ ...settingsForm, companyEmail: e.target.value })
                }
                className={inputCls}
              />
            </div>

            <div>
              <label className={labelCls}>Opening Hours (Printed on Paper Bill)</label>
              <input
                type="text"
                value={
                  settingsForm.companyOpeningHours ??
                  "Sunday to Friday, 7 am to 8 pm · Closed on Saturday"
                }
                onChange={(e) =>
                  setSettingsForm({
                    ...settingsForm,
                    companyOpeningHours: e.target.value,
                  })
                }
                className={inputCls}
              />
            </div>
          </div>

          <div className="rounded-[1.75rem] border border-[#e0e7dc] bg-white/85 p-7 shadow-sm space-y-5">
            <div className="border-b border-[#e5ebe0] pb-4">
              <span className="text-[11px] font-extrabold uppercase tracking-[0.18em] text-[#6c8b6c]">
                02 · Defaults
              </span>
              <h2 className="mt-1 text-lg font-extrabold text-[#153d2b]">
                Logistics, Wastage &amp; Nepal VAT
              </h2>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className={labelCls}>Default Transport Mode</label>
                <select
                  value={settingsForm.transportMode}
                  onChange={(e) =>
                    setSettingsForm({ ...settingsForm, transportMode: e.target.value })
                  }
                  className={inputCls}
                >
                  <option value="FLAT">Flat NPR</option>
                  <option value="PER_KM">Per km (NPR/km)</option>
                  <option value="PERCENT">% of Material Cost</option>
                </select>
              </div>
              <div>
                <label className={labelCls}>Default Transport Value</label>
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
                  className={`${inputCls} tabular-nums`}
                />
              </div>

              <div>
                <label className={labelCls}>Default Insurance Mode</label>
                <select
                  value={settingsForm.insuranceMode}
                  onChange={(e) =>
                    setSettingsForm({ ...settingsForm, insuranceMode: e.target.value })
                  }
                  className={inputCls}
                >
                  <option value="PERCENT">% of Subtotal</option>
                  <option value="FLAT">Flat NPR</option>
                </select>
              </div>
              <div>
                <label className={labelCls}>Default Insurance Value</label>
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
                  className={`${inputCls} tabular-nums`}
                />
              </div>

              <div>
                <label className={labelCls}>Default Labor Mode</label>
                <select
                  value={settingsForm.laborMode}
                  onChange={(e) =>
                    setSettingsForm({ ...settingsForm, laborMode: e.target.value })
                  }
                  className={inputCls}
                >
                  <option value="PER_SQM">Per sq.m (NPR/m²)</option>
                  <option value="FLAT">Flat Lump Sum (NPR)</option>
                </select>
              </div>
              <div>
                <label className={labelCls}>Default Labor Rate (NPR)</label>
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
                  className={`${inputCls} tabular-nums`}
                />
              </div>

              <div>
                <label className={labelCls}>Default VAT Rate (%)</label>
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
                  className={`${inputCls} tabular-nums`}
                />
              </div>
              <div>
                <label className={labelCls}>Quotation Validity (Days)</label>
                <input
                  type="number"
                  value={settingsForm.defaultQuotationValidityDays}
                  onChange={(e) =>
                    setSettingsForm({
                      ...settingsForm,
                      defaultQuotationValidityDays: Number(e.target.value),
                    })
                  }
                  className={`${inputCls} tabular-nums`}
                />
              </div>

              <div>
                <label className={labelCls}>Steel Pipe Wastage (%)</label>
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
                  className={`${inputCls} tabular-nums`}
                />
              </div>
              <div>
                <label className={labelCls}>UV Film Overlap / Wastage (%)</label>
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
                  className={`${inputCls} tabular-nums`}
                />
              </div>

              <div>
                <label className={labelCls}>M15 मसला Rate / Footing (NPR)</label>
                <input
                  type="number"
                  step="10"
                  value={settingsForm.m15RatePerFootingNPR ?? 650}
                  onChange={(e) =>
                    setSettingsForm({
                      ...settingsForm,
                      m15RatePerFootingNPR: Number(e.target.value),
                    })
                  }
                  className={`${inputCls} tabular-nums`}
                />
              </div>
              <div>
                <label className={labelCls}>Polymer Bending/Tightening Extra (%)</label>
                <input
                  type="number"
                  step="1"
                  value={settingsForm.polymerExtraAllowancePct ?? 12}
                  onChange={(e) =>
                    setSettingsForm({
                      ...settingsForm,
                      polymerExtraAllowancePct: Number(e.target.value),
                    })
                  }
                  className={`${inputCls} tabular-nums`}
                />
              </div>

              <div>
                <label className={labelCls}>Default Dam Width (m)</label>
                <input
                  type="number"
                  step="0.1"
                  value={settingsForm.defaultDamWidthM ?? 1.0}
                  onChange={(e) =>
                    setSettingsForm({
                      ...settingsForm,
                      defaultDamWidthM: Number(e.target.value),
                    })
                  }
                  className={`${inputCls} tabular-nums`}
                />
              </div>
              <div>
                <label className={labelCls}>Default Dam Gap (cm)</label>
                <input
                  type="number"
                  step="5"
                  value={settingsForm.defaultDamGapCm ?? 40}
                  onChange={(e) =>
                    setSettingsForm({
                      ...settingsForm,
                      defaultDamGapCm: Number(e.target.value),
                    })
                  }
                  className={`${inputCls} tabular-nums`}
                />
              </div>

              <div>
                <label className={labelCls}>Irrigation Motor Pump Rate (NPR)</label>
                <input
                  type="number"
                  step="500"
                  value={settingsForm.motorPumpRateNPR ?? 18500}
                  onChange={(e) =>
                    setSettingsForm({
                      ...settingsForm,
                      motorPumpRateNPR: Number(e.target.value),
                    })
                  }
                  className={`${inputCls} tabular-nums`}
                />
              </div>
              <div>
                <label className={labelCls}>Auto Mixture Unit Rate (NPR)</label>
                <input
                  type="number"
                  step="500"
                  value={settingsForm.autoMixtureRateNPR ?? 24000}
                  onChange={(e) =>
                    setSettingsForm({
                      ...settingsForm,
                      autoMixtureRateNPR: Number(e.target.value),
                    })
                  }
                  className={`${inputCls} tabular-nums`}
                />
              </div>
            </div>

            <label className="flex items-center gap-3 rounded-2xl border border-[#dce4d8] bg-[#f1f5ed] px-4 py-3.5 cursor-pointer">
              <input
                type="checkbox"
                checked={settingsForm.vatEnabledByDefault}
                onChange={(e) =>
                  setSettingsForm({
                    ...settingsForm,
                    vatEnabledByDefault: e.target.checked,
                  })
                }
                className="h-4 w-4 rounded accent-[#153d2b]"
              />
              <span className="text-sm font-semibold text-[#153d2b]">
                Apply 13% Nepal VAT by default on new quotations
              </span>
            </label>

            <div className="pt-2 flex justify-end">
              <button
                type="submit"
                disabled={busy}
                className="inline-flex items-center gap-2 rounded-full bg-[#153d2b] px-6 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-[#287a50] disabled:opacity-60"
              >
                <Save className="h-4 w-4" />
                {busy ? "Saving..." : "Save Settings"}
              </button>
            </div>
          </div>
        </form>
      )}

      {/* ADD / EDIT MODAL */}
      {modalEntity && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#153d2b]/35 p-4 backdrop-blur-xs">
          <div className="w-full max-w-lg overflow-hidden rounded-[1.75rem] border border-[#dce4d8] bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#e5ebe0] bg-[#f6f4ec] px-6 py-4">
              <h3 className="text-base font-extrabold text-[#153d2b]">
                {editingId ? "Edit Catalogue Record" : "Add New Catalogue Record"}
              </h3>
              <button
                type="button"
                onClick={() => setModalEntity(null)}
                className="rounded-full p-1.5 text-[#506557] hover:bg-[#e4eddd]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSaveItem} className="p-6 space-y-4">
              {modalEntity === "pipes" && (
                <>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className={labelCls}>Material Type</label>
                      <select
                        value={String(formState.materialType || "GI Pipe")}
                        onChange={(e) =>
                          setFormState({ ...formState, materialType: e.target.value })
                        }
                        className={inputCls}
                      >
                        <option value="GI Pipe">GI Pipe</option>
                        <option value="MS Pipe">MS Pipe</option>
                      </select>
                    </div>
                    <div>
                      <label className={labelCls}>Usage Role</label>
                      <select
                        value={String(formState.usageRole || "Main Column")}
                        onChange={(e) =>
                          setFormState({ ...formState, usageRole: e.target.value })
                        }
                        className={inputCls}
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
                    <label className={labelCls}>Pipe Display Name</label>
                    <input
                      type="text"
                      required
                      placeholder='e.g. GI Pipe 2" (60mm OD)'
                      value={String(formState.name || "")}
                      onChange={(e) =>
                        setFormState({ ...formState, name: e.target.value })
                      }
                      className={inputCls}
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                    <div>
                      <label className={labelCls}>OD (mm)</label>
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
                        className={inputCls}
                      />
                    </div>
                    <div>
                      <label className={labelCls}>Wall (mm)</label>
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
                        className={inputCls}
                      />
                    </div>
                    <div>
                      <label className={labelCls}>Length (m)</label>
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
                        className={inputCls}
                      />
                    </div>
                    <div>
                      <label className={labelCls}>Wt/m (kg)</label>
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
                        className={inputCls}
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className={labelCls}>Pricing Unit</label>
                      <select
                        value={String(formState.unit || "pcs")}
                        onChange={(e) =>
                          setFormState({ ...formState, unit: e.target.value })
                        }
                        className={inputCls}
                      >
                        <option value="pcs">pcs (per 6m pipe)</option>
                        <option value="meter">meter</option>
                        <option value="kg">kg</option>
                      </select>
                    </div>
                    <div>
                      <label className={labelCls}>Rate (NPR)</label>
                      <input
                        type="number"
                        step="any"
                        required
                        value={Number(formState.rateNPR ?? 0)}
                        onChange={(e) =>
                          setFormState({ ...formState, rateNPR: Number(e.target.value) })
                        }
                        className={inputCls}
                      />
                    </div>
                  </div>
                </>
              )}

              {modalEntity === "polymers" && (
                <>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className={labelCls}>Polymer Category</label>
                      <select
                        value={String(formState.polymerCategory || "UV Polymer")}
                        onChange={(e) => {
                          const cat = e.target.value;
                          setFormState({
                            ...formState,
                            polymerCategory: cat,
                            specUnit: cat === "Seal Polymer" ? "GSM" : "micron",
                          });
                        }}
                        className={inputCls}
                      >
                        <option value="UV Polymer">UV Polymer (micron)</option>
                        <option value="Seal Polymer">Seal Polymer (GSM)</option>
                      </select>
                    </div>
                    <div>
                      <label className={labelCls}>Spec Unit</label>
                      <select
                        value={String(formState.specUnit || "micron")}
                        onChange={(e) =>
                          setFormState({ ...formState, specUnit: e.target.value })
                        }
                        className={inputCls}
                      >
                        <option value="micron">micron</option>
                        <option value="GSM">GSM</option>
                      </select>
                    </div>
                  </div>
                  <div>
                    <label className={labelCls}>Polymer Film Name</label>
                    <input
                      type="text"
                      required
                      value={String(formState.name || "")}
                      onChange={(e) =>
                        setFormState({ ...formState, name: e.target.value })
                      }
                      className={inputCls}
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                    <div>
                      <label className={labelCls}>
                        Grade ({String(formState.specUnit || "micron")})
                      </label>
                      <input
                        type="number"
                        required
                        value={Number(formState.specValue ?? formState.thicknessMicron ?? 200)}
                        onChange={(e) => {
                          const val = Number(e.target.value);
                          setFormState({
                            ...formState,
                            specValue: val,
                            thicknessMicron: Math.round(val),
                          });
                        }}
                        className={inputCls}
                      />
                    </div>
                    <div>
                      <label className={labelCls}>Width (m)</label>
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
                        className={inputCls}
                      />
                    </div>
                    <div>
                      <label className={labelCls}>Warranty</label>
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
                        className={inputCls}
                      />
                    </div>
                    <div>
                      <label className={labelCls}>Rate/m²</label>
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
                        className={inputCls}
                      />
                    </div>
                  </div>
                  <div>
                    <label className={labelCls}>Notes</label>
                    <textarea
                      rows={2}
                      value={String(formState.description || "")}
                      onChange={(e) =>
                        setFormState({ ...formState, description: e.target.value })
                      }
                      className={inputCls}
                    />
                  </div>
                </>
              )}

              {modalEntity === "sensors" && (
                <>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className={labelCls}>Code (UPPER_SNAKE)</label>
                      <input
                        type="text"
                        required
                        placeholder="e.g. TEMP_SENSOR"
                        value={String(formState.code || "")}
                        onChange={(e) =>
                          setFormState({
                            ...formState,
                            code: e.target.value.toUpperCase().replace(/[^A-Z0-9_]/g, ""),
                          })
                        }
                        className={`${inputCls} font-mono`}
                      />
                    </div>
                    <div>
                      <label className={labelCls}>Category</label>
                      <select
                        value={String(formState.category || "Climate")}
                        onChange={(e) =>
                          setFormState({ ...formState, category: e.target.value })
                        }
                        className={inputCls}
                      >
                        <option value="Climate">Climate</option>
                        <option value="Soil">Soil</option>
                        <option value="Control">Control</option>
                      </select>
                    </div>
                  </div>
                  <div>
                    <label className={labelCls}>Sensor Name</label>
                    <input
                      type="text"
                      required
                      value={String(formState.name || "")}
                      onChange={(e) =>
                        setFormState({ ...formState, name: e.target.value })
                      }
                      className={inputCls}
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className={labelCls}>Unit</label>
                      <select
                        value={String(formState.unit || "pcs")}
                        onChange={(e) =>
                          setFormState({ ...formState, unit: e.target.value })
                        }
                        className={inputCls}
                      >
                        <option value="pcs">pcs</option>
                        <option value="set">set</option>
                      </select>
                    </div>
                    <div>
                      <label className={labelCls}>Default Rate (NPR)</label>
                      <input
                        type="number"
                        step="any"
                        required
                        value={Number(formState.rateNPR ?? 3000)}
                        onChange={(e) =>
                          setFormState({ ...formState, rateNPR: Number(e.target.value) })
                        }
                        className={inputCls}
                      />
                    </div>
                  </div>
                  <div>
                    <label className={labelCls}>Description</label>
                    <textarea
                      rows={2}
                      value={String(formState.description || "")}
                      onChange={(e) =>
                        setFormState({ ...formState, description: e.target.value })
                      }
                      className={inputCls}
                    />
                  </div>
                </>
              )}

              {modalEntity === "meshes" && (
                <>
                  <div>
                    <label className={labelCls}>Mesh / जाली Name</label>
                    <input
                      type="text"
                      required
                      value={String(formState.name || "")}
                      onChange={(e) =>
                        setFormState({ ...formState, name: e.target.value })
                      }
                      className={inputCls}
                    />
                  </div>
                  <div className="grid grid-cols-3 gap-3">
                    <div>
                      <label className={labelCls}>Category</label>
                      <select
                        value={String(formState.meshCategory || "Insect Net")}
                        onChange={(e) =>
                          setFormState({ ...formState, meshCategory: e.target.value })
                        }
                        className={inputCls}
                      >
                        <option value="Insect Net">Insect Net</option>
                        <option value="Shade Net">Shade Net</option>
                      </select>
                    </div>
                    <div>
                      <label className={labelCls}>Roll Width (m)</label>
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
                        className={inputCls}
                      />
                    </div>
                    <div>
                      <label className={labelCls}>Rate/m² (NPR)</label>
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
                        className={inputCls}
                      />
                    </div>
                  </div>
                  <div>
                    <label className={labelCls}>Notes</label>
                    <textarea
                      rows={2}
                      value={String(formState.description || "")}
                      onChange={(e) =>
                        setFormState({ ...formState, description: e.target.value })
                      }
                      className={inputCls}
                    />
                  </div>
                </>
              )}

              {modalEntity === "accessories" && (
                <>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className={labelCls}>Code (UPPER_SNAKE)</label>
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
                        className={`${inputCls} font-mono`}
                      />
                    </div>
                    <div>
                      <label className={labelCls}>Unit</label>
                      <select
                        value={String(formState.unit || "pcs")}
                        onChange={(e) =>
                          setFormState({ ...formState, unit: e.target.value })
                        }
                        className={inputCls}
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
                    <label className={labelCls}>Accessory Name</label>
                    <input
                      type="text"
                      required
                      value={String(formState.name || "")}
                      onChange={(e) =>
                        setFormState({ ...formState, name: e.target.value })
                      }
                      className={inputCls}
                    />
                  </div>
                  <div className="grid grid-cols-3 gap-3">
                    <div>
                      <label className={labelCls}>Formula Rule</label>
                      <select
                        value={String(formState.defaultFormulaRule || "CUSTOM_FIXED")}
                        onChange={(e) =>
                          setFormState({
                            ...formState,
                            defaultFormulaRule: e.target.value,
                          })
                        }
                        className={inputCls}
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
                      <label className={labelCls}>Multiplier</label>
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
                        className={inputCls}
                      />
                    </div>
                    <div>
                      <label className={labelCls}>Rate (NPR)</label>
                      <input
                        type="number"
                        step="any"
                        required
                        value={Number(formState.rateNPR ?? 0)}
                        onChange={(e) =>
                          setFormState({ ...formState, rateNPR: Number(e.target.value) })
                        }
                        className={inputCls}
                      />
                    </div>
                  </div>
                </>
              )}

              {modalEntity === "drips" && (
                <>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className={labelCls}>Code (UPPER_SNAKE)</label>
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
                        className={`${inputCls} font-mono`}
                      />
                    </div>
                    <div>
                      <label className={labelCls}>Category</label>
                      <select
                        value={String(formState.category || "Lateral")}
                        onChange={(e) =>
                          setFormState({ ...formState, category: e.target.value })
                        }
                        className={inputCls}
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
                    <label className={labelCls}>Component Name</label>
                    <input
                      type="text"
                      required
                      value={String(formState.name || "")}
                      onChange={(e) =>
                        setFormState({ ...formState, name: e.target.value })
                      }
                      className={inputCls}
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className={labelCls}>Unit</label>
                      <select
                        value={String(formState.unit || "meter")}
                        onChange={(e) =>
                          setFormState({ ...formState, unit: e.target.value })
                        }
                        className={inputCls}
                      >
                        <option value="meter">meter</option>
                        <option value="pcs">pcs</option>
                        <option value="set">set</option>
                      </select>
                    </div>
                    <div>
                      <label className={labelCls}>Rate (NPR)</label>
                      <input
                        type="number"
                        step="any"
                        required
                        value={Number(formState.rateNPR ?? 0)}
                        onChange={(e) =>
                          setFormState({ ...formState, rateNPR: Number(e.target.value) })
                        }
                        className={inputCls}
                      />
                    </div>
                  </div>
                </>
              )}

              <div className="flex justify-end gap-2.5 pt-4 border-t border-[#e5ebe0]">
                <button
                  type="button"
                  onClick={() => setModalEntity(null)}
                  className="rounded-full border border-[#cbd9c9] px-5 py-2.5 text-sm font-bold text-[#506557] hover:bg-[#f6f4ec]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={busy}
                  className="inline-flex items-center gap-2 rounded-full bg-[#153d2b] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#287a50] disabled:opacity-60"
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
