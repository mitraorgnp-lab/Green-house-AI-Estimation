import { describe, expect, it } from "vitest";
import {
  buildStructuralCalcExportJson,
  getOverrideStorageKey,
  type StructuralOverrideState,
} from "../lib/calc-overrides";
import { buildEngineeringBoqCsv } from "../lib/csv-export";
import type { EngineeringEstimatePackage } from "../lib/engineering-estimate";
import { runPreliminaryStructuralChecks } from "../lib/structural-check";
import {
  buildEngineerHandoffReadme,
  buildZipArchive,
  crc32,
} from "../lib/zip-export";

describe("ZIP Engineering Bundle, Calc Overrides & Engineering CSV", () => {
  it("computes the standard IEEE 802.3 CRC-32 test vector", () => {
    const bytes = new TextEncoder().encode("123456789");
    expect(crc32(bytes)).toBe(0xcbf43926);
  });

  it("builds a valid uncompressed PKZIP archive preserving UTF-8 filenames and contents", () => {
    const entries = [
      { name: "test-blueprint.dxf", content: "0\r\nSECTION\r\n2\r\nHEADER\r\n0\r\nEOF\r\n" },
      { name: "test-boq.csv", content: "\uFEFFItem,Qty\r\nJali जाली,10\r\n" },
      { name: "test-calc.json", content: JSON.stringify({ checks: 8 }) },
      { name: "test-section-AA.svg", content: "<svg></svg>" },
      {
        name: "README.txt",
        content: buildEngineerHandoffReadme({
          docNumber: "AAG-2026-01",
          projectName: "Test Polyhouse",
          clientName: "Test Farm",
          revision: "Rev. 00",
          fileList: ["test-blueprint.dxf", "test-boq.csv", "test-calc.json", "test-section-AA.svg", "README.txt"],
        }),
      },
    ];

    const zip = buildZipArchive(entries, new Date("2026-12-30T09:00:00Z"));
    const view = new DataView(zip.buffer, zip.byteOffset, zip.byteLength);

    // Local file header signature at byte 0
    expect(view.getUint32(0, true)).toBe(0x04034b50);
    // Method 0 (store)
    expect(view.getUint16(8, true)).toBe(0);
    // UTF-8 bit flag (0x0800)
    expect(view.getUint16(6, true)).toBe(0x0800);

    // EOCD signature at end - 22
    const eocdOffset = zip.byteLength - 22;
    expect(view.getUint32(eocdOffset, true)).toBe(0x06054b50);
    expect(view.getUint16(eocdOffset + 8, true)).toBe(entries.length);
    expect(view.getUint16(eocdOffset + 10, true)).toBe(entries.length);

    // All entry filenames and key payload text exist intact inside stored archive
    const rawText = new TextDecoder().decode(zip);
    for (const entry of entries) {
      expect(rawText).toContain(entry.name);
    }
    expect(rawText).toContain("Jali जाली");
    expect(rawText).toContain("NEC-registered");
  });

  it("neutralizes spreadsheet formula injection in buildEngineeringBoqCsv and includes totals", () => {
    const pkg: EngineeringEstimatePackage = {
      docNumber: "AAG-EST-01",
      mbNumber: "MB-01",
      revision: "Rev. 00",
      preparationDate: "30 Dec 2026",
      projectName: "=CMD|' /C calc'!A0",
      projectLocation: "Pokhara",
      clientName: "+AttackFarm",
      clientPhone: "9800000000",
      contractorName: "Aagami Agriculture Suppliers",
      contractorAddress: "Pokhara",
      contractorPhone: "061-455304",
      contractorEmail: "info@example.com",
      mbRows: [
        {
          sn: 1,
          itemCode: "CV-01",
          description: "Excavation",
          location: "Grid",
          nos: 10,
          lengthM: 0.45,
          breadthM: 0.45,
          heightDepthM: 0.6,
          quantity: 1.22,
          unit: "m³",
          formula: "10×0.45×0.45×0.6",
          remarks: "M15 pits",
        },
      ],
      estimateRows: [
        {
          sn: 1,
          part: "A",
          itemCode: "CV-01",
          description: "Excavation",
          mbRef: "MB-01",
          quantity: 1.22,
          unit: "m³",
          rateNPR: 1000,
          amountNPR: 1220,
          basis: "Calculated",
        },
      ],
      partTotals: { A: 1220, B: 0, C: 0, D: 0, E: 0 },
    };

    const csv = buildEngineeringBoqCsv(pkg, {
      subTotalNPR: 1220,
      vatEnabled: true,
      vatRatePercent: 13,
      vatAmountNPR: 158.6,
      grandTotalNPR: 1378.6,
      amountInWords: "One Thousand Three Hundred Seventy Eight",
      costPerSqmNPR: 100,
    } as never);

    expect(csv.startsWith("\uFEFF")).toBe(true);
    expect(csv).toContain("'=CMD|' /C calc'!A0");
    expect(csv).toContain("'+AttackFarm");
    expect(csv).toContain("1378.6");
  });

  it("formats storage keys and structural calc export JSON cleanly", () => {
    expect(getOverrideStorageKey("order:abc 123")).toBe(
      "aagami:structural-overrides:v1:order:abc_123"
    );

    const overrides: StructuralOverrideState = {
      windSpeedMs: 50,
      terrainCategory: 1,
      soilBearingKpa: 120,
      soilSkinFrictionKpa: 10,
      cropLiveLoadKpa: 0.25,
      steelFyMpa: 210,
      seismicZoneZ: 0.35,
      snowLoadKpa: 0.75,
      boltDiameterMm: 12,
      boltsPerJoint: 2,
      weldLegMm: 4,
      revision: "Rev. 01",
      revisionNote: "Himalayan exposure",
      preparedBy: "",
      checkedBy: "",
      necRegNo: "",
      updatedAt: "2026-12-30T09:00:00Z",
    };

    const report = runPreliminaryStructuralChecks({
      lengthM: 24,
      widthM: 8,
      gutterHeightM: 3,
      ridgeHeightM: 4.5,
      roofShape: "Curve",
      effectiveBaySpacingM: 3,
      numSpansWidth: 1,
      spanWidthM: 8,
      roofSpanSurfaceLengthM: 8.73,
      foundationDepthM: 0.6,
      columnPipe: { name: 'GI 2"', odMm: 60.3, thicknessMm: 2.5 },
      trussPipe: { name: 'GI 1.5"', odMm: 48.3, thicknessMm: 2.0 },
      purlinPipe: { name: 'GI 1"', odMm: 33.7, thicknessMm: 1.8 },
      pipeMaterialType: "GI Pipe",
      district: "Mustang",
      hasSidewallCladding: true,
    });

    const parsed = JSON.parse(
      buildStructuralCalcExportJson({
        docNumber: "AAG-01",
        projectName: "Mustang Polyhouse",
        clientName: "Highland Farm",
        companyName: "Aagami",
        overrides,
        report,
      })
    );
    expect(parsed.schema).toBe("aagami.preliminary-structural-calc.v1");
    expect(parsed.report.checks).toHaveLength(8);
    expect(parsed.document.revision).toBe("Rev. 01");
    expect(parsed.disclaimer).toContain("NEC-registered");
  });
});
