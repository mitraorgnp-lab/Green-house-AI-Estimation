import { describe, expect, it } from "vitest";
import {
  commitDraftNumber,
  extractHydratedSnowState,
  extractHydratedWindState,
  parseDraftInRange,
  resolveSnowOverrideInput,
  resolveWindOverrideInput,
} from "../lib/calc-overrides";
import {
  getLocalUnitsForDistrict,
  lookupNbc105SeismicZoneZ,
  NBC105_2025_LOCAL_UNITS,
} from "../lib/nbc105-2025-local-units";
import { NEPAL_DISTRICTS } from "../lib/nepal-format";
import { optimizePipeCuttingStock } from "../lib/pipe-cutting-stock";
import {
  computeChsSectionProps,
  getDefaultDistrictSeismicZoneZ,
  getDefaultDistrictSnowLoadKpa,
  getDefaultDistrictWindSpeedMs,
  getDefaultWindSpeedForSiteMs,
  getElevationSnowLoadKpa,
  runPreliminaryStructuralChecks,
} from "../lib/structural-check";

describe("Preliminary Structural Design Basis & Checks", () => {
  it("keeps member-splice review separate from the eight existing capacity checks", () => {
    const input = {
      lengthM: 24, widthM: 8, gutterHeightM: 3, ridgeHeightM: 4.66,
      roofShape: "Curve" as const, effectiveBaySpacingM: 3, numSpansWidth: 1,
      spanWidthM: 8, roofSpanSurfaceLengthM: 8.89, foundationDepthM: 0.6,
      columnPipe: { name: "Column", odMm: 60.3, thicknessMm: 2.5 },
      trussPipe: { name: "Arch", odMm: 48.3, thicknessMm: 2 },
      purlinPipe: { name: "Purlin", odMm: 33.7, thicknessMm: 1.8 },
      pipeMaterialType: "GI Pipe", district: "Kaski", hasSidewallCladding: false,
    };
    const base = runPreliminaryStructuralChecks(input);
    const reviewed = runPreliminaryStructuralChecks({ ...input, stockCuttingPlans: [
      optimizePipeCuttingStock({ stockLengthM: 6, members: [{ label: "Bottom Chord", lengthM: 8, count: 7 }] }),
    ] });
    expect(reviewed.checks).toEqual(base.checks);
    expect(reviewed.fabrication).toMatchObject({ minimumJointCount: 7, overlengthMemberCount: 7, requiresConnectionReview: true });
    expect(reviewed.overallStatus).toBe("REVIEW_REQUIRED");
    expect(reviewed.disclaimers.join(" ")).toContain("eave bolt/weld check does not validate");
  });
  it("computes exact Circular Hollow Section (CHS) properties for 60.3 x 2.5mm GI pipe", () => {
    const props = computeChsSectionProps(60.3, 2.5, 210, 'GI Pipe 2"');
    expect(props.innerDiameterMm).toBeCloseTo(55.3, 1);
    expect(props.areaMm2).toBeCloseTo(453.96, 1);
    expect(props.momentOfInertiaMm4).toBeGreaterThan(188000);
    expect(props.momentOfInertiaMm4).toBeLessThan(193000);
    expect(props.plasticModulusMm3).toBeGreaterThan(8100);
    expect(props.plasticModulusMm3).toBeLessThan(8600);
    expect(props.radiusOfGyrationMm).toBeCloseTo(20.47, 1);
    expect(props.sectionClass).toBe("Plastic (Class 1)");
  });

  it("elevates default wind speed (NBC 104), seismic zone (NBC 105:2025), and snow load (NBC 106)", () => {
    expect(getDefaultDistrictWindSpeedMs("Mustang")).toBe(55);
    expect(getDefaultDistrictWindSpeedMs("Manang")).toBe(55);
    expect(getDefaultDistrictWindSpeedMs("Kaski")).toBe(47);
    expect(getDefaultDistrictWindSpeedMs("Chitwan")).toBe(47);

    expect(getDefaultDistrictSeismicZoneZ("Chitwan", "Bharatpur")).toBe(0.40);
    expect(getDefaultDistrictSeismicZoneZ("Kathmandu")).toBe(0.35);
    expect(getDefaultDistrictSeismicZoneZ("Kaski", "Pokhara")).toBe(0.35);
    expect(getDefaultDistrictSeismicZoneZ("Kaski", "Annapurna")).toBe(0.30);
    expect(getDefaultDistrictSeismicZoneZ("Jhapa")).toBe(0.35);

    expect(getDefaultDistrictSnowLoadKpa("Mustang")).toBe(0.75);
    expect(getDefaultDistrictSnowLoadKpa("Jumla")).toBe(0.75);
    expect(getDefaultDistrictSnowLoadKpa("Sindhupalchok")).toBe(0.75);
    expect(getDefaultDistrictSnowLoadKpa("Kaski")).toBe(0);

    // Official NEPAL_DISTRICTS naming & NBC 105:2025 Annex C district-max values
    expect(getDefaultDistrictSeismicZoneZ("Eastern Rukum")).toBe(0.30);
    expect(getDefaultDistrictSeismicZoneZ("Western Rukum")).toBe(0.35);
    expect(getDefaultDistrictWindSpeedMs("mustang")).toBe(55);
    expect(getDefaultDistrictSnowLoadKpa("  jumla  ")).toBe(0.75);
  });

  it("returns all 8 IS 875/800/456/NBC 105 checks and computes exact design wind pressure", () => {
    const report = runPreliminaryStructuralChecks({
      lengthM: 24,
      widthM: 8,
      gutterHeightM: 3.0,
      ridgeHeightM: 4.5,
      roofShape: "Curve",
      effectiveBaySpacingM: 3.0,
      numSpansWidth: 1,
      spanWidthM: 8.0,
      roofSpanSurfaceLengthM: 8.73,
      foundationDepthM: 0.6,
      pierSizeM: 0.3,
      pitSizeM: 0.45,
      columnPipe: { name: 'GI Pipe 2"', odMm: 60.3, thicknessMm: 2.5 },
      trussPipe: { name: 'GI Pipe 1.5"', odMm: 48.3, thicknessMm: 2.0 },
      purlinPipe: { name: 'GI Pipe 1"', odMm: 33.7, thicknessMm: 1.8 },
      pipeMaterialType: "GI Pipe",
      district: "Kaski",
      hasSidewallCladding: true,
    });

    expect(report.checks).toHaveLength(8);
    expect(report.checks.map((c) => c.code)).toEqual([
      "CHK-01",
      "CHK-02",
      "CHK-03",
      "CHK-04",
      "CHK-05",
      "CHK-06",
      "CHK-07",
      "CHK-08",
    ]);
    const expectedVz = 47 * 0.82 * 1.0 * 1.0;
    expect(report.basis.designWindSpeedMs).toBeCloseTo(expectedVz, 1);
    expect(report.basis.designWindPressureKpa).toBeCloseTo(
      (0.6 * expectedVz * expectedVz) / 1000,
      2
    );
    expect(report.basis.seismicZoneZ).toBe(0.35);
    expect(report.basis.snowLoadKpa).toBe(0);
    expect(report.loads.seismicBaseShearKn).toBeGreaterThan(0);
    expect(report.passedCount + report.reviewCount).toBe(8);
    expect(report.disclaimers.length).toBeGreaterThanOrEqual(2);
    for (const c of report.checks) {
      expect(Number.isFinite(c.ratio)).toBe(true);
      expect(c.ratio).toBeGreaterThan(0);
    }
  });

  it("flags REVIEW_REQUIRED on tall high-wind houses with light footings/pipes and improves with upgrades", () => {
    const light = runPreliminaryStructuralChecks({
      lengthM: 30,
      widthM: 16,
      gutterHeightM: 4.5,
      ridgeHeightM: 6.5,
      roofShape: "V",
      effectiveBaySpacingM: 3.0,
      numSpansWidth: 2,
      spanWidthM: 8.0,
      roofSpanSurfaceLengthM: 8.94,
      foundationDepthM: 0.6,
      pierSizeM: 0.3,
      columnPipe: { name: 'MS 1.5"', odMm: 48.3, thicknessMm: 1.8 },
      trussPipe: { name: 'MS 1.25"', odMm: 42.4, thicknessMm: 1.6 },
      purlinPipe: { name: 'MS 3/4"', odMm: 26.9, thicknessMm: 1.5 },
      pipeMaterialType: "MS Pipe",
      district: "Mustang",
      fieldType: "Terraced / Hilly Land",
      hasSidewallCladding: true,
    });

    expect(light.overallStatus).toBe("REVIEW_REQUIRED");
    expect(light.reviewCount).toBeGreaterThan(0);

    const upgraded = runPreliminaryStructuralChecks({
      lengthM: 30,
      widthM: 16,
      gutterHeightM: 4.5,
      ridgeHeightM: 6.5,
      roofShape: "V",
      effectiveBaySpacingM: 2.0,
      numSpansWidth: 2,
      spanWidthM: 8.0,
      roofSpanSurfaceLengthM: 8.94,
      foundationDepthM: 0.9,
      pierSizeM: 0.45,
      columnPipe: { name: 'GI 2.5"', odMm: 76.1, thicknessMm: 2.9 },
      trussPipe: { name: 'GI 2"', odMm: 60.3, thicknessMm: 2.5 },
      purlinPipe: { name: 'GI 1.5"', odMm: 48.3, thicknessMm: 2.0 },
      pipeMaterialType: "GI Pipe",
      district: "Mustang",
      fieldType: "Terraced / Hilly Land",
      hasSidewallCladding: true,
    });

    const lightCol = light.checks.find((c) => c.code === "CHK-01")!;
    const upCol = upgraded.checks.find((c) => c.code === "CHK-01")!;
    expect(upCol.ratio).toBeLessThan(lightCol.ratio);

    const lightUplift = light.checks.find((c) => c.code === "CHK-05")!;
    const upUplift = upgraded.checks.find((c) => c.code === "CHK-05")!;
    expect(upUplift.ratio).toBeGreaterThan(lightUplift.ratio);
  });

  it("applies snow load, seismic zone, and bolt/weld upgrades accurately in CHK-06..CHK-08", () => {
    const base = {
      lengthM: 24,
      widthM: 8,
      gutterHeightM: 3.0,
      ridgeHeightM: 4.5,
      roofShape: "V" as const,
      effectiveBaySpacingM: 3.0,
      numSpansWidth: 1,
      spanWidthM: 8.0,
      roofSpanSurfaceLengthM: 8.54,
      foundationDepthM: 0.6,
      pierSizeM: 0.3,
      columnPipe: { name: 'GI 2"', odMm: 60.3, thicknessMm: 2.5 },
      trussPipe: { name: 'GI 1.5"', odMm: 48.3, thicknessMm: 2.0 },
      purlinPipe: { name: 'GI 1"', odMm: 33.7, thicknessMm: 1.8 },
      pipeMaterialType: "GI Pipe",
      district: "Mustang",
      hasSidewallCladding: true,
    };

    const m10 = runPreliminaryStructuralChecks({
      ...base,
      boltDiameterMm: 10,
      boltsPerJoint: 2,
      weldLegMm: 3,
      snowLoadKpa: 0.75,
    });
    const m16 = runPreliminaryStructuralChecks({
      ...base,
      boltDiameterMm: 16,
      boltsPerJoint: 4,
      weldLegMm: 5,
      snowLoadKpa: 0,
    });

    expect(m10.loads.roofSnowLoadKpa).toBeGreaterThan(0);
    expect(m16.loads.roofSnowLoadKpa).toBe(0);
    expect(m10.checks.find((c) => c.code === "CHK-07")!.ratio).toBeGreaterThan(
      m16.checks.find((c) => c.code === "CHK-07")!.ratio
    );
    expect(m16.checks.find((c) => c.code === "CHK-08")!.ratio).toBeLessThan(
      m10.checks.find((c) => c.code === "CHK-08")!.ratio
    );
    expect(m10.checks.find((c) => c.code === "CHK-06")!.ratio).toBeGreaterThan(0);

    // CHK-05 dead-weight-only check (soilSkinFrictionKpa = 0) gives strictly lower FS
    const withSkin = runPreliminaryStructuralChecks({ ...base, soilSkinFrictionKpa: 15 });
    const deadOnly = runPreliminaryStructuralChecks({ ...base, soilSkinFrictionKpa: 0 });
    expect(deadOnly.checks.find((c) => c.code === "CHK-05")!.ratio).toBeLessThan(
      withSkin.checks.find((c) => c.code === "CHK-05")!.ratio
    );
    expect(deadOnly.checks.find((c) => c.code === "CHK-05")!.capacityLabel).toContain("W_pier=");
  });

  it("matches all 753 official NBC 105:2025 Annex C local government units 100%", () => {
    expect(NBC105_2025_LOCAL_UNITS).toHaveLength(753);

    // Every canonical district has published local units
    for (const district of NEPAL_DISTRICTS) {
      expect(getLocalUnitsForDistrict(district).length).toBeGreaterThan(0);
    }

    // 753/753 exact round-trip lookup
    for (const entry of NBC105_2025_LOCAL_UNITS) {
      const res = lookupNbc105SeismicZoneZ(entry.district, entry.localUnit);
      expect(res.source, `${entry.district} / ${entry.localUnit}`).toBe("exact_local_unit");
      expect(res.matchedUnit, `${entry.district} / ${entry.localUnit}`).toBe(entry.localUnit);
      expect(res.z, `${entry.district} / ${entry.localUnit}`).toBe(entry.z);
    }

    // Live audit benchmark municipalities
    expect(lookupNbc105SeismicZoneZ("Kaski", "Pokhara-17, Birauta").z).toBe(0.35);
    expect(lookupNbc105SeismicZoneZ("Kaski", "Pokhara Lekhnath Mahanagarpalika").z).toBe(0.35);
    expect(lookupNbc105SeismicZoneZ("Chitwan", "Bharatpur").z).toBe(0.40);
    expect(lookupNbc105SeismicZoneZ("Makwanpur", "Hetauda").z).toBe(0.40);
    expect(lookupNbc105SeismicZoneZ("Rupandehi", "Butwal").z).toBe(0.35);
    expect(lookupNbc105SeismicZoneZ("Morang", "Biratnagar").z).toBe(0.35);
    expect(lookupNbc105SeismicZoneZ("Sunsari", "Dharan").z).toBe(0.40);
    expect(lookupNbc105SeismicZoneZ("Sunsari", "Itahari").z).toBe(0.35);
    expect(lookupNbc105SeismicZoneZ("Dhanusha", "Janakpur").z).toBe(0.35);
    expect(lookupNbc105SeismicZoneZ("Dhanusha", "Janakpurdham").z).toBe(0.35);
    expect(lookupNbc105SeismicZoneZ("Kaski", "Annapurna").z).toBe(0.30);
    expect(lookupNbc105SeismicZoneZ("Kaski", "Machhapuchchhre").z).toBe(0.30);
    expect(lookupNbc105SeismicZoneZ("Kaski", "Madi").z).toBe(0.30);

    // Conservative district-max fallback when local unit is omitted
    const sunsariDefault = lookupNbc105SeismicZoneZ("Sunsari");
    expect(sunsariDefault.source).toBe("district_max_conservative");
    expect(sunsariDefault.matchedUnit).toBeNull();
    expect(sunsariDefault.z).toBe(0.40);

    // Real-world Dharan 24x8m, 3.5m gutter scenario: Z=0.40 triggers CHK-06 REVIEW_REQUIRED
    const dharanReport = runPreliminaryStructuralChecks({
      lengthM: 24,
      widthM: 8,
      gutterHeightM: 3.5,
      ridgeHeightM: 5.16,
      roofShape: "Curve",
      effectiveBaySpacingM: 3.0,
      numSpansWidth: 1,
      spanWidthM: 8.0,
      roofSpanSurfaceLengthM: 8.89,
      foundationDepthM: 0.6,
      pierSizeM: 0.3,
      pitSizeM: 0.45,
      columnPipe: { name: 'GI Pipe 2"', odMm: 60.3, thicknessMm: 2.5 },
      trussPipe: { name: 'GI Pipe 1.5"', odMm: 48.3, thicknessMm: 2.0 },
      purlinPipe: { name: 'GI Pipe 1"', odMm: 33.7, thicknessMm: 1.8 },
      pipeMaterialType: "GI Pipe",
      district: "Sunsari",
      siteLocality: "Dharan",
      hasSidewallCladding: false,
    });
    expect(dharanReport.basis.seismicZoneZ).toBe(0.40);
    expect(dharanReport.basis.seismicSource).toBe("exact_local_unit");
    const chk06 = dharanReport.checks.find((c) => c.code === "CHK-06")!;
    expect(chk06.ratio).toBeGreaterThan(1.0);
    expect(chk06.status).toBe("REVIEW_REQUIRED");

    // Override synchronization: passing active overrides yields identical review/pass counts
    const overriddenInput = {
      lengthM: 24,
      widthM: 8,
      gutterHeightM: 3.5,
      ridgeHeightM: 5.16,
      roofShape: "Curve" as const,
      effectiveBaySpacingM: 3.0,
      numSpansWidth: 1,
      spanWidthM: 8.0,
      roofSpanSurfaceLengthM: 8.89,
      foundationDepthM: 0.6,
      pierSizeM: 0.3,
      pitSizeM: 0.45,
      columnPipe: { name: 'GI Pipe 2"', odMm: 60.3, thicknessMm: 2.5 },
      trussPipe: { name: 'GI Pipe 1.5"', odMm: 48.3, thicknessMm: 2.0 },
      purlinPipe: { name: 'GI Pipe 1"', odMm: 33.7, thicknessMm: 1.8 },
      pipeMaterialType: "GI Pipe",
      district: "Sunsari",
      siteLocality: "Itahari",
      hasSidewallCladding: false,
    };
    const loweredOverride = runPreliminaryStructuralChecks({ ...overriddenInput, seismicZoneZ: 0.25 });
    const page5Synced = runPreliminaryStructuralChecks({ ...overriddenInput, seismicZoneZ: 0.40 });
    const paperBillSynced = runPreliminaryStructuralChecks({ ...overriddenInput, seismicZoneZ: 0.40 });
    expect(page5Synced.basis.seismicSource).toBe("engineer_override");
    expect(paperBillSynced.reviewCount).toBe(page5Synced.reviewCount);
    expect(paperBillSynced.passedCount).toBe(page5Synced.passedCount);
    expect(page5Synced.reviewCount).toBeGreaterThan(loweredOverride.reviewCount);
    expect(
      page5Synced.checks.find((c) => c.code === "CHK-06")!.ratio
    ).toBeGreaterThan(
      loweredOverride.checks.find((c) => c.code === "CHK-06")!.ratio
    );
  });

  it("decouples street address from seismic Z and guards free-text lookup against road/landmark names", () => {
    const baseDharan = {
      lengthM: 24,
      widthM: 8,
      gutterHeightM: 3.5,
      ridgeHeightM: 5.16,
      roofShape: "Curve" as const,
      effectiveBaySpacingM: 3.0,
      numSpansWidth: 1,
      spanWidthM: 8.0,
      roofSpanSurfaceLengthM: 8.89,
      foundationDepthM: 0.6,
      pierSizeM: 0.3,
      pitSizeM: 0.45,
      columnPipe: { name: 'GI Pipe 2"', odMm: 60.3, thicknessMm: 2.5 },
      trussPipe: { name: 'GI Pipe 1.5"', odMm: 48.3, thicknessMm: 2.0 },
      purlinPipe: { name: 'GI Pipe 1"', odMm: 33.7, thicknessMm: 1.8 },
      pipeMaterialType: "GI Pipe",
      district: "Sunsari",
      localUnit: "Dharan Upamahanagarpalika",
      hasSidewallCladding: false,
    };

    // Exact live audit reproduction: Dharan + "Ward 5" vs Dharan + "Ward 5, Itahari Road"
    const ward5 = runPreliminaryStructuralChecks({ ...baseDharan, siteLocality: "Ward 5" });
    const itahariRoad = runPreliminaryStructuralChecks({
      ...baseDharan,
      siteLocality: "Ward 5, Itahari Road",
    });

    expect(ward5.basis.seismicZoneZ).toBe(0.40);
    expect(itahariRoad.basis.seismicZoneZ).toBe(0.40);
    expect(itahariRoad.basis.seismicMatchedUnit).toBe("Dharan Upamahanagarpalika");
    expect(itahariRoad.loads.seismicBaseShearKn).toBe(ward5.loads.seismicBaseShearKn);
    expect(itahariRoad.checks.find((c) => c.code === "CHK-06")!.status).toBe("REVIEW_REQUIRED");
    expect(itahariRoad.checks.find((c) => c.code === "CHK-06")!.ratio).toBe(
      ward5.checks.find((c) => c.code === "CHK-06")!.ratio
    );

    // Unselected Palika (localUnit = "") never lets street address lower Z from district max
    const unselected = runPreliminaryStructuralChecks({
      ...baseDharan,
      localUnit: "",
      siteLocality: "Ward 5, Itahari Road",
    });
    expect(unselected.basis.seismicZoneZ).toBe(0.40);
    expect(unselected.basis.seismicSource).toBe("district_max_conservative");
    expect(unselected.basis.seismicMatchedUnit).toBeNull();

    // Hardened free-text fallback lookup (for legacy orders storing only clientAddress)
    const fullLeading = lookupNbc105SeismicZoneZ(
      "Sunsari",
      "Dharan Upamahanagarpalika, Ward 5, Itahari Road"
    );
    expect(fullLeading.source).toBe("exact_local_unit");
    expect(fullLeading.matchedUnit).toBe("Dharan Upamahanagarpalika");
    expect(fullLeading.z).toBe(0.40);

    const bareRoad = lookupNbc105SeismicZoneZ("Sunsari", "Ward 5, Itahari Road");
    expect(bareRoad.source).toBe("district_max_conservative");
    expect(bareRoad.z).toBe(0.40);

    const dharanWithRoad = lookupNbc105SeismicZoneZ("Sunsari", "Dharan-5, Itahari Road");
    expect(dharanWithRoad.source).toBe("exact_local_unit");
    expect(dharanWithRoad.matchedUnit).toBe("Dharan Upamahanagarpalika");
    expect(dharanWithRoad.z).toBe(0.40);

    const buspark = lookupNbc105SeismicZoneZ("Kaski", "Ward 1, Baglung Buspark");
    expect(buspark.matchedUnit).toBeNull();
    expect(buspark.source).toBe("district_max_conservative");
  });

  it("models cylindrical NCPVS 2081 piers, uplift friction share, continuous purlin deflection, NBC 105 soil/I/Rμ, and elevation snow", () => {
    const lowCost = runPreliminaryStructuralChecks({
      lengthM: 24,
      widthM: 8,
      gutterHeightM: 3.0,
      ridgeHeightM: 4.66,
      roofShape: "Curve",
      effectiveBaySpacingM: 3.0,
      numSpansWidth: 1,
      spanWidthM: 8.0,
      roofSpanSurfaceLengthM: 8.89,
      purlinLinesPerSpan: 5,
      foundationDepthM: 0.6,
      pierShape: "square",
      pierSizeM: 0.3,
      columnPipe: { name: 'GI 2"', odMm: 60.3, thicknessMm: 2.5 },
      trussPipe: { name: 'GI 1.5"', odMm: 48.3, thicknessMm: 2.0 },
      purlinPipe: { name: 'GI 1"', odMm: 33.7, thicknessMm: 1.8 },
      pipeMaterialType: "GI Pipe",
      district: "Kaski",
      localUnit: "Pokhara Lekhnath Mahanagarpalika",
      hasSidewallCladding: false,
    });

    const nvgh = runPreliminaryStructuralChecks({
      lengthM: 24,
      widthM: 8,
      gutterHeightM: 3.0,
      ridgeHeightM: 4.66,
      roofShape: "Curve",
      effectiveBaySpacingM: 3.0,
      numSpansWidth: 1,
      spanWidthM: 8.0,
      roofSpanSurfaceLengthM: 8.89,
      purlinLinesPerSpan: 5,
      foundationDepthM: 0.9,
      pierShape: "circular",
      pierSizeM: 0.45,
      topVentHeightM: 0.9,
      columnPipe: { name: 'GI 2.5"', odMm: 76.1, thicknessMm: 2.0 },
      trussPipe: { name: 'GI 1.5"', odMm: 48.3, thicknessMm: 2.0 },
      purlinPipe: { name: 'GI 1.5"', odMm: 48.3, thicknessMm: 2.0 },
      pipeMaterialType: "GI Pipe",
      district: "Kaski",
      localUnit: "Pokhara Lekhnath Mahanagarpalika",
      hasSidewallCladding: true,
    });

    // Cylindrical pier improves uplift FS and exposes dead-only FS & friction dependency warning
    expect(nvgh.basis.pierShape).toBe("circular");
    expect(nvgh.loads.upliftFrictionSharePct).toBeGreaterThan(50);
    expect(nvgh.loads.upliftDeadOnlyFs).toBeGreaterThan(lowCost.loads.upliftDeadOnlyFs);
    const nvghUplift = nvgh.checks.find((c) => c.code === "CHK-05")!;
    expect(nvghUplift.status).toBe("PASS");
    expect(nvghUplift.recommendation).toContain("relies on assumed soil skin friction");
    expect(nvghUplift.capacityLabel).toContain("FS_dead=");

    // Continuous-beam roof purlin check: Low-Cost 33.7mm flags review; NCPVS 48.3mm passes roof-only load
    expect(lowCost.checks.find((c) => c.code === "CHK-03")!.status).toBe("REVIEW_REQUIRED");
    expect(nvgh.checks.find((c) => c.code === "CHK-03")!.status).toBe("PASS");
    const nvghWithCrop = runPreliminaryStructuralChecks({
      lengthM: 24,
      widthM: 8,
      gutterHeightM: 3.0,
      ridgeHeightM: 4.66,
      roofShape: "Curve",
      effectiveBaySpacingM: 3.0,
      numSpansWidth: 1,
      spanWidthM: 8.0,
      roofSpanSurfaceLengthM: 8.89,
      purlinLinesPerSpan: 5,
      foundationDepthM: 0.9,
      pierShape: "circular",
      pierSizeM: 0.45,
      columnPipe: { name: 'GI 2.5"', odMm: 76.1, thicknessMm: 2.0 },
      trussPipe: { name: 'GI 1.5"', odMm: 48.3, thicknessMm: 2.0 },
      purlinPipe: { name: 'GI 1.5"', odMm: 48.3, thicknessMm: 2.0 },
      pipeMaterialType: "GI Pipe",
      district: "Kaski",
      localUnit: "Pokhara Lekhnath Mahanagarpalika",
      hasSidewallCladding: true,
      cropLoadOnPurlins: true,
    });
    expect(nvghWithCrop.checks.find((c) => c.code === "CHK-03")!.ratio).toBeGreaterThan(
      nvgh.checks.find((c) => c.code === "CHK-03")!.ratio
    );

    // NBC 105:2025 soil class, I, Rμ parameters
    const higherI = runPreliminaryStructuralChecks({
      lengthM: 24,
      widthM: 8,
      gutterHeightM: 3.0,
      ridgeHeightM: 4.66,
      roofShape: "Curve",
      effectiveBaySpacingM: 3.0,
      numSpansWidth: 1,
      spanWidthM: 8.0,
      roofSpanSurfaceLengthM: 8.89,
      foundationDepthM: 0.9,
      pierShape: "circular",
      pierSizeM: 0.45,
      columnPipe: { name: 'GI 2.5"', odMm: 76.1, thicknessMm: 2.0 },
      trussPipe: { name: 'GI 1.5"', odMm: 48.3, thicknessMm: 2.0 },
      purlinPipe: { name: 'GI 1.5"', odMm: 48.3, thicknessMm: 2.0 },
      pipeMaterialType: "GI Pipe",
      district: "Kaski",
      localUnit: "Pokhara Lekhnath Mahanagarpalika",
      hasSidewallCladding: true,
      soilType: "D",
      importanceFactorI: 1.25,
      ductilityFactorRmu: 2.0,
    });
    expect(higherI.loads.seismicBaseShearKn).toBeGreaterThan(nvgh.loads.seismicBaseShearKn);
    expect(higherI.basis.soilType).toBe("D");

    // NBC 106 elevation-based snow screening
    expect(getElevationSnowLoadKpa(1200)).toBe(0);
    expect(getElevationSnowLoadKpa(2000)).toBe(0.5);
    expect(getElevationSnowLoadKpa(2600)).toBe(0.75);
    expect(getElevationSnowLoadKpa(3200)).toBe(1.25);
    expect(getElevationSnowLoadKpa(3800)).toBe(1.75);
    const highAlt = runPreliminaryStructuralChecks({
      lengthM: 24,
      widthM: 8,
      gutterHeightM: 3.0,
      ridgeHeightM: 4.66,
      roofShape: "Curve",
      effectiveBaySpacingM: 3.0,
      numSpansWidth: 1,
      spanWidthM: 8.0,
      roofSpanSurfaceLengthM: 8.89,
      foundationDepthM: 0.9,
      pierShape: "circular",
      pierSizeM: 0.45,
      columnPipe: { name: 'GI 2.5"', odMm: 76.1, thicknessMm: 2.0 },
      trussPipe: { name: 'GI 1.5"', odMm: 48.3, thicknessMm: 2.0 },
      purlinPipe: { name: 'GI 1.5"', odMm: 48.3, thicknessMm: 2.0 },
      pipeMaterialType: "GI Pipe",
      district: "Kaski",
      localUnit: "Annapurna Gaunpalika",
      hasSidewallCladding: true,
      siteElevationM: 2600,
    });
    expect(highAlt.basis.snowLoadKpa).toBe(0.75);
    expect(highAlt.basis.snowSource).toBe("elevation_screening");
  });

  it("reverts Mustang snow load to 0.75 kPa when trial elevation 1500m is deleted and self-heals legacy saved 0 kPa", () => {
    const defaultSnow = getDefaultDistrictSnowLoadKpa("Mustang");
    expect(defaultSnow).toBe(0.75);

    const mustangBase = {
      lengthM: 20,
      widthM: 4,
      gutterHeightM: 3.0,
      ridgeHeightM: 3.83,
      roofShape: "Curve" as const,
      effectiveBaySpacingM: 2.0,
      numSpansWidth: 1,
      spanWidthM: 4.0,
      roofSpanSurfaceLengthM: 4.44,
      purlinLinesPerSpan: 5,
      foundationDepthM: 0.6,
      pierShape: "square" as const,
      pierSizeM: 0.3,
      columnPipe: { name: 'GI 2"', odMm: 60.3, thicknessMm: 2.5 },
      trussPipe: { name: 'GI 1.5"', odMm: 48.3, thicknessMm: 2.0 },
      purlinPipe: { name: 'GI 1"', odMm: 33.7, thicknessMm: 1.8 },
      pipeMaterialType: "GI Pipe" as const,
      district: "Mustang",
      localUnit: "",
      hasSidewallCladding: false,
    };

    // 1. Initial estimate (empty elevation, no manual snow override)
    const step1 = resolveSnowOverrideInput({
      manualSnowLoadKpa: null,
      siteElevationM: "",
      defaultSnowKpa: defaultSnow,
      getElevationSnowKpa: getElevationSnowLoadKpa,
    });
    expect(step1.parsedElevationM).toBeUndefined();
    expect(step1.effectiveSnowLoadKpa).toBe(0.75);
    expect(step1.snowLoadOverride).toBeUndefined();
    const report1 = runPreliminaryStructuralChecks({
      ...mustangBase,
      snowLoadKpa: step1.snowLoadOverride,
      siteElevationM: step1.parsedElevationM,
    });
    expect(report1.basis.snowLoadKpa).toBe(0.75);
    expect(report1.basis.snowSource).toBe("district_baseline");
    expect(report1.reviewCount).toBeGreaterThan(0);

    // 2. Enter trial elevation of 1,500 m -> 0 kPa elevation screening
    const step2 = resolveSnowOverrideInput({
      manualSnowLoadKpa: null,
      siteElevationM: "1500",
      defaultSnowKpa: defaultSnow,
      getElevationSnowKpa: getElevationSnowLoadKpa,
    });
    expect(step2.parsedElevationM).toBe(1500);
    expect(step2.effectiveSnowLoadKpa).toBe(0);
    expect(step2.snowLoadOverride).toBeUndefined();
    const report2 = runPreliminaryStructuralChecks({
      ...mustangBase,
      snowLoadKpa: step2.snowLoadOverride,
      siteElevationM: step2.parsedElevationM,
    });
    expect(report2.basis.snowLoadKpa).toBe(0);
    expect(report2.basis.snowSource).toBe("elevation_screening");
    expect(report2.passedCount).toBe(8);

    // 3. Delete elevation ("") -> must immediately revert to Mustang 0.75 kPa baseline
    const step3 = resolveSnowOverrideInput({
      manualSnowLoadKpa: null,
      siteElevationM: "",
      defaultSnowKpa: defaultSnow,
      getElevationSnowKpa: getElevationSnowLoadKpa,
    });
    expect(step3.parsedElevationM).toBeUndefined();
    expect(step3.effectiveSnowLoadKpa).toBe(0.75);
    expect(step3.snowLoadOverride).toBeUndefined();
    const report3 = runPreliminaryStructuralChecks({
      ...mustangBase,
      snowLoadKpa: step3.snowLoadOverride,
      siteElevationM: step3.parsedElevationM,
    });
    expect(report3.basis.snowLoadKpa).toBe(0.75);
    expect(report3.basis.snowSource).toBe("district_baseline");
    expect(report3.reviewCount).toBe(report1.reviewCount);

    // 4. Reopening persisted state (new format + legacy corrupt 0 kPa) restores 0.75 kPa
    const reopenedNew = extractHydratedSnowState({
      saved: { siteElevationM: null, snowLoadManual: false, snowLoadKpa: 0.75 },
      defaultSnowKpa: defaultSnow,
    });
    expect(reopenedNew).toEqual({ siteElevationM: "", manualSnowLoadKpa: null });

    const reopenedLegacyCorrupt = extractHydratedSnowState({
      saved: { siteElevationM: null, snowLoadKpa: 0 },
      defaultSnowKpa: defaultSnow,
    });
    expect(reopenedLegacyCorrupt).toEqual({ siteElevationM: "", manualSnowLoadKpa: null });

    // 5. Explicit manual overrides (including explicit 0 kPa) remain honored
    const reopenedManualZero = extractHydratedSnowState({
      saved: { siteElevationM: null, snowLoadManual: true, snowLoadKpa: 0 },
      defaultSnowKpa: defaultSnow,
    });
    expect(reopenedManualZero).toEqual({ siteElevationM: "", manualSnowLoadKpa: 0 });
    const manualZeroResolved = resolveSnowOverrideInput({
      ...reopenedManualZero,
      defaultSnowKpa: defaultSnow,
      getElevationSnowKpa: getElevationSnowLoadKpa,
    });
    expect(manualZeroResolved.snowLoadOverride).toBe(0);
    expect(manualZeroResolved.effectiveSnowLoadKpa).toBe(0);

    const reopenedManualHigh = extractHydratedSnowState({
      saved: { siteElevationM: null, snowLoadManual: true, snowLoadKpa: 1.25 },
      defaultSnowKpa: defaultSnow,
    });
    expect(reopenedManualHigh).toEqual({ siteElevationM: "", manualSnowLoadKpa: 1.25 });
  });

  it("preserves manual snow load across elevation edits (2600m -> 2601m) until explicitly reset to Auto", () => {
    const defaultSnow = getDefaultDistrictSnowLoadKpa("Mustang");

    // Manual 1.75 kPa snow load entered at 2,600 m
    const at2600 = resolveSnowOverrideInput({
      manualSnowLoadKpa: 1.75,
      siteElevationM: "2600",
      defaultSnowKpa: defaultSnow,
      getElevationSnowKpa: getElevationSnowLoadKpa,
    });
    expect(at2600.parsedElevationM).toBe(2600);
    expect(at2600.effectiveSnowLoadKpa).toBe(1.75);
    expect(at2600.snowLoadOverride).toBe(1.75);

    // Changing elevation by 1 m (2600 -> 2601) keeps manualSnowLoadKpa = 1.75 intact
    const at2601 = resolveSnowOverrideInput({
      manualSnowLoadKpa: 1.75,
      siteElevationM: "2601",
      defaultSnowKpa: defaultSnow,
      getElevationSnowKpa: getElevationSnowLoadKpa,
    });
    expect(at2601.parsedElevationM).toBe(2601);
    expect(at2601.effectiveSnowLoadKpa).toBe(1.75);
    expect(at2601.snowLoadOverride).toBe(1.75);

    const reportManual = runPreliminaryStructuralChecks({
      lengthM: 20,
      widthM: 4,
      gutterHeightM: 3.0,
      ridgeHeightM: 3.83,
      roofShape: "Curve",
      effectiveBaySpacingM: 2.0,
      numSpansWidth: 1,
      spanWidthM: 4.0,
      roofSpanSurfaceLengthM: 4.44,
      purlinLinesPerSpan: 5,
      foundationDepthM: 0.9,
      pierShape: "circular",
      pierSizeM: 0.45,
      columnPipe: { name: 'GI 2.5"', odMm: 76.1, thicknessMm: 2.0 },
      trussPipe: { name: 'GI 1.5"', odMm: 48.3, thicknessMm: 2.0 },
      bottomChordPipe: { name: 'GI 2"', odMm: 60.3, thicknessMm: 2.0 },
      purlinPipe: { name: 'GI 1.5"', odMm: 48.3, thicknessMm: 2.0 },
      bracingPipe: { name: 'GI 1"', odMm: 33.7, thicknessMm: 2.0 },
      pipeMaterialType: "GI Pipe",
      district: "Mustang",
      localUnit: "",
      hasSidewallCladding: true,
      snowLoadKpa: at2601.snowLoadOverride,
      siteElevationM: at2601.parsedElevationM,
    });
    expect(reportManual.basis.snowLoadKpa).toBe(1.75);
    expect(reportManual.basis.snowSource).toBe("engineer_override");
    expect(reportManual.reviewCount).toBeGreaterThan(0);

    // Explicit Auto reset (manualSnowLoadKpa = null) returns to 2,601 m screening (0.75 kPa)
    const afterAuto = resolveSnowOverrideInput({
      manualSnowLoadKpa: null,
      siteElevationM: "2601",
      defaultSnowKpa: defaultSnow,
      getElevationSnowKpa: getElevationSnowLoadKpa,
    });
    expect(afterAuto.effectiveSnowLoadKpa).toBe(0.75);
    expect(afterAuto.snowLoadOverride).toBeUndefined();
  });

  it("upgrades wind to 55 m/s mountain zone above 3,000 m (NBC 104) and flags conflicting manual wind speed", () => {
    const gorkhaBase = {
      lengthM: 20,
      widthM: 3.5,
      gutterHeightM: 3.0,
      ridgeHeightM: 4.75,
      roofShape: "V" as const,
      effectiveBaySpacingM: 2.5,
      numSpansWidth: 1,
      spanWidthM: 3.5,
      roofSpanSurfaceLengthM: 4.95,
      purlinLinesPerSpan: 5,
      foundationDepthM: 0.9,
      pierShape: "circular" as const,
      pierSizeM: 0.45,
      columnPipe: { name: 'GI 2.5"', odMm: 76.1, thicknessMm: 2.0 },
      trussPipe: { name: 'GI 1.5"', odMm: 48.3, thicknessMm: 2.0 },
      bottomChordPipe: { name: 'GI 2"', odMm: 60.3, thicknessMm: 2.0 },
      purlinPipe: { name: 'GI 1.5"', odMm: 48.3, thicknessMm: 2.0 },
      bracingPipe: { name: 'GI 1"', odMm: 33.7, thicknessMm: 2.0 },
      pipeMaterialType: "GI Pipe" as const,
      district: "Gorkha",
      localUnit: "",
      hasSidewallCladding: true,
    };

    // Baseline district wind without elevation -> 47 m/s
    expect(getDefaultWindSpeedForSiteMs("Gorkha", undefined)).toBe(47);
    const lowElevReport = runPreliminaryStructuralChecks({ ...gorkhaBase });
    expect(lowElevReport.basis.basicWindSpeedMs).toBe(47);
    expect(lowElevReport.basis.windSource).toBe("district_baseline");
    expect(lowElevReport.basis.windElevationConflict).toBe(false);
    expect(lowElevReport.checks.find((c) => c.code === "CHK-01")!.status).toBe("PASS");

    // 3,200 m elevation in Gorkha -> auto upgrades to 55 m/s mountain wind zone
    expect(getDefaultWindSpeedForSiteMs("Gorkha", 3200)).toBe(55);
    const autoHigh = resolveWindOverrideInput({
      manualWindSpeedMs: null,
      siteElevationM: "3200",
      district: "Gorkha",
      getSiteWindSpeedMs: getDefaultWindSpeedForSiteMs,
    });
    expect(autoHigh.effectiveWindSpeedMs).toBe(55);
    const highElevReport = runPreliminaryStructuralChecks({
      ...gorkhaBase,
      siteElevationM: autoHigh.parsedElevationM,
      basicWindSpeedMs: autoHigh.windSpeedOverride,
    });
    expect(highElevReport.basis.basicWindSpeedMs).toBe(55);
    expect(highElevReport.basis.windSource).toBe("elevation_mountain_zone");
    expect(highElevReport.basis.windElevationConflict).toBe(false);
    expect(highElevReport.basis.designWindPressureKpa).toBeCloseTo(1.22, 2);
    expect(highElevReport.checks.find((c) => c.code === "CHK-01")!.status).toBe("REVIEW_REQUIRED");

    // Manual override 47 m/s at 3,200 m flags conflict in basis + disclaimer
    const conflictReport = runPreliminaryStructuralChecks({
      ...gorkhaBase,
      siteElevationM: 3200,
      basicWindSpeedMs: 47,
    });
    expect(conflictReport.basis.windSource).toBe("engineer_override");
    expect(conflictReport.basis.windElevationConflict).toBe(true);
    expect(conflictReport.overallStatus).toBe("REVIEW_REQUIRED");
    expect(conflictReport.disclaimers[0]).toContain("NBC 104 Wind/Elevation Conflict");

    // Legacy saved 47 m/s at > 3,000 m self-heals to null (auto 55 m/s)
    expect(
      extractHydratedWindState({
        saved: { windSpeedMs: 47 },
        defaultWindSpeedMs: 55,
        siteElevationM: "3200",
      })
    ).toBeNull();

    // Clearing elevation reverts auto wind back to Gorkha district baseline (47 m/s)
    const cleared = resolveWindOverrideInput({
      manualWindSpeedMs: null,
      siteElevationM: "",
      district: "Gorkha",
      getSiteWindSpeedMs: getDefaultWindSpeedForSiteMs,
    });
    expect(cleared.effectiveWindSpeedMs).toBe(47);
  });

  it("never clamps wind speed mid-typing (47 -> 47, 55 -> 55, never 207/205) and self-heals corrupted persisted wind", () => {
    // Mid-typing first digits must NOT clamp to 20
    expect(parseDraftInRange("4", 20, 70)).toBeNull();
    expect(parseDraftInRange("47", 20, 70)).toBe(47);
    expect(parseDraftInRange("5", 20, 70)).toBeNull();
    expect(parseDraftInRange("55", 20, 70)).toBe(55);
    expect(parseDraftInRange("207", 20, 70)).toBeNull();
    expect(parseDraftInRange("", 20, 70)).toBeNull();

    // Commit clamps on blur/Enter and reverts empty string to Auto (null)
    expect(commitDraftNumber("15", 20, 70)).toBe(20);
    expect(commitDraftNumber("207", 20, 70)).toBe(70);
    expect(commitDraftNumber("47", 20, 70)).toBe(47);
    expect(commitDraftNumber("55", 20, 70)).toBe(55);
    expect(commitDraftNumber("", 20, 70)).toBeNull();

    // Corrupted persisted windSpeedMs (207 / 205) self-heals back to null (auto site default)
    expect(
      extractHydratedWindState({
        saved: { windSpeedMs: 207, windSpeedManual: true },
        defaultWindSpeedMs: 47,
        siteElevationM: "",
      })
    ).toBeNull();
    expect(
      extractHydratedWindState({
        saved: { windSpeedMs: 205, windSpeedManual: true },
        defaultWindSpeedMs: 55,
        siteElevationM: "3200",
      })
    ).toBeNull();

    // Structural check clamps extreme corrupted values safely to 70 m/s max
    const clampedReport = runPreliminaryStructuralChecks({
      lengthM: 20,
      widthM: 4,
      gutterHeightM: 3.0,
      ridgeHeightM: 3.83,
      roofShape: "Curve",
      effectiveBaySpacingM: 2.5,
      numSpansWidth: 1,
      spanWidthM: 4.0,
      roofSpanSurfaceLengthM: 4.44,
      foundationDepthM: 0.6,
      columnPipe: { name: 'GI 2"', odMm: 60.3, thicknessMm: 2.5 },
      trussPipe: { name: 'GI 1.5"', odMm: 48.3, thicknessMm: 2.0 },
      purlinPipe: { name: 'GI 1"', odMm: 33.7, thicknessMm: 1.8 },
      pipeMaterialType: "GI Pipe",
      district: "Kaski",
      hasSidewallCladding: false,
      basicWindSpeedMs: 207,
    });
    expect(clampedReport.basis.basicWindSpeedMs).toBe(70);
  });

  it("reduces CHK-02 bending ratio when diagonal arch web struts are enabled on heavy-duty curved arches", () => {
    const base = {
      lengthM: 24,
      widthM: 8,
      gutterHeightM: 3.0,
      ridgeHeightM: 4.66,
      roofShape: "Curve" as const,
      effectiveBaySpacingM: 3.0,
      numSpansWidth: 1,
      spanWidthM: 8.0,
      roofSpanSurfaceLengthM: 8.89,
      foundationDepthM: 0.9,
      pierShape: "circular" as const,
      pierSizeM: 0.45,
      columnPipe: { name: 'GI 2.5"', odMm: 76.1, thicknessMm: 2.0 },
      trussPipe: { name: 'GI 1.5"', odMm: 48.3, thicknessMm: 2.0 },
      purlinPipe: { name: 'GI 1.5"', odMm: 48.3, thicknessMm: 2.0 },
      pipeMaterialType: "GI Pipe",
      district: "Kaski",
      localUnit: "Pokhara Lekhnath Mahanagarpalika",
      hasSidewallCladding: true,
    };
    const withoutWebs = runPreliminaryStructuralChecks({ ...base, hasArchWebStruts: false });
    const withWebs = runPreliminaryStructuralChecks({ ...base, hasArchWebStruts: true });

    const chkNoWeb = withoutWebs.checks.find((c) => c.code === "CHK-02")!;
    const chkWeb = withWebs.checks.find((c) => c.code === "CHK-02")!;
    expect(chkWeb.ratio).toBeLessThan(chkNoWeb.ratio);
    expect(chkWeb.formula).toContain("trussed arch w/ diag. webs");
  });
});
