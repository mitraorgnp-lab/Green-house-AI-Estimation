"use client";

import React, { useEffect, useState } from "react";
import {
  Building2, CheckCircle2, CircleDot, Droplets, Edit3, Grid2X2, Layers,
  Package, Plus, Radio, RotateCcw, Save, Settings2, Trash2, X, type LucideIcon,
} from "lucide-react";
import { SectionHeading } from "./SectionHeading";
import { useLanguage } from "./LanguageProvider";
import { loadLocalCatalog, resetLocalCatalog, saveLocalCatalog } from "@/lib/local-store";
import { formatNPR } from "@/lib/nepal-format";
import { translateCatalogItemName } from "@/lib/nepal-i18n";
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

const inputCls = "ae-field";
const labelCls = "ae-label";

export function MasterDataManager({
  initialCatalog,
  databaseConnected = true,
}: MasterDataManagerProps) {
  const { lang, tr } = useLanguage();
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

  const tabs: Array<{ id: MasterTab; label: string; spec?: string; icon: LucideIcon; count?: number }> = [
    { id: "pipes", icon: CircleDot, label: tr("Pipes", "पाइप"), spec: "MS/GI", count: catalog.pipes.length },
    { id: "polymers", icon: Layers, label: tr("Polymer", "पोलिमर"), spec: "GSM/Micron", count: catalog.polymers.length },
    { id: "meshes", icon: Grid2X2, label: tr("Jali / Mesh", "जाली / नेट"), count: catalog.meshes.length },
    { id: "accessories", icon: Package, label: tr("Accessories", "एक्सेसरीज"), count: catalog.accessories.length },
    { id: "drips", icon: Droplets, label: tr("Drip Irrigation", "थोपा सिँचाइ"), count: catalog.drips.length },
    { id: "sensors", icon: Radio, label: tr("Sensors", "सेन्सर"), count: catalog.sensors?.length ?? 0 },
    { id: "settings", icon: Settings2, label: tr("Agent Defaults & VAT", "डिफल्ट दर र भ्याट") },
  ];

  const filteredPipes =
    pipeFilter === "ALL"
      ? catalog.pipes
      : catalog.pipes.filter((p) => p.materialType === pipeFilter);

  return (
    <main className="workspace-page rates-page">
      <div className="workspace-toolbar">
        <div>
          <h1>{tr("Admin Rates", "दररेट व्यवस्थापन")}</h1>
          {!databaseConnected && (
            <p className="workspace-note">
              {tr(
                "Rates and VAT defaults are saved in this browser for Estimation Agent and Full BOQ.",
                "दररेट र भ्याट डिफल्टहरू यही ब्राउजरमा सुरक्षित हुन्छन् र इस्टिमेसन तथा पूर्ण BOQ मा लागू हुन्छन्।"
              )}
            </p>
          )}
        </div>
        <div className="workspace-actions">
          {!databaseConnected && (
            <button
              type="button"
              onClick={handleResetDefaults}
              className="ae-button"
            >
              <RotateCcw className="h-4 w-4" />
              {tr("Reset Defaults", "डिफल्ट रिसेट")}
            </button>
          )}
          {activeTab !== "settings" && (
            <button
              type="button"
              onClick={() => openAddModal(activeTab)}
              className="ae-button ae-primary"
            >
              <Plus className="h-4 w-4" />
              {tr("Add Item", "नयाँ सामग्री थप्नुहोस्")}
            </button>
          )}
        </div>
      </div>

      {/* Toast */}
      {toast && (
        <div
          className={`rates-toast flex items-center gap-2.5 rounded-lg border px-4 py-3 font-medium ${
            toast.type === "success"
              ? "border-[#c0d5bc] bg-[#e4eddd] text-[#153d2b]"
              : "border-[#f2c6be] bg-[#fdf2f0] text-[#991b1b]"
          }`}
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{toast.text}</span>
        </div>
      )}

      <nav className="ae-index workspace-index" aria-label={tr("Material catalogue", "सामग्री सूची")}>
        <h2>{tr("Material Catalogue", "सामग्री सूची")}</h2>
        {tabs.map(({ id, icon: Icon, label, spec, count }) => (
          <button
            key={id}
            type="button"
            onClick={() => setActiveTab(id)}
            aria-current={activeTab === id ? "true" : undefined}
          >
            <Icon size={17} aria-hidden />
            <span>{label}{spec && <span className="rates-spec"> ({spec})</span>}</span>
            {count !== undefined && <span className="rates-count">{count}</span>}
          </button>
        ))}
      </nav>

      {/* TAB 1: PIPE MASTER */}
      {activeTab === "pipes" && (
        <div className="workspace-panel">
          <div className="workspace-filters">
            <div className="ae-modes" role="group" aria-label={tr("Pipe material", "पाइप प्रकार")}>
              {(["ALL", "GI Pipe", "MS Pipe"] as const).map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setPipeFilter(f)}
                  aria-pressed={pipeFilter === f}
                >
                  {f === "ALL" ? tr("All Pipes", "सबै पाइप") : translateCatalogItemName(f, lang)}
                </button>
              ))}
            </div>
            <p className="text-xs text-[#68766a]">
              {tr(
                "Standard length 6.0m · Supports per-piece, per-meter, or per-kg pricing",
                "मानक लम्बाइ ६.० मि. · प्रति थान, मिटर वा के.जी. दर समर्थन"
              )}
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="workspace-table">
              <thead>
                <tr>
                  <th scope="col">{tr("Material", "प्रकार")}</th>
                  <th scope="col">{tr("Pipe Specification", "पाइप विवरण")}</th>
                  <th scope="col">{tr("Role", "उपयोग")}</th>
                  <th scope="col" className="text-right">{tr("OD × Wall (mm)", "OD × मोटाइ (मि.मि.)")}</th>
                  <th scope="col" className="text-right">{tr("Length", "लम्बाइ")}</th>
                  <th scope="col" className="text-right">{tr("Weight/m", "तौल/मि.")}</th>
                  <th scope="col" className="text-right">{tr("Rate (NPR)", "दर (रू.)")}</th>
                  <th scope="col" className="text-right">{tr("Actions", "कार्य")}</th>
                </tr>
              </thead>
              <tbody>
                {filteredPipes.map((pipe) => (
                  <tr key={pipe.id}>
                    <td data-label="Material">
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
                    <td data-label="Pipe Specification" className="font-semibold text-[#153d2b]">{pipe.name}</td>
                    <td data-label="Role" className="text-[#506557]">{pipe.usageRole}</td>
                    <td data-label="OD × Wall (mm)" className="text-right tabular-nums text-[#506557]">
                      {pipe.outerDiameterMm} × {pipe.thicknessMm}
                    </td>
                    <td data-label="Length" className="text-right tabular-nums text-[#506557]">
                      {pipe.standardLengthM.toFixed(1)}m
                    </td>
                    <td data-label="Weight/m" className="text-right tabular-nums text-[#506557]">
                      {pipe.weightPerMeterKg.toFixed(2)} kg
                    </td>
                    <td data-label="Rate (NPR)" className="text-right font-semibold tabular-nums text-[#287a50]">
                      {formatNPR(pipe.rateNPR, { decimals: 0 })}{" "}
                      <span className="font-normal text-[#718073]">/{pipe.unit}</span>
                    </td>
                    <td data-label="Actions" className="text-right">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openEditModal("pipes", pipe)}
                          className="workspace-icon"
                          title="Edit"
                        >
                          <Edit3 className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteItem("pipes", pipe.id, pipe.name)}
                          className="workspace-icon workspace-delete"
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
        <div className="workspace-panel">
          <div className="overflow-x-auto">
            <table className="workspace-table">
              <thead>
                <tr>
                  <th scope="col">Category</th>
                  <th scope="col">Polymer Film</th>
                  <th scope="col" className="text-right">Grade / Unit</th>
                  <th scope="col" className="text-right">Roll Width</th>
                  <th scope="col" className="text-right">Warranty</th>
                  <th scope="col" className="text-right">Rate (NPR)</th>
                  <th scope="col" className="text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {catalog.polymers.map((poly) => {
                  const cat =
                    poly.polymerCategory ||
                    (poly.specUnit === "GSM" ? "Seal Polymer" : "UV Polymer");
                  const specVal = poly.specValue ?? poly.thicknessMicron;
                  const specUnit =
                    poly.specUnit || (cat === "Seal Polymer" ? "GSM" : "micron");
                  return (
                    <tr key={poly.id}>
                      <td data-label="Category">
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
                      <td data-label="Polymer Film" className="font-semibold text-[#153d2b]">{poly.name}</td>
                      <td data-label="Grade / Unit" className="text-right font-mono text-xs font-semibold text-[#506557]">
                        {specVal} {specUnit}
                      </td>
                      <td data-label="Roll Width" className="text-right tabular-nums text-[#506557]">
                        {poly.rollWidthM} m
                      </td>
                      <td data-label="Warranty" className="text-right tabular-nums text-[#506557]">
                        {poly.warrantyYears} yrs
                      </td>
                      <td data-label="Rate (NPR)" className="text-right font-semibold tabular-nums text-[#287a50]">
                        {formatNPR(poly.ratePerSqmNPR, { decimals: 0 })}{" "}
                        <span className="font-normal text-[#718073]">/m²</span>
                      </td>
                      <td data-label="Actions" className="text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => openEditModal("polymers", poly)}
                            className="workspace-icon"
                            title="Edit"
                          >
                            <Edit3 className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteItem("polymers", poly.id, poly.name)}
                            className="workspace-icon workspace-delete"
                            title="Delete"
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
        <div className="workspace-panel">
          <div className="overflow-x-auto">
            <table className="workspace-table">
              <thead>
                <tr>
                  <th scope="col">Mesh / जाली Type</th>
                  <th scope="col">Category</th>
                  <th scope="col" className="text-right">Roll Width</th>
                  <th scope="col" className="text-right">Rate (NPR)</th>
                  <th scope="col">Notes</th>
                  <th scope="col" className="text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {catalog.meshes.map((mesh) => (
                  <tr key={mesh.id}>
                    <td data-label="Mesh / जाली Type" className="font-semibold text-[#153d2b]">{mesh.name}</td>
                    <td data-label="Category">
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
                    <td data-label="Roll Width" className="text-right tabular-nums text-[#506557]">
                      {mesh.rollWidthM} m
                    </td>
                    <td data-label="Rate (NPR)" className="text-right font-semibold tabular-nums text-[#287a50]">
                      {formatNPR(mesh.ratePerSqmNPR, { decimals: 0 })}{" "}
                      <span className="font-normal text-[#718073]">/m²</span>
                    </td>
                    <td data-label="Notes" className="text-xs leading-5 text-[#718073] max-w-xs">
                      {mesh.description || "—"}
                    </td>
                    <td data-label="Actions" className="text-right">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openEditModal("meshes", mesh)}
                          className="workspace-icon"
                          title="Edit"
                        >
                          <Edit3 className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteItem("meshes", mesh.id, mesh.name)}
                          className="workspace-icon workspace-delete"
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

      {/* TAB 4: COVERING ACCESSORIES */}
      {activeTab === "accessories" && (
        <div className="workspace-panel">
          <div className="overflow-x-auto">
            <table className="workspace-table">
              <thead>
                <tr>
                  <th scope="col">Code</th>
                  <th scope="col">Accessory</th>
                  <th scope="col">Unit</th>
                  <th scope="col">Formula Rule</th>
                  <th scope="col" className="text-right">Multiplier</th>
                  <th scope="col" className="text-right">Rate (NPR)</th>
                  <th scope="col" className="text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {catalog.accessories.map((acc) => (
                  <tr key={acc.id}>
                    <td data-label="Code" className="font-mono text-xs text-[#68766a]">
                      {acc.code}
                    </td>
                    <td data-label="Accessory" className="font-semibold text-[#153d2b]">{acc.name}</td>
                    <td data-label="Unit" className="text-[#506557]">{acc.unit}</td>
                    <td data-label="Formula Rule">
                      <span className="rounded-lg bg-[#f1f5ed] px-2.5 py-1 font-mono text-[11px] text-[#47704f]">
                        {acc.defaultFormulaRule}
                      </span>
                    </td>
                    <td data-label="Multiplier" className="text-right tabular-nums text-[#506557]">
                      {acc.formulaMultiplier}×
                    </td>
                    <td data-label="Rate (NPR)" className="text-right font-semibold tabular-nums text-[#287a50]">
                      {formatNPR(acc.rateNPR, { decimals: 0 })}{" "}
                      <span className="font-normal text-[#718073]">/{acc.unit}</span>
                    </td>
                    <td data-label="Actions" className="text-right">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openEditModal("accessories", acc)}
                          className="workspace-icon"
                          title="Edit"
                        >
                          <Edit3 className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteItem("accessories", acc.id, acc.name)}
                          className="workspace-icon workspace-delete"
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

      {/* TAB 5: DRIP IRRIGATION */}
      {activeTab === "drips" && (
        <div className="workspace-panel">
          <div className="overflow-x-auto">
            <table className="workspace-table">
              <thead>
                <tr>
                  <th scope="col">Code</th>
                  <th scope="col">Drip Component</th>
                  <th scope="col">Category</th>
                  <th scope="col">Unit</th>
                  <th scope="col" className="text-right">Rate (NPR)</th>
                  <th scope="col" className="text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {catalog.drips.map((d) => (
                  <tr key={d.id}>
                    <td data-label="Code" className="font-mono text-xs text-[#68766a]">{d.code}</td>
                    <td data-label="Drip Component" className="font-semibold text-[#153d2b]">{d.name}</td>
                    <td data-label="Category">
                      <span className="inline-flex rounded-full bg-[#eaf1e6] px-2.5 py-0.5 text-xs font-bold text-[#244b32]">
                        {d.category}
                      </span>
                    </td>
                    <td data-label="Unit" className="text-[#506557]">{d.unit}</td>
                    <td data-label="Rate (NPR)" className="text-right font-semibold tabular-nums text-[#287a50]">
                      {formatNPR(d.rateNPR, { decimals: 0 })}{" "}
                      <span className="font-normal text-[#718073]">/{d.unit}</span>
                    </td>
                    <td data-label="Actions" className="text-right">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openEditModal("drips", d)}
                          className="workspace-icon"
                          title="Edit"
                        >
                          <Edit3 className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteItem("drips", d.id, d.name)}
                          className="workspace-icon workspace-delete"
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

      {/* TAB 5B: SENSORS MASTER */}
      {activeTab === "sensors" && (
        <div className="workspace-panel">
          <div className="overflow-x-auto">
            <table className="workspace-table">
              <thead>
                <tr>
                  <th scope="col">Code</th>
                  <th scope="col">Sensor / Controller Name</th>
                  <th scope="col">Category</th>
                  <th scope="col">Unit</th>
                  <th scope="col" className="text-right">Default Rate (NPR)</th>
                  <th scope="col" className="text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {(catalog.sensors ?? []).map((s) => (
                  <tr key={s.id}>
                    <td data-label="Code" className="font-mono text-xs text-[#68766a]">{s.code}</td>
                    <td data-label="Sensor / Controller Name" className="font-semibold text-[#153d2b]">{s.name}</td>
                    <td data-label="Category">
                      <span className="inline-flex rounded-full bg-[#eaf1e6] px-2.5 py-0.5 text-xs font-bold text-[#244b32]">
                        {s.category}
                      </span>
                    </td>
                    <td data-label="Unit" className="text-[#506557]">{s.unit}</td>
                    <td data-label="Default Rate (NPR)" className="text-right font-semibold tabular-nums text-[#287a50]">
                      {formatNPR(s.rateNPR, { decimals: 0 })}{" "}
                      <span className="font-normal text-[#718073]">/{s.unit}</span>
                    </td>
                    <td data-label="Actions" className="text-right">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openEditModal("sensors", s)}
                          className="workspace-icon"
                          title="Edit"
                        >
                          <Edit3 className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteItem("sensors", s.id, s.name)}
                          className="workspace-icon workspace-delete"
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

      {/* TAB 6: COMPANY & TAX SETTINGS */}
      {activeTab === "settings" && (
        <form onSubmit={handleSaveSettings} className="rates-settings">
          <div className="ae-section">
            <SectionHeading icon={Building2}>Company Profile &amp; PAN/VAT</SectionHeading>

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

          <div className="ae-section">
            <SectionHeading icon={Settings2}>Logistics, Wastage &amp; Nepal VAT</SectionHeading>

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
                className="ae-button ae-primary"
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
        <div className="rates-overlay">
          <div className="rates-dialog" role="dialog" aria-labelledby="record-title">
            <div className="flex items-center justify-between border-b border-[#e2e8e4] px-5 py-3">
              <h3 id="record-title" className="text-base font-semibold">
                {editingId ? "Edit Catalogue Record" : "Add New Catalogue Record"}
              </h3>
              <button
                type="button"
                onClick={() => setModalEntity(null)}
                className="workspace-icon"
                aria-label="Close"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSaveItem} className="space-y-4">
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
                  className="ae-button"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={busy}
                  className="ae-button ae-primary"
                >
                  <Save className="h-4 w-4" />
                  {busy ? "Saving..." : "Save Record"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </main>
  );
}
