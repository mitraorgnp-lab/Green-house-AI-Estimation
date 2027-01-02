import { describe, expect, it } from "vitest";
import { optimizePipeCuttingStock } from "../lib/pipe-cutting-stock";

describe("stock boundaries and fabrication review", () => {
  it("documents the photographed Lumle seven 8 m bottom chords from 6 m stock", () => {
    // Quantity Estimate item 9.4. These are procurement checks, not splice design.
    const plan = optimizePipeCuttingStock({
      members: [{ label: "Lumle bottom chord", lengthM: 8, count: 7 }], stockLengthM: 6,
    });
    expect(7 * 8 * 2.86).toBeCloseTo(160.16, 2); // Reference's kg/m basis.
    expect(plan.totalNetM).toBe(56);
    expect(plan.totalStockPcs).toBe(10);
    expect(plan.totalPurchasedM).toBe(60);
    expect(plan.minimumJointCount).toBe(7);
    expect(plan.memberSchedules[0]).toMatchObject({
      proposedSegmentsM: [6, 2], minimumJointsPerMember: 1, totalMinimumJoints: 7,
      jointDesignStatus: "ENGINEER_REVIEW_REQUIRED",
    });
    // Specifying centre splices changes cutting yield. Four-metre halves cannot share a 6 m bar.
    const centreCuts = optimizePipeCuttingStock({
      members: [{ label: "Half chord", lengthM: 4, count: 14 }], stockLengthM: 6,
    });
    expect(centreCuts.totalStockPcs).toBe(14);
    expect(centreCuts.totalPurchasedM).toBe(84);
  });

  it.each([6, 5, 7.5])("honours selected %d m stock without zero-length tails", stockLengthM => {
    const plan = optimizePipeCuttingStock({ stockLengthM, members: [
      { label: "Exact stock", lengthM: stockLengthM, count: 2 },
      { label: "Double stock", lengthM: stockLengthM * 2, count: 3 },
      { label: "Long run", lengthM: stockLengthM * 4, count: 5, allowSplice: true },
    ] });
    expect(plan.minimumJointCount).toBe(3 + 5 * 3);
    expect(plan.memberSchedules[0].minimumJointsPerMember).toBe(0);
    for (const member of plan.memberSchedules) {
      expect(member.proposedSegmentsM.reduce((a,b) => a+b, 0)).toBeCloseTo(member.lengthM, 8);
      expect(member.proposedSegmentsM.every(n => n > 0 && n <= stockLengthM)).toBe(true);
    }
  });

  it("counts joints rather than just overlength runs", () => {
    const p = optimizePipeCuttingStock({ stockLengthM: 6,
      members: [{ label: "Longitudinal purlin", lengthM: 24, count: 5, allowSplice: true }],
    });
    expect(p.splicedMemberCount).toBe(5);
    expect(p.minimumJointCount).toBe(15);
    expect(p.memberSchedules[0].proposedSegmentsM).toEqual([6,6,6,6]);
  });
});
