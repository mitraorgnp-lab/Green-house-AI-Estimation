"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Box,
  Check,
  ChevronDown,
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
import { loadLocalCatalog, saveLocalCatalog } from "@/lib/local-store";
import { getLocalUnitsForDistrict } from "@/lib/nbc105-2025-local-units";
import {
  formatDateLocalized,
  formatNPRLocalized,
  NEPAL_DISTRICTS,
  sqmToKatthaLocalized,
  sqmToRopaniAanaLocalized,
  toDevanagariDigits,
} from "@/lib/nepal-format";
import {
  DEFAULT_BILL_REMARKS_EN,
  DEFAULT_BILL_REMARKS_NE,
  translateCatalogItemName,
  translateCompanyAddress,
  translateCompanyName,
  translateDistrictName,
  translateLocalUnitSuffix,
  translateMeshCategory,
  translateOpeningHours,
  translatePipeMaterial,
  translatePolymerCategory,
  translateRoofShape,
} from "@/lib/nepal-i18n";
import type { MasterCatalog, PipeMaterialType } from "@/lib/types";
import { AgentGreenhouseVisual } from "./AgentGreenhouseVisual";
import { EngineeringEstimate3Page } from "./EngineeringEstimate3Page";
import { useLanguage } from "./LanguageProvider";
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
  { id: "customer", en: "Customer & Site", ne: "ग्राहक र साइट", icon: UserRound },
  { id: "dimensions", en: "Dimensions & Beds", ne: "नाप र ड्याङ", icon: Ruler },
  { id: "roof", en: "Roof & Polymer", ne: "छानो र पोलिमर", icon: RoofIcon },
  { id: "net", en: "Sidewall & Net", ne: "साइडवाल र जाली", icon: NetIcon },
  { id: "irrigation", en: "Irrigation & Automation", ne: "सिँचाइ र मोटर", icon: IrrigationIcon },
  { id: "sensors", en: "Sensors & Equipment", ne: "सेन्सर र उपकरण", icon: EquipmentIcon },
  { id: "costs", en: "Misc. Costs & VAT", ne: "लमसम् र भ्याट", icon: CostsIcon },
  { id: "quotation", en: "Quotation", ne: "कोटेशन", icon: FileText },
];

