"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Box,
  Check,
  ChevronRight,
  ClipboardList,
  Cog,
  Cpu,
  Droplet,
  Droplets as IrrigationIcon,
  FileText,
  FlaskConical,
  Grid2X2 as NetIcon,
  Images,
  LandPlot,
  Leaf,
  MapPin,
  Minus,
  Plus,
  Printer,
  RadioTower as EquipmentIcon,
  ReceiptText as CostsIcon,
  RotateCcw,
  Ruler,
  Settings2,
  SlidersHorizontal,
  Sprout as SoilIcon,
  Sun as LightIcon,
  Thermometer,
  UserRound,
  Warehouse as RoofIcon,
  Wind as AirIcon,
} from "lucide-react";
import {
  calculateAgentEstimation,
  type AgentSpecTier,
  type AgentTopShape,
  type SelectedSensorQty,
} from "@/lib/agent-calculator";
import {
  loadStructuralOverrides,
  type StructuralOverrideState,
} from "@/lib/calc-overrides";
import { loadLocalCatalog, saveLocalCatalog } from "@/lib/local-store";
import {
  getLocalUnitsForDistrict,
  lookupNbc105SeismicZoneZ,
} from "@/lib/nbc105-2025-local-units";
import {
  formatNPR,
  NEPAL_DISTRICTS,
  sqmToKatthaString,
  sqmToRopaniAanaString,
} from "@/lib/nepal-format";
import { runPreliminaryStructuralChecks } from "@/lib/structural-check";
import type { MasterCatalog, PipeMaterialType } from "@/lib/types";
import { AgentGreenhouseVisual } from "./AgentGreenhouseVisual";
import { EngineeringEstimate3Page } from "./EngineeringEstimate3Page";
import { NumericInput } from "./NumericInput";
import { SectionHeading } from "./SectionHeading";

const sensorIcons = new Map([
  ["TEMP_SENSOR", Thermometer],
  ["HUMIDITY_SENSOR", Droplet],
  ["SOIL_MOISTURE", SoilIcon],
  ["LIGHT_LUX", LightIcon],
  ["CO2_SENSOR", AirIcon],
  ["CLIMATE_HUB", Cpu],
]);

function ChoiceCheck({ active }: { active: boolean }) {
  return (
    <span className="ae-choice-check" aria-hidden="true">
      {active && <Check size={12} strokeWidth={3} />}
    </span>
  );
}

interface AgentEstimationStudioProps {
  initialCatalog: MasterCatalog;
  databaseConnected: boolean;
}

const inputCls = "ae-field";
const labelCls = "ae-label";

const sections = [
  { id: "customer", label: "Customer & Site", icon: UserRound },
  { id: "dimensions", label: "Dimensions & Beds", icon: Ruler },
  { id: "roof", label: "Roof & Polymer", icon: RoofIcon },
  { id: "net", label: "Sidewall & Net", icon: NetIcon },
  { id: "irrigation", label: "Irrigation & Automation", icon: IrrigationIcon },
  { id: "sensors", label: "Sensors & Equipment", icon: EquipmentIcon },
  { id: "costs", label: "Misc. Costs & VAT", icon: CostsIcon },
  { id: "quotation", label: "Quotation", icon: FileText },
];

