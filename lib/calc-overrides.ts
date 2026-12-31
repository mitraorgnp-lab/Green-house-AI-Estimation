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
