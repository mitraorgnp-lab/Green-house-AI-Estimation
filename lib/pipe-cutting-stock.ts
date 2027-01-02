/**
 * 1D Pipe Cutting-Stock Optimizer (Best-Fit Decreasing, pure TypeScript)
 *
 * Allocates standard stock lengths (typically 6.0 m GI/MS tubes) from individual
 * discrete cut members so that unusable offcuts from one bar (e.g., 1.00 m left
 * after a 5.00 m tie beam) are never falsely pooled to fabricate a slightly longer
 * member (e.g., a 1.036 m vertical strut).
 *
 * Continuous longitudinal runs (marked `allowSplice: true`) are priced on net
 * length with wastage allowance, while discrete structural members <= stockLengthM
 * are packed unspliced into whole stock bars. Members > stockLengthM are flagged
 * as requiring an engineered splice/sleeve or >stockLengthM mill length.
 */

export interface PipeCutMember {
  label: string;
  lengthM: number;
  count: number;
  allowSplice?: boolean;
}

export interface PipeCuttingPlanResult {
  stockLengthM: number;
  totalStockPcs: number;
  totalPurchasedM: number;
  totalNetM: number;
  totalOffcutM: number;
  utilizationPct: number;
  unsplicedBarsCount: number;
  splicedMemberCount: number;
  requiresSplicing: boolean;
  kerfMm: number;
  summaryNote: string;
  minimumJointCount: number;
  memberSchedules: PipeMemberCutSchedule[];
}

/** Procurement cuts only. A stock boundary does not establish a safe splice location. */
export interface PipeMemberCutSchedule {
  label: string;
  lengthM: number;
  count: number;
  stockLengthM: number;
  proposedSegmentsM: number[];
  minimumJointsPerMember: number;
  totalMinimumJoints: number;
  jointDesignStatus: "NOT_REQUIRED_BY_STOCK_LENGTH" | "ENGINEER_REVIEW_REQUIRED";
}

function round2(n: number): number {
  return Math.round((n + (n >= 0 ? 1e-9 : -1e-9)) * 100) / 100;
}

export function optimizePipeCuttingStock(params: {
  members: PipeCutMember[];
  stockLengthM: number;
  wastagePercent?: number;
  kerfMm?: number;
}): PipeCuttingPlanResult {
  const stockLengthM = params.stockLengthM > 0 ? params.stockLengthM : 6.0;
  const wastagePercent = params.wastagePercent ?? 5.0;
  const wastageMul = 1 + Math.max(0, wastagePercent) / 100;
  const kerfMm = Math.max(0, params.kerfMm ?? 0);
  const kerfM = kerfMm / 1000;

  const unsplicedPieces: number[] = [];
  let fullSplicedBars = 0;
  let splicedMemberCount = 0;
  let continuousNetM = 0;
  let totalNetM = 0;
  let minimumJointCount = 0;
  const memberSchedules: PipeMemberCutSchedule[] = [];

  for (const m of params.members) {
    const lengthM = Number(m.lengthM) || 0;
    const count = Math.max(0, Math.round(Number(m.count) || 0));
    if (lengthM <= 1e-6 || count <= 0) continue;

    totalNetM += lengthM * count;
    const segments = Math.max(1, Math.ceil((lengthM - 1e-9) / stockLengthM));
    const proposedSegmentsM = Array.from({ length: segments }, (_, i) =>
      i === segments - 1 ? lengthM - stockLengthM * i : stockLengthM
    );
    const joints = segments - 1;
    minimumJointCount += joints * count;
    memberSchedules.push({
      label: m.label, lengthM, count, stockLengthM, proposedSegmentsM,
      minimumJointsPerMember: joints, totalMinimumJoints: joints * count,
      jointDesignStatus: joints ? "ENGINEER_REVIEW_REQUIRED" : "NOT_REQUIRED_BY_STOCK_LENGTH",
    });

    if (m.allowSplice) {
      continuousNetM += lengthM * count;
      if (lengthM > stockLengthM + 1e-6) {
        splicedMemberCount += count;
      }
      continue;
    }

    if (lengthM <= stockLengthM + 1e-6) {
      for (let i = 0; i < count; i++) {
        unsplicedPieces.push(lengthM);
      }
    } else {
      splicedMemberCount += count;
      const fullBars = Math.floor((lengthM - 1e-9) / stockLengthM);
      const remainder = lengthM - fullBars * stockLengthM;
      fullSplicedBars += fullBars * count;
      if (remainder > 1e-6) {
        for (let i = 0; i < count; i++) {
          unsplicedPieces.push(remainder);
        }
      }
    }
  }

  // Best-Fit Decreasing (BFD) bin packing for discrete cut pieces
  unsplicedPieces.sort((a, b) => b - a);
  const binsRemaining: number[] = [];

  for (const piece of unsplicedPieces) {
    let bestIdx = -1;
    let bestRemAfter = Number.POSITIVE_INFINITY;

    for (let i = 0; i < binsRemaining.length; i++) {
      const rem = binsRemaining[i];
      const need = piece + (rem < stockLengthM - 1e-9 ? kerfM : 0);
      if (rem + 1e-6 >= need) {
        const remAfter = rem - need;
        if (remAfter < bestRemAfter) {
          bestRemAfter = remAfter;
          bestIdx = i;
        }
      }
    }

    if (bestIdx >= 0) {
      const rem = binsRemaining[bestIdx];
      const need = piece + (rem < stockLengthM - 1e-9 ? kerfM : 0);
      binsRemaining[bestIdx] = Math.max(0, rem - need);
    } else {
      binsRemaining.push(Math.max(0, stockLengthM - piece));
    }
  }

  const continuousPcs =
    continuousNetM > 1e-6
      ? Math.ceil((continuousNetM * wastageMul) / stockLengthM)
      : 0;
  const packedBars = fullSplicedBars + binsRemaining.length + continuousPcs;
  const wastageFloor =
    totalNetM > 1e-6 ? Math.ceil((totalNetM * wastageMul) / stockLengthM) : 1;
  const totalStockPcs = Math.max(1, packedBars, wastageFloor);

  const totalPurchasedM = round2(totalStockPcs * stockLengthM);
  const roundedNetM = round2(totalNetM);
  const totalOffcutM = round2(Math.max(0, totalPurchasedM - roundedNetM));
  const utilizationPct =
    totalPurchasedM > 0 ? round2(Math.min(100, (totalNetM / totalPurchasedM) * 100)) : 0;
  const requiresSplicing = splicedMemberCount > 0;

  const summaryNote = requiresSplicing
    ? `cutting-stock: ${totalStockPcs} pcs × ${stockLengthM}m (${utilizationPct.toFixed(1)}% util; ${splicedMemberCount} member${splicedMemberCount > 1 ? "s" : ""} >${stockLengthM}m; at least ${minimumJointCount} stock joints require engineered splice/sleeve details)`
    : `cutting-stock unspliced stock: ${totalStockPcs} pcs × ${stockLengthM}m (${utilizationPct.toFixed(1)}% util, ${totalOffcutM.toFixed(2)}m offcut)`;

  return {
    stockLengthM,
    totalStockPcs,
    totalPurchasedM,
    totalNetM: roundedNetM,
    totalOffcutM,
    utilizationPct,
    unsplicedBarsCount: binsRemaining.length,
    splicedMemberCount,
    requiresSplicing,
    kerfMm,
    summaryNote,
    minimumJointCount,
    memberSchedules,
  };
}