function SectionNavigation({ total }: { total: string }) {
  const [active, setActive] = useState("customer");
  const index = React.useRef<HTMLElement>(null);

  useEffect(() => {
    const nav = index.current;
    const link = nav?.querySelector<HTMLElement>("[aria-current]");
    if (nav && link && nav.scrollWidth > nav.clientWidth) {
      nav.scrollLeft = link.offsetLeft - (nav.clientWidth - link.offsetWidth) / 2;
    }
  }, [active]);

  useEffect(() => {
    const targets = sections.map(({ id }) => document.getElementById(id));
    // The desktop quotation scrolls inside the preview, independently of the form.
    const update = () => {
      const current = targets.filter((el) =>
        el && (el.id !== "quotation" || window.innerWidth < 960) &&
        el.getBoundingClientRect().top <= Math.max(180, window.innerHeight * 0.26)
      ).pop();
      setActive(current?.id ?? "customer");
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, []);

  return (
    <div className="ae-rail">
      <nav ref={index} aria-label="Configuration sections" className="ae-index">
        <h2>Configuration</h2>
        {sections.map(({ id, label, icon: Icon }) => (
          <a key={id} href={"#" + id} aria-current={active === id ? "location" : undefined}>
            <Icon size={18} aria-hidden />
            {label}
            <ChevronRight className="ae-current" size={15} aria-hidden />
          </a>
        ))}
      </nav>
      <a className="ae-mobile-total" href="#quotation">
        <span>Total Price</span>
        <strong>{total}</strong>
        <ChevronRight size={17} aria-hidden />
      </a>
      <div className="ae-guide">
        <h2><Leaf size={17} aria-hidden />Field Agent Estimator</h2>
        <p>
          Enter site size to auto-calculate dams (ड्याङ), steel pipes, M15 मसला piers,
          polymer cover (GSM/micron), jali, sensors, lumpsum, and print an official Aagami paper bill.
        </p>
      </div>
    </div>
  );
}

function PanBoxes({ pan }: { pan?: string }) {
  const digits = (pan || "").trim().slice(0, 9).padEnd(9, " ").split("");
  return (
    <span className="inline-flex items-center">
      {digits.map((ch, i) => (
        <span
          key={i}
          className="inline-flex h-6 w-5 items-center justify-center border border-[#1b2821] -ml-[1px] first:ml-0 bg-white font-mono text-xs font-bold text-[#111815]"
        >
          {ch.trim()}
        </span>
      ))}
    </span>
  );
}

export function AgentEstimationStudio({
  initialCatalog,
  databaseConnected,
}: AgentEstimationStudioProps) {
  const [catalog, setCatalog] = useState<MasterCatalog>(initialCatalog);
  const [viewMode, setViewMode] = useState<
    "estimator" | "paper-bill" | "eng-estimate"
  >("estimator");
  const [visualTab, setVisualTab] = useState<"3d" | "photo">("3d");
  const [captured3DSnapshot, setCaptured3DSnapshot] = useState<string | null>(null);
  const [showAdminDrawer, setShowAdminDrawer] = useState(false);
  const [savingAdmin, setSavingAdmin] = useState(false);
  const [adminToast, setAdminToast] = useState<string | null>(null);

  useEffect(() => {
    if (databaseConnected) return;
    setCatalog(loadLocalCatalog(initialCatalog));
  }, [databaseConnected, initialCatalog]);

  // Customer & Site Details (Unique projectId prevents cross-customer setting bleed)
  const [projectId, setProjectId] = useState("01");
  const [customerName, setCustomerName] = useState("");
  const [customerPan, setCustomerPan] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [location, setLocation] = useState("Kaski");
  const [localUnit, setLocalUnit] = useState("Pokhara Lekhnath Mahanagarpalika");
  const [siteLocality, setSiteLocality] = useState("Ward 17, Birauta");
  const [calcOverrides, setCalcOverrides] =
    useState<Partial<StructuralOverrideState> | null>(null);
  const [billRemarks, setBillRemarks] = useState(
    "50% advance with order confirmation, 40% upon material delivery at site, 10% after completion. Foundation pit excavation & M15 concrete included per CC-01 unless excluded in writing; electric power supply & site leveling by client. Verify Nepal IRD VAT applicability before issuing tax invoice."
  );

  // Dimensions & Dams
  const [lengthM, setLengthM] = useState(24);
  const [widthM, setWidthM] = useState(8);
  const [gutterHeightM, setGutterHeightM] = useState(3.0);
  const [useSlope45, setUseSlope45] = useState(true);
  const [ridgeHeightM, setRidgeHeightM] = useState(4.66);
  const [columnSpacingM, setColumnSpacingM] = useState(3.0);
  const [damWidthM, setDamWidthM] = useState(
    initialCatalog.settings.defaultDamWidthM ?? 1.0
  );
  const [damGapCm, setDamGapCm] = useState(
    initialCatalog.settings.defaultDamGapCm ?? 40
  );

  // Top Shape, Spec Tier, Pipe & Polymer
  const [specTier, setSpecTier] = useState<AgentSpecTier>("low-cost-tunnel");
  const [pierShape, setPierShape] = useState<"square" | "circular">("square");
  const [pierDiameterOrWidthM, setPierDiameterOrWidthM] = useState<number>(0.3);
  const [pierDepthM, setPierDepthM] = useState<number>(0.6);
  const [topVentHeightM, setTopVentHeightM] = useState<number>(0);
  const [topShape, setTopShape] = useState<AgentTopShape>("Curve");
  const [pipeMaterialType, setPipeMaterialType] =
    useState<PipeMaterialType>("GI Pipe");

  const applySpecTier = (tier: AgentSpecTier) => {
    setSpecTier(tier);
    if (tier === "govt-nvgh-2081") {
      setPierShape("circular");
      setPierDiameterOrWidthM(0.45);
      setPierDepthM(0.9);
      setTopVentHeightM(0.9);
      if (jaliId === "NONE") {
        const mesh40 =
          catalog.meshes.find((m) => m.isActive && m.name.includes("40")) ??
          catalog.meshes.find((m) => m.isActive);
        if (mesh40) setJaliId(mesh40.id);
      }
    } else {
      setPierShape("square");
      setPierDiameterOrWidthM(0.3);
      setPierDepthM(0.6);
      setTopVentHeightM(0);
    }
  };
  const [polymerFamily, setPolymerFamily] = useState<"UV Polymer" | "Seal Polymer">(
    "UV Polymer"
  );

  const familyPolymers = useMemo(
    () =>
      catalog.polymers.filter((p) => {
        const cat =
          p.polymerCategory ||
          (p.specUnit === "GSM" ? "Seal Polymer" : "UV Polymer");
        return cat === polymerFamily && p.isActive;
      }),
    [catalog.polymers, polymerFamily]
  );

  const [polymerId, setPolymerId] = useState(
    initialCatalog.polymers.find((p) => p.polymerCategory !== "Seal Polymer")?.id ??
      initialCatalog.polymers[0]?.id ??
      ""
  );

  const handlePolymerFamilyChange = (family: "UV Polymer" | "Seal Polymer") => {
    setPolymerFamily(family);
    const first = catalog.polymers.find((p) => {
      const cat =
        p.polymerCategory ||
        (p.specUnit === "GSM" ? "Seal Polymer" : "UV Polymer");
      return cat === family && p.isActive;
    });
    if (first) setPolymerId(first.id);
  };

  // Jali / Mesh
  const [jaliId, setJaliId] = useState<string>("NONE");
  const [sidewallNetHeightM, setSidewallNetHeightM] = useState(2.0);

  // Irrigation, Motor, Auto Mixture & Sensors
  const [includeIrrigation, setIncludeIrrigation] = useState(true);
  const [dripLinesPerDam, setDripLinesPerDam] = useState(2);
  const [includeMotor, setIncludeMotor] = useState(false);
  const [includeAutoMixture, setIncludeAutoMixture] = useState(false);
  const [selectedSensors, setSelectedSensors] = useState<SelectedSensorQty[]>([]);

  // Lumpsum & VAT
  const [lumpsumNPR, setLumpsumNPR] = useState(10000);
  const [lumpsumNote, setLumpsumNote] = useState(
    "Small irons, थाक्रा (stakes), binding wire & consumables"
  );
  const [includeVat, setIncludeVat] = useState(
    initialCatalog.settings.vatEnabledByDefault ?? true
  );

  const sensorList = catalog.sensors ?? [];
  const getSensorQty = (id: string) =>
    selectedSensors.find((s) => s.sensorId === id)?.qty ?? 0;

  const toggleSensor = (id: string) => {
    setSelectedSensors((prev) => {
      const exists = prev.find((s) => s.sensorId === id);
      if (exists) return prev.filter((s) => s.sensorId !== id);
      return [...prev, { sensorId: id, qty: 1 }];
    });
  };

  const setSensorQty = (id: string, nextQty: number) => {
    if (nextQty <= 0) {
      setSelectedSensors((prev) => prev.filter((s) => s.sensorId !== id));
      return;
    }
    setSelectedSensors((prev) => {
      const exists = prev.find((s) => s.sensorId === id);
      if (exists) {
        return prev.map((s) => (s.sensorId === id ? { ...s, qty: nextQty } : s));
      }
      return [...prev, { sensorId: id, qty: nextQty }];
    });
  };

  const applyAreaPreset = (targetSqm: number) => {
    const exactPresets: Record<number, [number, number]> = {
      100: [20, 5],
      200: [25, 8],
      300: [30, 10],
      500: [25, 20],
    };
    const match = exactPresets[targetSqm];
    if (match) {
      setLengthM(match[0]);
      setWidthM(match[1]);
      return;
    }
    const w = targetSqm <= 120 ? 6 : targetSqm >= 400 ? 16 : 8;
    const l = Math.max(6, Math.round(targetSqm / w));
    setWidthM(w);
    setLengthM(l);
  };

  const districtLocalUnits = useMemo(
    () => getLocalUnitsForDistrict(location),
    [location]
  );

  const districtSeismicMaxZ = useMemo(() => {
    if (districtLocalUnits.length === 0) return 0.35;
    return Math.max(...districtLocalUnits.map((u) => u.z));
  }, [districtLocalUnits]);

  const effectiveLocality = useMemo(
    () => [localUnit.trim(), siteLocality.trim()].filter(Boolean).join(", "),
    [localUnit, siteLocality]
  );

  const seismicLookup = useMemo(
    () => lookupNbc105SeismicZoneZ(location, localUnit),
    [location, localUnit]
  );

  const displayLocation = useMemo(() => {
    const ward = siteLocality.trim();
    const unit = localUnit.trim();
    if (!unit) return ward ? `${ward}, ${location}` : location;
    const shortUnit = unit.split(" ")[0]?.toLowerCase() ?? "";
    if (ward && shortUnit && ward.toLowerCase().includes(shortUnit)) {
      return `${ward}, ${location}`;
    }
    return ward ? `${unit}, ${ward}, ${location}` : `${unit}, ${location}`;
  }, [siteLocality, localUnit, location]);

  const calcStorageKey = `agent:${projectId}:${location}:${localUnit || "district"}`;

  useEffect(() => {
    setCalcOverrides(loadStructuralOverrides(calcStorageKey));
  }, [calcStorageKey, viewMode]);

  const handleCalcOverridesChange = React.useCallback(
    (
      state: StructuralOverrideState,
      _report: unknown,
      isOverridden?: boolean
    ) => {
      setCalcOverrides(isOverridden === false ? null : state);
    },
    []
  );

  const result = useMemo(
    () =>
      calculateAgentEstimation(
        {
          location: displayLocation,
          lengthM,
          widthM,
          gutterHeightM,
          ridgeHeightM,
          roofSlopeDeg: useSlope45 ? 45 : undefined,
          columnSpacingM,
          damWidthM,
          damGapCm,
          specTier,
          pierShape,
          pierDiameterOrWidthM,
          pierDepthM,
          topVentHeightM,
          topShape,
          pipeMaterialType,
          polymerId,
          jaliId,
          sidewallNetHeightM,
          includeIrrigation,
          dripLinesPerDam,
          includeMotor,
          includeAutoMixture,
          selectedSensors,
          lumpsumNPR,
          lumpsumNote,
          includeVat,
        },
        catalog
      ),
    [
      displayLocation,
      lengthM,
      widthM,
      gutterHeightM,
      ridgeHeightM,
      useSlope45,
      columnSpacingM,
      damWidthM,
      damGapCm,
      specTier,
      pierShape,
      pierDiameterOrWidthM,
      pierDepthM,
      topVentHeightM,
      topShape,
      pipeMaterialType,
      polymerId,
      jaliId,
      sidewallNetHeightM,
      includeIrrigation,
      dripLinesPerDam,
      includeMotor,
      includeAutoMixture,
      selectedSensors,
      lumpsumNPR,
      lumpsumNote,
      includeVat,
      catalog,
    ]
  );

  const preliminaryCheck = useMemo(() => {
    const t = result.structuralTakeoff;
    return runPreliminaryStructuralChecks({
      lengthM,
      widthM,
      gutterHeightM,
      ridgeHeightM: result.effectiveRidgeHeightM,
      roofShape: result.topShape === "InverseV" ? "V" : "Curve",
      effectiveBaySpacingM: result.effectiveBaySpacingM,
      numSpansWidth: result.numSpansWidth,
      spanWidthM: result.spanWidthM,
      roofSpanSurfaceLengthM: t.roofSpanArcOrSlopeM,
      purlinLinesPerSpan: Math.round(t.purlinLinesCount / Math.max(1, result.numSpansWidth)),
      foundationDepthM: t.pitDepthM,
      pierShape: t.pierShape,
      pierSizeM: t.pierLengthM,
      pitSizeM: t.pitLengthM,
      topVentHeightM: t.topVentHeightM,
      totalSteelWeightKg: t.installedSteelWeightKg,
      columnPipe: {
        name: t.columnPipeName,
        odMm: t.columnPipeOdMm,
        thicknessMm: t.columnPipeThicknessMm,
      },
      trussPipe: {
        name: t.trussPipeName,
        odMm: t.trussPipeOdMm,
        thicknessMm: t.trussPipeThicknessMm,
      },
      purlinPipe: {
        name: t.purlinPipeName,
        odMm: t.purlinPipeOdMm,
        thicknessMm: t.purlinPipeThicknessMm,
      },
      pipeMaterialType,
      district: location,
      localUnit,
      siteLocality,
      hasSidewallCladding: result.hasJali,
      basicWindSpeedMs: calcOverrides?.windSpeedMs,
      terrainCategory: calcOverrides?.terrainCategory,
      soilBearingKpa: calcOverrides?.soilBearingKpa,
      soilSkinFrictionKpa: calcOverrides?.soilSkinFrictionKpa,
      cropLiveLoadKpa: calcOverrides?.cropLiveLoadKpa,
      steelFyMpa: calcOverrides?.steelFyMpa,
      seismicZoneZ: calcOverrides?.seismicZoneZ,
      soilType: calcOverrides?.soilType,
      importanceFactorI: calcOverrides?.importanceFactorI,
      ductilityFactorRmu: calcOverrides?.ductilityFactorRmu,
      snowLoadKpa: calcOverrides?.snowLoadKpa,
      siteElevationM:
        typeof calcOverrides?.siteElevationM === "number" &&
        calcOverrides.siteElevationM > 0
          ? calcOverrides.siteElevationM
          : undefined,
      cropLoadOnPurlins: calcOverrides?.cropLoadOnPurlins,
      boltDiameterMm: calcOverrides?.boltDiameterMm,
      boltsPerJoint: calcOverrides?.boltsPerJoint,
      weldLegMm: calcOverrides?.weldLegMm,
    });
  }, [
    result,
    lengthM,
    widthM,
    gutterHeightM,
    pipeMaterialType,
    location,
    localUnit,
    siteLocality,
    calcOverrides,
  ]);

  const handleSaveAdminQuickRates = async () => {
    setSavingAdmin(true);
    try {
      if (databaseConnected) {
        await fetch("/api/settings", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(catalog.settings),
        });
      } else {
        saveLocalCatalog(catalog);
      }
      setAdminToast("Default admin rates updated.");
      setTimeout(() => setAdminToast(null), 3000);
      setShowAdminDrawer(false);
    } catch {
      setAdminToast("Saved locally for this session.");
      setTimeout(() => setAdminToast(null), 3000);
    } finally {
      setSavingAdmin(false);
    }
  };

  const handlePrintPaperBill = () => {
    setViewMode("paper-bill");
    setTimeout(() => window.print(), 140);
  };

  const handlePrintEngEstimate = () => {
    setViewMode("eng-estimate");
    setTimeout(() => window.print(), 140);
  };

  const todayStr = new Date().toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
  const openingHours =
    catalog.settings.companyOpeningHours ||
    "Sunday to Friday, 7 am to 8 pm · Closed on Saturday";

  return (
    <div className="agent-studio">
      <div className="ae-toolbar no-print">
        <h1>Agent Greenhouse Estimation</h1>
        <div className="ae-modes" role="group" aria-label="Estimation views">
          <button type="button" onClick={() => setViewMode("estimator")} aria-pressed={viewMode === "estimator"}>
            <Box size={16} /> Estimator &amp; 3D
          </button>
          <button type="button" onClick={() => setViewMode("paper-bill")} aria-pressed={viewMode === "paper-bill"}>
            <FileText size={16} /> Paper Bill
          </button>
          <button type="button" onClick={() => setViewMode("eng-estimate")} aria-pressed={viewMode === "eng-estimate"}>
            <ClipboardList size={16} /> Eng. Package (5p)
          </button>
        </div>
        <div className="ae-tools">
          <button type="button" onClick={() => setShowAdminDrawer((s) => !s)}
            aria-expanded={showAdminDrawer} className="ae-button">
            <SlidersHorizontal size={16} /> Default Rates
          </button>
          <Link href="/master-data" className="ae-button">
            <Settings2 size={16} /> Rate Master
          </Link>
          <button type="button" onClick={handlePrintPaperBill} className="ae-button ae-primary">
            <Printer size={16} /> Print Bill
          </button>
        </div>
      </div>

      {adminToast && (
        <div className="no-print ae-toast" role="status">
          {adminToast}
        </div>
      )}

      {/* Admin Quick Default Price Editor Panel */}
      {showAdminDrawer && (
        <section className="no-print ae-section ae-rates">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#dce4d8] pb-3.5">
            <div>
              <p className="text-xs font-extrabold uppercase tracking-[0.16em] text-[#5c785e]">
                Admin Controls
              </p>
              <h2 className="text-lg font-extrabold text-[#153d2b]">
                Default Unit Rates &amp; Allowances
              </h2>
            </div>
            <button
              type="button"
              onClick={() => setShowAdminDrawer(false)}
              className="ae-button"
            >
              Close
            </button>
          </div>

          <div className="ae-rate-grid">
            <div>
              <label className={labelCls} htmlFor="rate-0">M15 मसला / Pier</label>
              <NumericInput id="rate-0"
                min={0}
                value={catalog.settings.m15RatePerFootingNPR ?? 650}
                onValueChange={(val) =>
                  setCatalog((prev) => ({
                    ...prev,
                    settings: {
                      ...prev.settings,
                      m15RatePerFootingNPR: val,
                    },
                  }))
                }
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls} htmlFor="rate-1">Install / m²</label>
              <NumericInput id="rate-1"
                min={0}
                value={catalog.settings.laborRateNPR}
                onValueChange={(val) =>
                  setCatalog((prev) => ({
                    ...prev,
                    settings: {
                      ...prev.settings,
                      laborRateNPR: val,
                    },
                  }))
                }
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls} htmlFor="rate-2">Polymer Extra %</label>
              <NumericInput id="rate-2"
                min={0}
                max={40}
                value={catalog.settings.polymerExtraAllowancePct ?? 12}
                onValueChange={(val) =>
                  setCatalog((prev) => ({
                    ...prev,
                    settings: {
                      ...prev.settings,
                      polymerExtraAllowancePct: val,
                    },
                  }))
                }
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls} htmlFor="rate-3">Motor (NPR)</label>
              <NumericInput id="rate-3"
                min={0}
                value={catalog.settings.motorPumpRateNPR ?? 18500}
                onValueChange={(val) =>
                  setCatalog((prev) => ({
                    ...prev,
                    settings: {
                      ...prev.settings,
                      motorPumpRateNPR: val,
                    },
                  }))
                }
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls} htmlFor="rate-4">Auto Mix (NPR)</label>
              <NumericInput id="rate-4"
                min={0}
                value={catalog.settings.autoMixtureRateNPR ?? 24000}
                onValueChange={(val) =>
                  setCatalog((prev) => ({
                    ...prev,
                    settings: {
                      ...prev.settings,
                      autoMixtureRateNPR: val,
                    },
                  }))
                }
                className={inputCls}
              />
            </div>
            <div className="flex items-end">
              <button
                type="button"
                disabled={savingAdmin}
                onClick={handleSaveAdminQuickRates}
                className="ae-button ae-primary w-full"
              >
                {savingAdmin ? "Saving..." : "Save Defaults"}
              </button>
            </div>
          </div>
        </section>
      )}

      {/* ================================================================= */}
      {/* VIEW 1: INTERACTIVE FIELD ESTIMATOR + REALISTIC 3D RENDER */}
      {/* ================================================================= */}
      {viewMode === "estimator" && (
        <div className="no-print ae-workspace">
          <SectionNavigation total={formatNPR(result.grandTotalNPR, { decimals: 2 })} />
          <div className="ae-config">
            <section id="customer" className="ae-section">
              <SectionHeading icon={UserRound}>Customer &amp; Site Details</SectionHeading>
              <div className="ae-customer-grid">
                <div>
                  <label className={labelCls} htmlFor="customerName">
                    Customer / Farm Name <span>(for Bill)</span>
                  </label>
                  <input
                    id="customerName"
                    type="text"
                    placeholder="e.g. Gandaki Krishi Farm"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className={labelCls} htmlFor="customerPan">
                    Customer PAN No. <span>(Optional · 9 Digits)</span>
                  </label>
                  <input
                    id="customerPan"
                    type="text"
                    inputMode="numeric"
                    maxLength={9}
                    placeholder="Optional 9-digit PAN"
                    value={customerPan}
                    onChange={(e) =>
                      setCustomerPan(e.target.value.replace(/\D/g, "").slice(0, 9))
                    }
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className={labelCls} htmlFor="customerPhone">
                    Customer Phone <span>(Optional)</span>
                  </label>
                  <input
                    id="customerPhone"
                    type="text"
                    placeholder="e.g. 98560-XXXXX"
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className={labelCls} htmlFor="location">
                    District <span>(All 77 Nepal Districts)</span>
                  </label>
                  <select
                    id="location"
                    value={location}
                    onChange={(e) => {
                      setLocation(e.target.value);
                      setLocalUnit("");
                      setCalcOverrides(null);
                    }}
                    className={inputCls}
                  >
                    {NEPAL_DISTRICTS.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className={labelCls} htmlFor="localUnit">
                    Municipality / Palika <span>(NBC 105:2025 · 753 Units)</span>
                  </label>
                  <select
                    id="localUnit"
                    value={localUnit}
                    onChange={(e) => {
                      setLocalUnit(e.target.value);
                      setCalcOverrides(null);
                    }}
                    className={inputCls}
                  >
                    <option value="">
                      -- Select Palika (District max Z = {districtSeismicMaxZ.toFixed(2)}) --
                    </option>
                    {districtLocalUnits.map((u) => (
                      <option key={u.localUnit} value={u.localUnit}>
                        {u.localUnit} (Z = {u.z.toFixed(2)})
                      </option>
                    ))}
                  </select>
                </div>
                <div className="ae-locality">
                  <label className={labelCls} htmlFor="siteLocality">
                    Ward / Tole <span>(Address only · Z = {seismicLookup.z.toFixed(2)} from {seismicLookup.matchedUnit ? "Palika" : "district max"})</span>
                  </label>
                  <input
                    id="siteLocality"
                    type="text"
                    placeholder="e.g. Ward 17, Birauta Tole"
                    value={siteLocality}
                    onChange={(e) => setSiteLocality(e.target.value)}
                    className={inputCls}
                  />
                </div>
              </div>
            </section>

            <section id="dimensions" className="ae-section">
              <SectionHeading icon={Ruler}>Location, Size &amp; Dam Layout (ड्याङ)</SectionHeading>
              <div className="ae-presets">
                <span>Area presets</span>
                {[100, 200, 300, 500].map((sqm) => (
                  <button key={sqm} type="button" onClick={() => applyAreaPreset(sqm)}>
                    {sqm} m²
                  </button>
                ))}
              </div>
              <div className="ae-measures">
                <div>
                  <label className={labelCls} htmlFor="lengthM">Length<span className="sr-only"> (m)</span></label>
                  <div className="ae-measure">
                    <NumericInput id="lengthM"
                      min={4}
                      max={150}
                      fallbackValue={24}
                      value={lengthM}
                      onValueChange={setLengthM}
                      className={inputCls}
                    />
                    <span>m</span>
                  </div>
                </div>
                <div>
                  <label className={labelCls} htmlFor="widthM">Width<span className="sr-only"> (m)</span></label>
                  <div className="ae-measure">
                    <NumericInput id="widthM"
                      min={3}
                      max={60}
                      fallbackValue={8}
                      value={widthM}
                      onValueChange={setWidthM}
                      className={inputCls}
                    />
                    <span>m</span>
                  </div>
                </div>
                <div>
                  <label className={labelCls} htmlFor="gutterHeightM">Gutter Ht<span className="sr-only"> (m)</span></label>
                  <div className="ae-measure">
                    <NumericInput id="gutterHeightM"
                      min={2}
                      max={8}
                      fallbackValue={3.0}
                      value={gutterHeightM}
                      onValueChange={setGutterHeightM}
                      className={inputCls}
                    />
                    <span>m</span>
                  </div>
                </div>
                <div>
                  <div className="ae-ridge-label">
                    <label className={labelCls} htmlFor="ridgeHeightM">Ridge Ht<span className="sr-only"> (m)</span></label>
                    <button
                      type="button"
                      onClick={() => {
                        setUseSlope45((prev) => {
                          const next = !prev;
                          if (!next) setRidgeHeightM(result.effectiveRidgeHeightM);
                          return next;
                        });
                      }}
                      className="ae-slope-mode"
                      aria-pressed={useSlope45}
                    >
                      {useSlope45 ? "45° Auto" : "Custom"}
                    </button>
                  </div>
                  {useSlope45 ? (
                    <output id="ridgeHeightM" className="ae-measure ae-auto">
                      {result.effectiveRidgeHeightM}<span>m</span>
                    </output>
                  ) : (
                    <div className="ae-measure">
                      <NumericInput
                        id="ridgeHeightM"
                        min={2.6}
                        max={12}
                        fallbackValue={result.effectiveRidgeHeightM}
                        value={ridgeHeightM}
                        onValueChange={setRidgeHeightM}
                        className={inputCls}
                      />
                      <span>m</span>
                    </div>
                  )}
                </div>
              </div>

              {/* 45° Roof Slope Calculation Banner */}
              <div className="ae-slope-note">
                <RoofIcon size={18} aria-hidden />
                <span>
                  <strong>Roof Slope ({result.roofSlopeDeg}°):</strong>{" "}
                  {topShape === "InverseV" ? "Triangular Inverse-V" : "Curved Arch"} rise{" "}
                  <strong>{result.roofRiseM}m</strong> → Ridge{" "}
                  <strong>{result.effectiveRidgeHeightM}m</strong> · Roof span surface{" "}
                  <strong>{result.roofSurfaceWidthM}m</strong> (drives pipes, polymer &amp; jali)
                </span>
                {!useSlope45 && (
                  <button
                    type="button"
                    onClick={() => setUseSlope45(true)}
                    className="ae-button ae-primary"
                  >
                    Lock 45° Slope
                  </button>
                )}
              </div>

              <dl className="ae-metrics">
                <div>
                  <dt>Total Area</dt>
                  <dd>{result.areaSqm} m²</dd>
                  <dd>{sqmToRopaniAanaString(result.areaSqm)}</dd>
                </div>
                <div>
                  <dt>Terai Unit</dt>
                  <dd>{sqmToKatthaString(result.areaSqm)}</dd>
                  <dd>{result.areaSqft.toFixed(0)} ft²</dd>
                </div>
                <div>
                  <dt>Pipes ({pipeMaterialType})</dt>
                  <dd>{result.totalPipes6mPcs} pcs</dd>
                  <dd>{result.totalColumns} cols · {result.totalPipeLengthM}m</dd>
                </div>
                <div>
                  <dt>M15 मसला</dt>
                  <dd>{result.m15FootingsCount} piers</dd>
                  <dd>{result.m15ConcreteVolumeM3} m³ (~{result.m15CementBags} bags)</dd>
                </div>
              </dl>

              {/* Dams (1m default) & Gap (40cm default) Auto-Calculator */}
              <div id="beds" className="ae-beds">
                <div className="ae-bed-heading">
                  <LandPlot size={20} aria-hidden />
                  <h3>Dams (Raised Beds / ड्याङ) &amp; Walkway Gap</h3>
                  <strong>{result.numDams} Dams</strong>
                </div>
                <p>Default 1.0m dam width &amp; 40 cm gap — change either to update dam count live</p>
                <div className="ae-bed-fields">
                  <div>
                    <label className={labelCls} htmlFor="damWidthM">Dam Width<span className="sr-only"> (m)</span></label>
                    <div className="ae-measure">
                      <NumericInput id="damWidthM"
                        min={0.5}
                        max={2.5}
                        fallbackValue={1.0}
                        value={damWidthM}
                        onValueChange={setDamWidthM}
                        className={inputCls}
                      />
                      <span>m</span>
                    </div>
                  </div>
                  <div>
                    <label className={labelCls} htmlFor="damGapCm">Gap Between Dams<span className="sr-only"> (cm)</span></label>
                    <div className="ae-measure">
                      <NumericInput id="damGapCm"
                        min={20}
                        max={120}
                        allowDecimal={false}
                        fallbackValue={40}
                        value={damGapCm}
                        onValueChange={setDamGapCm}
                        className={inputCls}
                      />
                      <span>cm</span>
                    </div>
                  </div>
                  <div>
                    <label className={labelCls} htmlFor="baySpacing">Bay Spacing (≤ 3.0m)</label>
                    <select id="baySpacing"
                      value={columnSpacingM}
                      onChange={(e) => setColumnSpacingM(Number(e.target.value))}
                      className={inputCls}
                    >
                      <option value={2.0}>2.0m (High Wind)</option>
                      <option value={2.5}>2.5m (Reinforced)</option>
                      <option value={3.0}>3.0m (Standard)</option>
                    </select>
                  </div>
                </div>

                <div className="ae-planting">
                  <div className="ae-bed-photo">
                    <img
                      src="/images/interior-dams-drip.jpg"
                      alt="Raised soil dams with 40cm walkways and 16mm drip irrigation laterals"
                      className="h-36 w-full object-cover"
                    />
                  </div>
                  <div className="ae-diagram" tabIndex={0} role="region" aria-label="Raised bed layout">
                    {Array.from({ length: Math.min(result.numDams, 9) }, (_, idx) => (
                      <React.Fragment key={idx}>
                        <div className="ae-bed">
                          D{idx + 1} ({damWidthM}m)
                        </div>
                        {idx < Math.min(result.numDams, 9) - 1 && (
                          <div className="ae-walkway">
                            {damGapCm}cm
                          </div>
                        )}
                      </React.Fragment>
                    ))}
                  </div>
                  <p>
                    Dam length: <strong>{result.damLengthM}m</strong> · Net planting bed area:{" "}
                    <strong className="text-[#153d2b]">
                      {result.totalDamAreaSqm} m² ({result.effectivePlantingPct}% utilization)
                    </strong>
                  </p>
                </div>
              </div>
            </section>

            {/* 02 · TOP SHAPE & POLYMER */}
            <section id="roof" className="ae-section ae-options">
              <SectionHeading icon={RoofIcon} eyebrow="Roof Structure &amp; Polymer Cover">
                Top Shape (Curve or Inverse V) &amp; Polymer Type
              </SectionHeading>

              {/* Nepal Greenhouse Structural Standard Tier */}
              <div className="mb-4 rounded-xl border border-[#dce4d8] bg-[#f4f8f4] p-3 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-extrabold uppercase tracking-[0.08em] text-[#153d2b]">
                    Nepal Structural Standard
                  </span>
                  <span className="text-[11px] font-semibold text-[#526356]">
                    {specTier === "govt-nvgh-2081"
                      ? "76×2.0 col · 48×2.0 purlin · Ø45×90cm pier · Top ridge vent"
                      : "60.3×2.5 col · 33.7×1.8 purlin · 30×30×60cm pier"}
                  </span>
                </div>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <button
                    type="button"
                    aria-pressed={specTier === "low-cost-tunnel"}
                    onClick={() => applySpecTier("low-cost-tunnel")}
                    className={`rounded-lg border px-3 py-2 text-left text-xs transition ${
                      specTier === "low-cost-tunnel"
                        ? "border-[#153d2b] bg-[#153d2b] text-white"
                        : "border-[#c7d3c4] bg-white text-[#153d2b] hover:bg-[#edf3ec]"
                    }`}
                  >
                    <div className="font-extrabold">Low-Cost Polyhouse Tunnel</div>
                    <div className={`text-[11px] ${specTier === "low-cost-tunnel" ? "text-[#d7edc9]" : "text-[#526356]"}`}>
                      Economy 60/48/33.7 mm frame · 30×30×60 cm square pier
                    </div>
                  </button>
                  <button
                    type="button"
                    aria-pressed={specTier === "govt-nvgh-2081"}
                    onClick={() => applySpecTier("govt-nvgh-2081")}
                    className={`rounded-lg border px-3 py-2 text-left text-xs transition ${
                      specTier === "govt-nvgh-2081"
                        ? "border-[#153d2b] bg-[#153d2b] text-white"
                        : "border-[#c7d3c4] bg-white text-[#153d2b] hover:bg-[#edf3ec]"
                    }`}
                  >
                    <div className="font-extrabold">Nepal Govt. NVGH (NCPVS 2081)</div>
                    <div className={`text-[11px] ${specTier === "govt-nvgh-2081" ? "text-[#d7edc9]" : "text-[#526356]"}`}>
                      76×2.0 col · 48×2.0 purlin · Ø45×90 cm pier · 0.9 m top vent
                    </div>
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-2.5 pt-1">
                  <label className="space-y-1">
                    <span className="block text-[10px] font-bold uppercase text-[#355c3d]">
                      Foundation Pier Depth
                    </span>
                    <select
                      value={pierDepthM}
                      onChange={(e) => setPierDepthM(Number(e.target.value))}
                      className="w-full rounded-lg border border-[#c7d3c4] bg-white px-2.5 py-1 text-xs font-bold"
                    >
                      <option value={0.6}>0.60 m (Standard Tunnel)</option>
                      <option value={0.75}>0.75 m (NCPVS Min.)</option>
                      <option value={0.9}>0.90 m (NCPVS Recommended)</option>
                      <option value={1.0}>1.00 m (High-Wind / Deep)</option>
                    </select>
                  </label>
                  <label className="space-y-1">
                    <span className="block text-[10px] font-bold uppercase text-[#355c3d]">
                      Top Ridge Ventilation
                    </span>
                    <select
                      value={topVentHeightM}
                      onChange={(e) => setTopVentHeightM(Number(e.target.value))}
                      className="w-full rounded-lg border border-[#c7d3c4] bg-white px-2.5 py-1 text-xs font-bold"
                    >
                      <option value={0}>0 m (None — Closed Arch)</option>
                      <option value={0.8}>0.80 m (NCPVS Min.)</option>
                      <option value={0.9}>0.90 m (NCPVS Standard)</option>
                      <option value={1.0}>1.00 m (High Ventilation)</option>
                    </select>
                  </label>
                </div>
              </div>

              <div className="ae-choice-grid">
                {(
                  [
                    {
                      id: "Curve",
                      image: "/images/roof-curve.jpg",
                      title: "Curve Top (Arch Tunnel)",
                      desc: "Bent circular arch hoops — smooth wind flow & taut film tension.",
                    },
                    {
                      id: "InverseV",
                      image: "/images/roof-inverse-v.jpg",
                      title: "Inverse V Top (Gable /\\)",
                      desc: "Pitched straight-rafter truss with horizontal tie chord & king post.",
                    },
                  ] as const
                ).map((opt) => {
                  const active = topShape === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setTopShape(opt.id)}
                      aria-pressed={active}
                      className="ae-choice ae-photo-choice"
                    >
                      <span className="relative block aspect-video w-full">
                        <img
                          src={opt.image}
                          alt={opt.title}
                          className="h-full w-full object-cover"
                        />
                        {active && (
                          <span className="ae-choice-tag">
                            <Check size={14} aria-hidden="true" /> Selected
                          </span>
                        )}
                      </span>
                      <span className="block p-[14px]">
                        <span className="ae-choice-title">{opt.title}</span>
                        <span className="ae-choice-detail">{opt.desc}</span>
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="ae-option-row">
                <span className="ae-choice-title" id="pipe-label">Steel Pipe Material</span>
                <div className="flex gap-2" role="group" aria-labelledby="pipe-label">
                  {(["GI Pipe", "MS Pipe"] as const).map((mat) => (
                    <button
                      key={mat}
                      type="button"
                      onClick={() => setPipeMaterialType(mat)}
                      aria-pressed={pipeMaterialType === mat}
                      className="ae-option-btn"
                    >
                      {mat}
                    </button>
                  ))}
                </div>
              </div>

              {/* Automated Polymer Area Readout */}
              <div className="ae-option-readout">
                <div className="ae-option-row">
                  <span className="font-semibold">Required Polymer Top Cover Area</span>
                  <span className="text-[18px] font-bold">
                    {result.totalPolymerAreaSqm} sq.m
                  </span>
                </div>
                <div className="ae-option-row">
                  <span>
                    Net roof cover: <strong>{result.netPolymerAreaSqm} m²</strong>
                  </span>
                  <span>
                    Bending &amp; C-profile tightening extra:{" "}
                    <strong>+{result.extraBendingTighteningSqm} m²</strong>
                  </span>
                </div>
              </div>

              {/* Polymer Family Switcher with Real Material Swatch Photos */}
              <div className="grid gap-3" role="group" aria-labelledby="polymer-label">
                <h3 className="ae-choice-title" id="polymer-label">Polymer Category &amp; Unit</h3>
                <div className="ae-choice-grid">
                  {(
                    [
                      {
                        id: "UV Polymer",
                        image: "/images/polymer-uv.jpg",
                        label: "UV Polymer (micron)",
                        sub: "Clear / diffused 5-layer film locked in C-profile",
                      },
                      {
                        id: "Seal Polymer",
                        image: "/images/polymer-seal.jpg",
                        label: "Seal Polymer (GSM)",
                        sub: "Cross-laminated Silpaulin woven heavy sheet",
                      },
                    ] as const
                  ).map((fam) => {
                    const active = polymerFamily === fam.id;
                    return (
                      <button
                        key={fam.id}
                        type="button"
                        onClick={() => handlePolymerFamilyChange(fam.id)}
                        aria-pressed={active}
                        className="ae-choice ae-photo-choice"
                      >
                        <img
                          src={fam.image}
                          alt={fam.label}
                          className="aspect-[2.6] w-full object-cover"
                        />
                        <span className="block w-full p-[14px]">
                          <span className="ae-choice-title">
                            {fam.label} <ChoiceCheck active={active} />
                          </span>
                          <span className="ae-choice-detail">{fam.sub}</span>
                        </span>
                      </button>
                    );
                  })}
                </div>

                <div className="ae-choice-grid">
                  {familyPolymers.map((poly) => {
                    const active = polymerId === poly.id;
                    const unitLabel = `${poly.specValue ?? poly.thicknessMicron} ${poly.specUnit || (polymerFamily === "Seal Polymer" ? "GSM" : "micron")}`;
                    return (
                      <button
                        key={poly.id}
                        type="button"
                        onClick={() => setPolymerId(poly.id)}
                        aria-pressed={active}
                        className="ae-choice"
                      >
                        <span className="ae-choice-title">
                          {poly.name} <ChoiceCheck active={active} />
                        </span>
                        <span className="ae-option-row mt-auto">
                          <span className="ae-choice-detail">
                            <span className="block">{unitLabel}</span>
                            {formatNPR(poly.ratePerSqmNPR, { decimals: 0 })}/m²
                          </span>
                          <span className="ae-option-price self-end">
                            {formatNPR(
                              result.totalPolymerAreaSqm * poly.ratePerSqmNPR,
                              { decimals: 0 }
                            )}
                          </span>
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </section>

            {/* 03 · JALI / MESH TYPE */}
            <section id="net" className="ae-section ae-options">
              <SectionHeading
                icon={NetIcon}
                eyebrow="Sidewall Jali (Optional)"
                action={result.hasJali && (
                  <label className="flex items-center gap-2 text-[13px] font-semibold">
                    Side Net Ht (m)
                    <span className="w-[80px]">
                      <NumericInput
                        min={0.5}
                        max={gutterHeightM}
                        fallbackValue={2.0}
                        value={sidewallNetHeightM}
                        onValueChange={setSidewallNetHeightM}
                        className={inputCls}
                      />
                    </span>
                  </label>
                )}
              >
                Insect &amp; Shade Net (जाली)
              </SectionHeading>

              <img
                src="/images/jali-mesh.jpg"
                alt="40-Mesh UV Insect Net with bottom apron and manual roll-up crank handle"
                className="ae-option-photo"
              />

              <div className="ae-choice-grid">
                <button
                  type="button"
                  onClick={() => setJaliId("NONE")}
                  aria-pressed={jaliId === "NONE"}
                  className="ae-choice col-span-full"
                >
                  <span className="ae-choice-title">
                    None (Open Sides / No Jali) <ChoiceCheck active={jaliId === "NONE"} />
                  </span>
                  <span className="ae-choice-detail">Optional — 0 sq.m · NPR 0</span>
                </button>

                {catalog.meshes.map((mesh) => {
                  const active = jaliId === mesh.id;
                  return (
                    <button
                      key={mesh.id}
                      type="button"
                      onClick={() => setJaliId(mesh.id)}
                      aria-pressed={active}
                      className="ae-choice"
                    >
                      <span className="ae-choice-title">
                        {mesh.name} <ChoiceCheck active={active} />
                      </span>
                      <span className="ae-option-row mt-auto">
                        <span className="ae-choice-detail">{mesh.meshCategory}</span>
                        <span aria-hidden="true" className="ae-choice-detail">·</span>
                        <span className="ae-option-price">
                          {formatNPR(mesh.ratePerSqmNPR, { decimals: 0 })}/m²
                        </span>
                      </span>
                    </button>
                  );
                })}
              </div>

              {result.hasJali && (
                <div className="ae-option-readout">
                  <div className="ae-option-row">
                    <span>
                      Calculated Jali Area: <strong>{result.jaliAreaSqm} sq.m</strong>
                    </span>
                    <strong className="ae-option-price">
                      {formatNPR(result.jaliCostNPR, { decimals: 0 })}
                    </strong>
                  </div>
                </div>
              )}
            </section>

            {/* 04 · IRRIGATION, MOTOR & AUTO MIXTURE */}
            <section id="irrigation" className="ae-section ae-options">
              <SectionHeading icon={IrrigationIcon} eyebrow="Irrigation, Equipment &amp; Sensors">
                Drip, Motor, Auto Mixture &amp; Multi-Select Sensors
              </SectionHeading>

              <img
                src="/images/sensors-automixture.jpg"
                alt="Irrigation 1HP motor pump, disc filter, Venturi auto-mixture dosing barrel and climate sensor"
                className="ae-option-photo object-[center_75%]"
              />

              <div className="ae-choice-grid ae-equipment">
                <label className="ae-choice">
                  <span className="ae-choice-title">
                    <span><Droplet aria-hidden="true" /> Drip Irrigation</span>
                    <input
                      type="checkbox"
                      checked={includeIrrigation}
                      onChange={(e) => setIncludeIrrigation(e.target.checked)}
                    />
                  </span>
                  <span className="ae-choice-detail">
                    {includeIrrigation
                      ? `${result.numDams} dams (${result.dripLateralMeters}m)`
                      : "Excluded"}
                  </span>
                  {includeIrrigation && (
                    <span className="ae-option-row mt-auto text-[12px] font-semibold">
                      <span id="lines-label">Lines/dam:</span>
                      <select
                        aria-labelledby="lines-label"
                        value={dripLinesPerDam}
                        onChange={(e) => setDripLinesPerDam(Number(e.target.value))}
                        className={inputCls}
                      >
                        <option value={1}>1</option>
                        <option value={2}>2</option>
                        <option value={3}>3</option>
                      </select>
                    </span>
                  )}
                </label>

                <label className="ae-choice">
                  <span className="ae-choice-title">
                    <span><Cog aria-hidden="true" /> Water Motor</span>
                    <input
                      type="checkbox"
                      checked={includeMotor}
                      onChange={(e) => setIncludeMotor(e.target.checked)}
                    />
                  </span>
                  <span className="ae-choice-detail">1 HP Pump Set</span>
                  <span className="ae-option-price mt-auto">
                    {formatNPR(catalog.settings.motorPumpRateNPR ?? 18500, {
                      decimals: 0,
                    })}
                  </span>
                </label>

                <label className="ae-choice">
                  <span className="ae-choice-title">
                    <span><FlaskConical aria-hidden="true" /> Auto Mixture</span>
                    <input
                      type="checkbox"
                      checked={includeAutoMixture}
                      onChange={(e) => setIncludeAutoMixture(e.target.checked)}
                    />
                  </span>
                  <span className="ae-choice-detail">Auto Nutrient Dosing</span>
                  <span className="ae-option-price mt-auto">
                    {formatNPR(catalog.settings.autoMixtureRateNPR ?? 24000, {
                      decimals: 0,
                    })}
                  </span>
                </label>
              </div>
            </section>

            {/* Multi-Select Sensors */}
            <section id="sensors" className="ae-section ae-options">
              <SectionHeading
                icon={EquipmentIcon}
                action={result.sensorsSubtotalNPR > 0 && (
                  <span className="ae-option-price">
                    Sensors: {formatNPR(result.sensorsSubtotalNPR, { decimals: 0 })}
                  </span>
                )}
              >
                Sensors (Select Any Combination)
              </SectionHeading>

              <div className="grid gap-[10px]">
                {sensorList.map((sensor) => {
                  const qty = getSensorQty(sensor.id);
                  const selected = qty > 0;
                  const SensorIcon = sensorIcons.get(sensor.code) ?? EquipmentIcon;
                  return (
                    <div key={sensor.id} className="ae-choice ae-sensor">
                      <button
                        type="button"
                        onClick={() => toggleSensor(sensor.id)}
                        aria-pressed={selected}
                        className="ae-sensor-toggle"
                      >
                        <SensorIcon size={22} strokeWidth={1.75} aria-hidden="true" />
                        <span>
                          <span className="ae-choice-title">{sensor.name}</span>
                          <span className="ae-choice-detail">
                            {sensor.category} ·{" "}
                            {formatNPR(sensor.rateNPR, { decimals: 0 })}/{sensor.unit}
                          </span>
                        </span>
                      </button>

                      {selected ? (
                        <div className="ae-stepper" role="group" aria-label={sensor.name}>
                          <button
                            type="button"
                            onClick={() => setSensorQty(sensor.id, qty - 1)}
                            aria-label="Decrease sensor quantity"
                          >
                            <Minus size={16} aria-hidden="true" />
                          </button>
                          <span className="min-w-[24px] text-center" aria-live="polite">
                            {qty}
                          </span>
                          <button
                            type="button"
                            onClick={() => setSensorQty(sensor.id, qty + 1)}
                            aria-label="Increase sensor quantity"
                          >
                            <Plus size={16} aria-hidden="true" />
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => toggleSensor(sensor.id)}
                          className="ae-option-btn"
                          aria-label={`+ Add ${sensor.name}`}
                        >
                          + Add
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>

            {/* 05 · LUMPSUM / लमसम् & VAT */}
            <section id="costs" className="ae-section ae-options">
              <SectionHeading icon={CostsIcon} eyebrow="Lumpsum &amp; Tax">
                Lumpsum / लमसम् (Small Irons, थाक्रा &amp; Misc)
              </SectionHeading>

              <div className="grid grid-cols-4 gap-2">
                {[0, 5000, 10000, 20000].map((amt) => (
                  <button
                    key={amt}
                    type="button"
                    onClick={() => setLumpsumNPR(amt)}
                    aria-pressed={lumpsumNPR === amt}
                    className="ae-option-btn"
                  >
                    {amt === 0 ? "Clear" : `+${(amt / 1000).toFixed(0)}k`}
                  </button>
                ))}
              </div>

              <div className="ae-choice-grid">
                <div>
                  <label className={labelCls} htmlFor="lumpsum">Lumpsum Amount (NPR)</label>
                  <NumericInput
                    id="lumpsum"
                    min={0}
                    allowDecimal={false}
                    fallbackValue={0}
                    value={lumpsumNPR}
                    onValueChange={setLumpsumNPR}
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className={labelCls} htmlFor="lumpsum-note">Short Note (Optional)</label>
                  <input
                    id="lumpsum-note"
                    type="text"
                    placeholder="Small irons, थाक्रा, ropes, nails..."
                    value={lumpsumNote}
                    onChange={(e) => setLumpsumNote(e.target.value)}
                    className={inputCls}
                  />
                </div>
              </div>

              <div>
                <label className={labelCls} htmlFor="estimator-remarks">
                  Bill Remarks / कैफियत (Printed on Official Paper Bill)
                </label>
                <textarea
                  id="estimator-remarks"
                  rows={3}
                  placeholder="Write payment schedule, delivery terms, site conditions, or special notes..."
                  value={billRemarks}
                  onChange={(e) => setBillRemarks(e.target.value)}
                  className={inputCls}
                />
                <div className="ae-choice-grid ae-snippets mt-3">
                  {[
                    "50% advance, 40% on delivery, 10% on completion.",
                    "Civil pit digging & electricity by client.",
                    "Transport outside Pokhara Valley extra as actual.",
                    "1-year workmanship warranty on steel structure.",
                  ].map((snippet) => (
                    <button
                      key={snippet}
                      type="button"
                      onClick={() =>
                        setBillRemarks((prev) =>
                          prev.includes(snippet)
                            ? prev
                            : prev.trim()
                              ? `${prev.trim()} ${snippet}`
                              : snippet
                        )
                      }
                      className="ae-option-btn"
                      title={snippet}
                      aria-label={`+ ${snippet}`}
                    >
                      + {snippet.slice(0, 34)}…
                    </button>
                  ))}
                </div>
              </div>

              <label className="ae-choice ae-tax">
                <span>
                  <span className="ae-choice-title">Include 13% Nepal VAT</span>
                  <span className="ae-choice-detail">Uncheck for VAT-exempt farmer estimates</span>
                </span>
                <input
                  type="checkbox"
                  checked={includeVat}
                  onChange={(e) => setIncludeVat(e.target.checked)}
                />
              </label>
            </section>
          </div>

          {/* RIGHT COLUMN: Realistic 3D View / Real Photo + Total Installation Ledger */}
          <aside className="ae-review" aria-label="Visualization and estimate">
            <div className="ae-preview" id="preview">
              <div className="ae-tabs">
                <button type="button" onClick={() => setVisualTab("3d")} aria-pressed={visualTab === "3d"}>
                  <Box size={17} /> Live 3D Structural Model
                </button>
                <button type="button" onClick={() => setVisualTab("photo")} aria-pressed={visualTab === "photo"}>
                  <Images size={17} /> Real Reference Photos
                </button>
              </div>

              {visualTab === "3d" ? (
                <AgentGreenhouseVisual
                  location={displayLocation}
                  lengthM={lengthM}
                  widthM={widthM}
                  gutterHeightM={gutterHeightM}
                  pipes={catalog.pipes}
                  sensors={catalog.sensors}
                  sidewallNetHeightM={sidewallNetHeightM}
                  pipeMaterialType={pipeMaterialType}
                  includeIrrigation={includeIrrigation}
                  dripLinesPerDam={dripLinesPerDam}
                  includeMotor={includeMotor}
                  includeAutoMixture={includeAutoMixture}
                  result={result}
                  onSnapshotReady={setCaptured3DSnapshot}
                />
              ) : (
                <div className="ae-photos space-y-3">
                  <div className="overflow-hidden rounded-2xl border border-[#dce4d8]">
                    <img
                      src={
                        topShape === "InverseV"
                          ? "/images/roof-inverse-v.jpg"
                          : "/images/roof-curve.jpg"
                      }
                      alt={
                        topShape === "InverseV"
                          ? "Inverse-V Gable Greenhouse Reference"
                          : "Curved Arch Greenhouse Reference"
                      }
                      className="aspect-[16/10] w-full object-cover"
                    />
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    <img
                      src="/images/interior-dams-drip.jpg"
                      alt="Dams & Drip"
                      className="aspect-[16/10] w-full rounded-xl border border-[#dce4d8] object-cover"
                    />
                    <img
                      src={
                        polymerFamily === "Seal Polymer"
                          ? "/images/polymer-seal.jpg"
                          : "/images/polymer-uv.jpg"
                      }
                      alt="Polymer Cover"
                      className="aspect-[16/10] w-full rounded-xl border border-[#dce4d8] object-cover"
                    />
                    <img
                      src="/images/sensors-automixture.jpg"
                      alt="Headworks & Sensors"
                      className="aspect-[16/10] w-full rounded-xl border border-[#dce4d8] object-cover"
                    />
                  </div>
                  <p className="text-xs font-semibold text-[#526356]">
                    Showing real Pokhara reference for{" "}
                    <strong className="text-[#153d2b]">
                      {topShape === "InverseV" ? "Inverse-V Truss" : "Curve Arch"}
                    </strong>{" "}
                    +{" "}
                    <strong className="text-[#153d2b]">
                      {result.polymerCategory} ({result.polymerSpecLabel})
                    </strong>
                  </p>
                </div>
              )}
            </div>

            <section className="ae-ledger" id="quotation">
              <div className="ae-total">
                <div>
                  <h3>Total Installation Cost</h3>
                  <strong aria-label="Total Price">{formatNPR(result.grandTotalNPR, { decimals: 2 })}</strong>
                </div>
                <div>
                  <span>{formatNPR(result.costPerSqmNPR, { decimals: 0 })}/m²</span>
                  <span>{formatNPR(result.costPerSqftNPR, { decimals: 0 })}/ft²</span>
                </div>
              </div>
              <div className="ae-site">
                <MapPin size={15} /><span>{displayLocation}</span><b>{result.areaSqm} m²</b>
              </div>
              {preliminaryCheck.reviewCount > 0 && (
                <div className="my-2 rounded-lg border border-[#d97706] bg-[#fffbeb] px-2.5 py-1.5 text-[11px] leading-snug text-[#92400e]">
                  <strong>Budget Estimate — {preliminaryCheck.reviewCount}/{preliminaryCheck.checks.length} structural checks flagged (Z = {preliminaryCheck.basis.seismicZoneZ.toFixed(2)}{preliminaryCheck.basis.seismicSource === "engineer_override" ? ", override" : ""}):</strong> Review Page 5 calc sheet &amp; NEC engineer before fixed-price supply or construction.
                </div>
              )}
              {result.polymerNeedsSeam && (
                <div className="my-2 rounded-lg border border-[#d97706] bg-[#fffbeb] px-2.5 py-1.5 text-[11px] leading-snug text-[#92400e]">
                  <strong>Film Width Notice:</strong> Needs {result.requiredPolymerWidthM}m across span, selected roll is {result.polymerRollWidthM}m wide — specify seam/overlap or wider film.
                </div>
              )}
              {result.bedFitWarning && (
                <div className="my-2 rounded-lg border border-[#b91c1c] bg-[#fef2f2] px-2.5 py-1.5 text-[11px] leading-snug text-[#991b1b]">
                  <strong>Bed Layout Error:</strong> {result.bedFitWarning}
                </div>
              )}
              {result.lineItems.map((line) => (
                <div key={line.id} className="ae-line">
                  <div>
                    <p>{line.label}</p>
                    <small>{line.qtyLabel} · {line.detail}</small>
                  </div>
                  <b>{formatNPR(line.amountNPR, { decimals: 0 })}</b>
                </div>
              ))}
              <div className="ae-line">
                <span>Sub-Total</span><b>{formatNPR(result.subTotalNPR, { decimals: 2 })}</b>
              </div>
              <div className="ae-line">
                <span>VAT ({result.vatEnabled ? result.vatRatePercent + "%" : "Exempt"})</span>
                <b>{formatNPR(result.vatAmountNPR, { decimals: 2 })}</b>
              </div>
              <p className="ae-words"><b>Total Price</b> · {result.amountInWords}</p>
              <div className="ae-ledger-actions">
                <button type="button" onClick={() => setViewMode("paper-bill")} className="ae-button ae-primary">
                  <FileText size={16} /> Open Paper Bill
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const nextId = Math.random().toString(36).slice(2, 6).toUpperCase();
                    setProjectId(nextId);
                    setCustomerName("");
                    setCustomerPan("");
                    setCustomerPhone("");
                    setLocation("Kaski");
                    setLocalUnit("Pokhara Lekhnath Mahanagarpalika");
                    setSiteLocality("");
                    setCalcOverrides(null);
                    setBillRemarks(
                      "50% advance with order confirmation, 40% upon material delivery at site, 10% after completion. Foundation pit excavation & M15 concrete included per CC-01 unless excluded in writing; electric power supply & site leveling by client. Verify Nepal IRD VAT applicability before issuing tax invoice."
                    );
                    setLengthM(24);
                    setWidthM(8);
                    setGutterHeightM(3.0);
                    setUseSlope45(true);
                    setRidgeHeightM(4.66);
                    setColumnSpacingM(3.0);
                    setDamWidthM(initialCatalog.settings.defaultDamWidthM ?? 1.0);
                    setDamGapCm(initialCatalog.settings.defaultDamGapCm ?? 40);
                    setSpecTier("low-cost-tunnel");
                    setPierShape("square");
                    setPierDiameterOrWidthM(0.3);
                    setPierDepthM(0.6);
                    setTopVentHeightM(0);
                    setTopShape("Curve");
                    setPipeMaterialType("GI Pipe");
                    setJaliId("NONE");
                    setIncludeIrrigation(true);
                    setDripLinesPerDam(2);
                    setSelectedSensors([]);
                    setLumpsumNPR(10000);
                    setIncludeMotor(false);
                    setIncludeAutoMixture(false);
                    setIncludeVat(initialCatalog.settings.vatEnabledByDefault ?? true);
                    setCaptured3DSnapshot(null);
                  }}
                  className="ae-button"
                >
                  <RotateCcw size={15} /> New Quote / Reset
                </button>
              </div>
            </section>
          </aside>
        </div>
      )}

      {/* ================================================================= */}
      {/* VIEW 2: AUTHENTIC AAGAMI AGRICULTURE SUPPLIERS PAPER BILL */}
      {/* (Always rendered on print!) */}
      {/* ================================================================= */}
      {/* Quick Remarks Editor Bar above Paper Bill (Hidden on Print) */}
      {viewMode === "paper-bill" && (
        <div className="no-print mx-auto mb-8 font-sans max-w-[860px] rounded-2xl border border-[#dce4d8] bg-white/95 p-4 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
            <label htmlFor="paper-bill-remarks" className="text-sm font-extrabold text-[#153d2b]">
              Remarks / कैफियत (Updates live on the printable paper bill below)
            </label>
            <button
              type="button"
              onClick={() => setBillRemarks("")}
              className="text-xs font-bold text-[#617263] hover:text-[#991b1b]"
            >
              Clear (leave blank lines for pen)
            </button>
          </div>
          <textarea
            id="paper-bill-remarks"
            rows={2}
            value={billRemarks}
            onChange={(e) => setBillRemarks(e.target.value)}
            placeholder="Add special payment terms, delivery instructions, warranty or site remarks..."
            className="w-full rounded-xl border border-[#c7d3c4] bg-[#fcfbf7] px-4 py-3 text-base text-[#153d2b] placeholder:text-[#7f8f81] transition focus:border-[#287a50] focus:bg-white focus:outline-none"
          />
        </div>
      )}

      <div
        className={`${
          viewMode === "paper-bill"
            ? "block"
            : viewMode === "estimator"
              ? "hidden print:block"
              : "hidden"
        } mx-auto max-w-[860px] paper-bill-sheet font-sans text-[1rem] leading-[1.55] p-3 sm:p-5 print-container`}
      >
        <div className="border-2 border-[#1b2821] p-1 print:p-0.5">
          <div className="border border-[#1b2821] p-4 sm:p-7 print:p-3">
            {/* Top Utility Row */}
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold text-[#2c3a32] print:text-[10px]">
              <div>Tel: {catalog.settings.companyPhone}</div>
              <div className="rounded border border-[#1b2821] px-2.5 py-0.5 text-[10.5px] font-extrabold uppercase tracking-[0.12em] text-[#111815] print:text-[9px]">
                Preliminary Budget Estimate — Subject to Site Survey &amp; NEC Review
              </div>
              <div className="flex items-center gap-1.5">
                <span className="font-bold">Company PAN:</span>
                <PanBoxes pan={catalog.settings.companyPanVat} />
              </div>
            </div>

            {/* Real Company Letterhead */}
            <div className="mt-3 border-b-4 border-double border-[#1b2821] pb-3 text-center print:mt-1.5 print:pb-1.5">
              <h2 className="font-serif text-2xl font-black uppercase tracking-[0.06em] text-[#111815] sm:text-3xl print:text-xl">
                {catalog.settings.companyName}
              </h2>
              <p className="mt-0.5 text-sm font-bold text-[#1f2e26] print:text-[11px]">
                {catalog.settings.companyAddress}
              </p>
              <p className="mt-0.5 text-xs font-medium text-[#37473e] print:text-[10px]">
                Phone: <strong>{catalog.settings.companyPhone}</strong> &nbsp;|&nbsp; Email:{" "}
                <strong>{catalog.settings.companyEmail}</strong> &nbsp;|&nbsp; {openingHours}
              </p>
            </div>

            {/* Meta & Customer Ruled Lines */}
            <div className="mt-3 flex flex-wrap items-baseline justify-between gap-3 text-sm print:mt-1.5 print:text-[11px]">
              <div>
                <span className="font-bold text-[#111815]">Estimate Ref.: </span>
                <span className="border-b border-dotted border-[#4a5a51] px-2 font-mono font-bold">
                  AG-{new Date().getFullYear()}-{lengthM}X{widthM}-{projectId}
                </span>
              </div>
              <div>
                <span className="font-bold text-[#111815]">Date: </span>
                <span className="border-b border-dotted border-[#4a5a51] px-2 font-semibold">
                  {todayStr}
                </span>
              </div>
            </div>

            <div className="mt-2.5 space-y-2 text-sm print:mt-1.5 print:space-y-1 print:text-[11px]">
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-12">
                <div className="flex items-baseline gap-2 sm:col-span-7">
                  <span className="shrink-0 font-bold text-[#111815]">
                    M/s (Customer / Farm):
                  </span>
                  <div className="flex-1 border-b border-dotted border-[#4a5a51] px-1.5 font-bold text-[#111815]">
                    {customerName.trim() || "Cash / Walk-in Greenhouse Estimate"}
                  </div>
                </div>
                <div className="flex items-center gap-1.5 sm:col-span-5 sm:justify-end">
                  <span className="shrink-0 font-bold text-[#111815]">Buyer&apos;s PAN:</span>
                  <PanBoxes pan={customerPan} />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-2 sm:grid-cols-12">
                <div className="flex items-baseline gap-2 sm:col-span-8">
                  <span className="shrink-0 font-bold text-[#111815]">Site Location (Tole / District):</span>
                  <div className="flex-1 border-b border-dotted border-[#4a5a51] px-1.5">
                    {displayLocation}, Nepal
                  </div>
                </div>
                <div className="flex items-baseline gap-2 sm:col-span-4">
                  <span className="shrink-0 font-bold text-[#111815]">Contact:</span>
                  <div className="flex-1 border-b border-dotted border-[#4a5a51] px-1.5 font-mono">
                    {customerPhone.trim() || "—"}
                  </div>
                </div>
              </div>
            </div>

            {/* Greenhouse Spec Summary Box */}
            <div className="mt-3 border border-[#2b3830] bg-[#f7f5ec] px-3 py-1.5 text-xs text-[#18221d] print:mt-1.5 print:py-1 print:text-[10px]">
              <strong>Spec:</strong>{" "}
              <strong>
                {lengthM}m × {widthM}m ({result.areaSqm} m²)
              </strong>{" "}
              | Top:{" "}
              <strong>
                {topShape === "InverseV" ? "Inverse-V" : "Curved Arch"} ({result.roofSlopeDeg}° slope, Ridge {result.effectiveRidgeHeightM}m)
              </strong>{" "}
              | Frame: <strong>{pipeMaterialType}</strong> | Dams:{" "}
              <strong>
                {result.numDams} ({damWidthM}m / {damGapCm}cm gap)
              </strong>
            </div>

            {/* Compact Single-Page A4 Paper Bill Ledger Table */}
            <div className="mt-3 overflow-x-auto print:mt-1.5">
              <table className="paper-bill-table text-xs sm:text-[12.5px] print:text-[10px]">
                <thead>
                  <tr className="bg-[#eae7da] font-bold text-[#111815]">
                    <th className="px-1.5 py-1.5 text-center w-8 print:py-1">S.N.</th>
                    <th className="px-2.5 py-1.5 text-left print:py-1">
                      Particulars / Material &amp; Installation Details
                    </th>
                    <th className="px-2 py-1.5 text-center w-24 print:py-1">Qty / Area</th>
                    <th className="px-2 py-1.5 text-right w-24 print:py-1">Rate</th>
                    <th className="px-2.5 py-1.5 text-right w-28 print:py-1">Amount (Rs.)</th>
                  </tr>
                </thead>
                <tbody>
                  {result.lineItems.map((item, idx) => (
                    <tr key={item.id}>
                      <td className="px-1.5 py-1.5 text-center tabular-nums print:py-1">
                        {idx + 1}
                      </td>
                      <td className="px-2.5 py-1.5 print:py-1">
                        <div className="font-bold text-[#111815] leading-snug">{item.label}</div>
                        <div className="text-[11px] text-[#4a5a51] print:hidden">{item.detail}</div>
                      </td>
                      <td className="px-2 py-1.5 text-center font-semibold tabular-nums print:py-1">
                        {item.qtyLabel}
                      </td>
                      <td className="px-2 py-1.5 text-right tabular-nums print:py-1">
                        {item.unitRateLabel}
                      </td>
                      <td className="px-2.5 py-1.5 text-right font-bold tabular-nums print:py-1">
                        {formatNPR(item.amountNPR, { decimals: 2, prefix: "" })}
                      </td>
                    </tr>
                  ))}

                  <tr>
                    <td
                      colSpan={3}
                      rowSpan={3}
                      className="p-2.5 align-top bg-[#fcfbf6] print:p-1.5"
                    >
                      <div className="text-xs space-y-1.5 print:text-[9.5px] print:space-y-1">
                        <div>
                          <span className="font-bold uppercase text-[#111815]">
                            In Words:{" "}
                          </span>
                          <span className="border-b border-dotted border-[#4a5a51] font-semibold italic">
                            {result.amountInWords}
                          </span>
                        </div>
                        <div className="text-[11px] text-[#2c3a32] print:text-[9.5px]">
                          <strong>Unit Cost:</strong>{" "}
                          {formatNPR(result.costPerSqmNPR)}/sq.m ({formatNPR(result.costPerSqftNPR)}/sq.ft) · Validity: 30 days
                        </div>
                      </div>
                    </td>
                    <td className="px-2 py-1.5 text-right font-bold print:py-1">Sub-Total</td>
                    <td className="px-2.5 py-1.5 text-right font-bold tabular-nums print:py-1">
                      {formatNPR(result.subTotalNPR, { decimals: 2, prefix: "" })}
                    </td>
                  </tr>
                  <tr>
                    <td className="px-2 py-1.5 text-right font-semibold print:py-1">
                      VAT ({result.vatEnabled ? `${result.vatRatePercent}%` : "0%"})
                    </td>
                    <td className="px-2.5 py-1.5 text-right font-semibold tabular-nums print:py-1">
                      {formatNPR(result.vatAmountNPR, { decimals: 2, prefix: "" })}
                    </td>
                  </tr>
                  <tr className="bg-[#eae7da] text-sm font-black text-[#111815] print:text-[11px]">
                    <td className="px-2 py-2 text-right print:py-1">GRAND TOTAL (NPR)</td>
                    <td className="px-2.5 py-2 text-right tabular-nums underline decoration-double print:py-1">
                      {formatNPR(result.grandTotalNPR, { decimals: 2, prefix: "" })}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            {/* Preliminary Engineering & Scope Status Strip */}
            <div className={`mt-3 border px-3 py-1.5 text-[10.5px] leading-snug print:mt-1.5 print:py-1 print:text-[8.5px] print-avoid-break ${
              preliminaryCheck.reviewCount > 0
                ? "border-[#b45309] bg-[#fffbeb] text-[#78350f]"
                : "border-[#15803d] bg-[#f0fdf4] text-[#14532d]"
            }`}>
              <strong>Engineering Screening Status:</strong>{" "}
              {preliminaryCheck.reviewCount > 0
                ? `REVIEW REQUIRED (${preliminaryCheck.reviewCount} of ${preliminaryCheck.checks.length} preliminary checks flagged · Z=${preliminaryCheck.basis.seismicZoneZ.toFixed(2)}${preliminaryCheck.basis.seismicSource === "engineer_override" ? " engineer override" : ""} — verify Eng. Package Page 5 before procurement or construction).`
                : `Preliminary Pass (${preliminaryCheck.passedCount}/${preliminaryCheck.checks.length} · Z=${preliminaryCheck.basis.seismicZoneZ.toFixed(2)}${preliminaryCheck.basis.seismicSource === "engineer_override" ? " engineer override" : ""}) — Formal NEC-registered engineer review & stamp still required.`}{" "}
              {result.polymerNeedsSeam
                ? `Film roll warning: ${result.requiredPolymerWidthM}m needed > ${result.polymerRollWidthM}m roll width (detail seam/overlap). `
                : ""}
              C-profiles, locking wire, clamps, door hardware, gutters &amp; transport require itemized Full BOQ if not included in Lumpsum.
            </div>

            {/* Official Ruled Remarks / कैफियत Block */}
            <div className="mt-3 border border-[#2b3830] bg-[#fcfbf6] px-3 py-2 text-xs text-[#18221d] print:mt-2 print:py-1 print:text-[9.5px] print-avoid-break">
              <p className="font-extrabold uppercase tracking-[0.08em] text-[#111815]">
                Remarks / कैफियत:
              </p>
              {billRemarks.trim() ? (
                <p className="mt-0.5 whitespace-pre-line leading-snug text-[#1f2e26]">
                  {billRemarks.trim()}
                </p>
              ) : (
                <div className="mt-1.5 space-y-2 pb-0.5">
                  <div className="border-b border-dotted border-[#4a5a51]" />
                  <div className="border-b border-dotted border-[#4a5a51]" />
                </div>
              )}
            </div>

            {/* Compact Single-Page A4 Stamp & Signatures */}
            <div className="mt-6 grid grid-cols-3 items-end gap-4 pt-2 text-xs text-[#18221d] print:mt-3 print:pt-1 print:text-[10px] print-avoid-break">
              <div>
                <div className="w-40 border-b border-dotted border-[#1b2821]" />
                <p className="mt-1 font-bold">Customer&apos;s Signature</p>
              </div>
              <div className="flex justify-center">
                <div className="flex h-14 w-14 items-center justify-center rounded-full border border-dashed border-[#8a948a] text-center text-[8.5px] font-semibold uppercase leading-tight text-[#718073] print:h-11 print:w-11">
                  Official
                  <br />
                  Stamp
                </div>
              </div>
              <div className="flex flex-col items-end text-right">
                <div className="w-44 border-b border-dotted border-[#1b2821]" />
                <p className="mt-1 font-bold">
                  For: {catalog.settings.companyName}
                </p>
                <p className="text-[10.5px] text-[#4a5a51] print:text-[9px]">Authorized Signatory</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ================================================================= */}
      {/* VIEW 3: 3-PAGE ENGINEERING ESTIMATE, MEASUREMENT BOOK & VISUAL    */}
      {/* ================================================================= */}
      {viewMode === "eng-estimate" && (
        <EngineeringEstimate3Page
          projectId={projectId}
          localUnit={localUnit}
          siteLocality={effectiveLocality}
          customerName={customerName}
          customerPan={customerPan}
          customerPhone={customerPhone}
          district={location}
          location={displayLocation}
          lengthM={lengthM}
          widthM={widthM}
          gutterHeightM={gutterHeightM}
          ridgeHeightM={result.effectiveRidgeHeightM}
          columnSpacingM={columnSpacingM}
          pipeMaterialType={pipeMaterialType}
          sidewallNetHeightM={sidewallNetHeightM}
          includeIrrigation={includeIrrigation}
          dripLinesPerDam={dripLinesPerDam}
          includeMotor={includeMotor}
          includeAutoMixture={includeAutoMixture}
          lumpsumNote={lumpsumNote}
          billRemarks={billRemarks}
          settings={catalog.settings}
          result={result}
          captured3DSnapshot={captured3DSnapshot}
          onPrintDocument={handlePrintEngEstimate}
          calcStorageKey={calcStorageKey}
          onCalcOverridesChange={handleCalcOverridesChange}
        />
      )}
    </div>
  );
}
