/**
 * Client-side Persistence Helper for Engineer Structural Overrides & Revision Metadata
 * SSR-safe wrapper around localStorage keyed per estimate/order document.
 * Does NOT touch prisma/schema.prisma and never fabricates engineer names/NEC IDs.
 */

import type { StructuralCheckReport } from "./structural-check";

export interface StructuralOverrideState {
  windSpeedMs: number;
  windSpeedManual?: boolean;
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

export const MIN_WIND_SPEED_MS = 20;
export const MAX_WIND_SPEED_MS = 70;
export const MIN_SNOW_LOAD_KPA = 0;
export const MAX_SNOW_LOAD_KPA = 3.0;

/**
 * Returns the parsed numeric value only when the draft string is complete and
 * inside [min, max]. Mid-typing partials like "4" or "5" for [20, 70] return
 * null so the UI never clamps or mutates the field while the user is typing.
 */
export function parseDraftInRange(
  raw: string,
  min: number,
  max: number
): number | null {
  const trimmed = raw.trim();
  if (trimmed === "" || trimmed.endsWith(".")) return null;
  const num = Number(trimmed);
  if (!Number.isFinite(num)) return null;
  if (num < min || num > max) return null;
  return num;
}

/**
 * Commits a draft numeric string on blur/Enter. Empty or invalid text returns
 * null (revert to automatic screening); valid numbers clamp to [min, max].
 */
export function commitDraftNumber(
  raw: string,
  min: number,
  max: number
): number | null {
  const trimmed = raw.trim();
  if (trimmed === "") return null;
  const num = Number(trimmed);
  if (!Number.isFinite(num)) return null;
  return Math.min(max, Math.max(min, num));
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
    const clamped = Math.min(
      MAX_SNOW_LOAD_KPA,
      Math.max(MIN_SNOW_LOAD_KPA, params.manualSnowLoadKpa)
    );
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
    Number.isFinite(saved.snowLoadKpa) &&
    saved.snowLoadKpa >= MIN_SNOW_LOAD_KPA &&
    saved.snowLoadKpa <= 10
  ) {
    manualSnowLoadKpa = Math.min(MAX_SNOW_LOAD_KPA, Math.max(MIN_SNOW_LOAD_KPA, saved.snowLoadKpa));
  } else if (saved.snowLoadManual === false) {
    manualSnowLoadKpa = null;
  } else if (siteElevationM !== "") {
    manualSnowLoadKpa = null;
  } else if (typeof saved.snowLoadKpa === "number" && Number.isFinite(saved.snowLoadKpa)) {
    if (saved.snowLoadKpa < MIN_SNOW_LOAD_KPA || saved.snowLoadKpa > 10) {
      manualSnowLoadKpa = null;
    } else if (saved.snowLoadKpa === 0 && defaultSnowKpa > 0) {
      // Self-heal stale 0 kPa left by older elevation-clear bug in snow-prone districts
      manualSnowLoadKpa = null;
    } else if (Math.abs(saved.snowLoadKpa - defaultSnowKpa) > 1e-6) {
      manualSnowLoadKpa = Math.min(MAX_SNOW_LOAD_KPA, Math.max(MIN_SNOW_LOAD_KPA, saved.snowLoadKpa));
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

export function resolveWindOverrideInput(params: {
  manualWindSpeedMs: number | null;
  siteElevationM: string | number | null | undefined;
  district: string;
  getSiteWindSpeedMs: (district: string, elevationM?: number) => number;
}): {
  parsedElevationM: number | undefined;
  effectiveWindSpeedMs: number;
  windSpeedOverride: number | undefined;
} {
  const rawEl =
    typeof params.siteElevationM === "string"
      ? params.siteElevationM.trim()
      : params.siteElevationM;
  const elNum = rawEl === "" || rawEl === null || rawEl === undefined ? NaN : Number(rawEl);
  const parsedElevationM =
    Number.isFinite(elNum) && elNum > 0 ? Math.round(elNum) : undefined;

  if (params.manualWindSpeedMs !== null && Number.isFinite(params.manualWindSpeedMs)) {
    const clamped = Math.min(
      MAX_WIND_SPEED_MS,
      Math.max(MIN_WIND_SPEED_MS, params.manualWindSpeedMs)
    );
    return {
      parsedElevationM,
      effectiveWindSpeedMs: clamped,
      windSpeedOverride: clamped,
    };
  }

  return {
    parsedElevationM,
    effectiveWindSpeedMs: params.getSiteWindSpeedMs(params.district, parsedElevationM),
    windSpeedOverride: undefined,
  };
}

export function extractHydratedWindState(params: {
  saved: Partial<StructuralOverrideState>;
  defaultWindSpeedMs: number;
  inputWindSpeedMs?: number;
  siteElevationM: string;
}): number | null {
  const { saved, defaultWindSpeedMs, inputWindSpeedMs, siteElevationM } = params;
  // Self-heal corrupted out-of-range persisted wind values (e.g. 207 m/s or 205 m/s)
  if (
    typeof saved.windSpeedMs === "number" &&
    Number.isFinite(saved.windSpeedMs) &&
    (saved.windSpeedMs < MIN_WIND_SPEED_MS || saved.windSpeedMs > MAX_WIND_SPEED_MS)
  ) {
    return null;
  }
  if (
    saved.windSpeedManual === true &&
    typeof saved.windSpeedMs === "number" &&
    Number.isFinite(saved.windSpeedMs)
  ) {
    return Math.min(MAX_WIND_SPEED_MS, Math.max(MIN_WIND_SPEED_MS, saved.windSpeedMs));
  }
  if (saved.windSpeedManual === false) {
    return null;
  }
  if (siteElevationM !== "" && Number(siteElevationM) > 3000 && saved.windSpeedMs === 47) {
    // Self-heal stale 47 m/s saved at mountain elevations (> 3,000 m)
    return null;
  }
  if (typeof saved.windSpeedMs === "number" && Number.isFinite(saved.windSpeedMs)) {
    if (Math.abs(saved.windSpeedMs - defaultWindSpeedMs) > 1e-6) {
      return Math.min(MAX_WIND_SPEED_MS, Math.max(MIN_WIND_SPEED_MS, saved.windSpeedMs));
    }
    return null;
  }
  return typeof inputWindSpeedMs === "number" && Number.isFinite(inputWindSpeedMs)
    ? Math.min(MAX_WIND_SPEED_MS, Math.max(MIN_WIND_SPEED_MS, inputWindSpeedMs))
    : null;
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
