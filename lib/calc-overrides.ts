/**
 * Client-side Persistence Helper for Engineer Structural Overrides & Revision Metadata
 * SSR-safe wrapper around localStorage keyed per estimate/order document.
 * Does NOT touch prisma/schema.prisma and never fabricates engineer names/NEC IDs.
 */

import type { StructuralCheckReport } from "./structural-check";

export interface StructuralOverrideState {
  windSpeedMs: number;
  terrainCategory: 1 | 2 | 3;
  soilBearingKpa: number;
  soilSkinFrictionKpa: number;
  cropLiveLoadKpa: number;
  steelFyMpa: number;
  seismicZoneZ: number;
  snowLoadKpa: number;
  snowLoadManual?: boolean;
  boltDiameterMm: 10 | 12 | 16;
  boltsPerJoint: number;
  weldLegMm: number;
  soilType?: "A" | "B" | "C" | "D";
  importanceFactorI?: number;
  ductilityFactorRmu?: number;
  siteElevationM?: number | null;
  cropLoadOnPurlins?: boolean;
  revision: string;
  revisionNote: string;
  preparedBy: string;
  checkedBy: string;
  necRegNo: string;
  updatedAt: string;
}

const STORAGE_PREFIX = "aagami:structural-overrides:v1:";

export function getOverrideStorageKey(docKey: string): string {
  const safe = (docKey || "default").trim().replace(/\s+/g, "_").slice(0, 120);
  return `${STORAGE_PREFIX}${safe}`;
}

export function loadStructuralOverrides(
  docKey: string
): Partial<StructuralOverrideState> | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(getOverrideStorageKey(docKey));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<StructuralOverrideState>;
    if (!parsed || typeof parsed !== "object") return null;
    return parsed;
  } catch {
    return null;
  }
}

export function saveStructuralOverrides(
  docKey: string,
  state: StructuralOverrideState
): boolean {
  if (typeof window === "undefined") return false;
  try {
    window.localStorage.setItem(
      getOverrideStorageKey(docKey),
      JSON.stringify(state)
    );
    return true;
  } catch {
    return false;
  }
}

export function clearStructuralOverrides(docKey: string): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(getOverrideStorageKey(docKey));
  } catch {
    // ignore storage errors
  }
}

export function resolveSnowOverrideInput(params: {
  manualSnowLoadKpa: number | null;
  siteElevationM: string | number | null | undefined;
  defaultSnowKpa: number;
  getElevationSnowKpa: (elevationM: number) => number;
}): {
  parsedElevationM: number | undefined;
  effectiveSnowLoadKpa: number;
  snowLoadOverride: number | undefined;
} {
  const rawEl =
    typeof params.siteElevationM === "string"
      ? params.siteElevationM.trim()
      : params.siteElevationM;
  const elNum = rawEl === "" || rawEl === null || rawEl === undefined ? NaN : Number(rawEl);
  const parsedElevationM =
    Number.isFinite(elNum) && elNum > 0 ? Math.round(elNum) : undefined;

  if (params.manualSnowLoadKpa !== null && Number.isFinite(params.manualSnowLoadKpa)) {
    const clamped = Math.max(0, params.manualSnowLoadKpa);
    return {
      parsedElevationM,
      effectiveSnowLoadKpa: clamped,
      snowLoadOverride: clamped,
    };
  }

  const effectiveSnowLoadKpa =
    parsedElevationM !== undefined
      ? params.getElevationSnowKpa(parsedElevationM)
      : Math.max(0, params.defaultSnowKpa);
  return {
    parsedElevationM,
    effectiveSnowLoadKpa,
    snowLoadOverride: undefined,
  };
}

export function extractHydratedSnowState(params: {
  saved: Partial<StructuralOverrideState>;
  defaultSnowKpa: number;
  inputSnowKpa?: number;
  inputElevationM?: number;
}): {
  siteElevationM: string;
  manualSnowLoadKpa: number | null;
} {
  const { saved, defaultSnowKpa, inputSnowKpa, inputElevationM } = params;
  const siteElevationM =
    typeof saved.siteElevationM === "number" && saved.siteElevationM > 0
      ? String(saved.siteElevationM)
      : inputElevationM && inputElevationM > 0
        ? String(inputElevationM)
        : "";

  let manualSnowLoadKpa: number | null;
  if (
    saved.snowLoadManual === true &&
    typeof saved.snowLoadKpa === "number" &&
    Number.isFinite(saved.snowLoadKpa)
  ) {
    manualSnowLoadKpa = Math.max(0, saved.snowLoadKpa);
  } else if (saved.snowLoadManual === false) {
    manualSnowLoadKpa = null;
  } else if (siteElevationM !== "") {
    manualSnowLoadKpa = null;
  } else if (typeof saved.snowLoadKpa === "number" && Number.isFinite(saved.snowLoadKpa)) {
    if (saved.snowLoadKpa === 0 && defaultSnowKpa > 0) {
      // Self-heal stale 0 kPa left by older elevation-clear bug in snow-prone districts
      manualSnowLoadKpa = null;
    } else if (Math.abs(saved.snowLoadKpa - defaultSnowKpa) > 1e-6) {
      manualSnowLoadKpa = Math.max(0, saved.snowLoadKpa);
    } else {
      manualSnowLoadKpa = null;
    }
  } else {
    manualSnowLoadKpa =
      typeof inputSnowKpa === "number" && Number.isFinite(inputSnowKpa)
        ? Math.max(0, inputSnowKpa)
        : null;
  }

  return { siteElevationM, manualSnowLoadKpa };
}

export function buildStructuralCalcExportJson(params: {
  docNumber: string;
  projectName: string;
  clientName: string;
  companyName: string;
  overrides: StructuralOverrideState;
  report: StructuralCheckReport;
}): string {
  const payload = {
    schema: "aagami.preliminary-structural-calc.v1",
    exportedAt: new Date().toISOString(),
    disclaimer:
      "PRELIMINARY SCREENING ONLY — Requires review, verification, and formal stamp by a licensed NEC-registered Civil/Structural Engineer.",
    document: {
      docNumber: params.docNumber,
      projectName: params.projectName,
      clientName: params.clientName,
      companyName: params.companyName,
      revision: params.overrides.revision,
      revisionNote: params.overrides.revisionNote,
      preparedBy: params.overrides.preparedBy,
      checkedBy: params.overrides.checkedBy,
      necRegNo: params.overrides.necRegNo,
    },
    overrides: params.overrides,
    report: params.report,
  };
  return JSON.stringify(payload, null, 2);
}