function SectionNavigation({ total }: { total: string }) {
  const { isNe, tr } = useLanguage();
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
      <nav ref={index} aria-label={tr("Configuration sections", "अनुमान खण्डहरू")} className="ae-index">
        <h2>{tr("Configuration", "अनुमान खण्डहरू")}</h2>
        {sections.map(({ id, en, ne, icon: Icon }) => (
          <a key={id} href={"#" + id} aria-current={active === id ? "location" : undefined}>
            <Icon size={18} aria-hidden />
            {isNe ? ne : en}
            <ChevronRight className="ae-current" size={15} aria-hidden />
          </a>
        ))}
      </nav>
      <a className="ae-mobile-total" href="#quotation">
        <span>{tr("Total Price", "कुल रकम")}</span>
        <strong>{total}</strong>
        <ChevronRight size={17} aria-hidden />
      </a>
      <div className="ae-guide">
        <h2><Leaf size={17} aria-hidden />{tr("Field Agent Estimator", "फिल्ड एजेन्ट इस्टिमेटर")}</h2>
        <p>
          {tr(
            "Enter site size and options to get instant pricing, a 3D preview, and a printable bill.",
            "जग्गाको नाप र विकल्प छान्नुहोस् — तुरुन्त लागत, ३डी दृश्य र प्रिन्ट बिल तयार हुन्छ।"
          )}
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
  const { lang, isNe, tr } = useLanguage();
  const [catalog, setCatalog] = useState<MasterCatalog>(initialCatalog);
  const [viewMode, setViewMode] = useState<
    "estimator" | "paper-bill" | "eng-estimate"
  >("estimator");
  const [visualTab, setVisualTab] = useState<"3d" | "photo">("3d");
  const [captured3DSnapshot, setCaptured3DSnapshot] = useState<string | null>(null);
  const [showAdminDrawer, setShowAdminDrawer] = useState(false);
  const [showAdvancedStructure, setShowAdvancedStructure] = useState(false);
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
  const [billRemarks, setBillRemarks] = useState(DEFAULT_BILL_REMARKS_EN);
  const resolvedBillRemarks =
    isNe && billRemarks === DEFAULT_BILL_REMARKS_EN
      ? DEFAULT_BILL_REMARKS_NE
      : !isNe && billRemarks === DEFAULT_BILL_REMARKS_NE
        ? DEFAULT_BILL_REMARKS_EN
        : billRemarks;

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
  const [topVentSides, setTopVentSides] = useState<1 | 2>(1);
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
      setIncludeRollupCurtains(true);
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
      setTopVentSides(1);
      setIncludeRollupCurtains(false);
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

  // Jali / Mesh & Tier 1 Farm Add-Ons
  const [jaliId, setJaliId] = useState<string>("NONE");
  const [sidewallNetHeightM, setSidewallNetHeightM] = useState(2.0);
  const [includeHardwareKit, setIncludeHardwareKit] = useState(true);
  const [includeRollupCurtains, setIncludeRollupCurtains] = useState(false);
  const [includeInternalShade, setIncludeInternalShade] = useState(false);
  const [includeAntiHailNet, setIncludeAntiHailNet] = useState(false);

  // Irrigation, Motor, Auto Mixture & Sensors
  const [includeIrrigation, setIncludeIrrigation] = useState(true);
  const [dripLinesPerDam, setDripLinesPerDam] = useState(2);
  const [includeFogger, setIncludeFogger] = useState(false);
  const [waterTankLiters, setWaterTankLiters] = useState<0 | 1000 | 2000>(0);
  const [includeMotor, setIncludeMotor] = useState(false);
  const [includeAutoMixture, setIncludeAutoMixture] = useState(false);
  const [selectedSensors, setSelectedSensors] = useState<SelectedSensorQty[]>([]);

  // Transport, Lumpsum & VAT
  const [transportNPR, setTransportNPR] = useState(0);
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

  const effectiveLocality = useMemo(
    () => [localUnit.trim(), siteLocality.trim()].filter(Boolean).join(", "),
    [localUnit, siteLocality]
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
          topVentSides,
          topShape,
          pipeMaterialType,
          polymerId,
          jaliId,
          sidewallNetHeightM,
          includeHardwareKit,
          includeRollupCurtains,
          includeInternalShade,
          includeAntiHailNet,
          includeIrrigation,
          dripLinesPerDam,
          includeFogger,
          waterTankLiters,
          includeMotor,
          includeAutoMixture,
          selectedSensors,
          transportNPR,
          lumpsumNPR,
          lumpsumNote,
          includeVat,
          lang,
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
      topVentSides,
      topShape,
      pipeMaterialType,
      polymerId,
      jaliId,
      sidewallNetHeightM,
      includeHardwareKit,
      includeRollupCurtains,
      includeInternalShade,
      includeAntiHailNet,
      includeIrrigation,
      dripLinesPerDam,
      includeFogger,
      waterTankLiters,
      includeMotor,
      includeAutoMixture,
      selectedSensors,
      transportNPR,
      lumpsumNPR,
      lumpsumNote,
      includeVat,
      lang,
      catalog,
    ]
  );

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
      setAdminToast(tr("Default rates updated.", "डिफल्ट दररेट अपडेट भयो।"));
      setTimeout(() => setAdminToast(null), 3000);
      setShowAdminDrawer(false);
    } catch {
      setAdminToast(tr("Saved locally for this session.", "यो सेसनका लागि स्थानीय रूपमा सेभ भयो।"));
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

  const todayStr = formatDateLocalized(new Date(), lang);
  const openingHours = translateOpeningHours(
    catalog.settings.companyOpeningHours ||
      "Sunday to Friday, 7 am to 8 pm · Closed on Saturday",
    lang
  );
  const localizedCompanyName = translateCompanyName(catalog.settings.companyName, lang);
  const localizedCompanyAddress = translateCompanyAddress(catalog.settings.companyAddress, lang);
  const localizedDisplayLocation = isNe
    ? [
        siteLocality.trim(),
        localUnit.trim() ? translateLocalUnitSuffix(localUnit.trim(), lang) : "",
        translateDistrictName(location, lang),
      ]
        .filter(Boolean)
        .join(", ")
    : displayLocation;

  return (
    <div className="agent-studio">
      <div className="ae-toolbar no-print">
        <h1>{tr("Agent Greenhouse Estimation", "एजेन्ट ग्रीनहाउस इस्टिमेसन")}</h1>
        <div className="ae-modes" role="group" aria-label={tr("Estimation views", "दृश्य छान्नुहोस्")}>
          <button type="button" onClick={() => setViewMode("estimator")} aria-pressed={viewMode === "estimator"}>
            <Box size={16} /> {tr("Estimator & 3D", "इस्टिमेटर र ३डी")}
          </button>
          <button type="button" onClick={() => setViewMode("paper-bill")} aria-pressed={viewMode === "paper-bill"}>
            <FileText size={16} /> {tr("Paper Bill", "कागजी बिल")}
          </button>
          <button type="button" onClick={() => setViewMode("eng-estimate")} aria-pressed={viewMode === "eng-estimate"}>
            <ClipboardList size={16} /> {tr("Eng. Package", "इन्जिनियरिङ प्याकेज")}
          </button>
        </div>
        <div className="ae-tools">
          <button type="button" onClick={() => setShowAdminDrawer((s) => !s)}
            aria-expanded={showAdminDrawer} className="ae-button">
            <SlidersHorizontal size={16} /> {tr("Default Rates", "डिफल्ट दररेट")}
          </button>
          <Link href="/master-data" className="ae-button">
            <Settings2 size={16} /> {tr("Rate Master", "दररेट मास्टर")}
          </Link>
          <button type="button" onClick={handlePrintPaperBill} className="ae-button ae-primary">
            <Printer size={16} /> {tr("Print Bill", "बिल प्रिन्ट")}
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
                {tr("Admin Controls", "एडमिन नियन्त्रण")}
              </p>
              <h2 className="text-lg font-extrabold text-[#153d2b]">
                {tr("Default Unit Rates & Allowances", "डिफल्ट दररेट र भत्ताहरू")}
              </h2>
            </div>
            <button
              type="button"
              onClick={() => setShowAdminDrawer(false)}
              className="ae-button"
            >
              {tr("Close", "बन्द गर्नुहोस्")}
            </button>
          </div>

          <div className="ae-rate-grid">
            <div>
              <label className={labelCls} htmlFor="rate-0">{tr("M15 मसला / Pier", "M15 मसला / जग")}</label>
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
              <label className={labelCls} htmlFor="rate-1">{tr("Install / m²", "जडान / व.मि.")}</label>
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
              <label className={labelCls} htmlFor="rate-2">{tr("Polymer Extra %", "पोलिमर थप %")}</label>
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
              <label className={labelCls} htmlFor="rate-3">{tr("Motor (NPR)", "मोटर (रू.)")}</label>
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
              <label className={labelCls} htmlFor="rate-4">{tr("Auto Mix (NPR)", "अटो मिक्सर (रू.)")}</label>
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
                {savingAdmin ? tr("Saving...", "सेभ हुँदैछ...") : tr("Save Defaults", "डिफल्ट सेभ गर्नुहोस्")}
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
          <SectionNavigation total={formatNPRLocalized(result.grandTotalNPR, lang, { decimals: 2 })} />
          <div className="ae-config">
            <section id="customer" className="ae-section">
              <SectionHeading icon={UserRound}>{tr("Customer & Site Details", "ग्राहक र साइट विवरण")}</SectionHeading>
              <div className="ae-customer-grid">
                <div>
                  <label className={labelCls} htmlFor="customerName">
                    {tr("Customer / Farm Name", "ग्राहक / फार्मको नाम")}
                  </label>
                  <input
                    id="customerName"
                    type="text"
                    placeholder={tr("e.g. Gandaki Krishi Farm", "जस्तै: गण्डकी कृषि फार्म")}
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className={labelCls} htmlFor="customerPan">
                    {tr("PAN No.", "प्यान नं.")}
                  </label>
                  <input
                    id="customerPan"
                    type="text"
                    inputMode="numeric"
                    maxLength={9}
                    placeholder={tr("Optional 9-digit PAN", "ऐच्छिक ९ अङ्कको प्यान")}
                    value={customerPan}
                    onChange={(e) =>
                      setCustomerPan(e.target.value.replace(/\D/g, "").slice(0, 9))
                    }
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className={labelCls} htmlFor="customerPhone">
                    {tr("Phone", "फोन नं.")}
                  </label>
                  <input
                    id="customerPhone"
                    type="text"
                    placeholder={tr("e.g. 98560-XXXXX", "जस्तै: ९८५६०-XXXXX")}
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className={labelCls} htmlFor="location">
                    {tr("District", "जिल्ला")}
                  </label>
                  <select
                    id="location"
                    value={location}
                    onChange={(e) => {
                      setLocation(e.target.value);
                      setLocalUnit("");
                    }}
                    className={inputCls}
                  >
                    {NEPAL_DISTRICTS.map((d) => (
                      <option key={d} value={d}>
                        {translateDistrictName(d, lang)}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className={labelCls} htmlFor="localUnit">
                    {tr("Municipality / Palika", "नगरपालिका / गाउँपालिका")}
                  </label>
                  <select
                    id="localUnit"
                    value={localUnit}
                    onChange={(e) => {
                      setLocalUnit(e.target.value);
                    }}
                    className={inputCls}
                  >
                    <option value="">
                      {tr("-- Select Municipality / Palika --", "-- स्थानीय तह छान्नुहोस् --")}
                    </option>
                    {districtLocalUnits.map((u) => (
                      <option key={u.localUnit} value={u.localUnit}>
                        {translateLocalUnitSuffix(u.localUnit, lang)}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="ae-locality">
                  <label className={labelCls} htmlFor="siteLocality">
                    {tr("Ward / Tole", "वडा / टोल")}
                  </label>
                  <input
                    id="siteLocality"
                    type="text"
                    placeholder={tr("e.g. Ward 17, Birauta Tole", "जस्तै: वडा १७, बिरौटा टोल")}
                    value={siteLocality}
                    onChange={(e) => setSiteLocality(e.target.value)}
                    className={inputCls}
                  />
                </div>
              </div>
            </section>

            <section id="dimensions" className="ae-section">
              <SectionHeading icon={Ruler}>{tr("Size & Beds (ड्याङ)", "नाप र ड्याङ")}</SectionHeading>
              <div className="ae-presets">
                <span>{tr("Quick size", "तयारी नाप")}</span>
                {[100, 200, 300, 500].map((sqm) => (
                  <button key={sqm} type="button" onClick={() => applyAreaPreset(sqm)}>
                    {isNe ? `${toDevanagariDigits(sqm)} व.मि.` : `${sqm} m²`}
                  </button>
                ))}
              </div>
              <div className="ae-measures">
                <div>
                  <label className={labelCls} htmlFor="lengthM">{tr("Length", "लम्बाइ")}<span className="sr-only"> ({tr("m", "मि.")})</span></label>
                  <div className="ae-measure">
                    <NumericInput id="lengthM"
                      min={4}
                      max={150}
                      fallbackValue={24}
                      value={lengthM}
                      onValueChange={setLengthM}
                      className={inputCls}
                    />
                    <span>{tr("m", "मि.")}</span>
                  </div>
                </div>
                <div>
                  <label className={labelCls} htmlFor="widthM">{tr("Width", "चौडाइ")}<span className="sr-only"> ({tr("m", "मि.")})</span></label>
                  <div className="ae-measure">
                    <NumericInput id="widthM"
                      min={3}
                      max={60}
                      fallbackValue={8}
                      value={widthM}
                      onValueChange={setWidthM}
                      className={inputCls}
                    />
                    <span>{tr("m", "मि.")}</span>
                  </div>
                </div>
                <div>
                  <label className={labelCls} htmlFor="gutterHeightM">{tr("Side Height", "साइड उचाइ")}<span className="sr-only"> ({tr("m", "मि.")})</span></label>
                  <div className="ae-measure">
                    <NumericInput id="gutterHeightM"
                      min={2}
                      max={8}
                      fallbackValue={3.0}
                      value={gutterHeightM}
                      onValueChange={setGutterHeightM}
                      className={inputCls}
                    />
                    <span>{tr("m", "मि.")}</span>
                  </div>
                </div>
                <div>
                  <div className="ae-ridge-label">
                    <label className={labelCls} htmlFor="ridgeHeightM">{tr("Center Height", "बीचको उचाइ")}<span className="sr-only"> ({tr("m", "मि.")})</span></label>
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
                      {useSlope45 ? tr("Auto", "अटो") : tr("Custom", "कस्टम")}
                    </button>
                  </div>
                  {useSlope45 ? (
                    <output id="ridgeHeightM" className="ae-measure ae-auto">
                      {isNe ? toDevanagariDigits(result.effectiveRidgeHeightM) : result.effectiveRidgeHeightM}<span>{tr("m", "मि.")}</span>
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
                      <span>{tr("m", "मि.")}</span>
                    </div>
                  )}
                </div>
              </div>

              <dl className="ae-metrics">
                <div>
                  <dt>{tr("Total Area", "कुल क्षेत्रफल")}</dt>
                  <dd>{isNe ? `${toDevanagariDigits(result.areaSqm)} व.मि.` : `${result.areaSqm} m²`}</dd>
                  <dd>{sqmToRopaniAanaLocalized(result.areaSqm, lang)}</dd>
                </div>
                <div>
                  <dt>{tr("Terai Unit", "तराई एकाइ")}</dt>
                  <dd>{sqmToKatthaLocalized(result.areaSqm, lang)}</dd>
                  <dd>{isNe ? `${toDevanagariDigits(Math.round(result.areaSqft))} व.फि.` : `${Math.round(result.areaSqft)} ft²`}</dd>
                </div>
                <div>
                  <dt>{tr("Steel Pipes", "स्टिल पाइप")}</dt>
                  <dd>{isNe ? `${toDevanagariDigits(result.totalPipes6mPcs)} थान` : `${result.totalPipes6mPcs} pcs`}</dd>
                  <dd>{translatePipeMaterial(pipeMaterialType, lang)}</dd>
                </div>
                <div>
                  <dt>{tr("Foundation", "जग (मसला)")}</dt>
                  <dd>{isNe ? `${toDevanagariDigits(result.m15FootingsCount)} जग` : `${result.m15FootingsCount} piers`}</dd>
                  <dd>{isNe ? `~${toDevanagariDigits(result.m15CementBags)} बोरा सिमेन्ट` : `~${result.m15CementBags} bags`}</dd>
                </div>
              </dl>

              {/* Dams (1m default) & Gap (40cm default) Auto-Calculator */}
              <div id="beds" className="ae-beds">
                <div className="ae-bed-heading">
                  <LandPlot size={20} aria-hidden />
                  <h3>{tr("Raised Beds (ड्याङ)", "बिरुवा लगाउने ड्याङ")}</h3>
                  <strong>{isNe ? `${toDevanagariDigits(result.numDams)} ड्याङ` : `${result.numDams} beds`}</strong>
                </div>
                <div className="ae-bed-fields">
                  <div>
                    <label className={labelCls} htmlFor="damWidthM">{tr("Dam Width", "ड्याङ चौडाइ")}<span className="sr-only"> ({tr("m", "मि.")})</span></label>
                    <div className="ae-measure">
                      <NumericInput id="damWidthM"
                        min={0.5}
                        max={2.5}
                        fallbackValue={1.0}
                        value={damWidthM}
                        onValueChange={setDamWidthM}
                        className={inputCls}
                      />
                      <span>{tr("m", "मि.")}</span>
                    </div>
                  </div>
                  <div>
                    <label className={labelCls} htmlFor="damGapCm">{tr("Walkway Gap", "बाटोको दूरी")}<span className="sr-only"> ({tr("cm", "से.मि.")})</span></label>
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
                      <span>{tr("cm", "से.मि.")}</span>
                    </div>
                  </div>
                </div>

                <div className="ae-planting">
                  <div className="ae-diagram" tabIndex={0} role="region" aria-label={tr("Raised bed layout", "ड्याङ नक्सा")}>
                    {Array.from({ length: Math.min(result.numDams, 9) }, (_, idx) => (
                      <React.Fragment key={idx}>
                        <div className="ae-bed">
                          {isNe
                            ? `ड्याङ ${toDevanagariDigits(idx + 1)} (${toDevanagariDigits(damWidthM)} मि.)`
                            : `D${idx + 1} (${damWidthM}m)`}
                        </div>
                        {idx < Math.min(result.numDams, 9) - 1 && (
                          <div className="ae-walkway">
                            {isNe ? `${toDevanagariDigits(damGapCm)} से.मि.` : `${damGapCm}cm`}
                          </div>
                        )}
                      </React.Fragment>
                    ))}
                  </div>
                  <p>
                    {tr("Bed length:", "ड्याङ लम्बाइ:")}{" "}
                    <strong>{isNe ? `${toDevanagariDigits(result.damLengthM)} मि.` : `${result.damLengthM}m`}</strong> ·{" "}
                    {tr("Planting area:", "खेती हुने क्षेत्र:")}{" "}
                    <strong className="text-[#153d2b]">
                      {isNe
                        ? `${toDevanagariDigits(result.totalDamAreaSqm)} व.मि. (${toDevanagariDigits(result.effectivePlantingPct)}%)`
                        : `${result.totalDamAreaSqm} m² (${result.effectivePlantingPct}%)`}
                    </strong>
                  </p>
                </div>
              </div>
            </section>

            {/* 02 · TOP SHAPE & POLYMER */}
            <section id="roof" className="ae-section ae-options">
              <SectionHeading icon={RoofIcon}>
                {tr("Roof & Polymer", "छानो र पोलिमर")}
              </SectionHeading>

              {/* Build Grade & Collapsible Advanced Options */}
              <div className="mb-4 rounded-xl border border-[#dce4d8] bg-[#f4f8f4] p-3 space-y-2.5">
                <span className="block text-xs font-extrabold uppercase tracking-[0.08em] text-[#153d2b]">
                  {tr("Build Grade", "संरचना स्तर")}
                </span>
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
                    <div className="font-extrabold">{tr("Standard Tunnel", "साधारण टनेल")}</div>
                    <div className={`text-[11px] ${specTier === "low-cost-tunnel" ? "text-[#d7edc9]" : "text-[#526356]"}`}>
                      {tr("Everyday farm polyhouse", "साधारण व्यावसायिक पोलीहाउस")}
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
                    <div className="font-extrabold">{tr("Govt. Spec (Heavy Duty)", "सरकारी मापदण्ड (हेभी ड्युटी)")}</div>
                    <div className={`text-[11px] ${specTier === "govt-nvgh-2081" ? "text-[#d7edc9]" : "text-[#526356]"}`}>
                      {tr("Heavier pipes, deeper piers & top vent", "मोटो पाइप, गहिरो जग र टप भेन्ट")}
                    </div>
                  </button>
                </div>

                <div className="border-t border-[#dce4d8] pt-2">
                  <button
                    type="button"
                    aria-expanded={showAdvancedStructure}
                    onClick={() => setShowAdvancedStructure((prev) => !prev)}
                    className="flex w-full items-center justify-between gap-2 text-left text-xs font-bold text-[#153d2b]"
                  >
                    <span className="inline-flex items-center gap-1.5">
                      <ChevronDown
                        size={15}
                        className={showAdvancedStructure ? "rotate-180 transition-transform" : "transition-transform"}
                        aria-hidden="true"
                      />
                      {tr("Advanced Structure Options", "थप संरचना सेटिङ")}
                    </span>
                    <span className="text-[11px] font-medium text-[#526356] tabular-nums">
                      {isNe
                        ? `${toDevanagariDigits(columnSpacingM.toFixed(1))} मि. · ${toDevanagariDigits(pierDepthM.toFixed(2))} मि.`
                        : `${columnSpacingM.toFixed(1)}m · ${pierDepthM.toFixed(2)}m`}
                    </span>
                  </button>

                  {showAdvancedStructure && (
                    <div className="grid grid-cols-1 gap-2.5 pt-2 sm:grid-cols-3">
                      <label className="space-y-1">
                        <span className="block text-[10px] font-bold uppercase text-[#355c3d]">
                          {tr("Column Spacing", "पिलर दूरी")}
                        </span>
                        <select
                          value={columnSpacingM}
                          onChange={(e) => setColumnSpacingM(Number(e.target.value))}
                          className="w-full rounded-lg border border-[#c7d3c4] bg-white px-2.5 py-1.5 text-xs font-bold"
                        >
                          <option value={2.0}>{tr("2.0 m (High Wind)", "२.० मि. (धेरै हावा)")}</option>
                          <option value={2.5}>{tr("2.5 m (Reinforced)", "२.५ मि. (मजबुत)")}</option>
                          <option value={3.0}>{tr("3.0 m (Standard)", "३.० मि. (साधारण)")}</option>
                        </select>
                      </label>
                      <label className="space-y-1">
                        <span className="block text-[10px] font-bold uppercase text-[#355c3d]">
                          {tr("Foundation Depth", "जगको गहिराइ")}
                        </span>
                        <select
                          value={pierDepthM}
                          onChange={(e) => setPierDepthM(Number(e.target.value))}
                          className="w-full rounded-lg border border-[#c7d3c4] bg-white px-2.5 py-1.5 text-xs font-bold"
                        >
                          <option value={0.6}>{tr("0.60 m (Standard)", "०.६० मि. (साधारण)")}</option>
                          <option value={0.75}>{tr("0.75 m", "०.७५ मि.")}</option>
                          <option value={0.9}>{tr("0.90 m (Govt. Spec)", "०.९० मि. (सरकारी मापदण्ड)")}</option>
                          <option value={1.0}>{tr("1.00 m (Deep)", "१.०० मि. (गहिरो)")}</option>
                        </select>
                      </label>
                      <label className="space-y-1">
                        <span className="block text-[10px] font-bold uppercase text-[#355c3d]">
                          {tr("Top Ridge Vent", "माथिल्लो भेन्टिलेसन")}
                        </span>
                        <select
                          value={topVentHeightM}
                          onChange={(e) => setTopVentHeightM(Number(e.target.value))}
                          className="w-full rounded-lg border border-[#c7d3c4] bg-white px-2.5 py-1.5 text-xs font-bold"
                        >
                          <option value={0}>{tr("None", "छैन")}</option>
                          <option value={0.8}>{tr("0.80 m", "०.८० मि.")}</option>
                          <option value={0.9}>{tr("0.90 m", "०.९० मि.")}</option>
                          <option value={1.0}>{tr("1.00 m", "१.०० मि.")}</option>
                        </select>
                      </label>
                      {topVentHeightM > 0 && (
                        <label className="space-y-1 sm:col-span-3">
                          <span className="block text-[10px] font-bold uppercase text-[#355c3d]">
                            {tr("Top Vent Sides", "माथिल्लो भेन्ट साइड")}
                          </span>
                          <div className="grid grid-cols-2 gap-2">
                            {([1, 2] as const).map((sides) => (
                              <button
                                key={sides}
                                type="button"
                                aria-pressed={topVentSides === sides}
                                onClick={() => setTopVentSides(sides)}
                                className={`rounded-lg border px-2.5 py-1.5 text-xs font-bold transition ${
                                  topVentSides === sides
                                    ? "border-[#153d2b] bg-[#153d2b] text-white"
                                    : "border-[#c7d3c4] bg-white text-[#153d2b] hover:bg-[#edf3ec]"
                                }`}
                              >
                                {sides === 1
                                  ? tr("1-Sided Vent", "एक-तर्फी भेन्ट")
                                  : tr("2-Sided Vent", "दुई-तर्फी भेन्ट")}
                              </button>
                            ))}
                          </div>
                        </label>
                      )}
                    </div>
                  )}
                </div>
              </div>

              <div className="ae-choice-grid">
                {(
                  [
                    {
                      id: "Curve",
                      image: "/images/roof-curve.jpg",
                      title: tr("Curve Top (Arch)", "कर्भ छानो (आर्च)"),
                      desc: tr("Curved arch roof", "घुमाउरो आर्च छानो"),
                    },
                    {
                      id: "InverseV",
                      image: "/images/roof-inverse-v.jpg",
                      title: tr("Inverse-V Top (Gable)", "इन्भर्स-V छानो (ग्याबल)"),
                      desc: tr("Pitched gable roof", "त्रिकोणीय ग्याबल छानो"),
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
                            <Check size={14} aria-hidden="true" /> {tr("Selected", "छानिएको")}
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
                <span className="ae-choice-title" id="pipe-label">{tr("Pipe Type", "पाइप प्रकार")}</span>
                <div className="flex gap-2" role="group" aria-labelledby="pipe-label">
                  {(["GI Pipe", "MS Pipe"] as const).map((mat) => (
                    <button
                      key={mat}
                      type="button"
                      onClick={() => setPipeMaterialType(mat)}
                      aria-pressed={pipeMaterialType === mat}
                      className="ae-option-btn"
                    >
                      {translatePipeMaterial(mat, lang)}
                    </button>
                  ))}
                </div>
              </div>

              {/* Automated Polymer Area Readout */}
              <div className="ae-option-readout">
                <div className="ae-option-row">
                  <span className="font-semibold">
                    {tr("Polymer Area", "पोलिमर क्षेत्रफल")}{" "}
                    <span className="font-normal opacity-80">({tr("incl. margin", "थप मार्जिन सहित")})</span>
                  </span>
                  <span className="text-[18px] font-bold">
                    {isNe ? `${toDevanagariDigits(result.totalPolymerAreaSqm)} व.मि.` : `${result.totalPolymerAreaSqm} m²`}
                  </span>
                </div>
              </div>

              {/* Polymer Family Switcher with Real Material Swatch Photos */}
              <div className="grid gap-3" role="group" aria-labelledby="polymer-label">
                <h3 className="ae-choice-title" id="polymer-label">{tr("Polymer Type", "पोलिमर प्रकार")}</h3>
                <div className="ae-choice-grid">
                  {(
                    [
                      {
                        id: "UV Polymer",
                        image: "/images/polymer-uv.jpg",
                        label: tr("UV Polymer (Micron)", "युभी पोलिमर (माइक्रोन)"),
                        sub: tr("Clear multi-layer UV sheet", "पारदर्शी युभी प्लास्टिक सिट"),
                      },
                      {
                        id: "Seal Polymer",
                        image: "/images/polymer-seal.jpg",
                        label: tr("Silpaulin (GSM)", "सिलपोलिन (GSM)"),
                        sub: tr("Heavy woven cross-laminated sheet", "बलियो बुनेको सिलपोलिन सिट"),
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
                    const unitName =
                      poly.specUnit ||
                      (polymerFamily === "Seal Polymer" ? "GSM" : "micron");
                    const unitLabel = isNe
                      ? `${toDevanagariDigits(poly.specValue ?? poly.thicknessMicron)} ${unitName === "micron" ? "माइक्रोन" : unitName}`
                      : `${poly.specValue ?? poly.thicknessMicron} ${unitName}`;
                    return (
                      <button
                        key={poly.id}
                        type="button"
                        onClick={() => setPolymerId(poly.id)}
                        aria-pressed={active}
                        className="ae-choice"
                      >
                        <span className="ae-choice-title">
                          {translateCatalogItemName(poly.name, lang)} <ChoiceCheck active={active} />
                        </span>
                        <span className="ae-option-row mt-auto">
                          <span className="ae-choice-detail">
                            <span className="block">{unitLabel}</span>
                            {formatNPRLocalized(poly.ratePerSqmNPR, lang, { decimals: 0 })}/{tr("m²", "व.मि.")}
                          </span>
                          <span className="ae-option-price self-end">
                            {formatNPRLocalized(
                              result.totalPolymerAreaSqm * poly.ratePerSqmNPR,
                              lang,
                              { decimals: 0 }
                            )}
                          </span>
                        </span>
                      </button>
                    );
                  })}
                </div>

                {/* Optional Roof Protection Add-Ons */}
                <div className="ae-choice-grid mt-2">
                  <label className="ae-choice">
                    <span className="ae-choice-title">
                      <span>{tr("Internal Shade Screen (50%)", "भित्री ५०% छहारी जाली")}</span>
                      <input
                        type="checkbox"
                        checked={includeInternalShade}
                        onChange={(e) => setIncludeInternalShade(e.target.checked)}
                      />
                    </span>
                    <span className="ae-choice-detail">
                      {includeInternalShade
                        ? isNe
                          ? `${toDevanagariDigits(result.internalShadeSqm)} व.मि. (+१२% ओभरल्याप)`
                          : `${result.internalShadeSqm} m² (+12% overlap)`
                        : tr("Controls summer heat inside", "गर्मीमा भित्री तापक्रम घटाउने")}
                    </span>
                    <span className="ae-option-price mt-auto">
                      {includeInternalShade
                        ? formatNPRLocalized(result.internalShadeCostNPR, lang, { decimals: 0 })
                        : isNe ? "रू. १००/व.मि." : "NPR 100/m²"}
                    </span>
                  </label>

                  <label className="ae-choice">
                    <span className="ae-choice-title">
                      <span>{tr("Anti-Hail Net (असिना जाली)", "बाहिरी असिना जाली")}</span>
                      <input
                        type="checkbox"
                        checked={includeAntiHailNet}
                        onChange={(e) => setIncludeAntiHailNet(e.target.checked)}
                      />
                    </span>
                    <span className="ae-choice-detail">
                      {includeAntiHailNet
                        ? isNe
                          ? `${toDevanagariDigits(result.antiHailNetSqm)} व.मि. (छानो माथि)`
                          : `${result.antiHailNetSqm} m² (above roof film)`
                        : tr("External hailstone protection (70-75 GSM)", "असिनाबाट छानो जोगाउने जाली")}
                    </span>
                    <span className="ae-option-price mt-auto">
                      {includeAntiHailNet
                        ? formatNPRLocalized(result.antiHailNetCostNPR, lang, { decimals: 0 })
                        : isNe ? "रू. ७०/व.मि." : "NPR 70/m²"}
                    </span>
                  </label>
                </div>
              </div>
            </section>

            {/* 03 · JALI / MESH TYPE */}
            <section id="net" className="ae-section ae-options">
              <SectionHeading
                icon={NetIcon}
                action={result.hasJali && (
                  <label className="flex items-center gap-2 text-[13px] font-semibold">
                    {tr("Net Height (m)", "जाली उचाइ (मि.)")}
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
                {tr("Sidewall Net (जाली)", "साइडवाल जाली")}
              </SectionHeading>

              <img
                src="/images/jali-mesh.jpg"
                alt={tr("UV insect net with roll-up sidewall", "युभी किरा छेक्ने जाली साइडवाल")}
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
                    {tr("None (Open Sides)", "नराख्ने (खुल्ला साइड)")} <ChoiceCheck active={jaliId === "NONE"} />
                  </span>
                  <span className="ae-choice-detail">
                    {topVentHeightM > 0
                      ? tr("Open sidewalls · top vent net still included", "साइडवाल खुल्ला · माथिल्लो भेन्ट जाली समावेश")
                      : isNe ? "० व.मि. · रू. ०" : "0 m² · NPR 0"}
                  </span>
                </button>

                {catalog.meshes
                  .filter((mesh) => mesh.meshCategory !== "Hail Net")
                  .map((mesh) => {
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
                        {translateCatalogItemName(mesh.name, lang)} <ChoiceCheck active={active} />
                      </span>
                      <span className="ae-option-row mt-auto">
                        <span className="ae-choice-detail">{translateMeshCategory(mesh.meshCategory, lang)}</span>
                        <span aria-hidden="true" className="ae-choice-detail">·</span>
                        <span className="ae-option-price">
                          {formatNPRLocalized(mesh.ratePerSqmNPR, lang, { decimals: 0 })}/{tr("m²", "व.मि.")}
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
                      {tr("Net Area:", "जाली क्षेत्रफल:")}{" "}
                      <strong>{isNe ? `${toDevanagariDigits(result.jaliAreaSqm)} व.मि.` : `${result.jaliAreaSqm} m²`}</strong>
                    </span>
                    <strong className="ae-option-price">
                      {formatNPRLocalized(result.jaliCostNPR, lang, { decimals: 0 })}
                    </strong>
                  </div>
                </div>
              )}

              <label className="ae-choice ae-tax">
                <span>
                  <span className="ae-choice-title">
                    {tr("Roll-Up UV Poly Curtains (रोल-अप पर्दा)", "रोल-अप युभी पोली पर्दा")}
                  </span>
                  <span className="ae-choice-detail">
                    {includeRollupCurtains
                      ? isNe
                        ? `थप ${toDevanagariDigits(result.rollupCurtainPolymerSqm)} व.मि. (${formatNPRLocalized(result.rollupCurtainCostNPR, lang, { decimals: 0 })})`
                        : `Extra ${result.rollupCurtainPolymerSqm} m² (${formatNPRLocalized(result.rollupCurtainCostNPR, lang, { decimals: 0 })})`
                      : tr(
                          "Rain & cold protection curtains over sidewall nets & vents",
                          "वर्षा र चिसोबाट जोगाउने साइडवाल तथा भेन्ट पर्दा"
                        )}
                  </span>
                </span>
                <input
                  type="checkbox"
                  checked={includeRollupCurtains}
                  onChange={(e) => setIncludeRollupCurtains(e.target.checked)}
                />
              </label>
            </section>

            {/* 04 · IRRIGATION, MOTOR & AUTO MIXTURE */}
            <section id="irrigation" className="ae-section ae-options">
              <SectionHeading icon={IrrigationIcon}>
                {tr("Irrigation & Motor", "सिँचाइ र मोटर")}
              </SectionHeading>

              <img
                src="/images/sensors-automixture.jpg"
                alt={tr("Irrigation 1HP motor pump, disc filter, Venturi auto-mixture dosing barrel and climate sensor", "१ HP मोटर पम्प, डिस्क फिल्टर, भेन्चुरी अटो-मिक्सर र क्लाइमेट सेन्सर")}
                className="ae-option-photo object-[center_75%]"
              />

              <div className="ae-choice-grid ae-equipment">
                <label className="ae-choice">
                  <span className="ae-choice-title">
                    <span><Droplet aria-hidden="true" /> {tr("Drip Irrigation", "थोपा सिँचाइ")}</span>
                    <input
                      type="checkbox"
                      checked={includeIrrigation}
                      onChange={(e) => setIncludeIrrigation(e.target.checked)}
                    />
                  </span>
                  <span className="ae-choice-detail">
                    {includeIrrigation
                      ? isNe
                        ? `${toDevanagariDigits(result.numDams)} ड्याङ (${toDevanagariDigits(result.dripLateralMeters)} मि.)`
                        : `${result.numDams} dams (${result.dripLateralMeters}m)`
                      : tr("Excluded", "नराखिएको")}
                  </span>
                  {includeIrrigation && (
                    <span className="ae-option-row mt-auto text-[12px] font-semibold">
                      <span id="lines-label">{tr("Lines/dam:", "लाइन/ड्याङ:")}</span>
                      <select
                        aria-labelledby="lines-label"
                        value={dripLinesPerDam}
                        onChange={(e) => setDripLinesPerDam(Number(e.target.value))}
                        className={inputCls}
                      >
                        <option value={1}>{isNe ? "१" : "1"}</option>
                        <option value={2}>{isNe ? "२" : "2"}</option>
                        <option value={3}>{isNe ? "३" : "3"}</option>
                      </select>
                    </span>
                  )}
                </label>

                <label className="ae-choice">
                  <span className="ae-choice-title">
                    <span><Cog aria-hidden="true" /> {tr("Water Motor", "पानी मोटर")}</span>
                    <input
                      type="checkbox"
                      checked={includeMotor}
                      onChange={(e) => setIncludeMotor(e.target.checked)}
                    />
                  </span>
                  <span className="ae-choice-detail">{tr("1 HP Pump Set", "१ HP पम्प सेट")}</span>
                  <span className="ae-option-price mt-auto">
                    {formatNPRLocalized(catalog.settings.motorPumpRateNPR ?? 18500, lang, {
                      decimals: 0,
                    })}
                  </span>
                </label>

                <label className="ae-choice">
                  <span className="ae-choice-title">
                    <span><FlaskConical aria-hidden="true" /> {tr("Auto Mixture", "अटो-मिक्सर")}</span>
                    <input
                      type="checkbox"
                      checked={includeAutoMixture}
                      onChange={(e) => setIncludeAutoMixture(e.target.checked)}
                    />
                  </span>
                  <span className="ae-choice-detail">{tr("Auto Nutrient Dosing", "स्वचालित मल घोल प्रणाली")}</span>
                  <span className="ae-option-price mt-auto">
                    {formatNPRLocalized(catalog.settings.autoMixtureRateNPR ?? 24000, lang, {
                      decimals: 0,
                    })}
                  </span>
                </label>

                <label className="ae-choice">
                  <span className="ae-choice-title">
                    <span><IrrigationIcon aria-hidden="true" /> {tr("Fogger / Misting (फगर)", "४-वे फगर / मिस्टिङ")}</span>
                    <input
                      type="checkbox"
                      checked={includeFogger}
                      onChange={(e) => setIncludeFogger(e.target.checked)}
                    />
                  </span>
                  <span className="ae-choice-detail">
                    {includeFogger
                      ? isNe
                        ? `${toDevanagariDigits(result.foggerNozzlesCount)} नोजल + ${toDevanagariDigits(result.foggerPipeMeters)} मि. पाइप`
                        : `${result.foggerNozzlesCount} nozzles + ${result.foggerPipeMeters}m pipe`
                      : tr("Overhead cooling & humidity mist", "चिसो र आद्रता बढाउने फगर सेट")}
                  </span>
                  <span className="ae-option-price mt-auto">
                    {includeFogger
                      ? formatNPRLocalized(result.foggerCostNPR, lang, { decimals: 0 })
                      : isNe ? "अटो किट दर" : "Auto kit rate"}
                  </span>
                </label>

                <div className="ae-choice col-span-full">
                  <span className="ae-choice-title">
                    <span>{tr("Water Tank (पानी ट्याङ्की)", "सिँचाइ पानी ट्याङ्की")}</span>
                    {waterTankLiters > 0 && (
                      <span className="ae-option-price">
                        {formatNPRLocalized(result.waterTankCostNPR, lang, { decimals: 0 })}
                      </span>
                    )}
                  </span>
                  <div className="grid grid-cols-3 gap-2 pt-1">
                    {([0, 1000, 2000] as const).map((liters) => (
                      <button
                        key={liters}
                        type="button"
                        aria-pressed={waterTankLiters === liters}
                        onClick={() => setWaterTankLiters(liters)}
                        className="ae-option-btn"
                      >
                        {liters === 0
                          ? tr("None", "नराख्ने")
                          : isNe
                            ? `${toDevanagariDigits(liters)} लि.`
                            : `${liters.toLocaleString()} L`}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </section>

            {/* Multi-Select Sensors */}
            <section id="sensors" className="ae-section ae-options">
              <SectionHeading
                icon={EquipmentIcon}
                action={result.sensorsSubtotalNPR > 0 && (
                  <span className="ae-option-price">
                    {tr("Sensors:", "सेन्सर:")} {formatNPRLocalized(result.sensorsSubtotalNPR, lang, { decimals: 0 })}
                  </span>
                )}
              >
                {tr("Sensors (Optional)", "सेन्सरहरू (ऐच्छिक)")}
              </SectionHeading>

              <div className="grid gap-[10px]">
                {sensorList.map((sensor) => {
                  const qty = getSensorQty(sensor.id);
                  const selected = qty > 0;
                  const SensorIcon = sensorIcons.get(sensor.code) ?? EquipmentIcon;
                  const displayName = translateCatalogItemName(sensor.name, lang);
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
                          <span className="ae-choice-title">{displayName}</span>
                          <span className="ae-choice-detail">
                            {sensor.category} ·{" "}
                            {formatNPRLocalized(sensor.rateNPR, lang, { decimals: 0 })}/{sensor.unit}
                          </span>
                        </span>
                      </button>

                      {selected ? (
                        <div className="ae-stepper" role="group" aria-label={displayName}>
                          <button
                            type="button"
                            onClick={() => setSensorQty(sensor.id, qty - 1)}
                            aria-label={tr("Decrease sensor quantity", "संख्या घटाउनुहोस्")}
                          >
                            <Minus size={16} aria-hidden="true" />
                          </button>
                          <span className="min-w-[24px] text-center" aria-live="polite">
                            {isNe ? toDevanagariDigits(qty) : qty}
                          </span>
                          <button
                            type="button"
                            onClick={() => setSensorQty(sensor.id, qty + 1)}
                            aria-label={tr("Increase sensor quantity", "संख्या बढाउनुहोस्")}
                          >
                            <Plus size={16} aria-hidden="true" />
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => toggleSensor(sensor.id)}
                          className="ae-option-btn"
                          aria-label={`+ ${displayName}`}
                        >
                          {tr("+ Add", "+ थप्नुहोस्")}
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>

            {/* 05 · HARDWARE KIT, TRANSPORT, LUMPSUM / लमसम् & VAT */}
            <section id="costs" className="ae-section ae-options">
              <SectionHeading icon={CostsIcon}>
                {tr("Misc. Cost & VAT", "लमसम् र भ्याट")}
              </SectionHeading>

              <label className="ae-choice ae-tax">
                <span>
                  <span className="ae-choice-title">
                    {tr("Structure & Cladding Hardware Kit", "हार्डवेयर तथा क्ल्याडिङ किट")}
                  </span>
                  <span className="ae-choice-detail">
                    {includeHardwareKit
                      ? isNe
                        ? `C-प्रोफाइल, जिगज्याग, क्ल्याम्प, नट-बोल्ट, एप्रोन, ढोका र गटर (${formatNPRLocalized(result.hardwareSubtotalNPR, lang, { decimals: 0 })})`
                        : `C-profile, zigzag wire, clamps, bolts, apron, door kit & gutters (${formatNPRLocalized(result.hardwareSubtotalNPR, lang, { decimals: 0 })})`
                      : tr(
                          "Excluded — enable to itemize locks, clamps, bolts, apron & door kit",
                          "हटाइएको — क्ल्याम्प, C-प्रोफाइल, नट-बोल्ट र एप्रोन जोड्न अन गर्नुहोस्"
                        )}
                  </span>
                </span>
                <input
                  type="checkbox"
                  checked={includeHardwareKit}
                  onChange={(e) => setIncludeHardwareKit(e.target.checked)}
                />
              </label>

              <div className="grid grid-cols-4 gap-2">
                {[0, 5000, 10000, 20000].map((amt) => (
                  <button
                    key={amt}
                    type="button"
                    onClick={() => setLumpsumNPR(amt)}
                    aria-pressed={lumpsumNPR === amt}
                    className="ae-option-btn"
                  >
                    {amt === 0
                      ? tr("Clear", "हटाउनुहोस्")
                      : isNe
                        ? `${toDevanagariDigits((amt / 1000).toFixed(0))} हजार`
                        : `+${(amt / 1000).toFixed(0)}k`}
                  </button>
                ))}
              </div>

              <div className="ae-choice-grid">
                <div>
                  <label className={labelCls} htmlFor="lumpsum">{tr("Lumpsum Amount (NPR)", "लमसम् रकम (रू.)")}</label>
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
                  <label className={labelCls} htmlFor="transport">{tr("Transport (ढुवानी, NPR)", "ढुवानी खर्च (रू.)")}</label>
                  <NumericInput
                    id="transport"
                    min={0}
                    allowDecimal={false}
                    fallbackValue={0}
                    value={transportNPR}
                    onValueChange={setTransportNPR}
                    className={inputCls}
                  />
                </div>
                <div className="col-span-full">
                  <label className={labelCls} htmlFor="lumpsum-note">{tr("Short Note (Optional)", "छोटो विवरण (ऐच्छिक)")}</label>
                  <input
                    id="lumpsum-note"
                    type="text"
                    placeholder={tr("Small irons, थाक्रा, ropes, nails...", "साना फलाम, थाक्रा, डोरी, किला...")}
                    value={lumpsumNote}
                    onChange={(e) => setLumpsumNote(e.target.value)}
                    className={inputCls}
                  />
                </div>
              </div>

              <div>
                <label className={labelCls} htmlFor="estimator-remarks">
                  {tr("Bill Remarks / कैफियत", "बिल कैफियत / शर्तहरू")}
                </label>
                <textarea
                  id="estimator-remarks"
                  rows={3}
                  placeholder={tr("Write payment schedule, delivery terms, site conditions, or special notes...", "भुक्तानी तालिका, ढुवानी, साइट अवस्था वा विशेष टिप्पणी लेख्नुहोस्...")}
                  value={resolvedBillRemarks}
                  onChange={(e) => setBillRemarks(e.target.value)}
                  className={inputCls}
                />
                <div className="ae-choice-grid ae-snippets mt-3">
                  {(isNe
                    ? [
                        "५०% पेश्की, ४०% सामान पुग्दा, १०% काम सकिएपछि।",
                        "खाल्डो खन्ने र बिजुली लाइन ग्राहकको हुनेछ।",
                        "पोखरा उपत्यका बाहिर ढुवानी खर्च वास्तविक अनुसार थप।",
                        "स्टिल संरचनामा १ वर्षको कार्य-वारेन्टी।",
                      ]
                    : [
                        "50% advance, 40% on delivery, 10% on completion.",
                        "Civil pit digging & electricity by client.",
                        "Transport outside Pokhara Valley extra as actual.",
                        "1-year workmanship warranty on steel structure.",
                      ]
                  ).map((snippet) => (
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
                  <span className="ae-choice-title">{tr("Include 13% Nepal VAT", "१३% नेपाल भ्याट (VAT) जोड्नुहोस्")}</span>
                  <span className="ae-choice-detail">{tr("Uncheck for VAT-exempt farmer estimates", "भ्याट छुट किसान अनुमानका लागि हटाउनुहोस्")}</span>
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
          <aside className="ae-review" aria-label={tr("Visualization and estimate", "दृश्य र लागत अनुमान")}>
            <div className="ae-preview" id="preview">
              <div className="ae-tabs">
                <button type="button" onClick={() => setVisualTab("3d")} aria-pressed={visualTab === "3d"}>
                  <Box size={17} /> {tr("Live 3D Structural Model", "लाइभ ३डी मोडेल")}
                </button>
                <button type="button" onClick={() => setVisualTab("photo")} aria-pressed={visualTab === "photo"}>
                  <Images size={17} /> {tr("Real Reference Photos", "वास्तविक फोटोहरू")}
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
                    {isNe ? (
                      <>
                        <strong className="text-[#153d2b]">
                          {translateRoofShape(topShape, lang)}
                        </strong>{" "}
                        ·{" "}
                        <strong className="text-[#153d2b]">
                          {translatePolymerCategory(result.polymerCategory, lang)}
                        </strong>
                      </>
                    ) : (
                      <>
                        Reference photo:{" "}
                        <strong className="text-[#153d2b]">
                          {translateRoofShape(topShape, lang)}
                        </strong>{" "}
                        ·{" "}
                        <strong className="text-[#153d2b]">
                          {translatePolymerCategory(result.polymerCategory, lang)}
                        </strong>
                      </>
                    )}
                  </p>
                </div>
              )}
            </div>

            <section className="ae-ledger" id="quotation">
              <div className="ae-total">
                <div>
                  <h3>{tr("Total Installation Cost", "कुल जडान लागत")}</h3>
                  <strong aria-label={tr("Total Price", "कुल रकम")}>{formatNPRLocalized(result.grandTotalNPR, lang, { decimals: 2 })}</strong>
                </div>
                <div>
                  <span>{formatNPRLocalized(result.costPerSqmNPR, lang, { decimals: 0 })}/{tr("m²", "व.मि.")}</span>
                  <span>{formatNPRLocalized(result.costPerSqftNPR, lang, { decimals: 0 })}/{tr("ft²", "व.फि.")}</span>
                </div>
              </div>
              <div className="ae-site">
                <MapPin size={15} /><span>{localizedDisplayLocation}</span><b>{isNe ? `${toDevanagariDigits(result.areaSqm)} व.मि.` : `${result.areaSqm} m²`}</b>
              </div>
              {result.polymerNeedsSeam && (
                <div className="my-2 rounded-lg border border-[#d97706] bg-[#fffbeb] px-2.5 py-1.5 text-[11px] leading-snug text-[#92400e]">
                  <strong>{tr("Roll Width Note:", "रोल चौडाइ सूचना:")}</strong>{" "}
                  {isNe
                    ? `${toDevanagariDigits(result.requiredPolymerWidthM)} मि. चाहिन्छ, रोल ${toDevanagariDigits(result.polymerRollWidthM)} मि. छ — जोड/ओभरल्याप चाहिन्छ।`
                    : `Needs ${result.requiredPolymerWidthM} m, selected roll is ${result.polymerRollWidthM} m — joint/overlap needed.`}
                </div>
              )}
              {result.bedFitWarning && (
                <div className="my-2 rounded-lg border border-[#b91c1c] bg-[#fef2f2] px-2.5 py-1.5 text-[11px] leading-snug text-[#991b1b]">
                  <strong>{tr("Bed Layout Error:", "ड्याङ नाप त्रुटि:")}</strong> {result.bedFitWarning}
                </div>
              )}
              {result.lineItems.map((line) => (
                <div key={line.id} className="ae-line">
                  <div>
                    <p>{line.label}</p>
                    <small>{line.qtyLabel}</small>
                  </div>
                  <b>{formatNPRLocalized(line.amountNPR, lang, { decimals: 0 })}</b>
                </div>
              ))}
              <div className="ae-line">
                <span>{tr("Sub-Total", "जम्मा (भ्याट बाहेक)")}</span><b>{formatNPRLocalized(result.subTotalNPR, lang, { decimals: 2 })}</b>
              </div>
              <div className="ae-line">
                <span>{isNe ? `भ्याट (${result.vatEnabled ? `${toDevanagariDigits(result.vatRatePercent)}%` : "छुट"})` : `VAT (${result.vatEnabled ? result.vatRatePercent + "%" : "Exempt"})`}</span>
                <b>{formatNPRLocalized(result.vatAmountNPR, lang, { decimals: 2 })}</b>
              </div>
              <p className="ae-words"><b>{tr("Total Price", "अक्षरेपी")}</b> · {result.amountInWords}</p>
              <div className="ae-ledger-actions">
                <button type="button" onClick={() => setViewMode("paper-bill")} className="ae-button ae-primary">
                  <FileText size={16} /> {tr("Open Paper Bill", "कागजी बिल हेर्नुहोस्")}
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
                    setShowAdvancedStructure(false);
                    setBillRemarks(DEFAULT_BILL_REMARKS_EN);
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
                    setTopVentSides(1);
                    setTopShape("Curve");
                    setPipeMaterialType("GI Pipe");
                    setJaliId("NONE");
                    setIncludeHardwareKit(true);
                    setIncludeRollupCurtains(false);
                    setIncludeInternalShade(false);
                    setIncludeAntiHailNet(false);
                    setIncludeIrrigation(true);
                    setDripLinesPerDam(2);
                    setIncludeFogger(false);
                    setWaterTankLiters(0);
                    setSelectedSensors([]);
                    setTransportNPR(0);
                    setLumpsumNPR(10000);
                    setIncludeMotor(false);
                    setIncludeAutoMixture(false);
                    setIncludeVat(initialCatalog.settings.vatEnabledByDefault ?? true);
                    setCaptured3DSnapshot(null);
                  }}
                  className="ae-button"
                >
                  <RotateCcw size={15} /> {tr("New Quote / Reset", "नयाँ कोटेशन / रिसेट")}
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
              {tr("Remarks / कैफियत (Updates live on the printable paper bill below)", "कैफियत / शर्तहरू (तलको बिलमा तुरुन्त बदलिन्छ)")}
            </label>
            <button
              type="button"
              onClick={() => setBillRemarks("")}
              className="text-xs font-bold text-[#617263] hover:text-[#991b1b]"
            >
              {tr("Clear (leave blank lines for pen)", "खाली गर्नुहोस् (कलमले लेख्नको लागि)")}
            </button>
          </div>
          <textarea
            id="paper-bill-remarks"
            rows={2}
            value={resolvedBillRemarks}
            onChange={(e) => setBillRemarks(e.target.value)}
            placeholder={tr("Add special payment terms, delivery instructions, warranty or site remarks...", "भुक्तानी शर्त, ढुवानी, वारेन्टी वा साइट सम्बन्धी कैफियत लेख्नुहोस्...")}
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
              <div>{tr("Tel:", "फोन:")} {isNe ? toDevanagariDigits(catalog.settings.companyPhone) : catalog.settings.companyPhone}</div>
              <div className="rounded border border-[#1b2821] px-2.5 py-0.5 text-[10.5px] font-extrabold uppercase tracking-[0.12em] text-[#111815] print:text-[9px]">
                {tr("Cost Estimate / Quotation", "लागत अनुमान / कोटेशन")}
              </div>
              <div className="flex items-center gap-1.5">
                <span className="font-bold">{tr("Company PAN:", "कम्पनी प्यान:")}</span>
                <PanBoxes pan={catalog.settings.companyPanVat} />
              </div>
            </div>

            {/* Real Company Letterhead */}
            <div className="mt-3 border-b-4 border-double border-[#1b2821] pb-3 text-center print:mt-1.5 print:pb-1.5">
              <h2 className="font-serif text-2xl font-black uppercase tracking-[0.06em] text-[#111815] sm:text-3xl print:text-xl">
                {localizedCompanyName}
              </h2>
              <p className="mt-0.5 text-sm font-bold text-[#1f2e26] print:text-[11px]">
                {localizedCompanyAddress}
              </p>
              <p className="mt-0.5 text-xs font-medium text-[#37473e] print:text-[10px]">
                {tr("Phone:", "फोन:")} <strong>{isNe ? toDevanagariDigits(catalog.settings.companyPhone) : catalog.settings.companyPhone}</strong> &nbsp;|&nbsp; {tr("Email:", "इमेल:")}{" "}
                <strong>{catalog.settings.companyEmail}</strong> &nbsp;|&nbsp; {openingHours}
              </p>
            </div>

            {/* Meta & Customer Ruled Lines */}
            <div className="mt-3 flex flex-wrap items-baseline justify-between gap-3 text-sm print:mt-1.5 print:text-[11px]">
              <div>
                <span className="font-bold text-[#111815]">{tr("Estimate Ref.: ", "अनुमान नं.: ")}</span>
                <span className="border-b border-dotted border-[#4a5a51] px-2 font-mono font-bold">
                  AG-{new Date().getFullYear()}-{lengthM}X{widthM}-{projectId}
                </span>
              </div>
              <div>
                <span className="font-bold text-[#111815]">{tr("Date: ", "मिति: ")}</span>
                <span className="border-b border-dotted border-[#4a5a51] px-2 font-semibold">
                  {todayStr}
                </span>
              </div>
            </div>

            <div className="mt-2.5 space-y-2 text-sm print:mt-1.5 print:space-y-1 print:text-[11px]">
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-12">
                <div className="flex items-baseline gap-2 sm:col-span-7">
                  <span className="shrink-0 font-bold text-[#111815]">
                    {tr("M/s (Customer / Farm):", "श्री (ग्राहक / फार्म):")}
                  </span>
                  <div className="flex-1 border-b border-dotted border-[#4a5a51] px-1.5 font-bold text-[#111815]">
                    {customerName.trim() || tr("Cash / Walk-in Greenhouse Estimate", "नगद / ग्रीनहाउस लागत अनुमान")}
                  </div>
                </div>
                <div className="flex items-center gap-1.5 sm:col-span-5 sm:justify-end">
                  <span className="shrink-0 font-bold text-[#111815]">{tr("Buyer's PAN:", "खरिदकर्ताको प्यान:")}</span>
                  <PanBoxes pan={customerPan} />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-2 sm:grid-cols-12">
                <div className="flex items-baseline gap-2 sm:col-span-8">
                  <span className="shrink-0 font-bold text-[#111815]">{tr("Site Location (Tole / District):", "साइट ठेगाना (टोल / जिल्ला):")}</span>
                  <div className="flex-1 border-b border-dotted border-[#4a5a51] px-1.5">
                    {localizedDisplayLocation}, {tr("Nepal", "नेपाल")}
                  </div>
                </div>
                <div className="flex items-baseline gap-2 sm:col-span-4">
                  <span className="shrink-0 font-bold text-[#111815]">{tr("Contact:", "सम्पर्क:")}</span>
                  <div className="flex-1 border-b border-dotted border-[#4a5a51] px-1.5 font-mono">
                    {customerPhone.trim() || "—"}
                  </div>
                </div>
              </div>
            </div>

            {/* Greenhouse Spec Summary Box */}
            <div className="mt-3 border border-[#2b3830] bg-[#f7f5ec] px-3 py-1.5 text-xs text-[#18221d] print:mt-1.5 print:py-1 print:text-[10px]">
              <strong>{tr("Size:", "नाप:")}</strong>{" "}
              <strong>
                {isNe
                  ? `${toDevanagariDigits(lengthM)} मि. × ${toDevanagariDigits(widthM)} मि. (${toDevanagariDigits(result.areaSqm)} व.मि.)`
                  : `${lengthM}m × ${widthM}m (${result.areaSqm} m²)`}
              </strong>{" "}
              | {tr("Roof:", "छानो:")} <strong>{translateRoofShape(topShape, lang)}</strong>{" "}
              | {tr("Frame:", "फ्रेम:")} <strong>{translatePipeMaterial(pipeMaterialType, lang)}</strong>{" "}
              | {tr("Beds:", "ड्याङ:")}{" "}
              <strong>
                {isNe
                  ? `${toDevanagariDigits(result.numDams)} (${toDevanagariDigits(damWidthM)} मि. / ${toDevanagariDigits(damGapCm)} से.मि. बाटो)`
                  : `${result.numDams} (${damWidthM}m / ${damGapCm}cm gap)`}
              </strong>
            </div>

            {/* Compact Single-Page A4 Paper Bill Ledger Table */}
            <div className="mt-3 overflow-x-auto print:mt-1.5">
              <table className="paper-bill-table text-xs sm:text-[12.5px] print:text-[10px]">
                <thead>
                  <tr className="bg-[#eae7da] font-bold text-[#111815]">
                    <th className="px-1.5 py-1.5 text-center w-8 print:py-1">{tr("S.N.", "सि.नं.")}</th>
                    <th className="px-2.5 py-1.5 text-left print:py-1">
                      {tr("Particulars / Material & Installation Details", "विवरण (सामग्री तथा जडान)")}
                    </th>
                    <th className="px-2 py-1.5 text-center w-24 print:py-1">{tr("Qty / Area", "परिमाण / क्षेत्र")}</th>
                    <th className="px-2 py-1.5 text-right w-24 print:py-1">{tr("Rate", "दर")}</th>
                    <th className="px-2.5 py-1.5 text-right w-28 print:py-1">{tr("Amount (Rs.)", "रकम (रू.)")}</th>
                  </tr>
                </thead>
                <tbody>
                  {result.lineItems.map((item, idx) => (
                    <tr key={item.id}>
                      <td className="px-1.5 py-1.5 text-center tabular-nums print:py-1">
                        {isNe ? toDevanagariDigits(idx + 1) : idx + 1}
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
                        {formatNPRLocalized(item.amountNPR, lang, { decimals: 2, prefix: "" })}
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
                            {tr("In Words: ", "अक्षरेपी: ")}
                          </span>
                          <span className="border-b border-dotted border-[#4a5a51] font-semibold italic">
                            {result.amountInWords}
                          </span>
                        </div>
                        <div className="text-[11px] text-[#2c3a32] print:text-[9.5px]">
                          <strong>{tr("Unit Cost:", "प्रति एकाइ लागत:")}</strong>{" "}
                          {formatNPRLocalized(result.costPerSqmNPR, lang)}/{tr("sq.m", "व.मि.")} ({formatNPRLocalized(result.costPerSqftNPR, lang)}/{tr("sq.ft", "व.फि.")}) · {tr("Validity: 30 days", "मान्य अवधि: ३० दिन")}
                        </div>
                      </div>
                    </td>
                    <td className="px-2 py-1.5 text-right font-bold print:py-1">{tr("Sub-Total", "जम्मा")}</td>
                    <td className="px-2.5 py-1.5 text-right font-bold tabular-nums print:py-1">
                      {formatNPRLocalized(result.subTotalNPR, lang, { decimals: 2, prefix: "" })}
                    </td>
                  </tr>
                  <tr>
                    <td className="px-2 py-1.5 text-right font-semibold print:py-1">
                      {isNe
                        ? `भ्याट (${result.vatEnabled ? `${toDevanagariDigits(result.vatRatePercent)}%` : "०%"})`
                        : `VAT (${result.vatEnabled ? `${result.vatRatePercent}%` : "0%"})`}
                    </td>
                    <td className="px-2.5 py-1.5 text-right font-semibold tabular-nums print:py-1">
                      {formatNPRLocalized(result.vatAmountNPR, lang, { decimals: 2, prefix: "" })}
                    </td>
                  </tr>
                  <tr className="bg-[#eae7da] text-sm font-black text-[#111815] print:text-[11px]">
                    <td className="px-2 py-2 text-right print:py-1">{tr("GRAND TOTAL (NPR)", "कुल जम्मा (रू.)")}</td>
                    <td className="px-2.5 py-2 text-right tabular-nums underline decoration-double print:py-1">
                      {formatNPRLocalized(result.grandTotalNPR, lang, { decimals: 2, prefix: "" })}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            {/* Neutral Estimate Note Strip */}
            <div className="mt-3 border border-[#c7d3c4] bg-[#f4f8f4] px-3 py-1.5 text-[10.5px] leading-snug text-[#2c3a32] print:mt-1.5 print:py-1 print:text-[8.5px] print-avoid-break">
              {tr(
                "Note: Preliminary estimate based on selected size and current rates. Final quantities and structural details are subject to site inspection.",
                "नोट: यो छानिएको नाप र हालको दररेट अनुसारको प्रारम्भिक अनुमान हो। अन्तिम परिमाण र संरचनात्मक विवरण साइट निरीक्षण अनुसार तय हुनेछ।"
              )}
              {result.polymerNeedsSeam
                ? isNe
                  ? ` रोल चौडाइ सूचना: ${toDevanagariDigits(result.requiredPolymerWidthM)} मि. चाहिन्छ, छानिएको रोल ${toDevanagariDigits(result.polymerRollWidthM)} मि. छ — जोड/ओभरल्याप चाहिन्छ।`
                  : ` Roll width note: needs ${result.requiredPolymerWidthM} m, selected roll is ${result.polymerRollWidthM} m — joint/overlap needed.`
                : ""}
            </div>

            {/* Official Ruled Remarks / कैफियत Block */}
            <div className="mt-3 border border-[#2b3830] bg-[#fcfbf6] px-3 py-2 text-xs text-[#18221d] print:mt-2 print:py-1 print:text-[9.5px] print-avoid-break">
              <p className="font-extrabold uppercase tracking-[0.08em] text-[#111815]">
                {tr("Remarks / कैफियत:", "कैफियत / शर्तहरू:")}
              </p>
              {resolvedBillRemarks.trim() ? (
                <p className="mt-0.5 whitespace-pre-line leading-snug text-[#1f2e26]">
                  {resolvedBillRemarks.trim()}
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
                <p className="mt-1 font-bold">{tr("Customer's Signature", "ग्राहकको दस्तखत")}</p>
              </div>
              <div className="flex justify-center">
                <div className="flex h-14 w-14 items-center justify-center rounded-full border border-dashed border-[#8a948a] text-center text-[8.5px] font-semibold uppercase leading-tight text-[#718073] print:h-11 print:w-11">
                  {isNe ? (
                    <>
                      आधिकारिक
                      <br />
                      छाप
                    </>
                  ) : (
                    <>
                      Official
                      <br />
                      Stamp
                    </>
                  )}
                </div>
              </div>
              <div className="flex flex-col items-end text-right">
                <div className="w-44 border-b border-dotted border-[#1b2821]" />
                <p className="mt-1 font-bold">
                  {tr("For:", "तर्फ़बाट:")} {localizedCompanyName}
                </p>
                <p className="text-[10.5px] text-[#4a5a51] print:text-[9px]">{tr("Authorized Signatory", "अधिकृत दस्तखत")}</p>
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
          location={localizedDisplayLocation}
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
          billRemarks={resolvedBillRemarks}
          settings={catalog.settings}
          result={result}
          captured3DSnapshot={captured3DSnapshot}
          onPrintDocument={handlePrintEngEstimate}
          calcStorageKey={calcStorageKey}
          lang={lang}
        />
      )}
    </div>
  );
}
