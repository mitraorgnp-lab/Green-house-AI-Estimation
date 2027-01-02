import type { AgentEstimationResult } from "@/lib/agent-calculator";
import type { MasterCatalog, PipeMaterialType } from "@/lib/types";

export interface ModelInput {
  lengthM: number;
  widthM: number;
  gutterHeightM: number;
  pipeMaterialType: PipeMaterialType;
  includeIrrigation: boolean;
  dripLinesPerDam: number;
  includeMotor: boolean;
  includeAutoMixture: boolean;
  sidewallNetHeightM: number;
  pipes: MasterCatalog["pipes"];
  sensors: MasterCatalog["sensors"];
  result: AgentEstimationResult;
}

// Coordinates are metres. The entrance is at +Z, the floor at Y=0.
// The calculator owns the counts, allowances and heights. Subdivide the full
// footprint directly to avoid cumulative errors from rounded bay/span labels.
export function layout(input: ModelInput) {
  const r = input.result;
  const width = input.widthM;
  const length = input.lengthM;
  const eave = input.gutterHeightM;
  const ridge = r.effectiveRidgeHeightM;
  const spans = r.numSpansWidth;
  const bays = r.numBaysLength;
  const span = width / spans;
  const step = length / bays;
  const pitch = r.damWidthM + r.damGapCm / 100;
  const beds = Array.from({ length: r.numDams }, (_, i) => (i - (r.numDams - 1) / 2) * pitch);
  const centers = Array.from({ length: spans }, (_, i) => (i - (spans - 1) / 2) * span);
  // Keep the entrance in a span, clear of the middle post on even-span tunnels.
  const entry = centers[Math.floor(spans / 2)];
  const door = Math.min(2.6, span * 0.55);
  const aisles = beds.slice(1).map((x) => x - pitch / 2);
  const aisle = aisles.length
    ? aisles.reduce((a, b) => Math.abs(a - entry) < Math.abs(b - entry) ? a : b)
    : 0;
  const steel = input.pipeMaterialType;
  const t = r.structuralTakeoff;
  const stockLength = (code: string) => t.pipeGroups.find(g => g.code === code)?.cuttingPlan.stockLengthM ?? 6;
  const codes = new Map(input.sensors?.map(s => [s.id, s.code]));
  return {
    width, length, ridge, eave, spans, bays, span, step, centers, entry, door, aisle,
    roof: r.topShape, steel,
    radii: {
      column: t.columnPipeOdMm / 2000, rib: t.trussPipeOdMm / 2000,
      chord: t.bottomChordPipeOdMm / 2000,
      rail: t.purlinPipeOdMm / 2000, brace: t.bracingPipeOdMm / 2000,
      door: t.doorPipeOdMm / 2000,
    },
    stockLengths: { column: stockLength("ST-01"), rib: stockLength("ST-02"),
      chord: t.pipeGroups.some(g => g.code === "ST-02b") ? stockLength("ST-02b") : stockLength("ST-02"),
      rail: stockLength("ST-03"), brace: stockLength("ST-04"), door: stockLength("ST-05") },
    minimumStockJoints: t.pipeGroups.reduce((n, g) => n + g.cuttingPlan.minimumJointCount, 0),
    beds, bedLength: r.damLengthM, bedWidth: r.damWidthM,
    film: r.polymerCategory, filmName: r.polymerName, spec: r.polymerSpecLabel,
    mesh: r.hasJali ? r.jaliName : "",
    meshType: r.jaliCategory,
    meshHeight: r.hasJali ? Math.min(eave, Math.max(0.5, input.sidewallNetHeightM || 2)) : 0,
    lines: input.includeIrrigation ? input.dripLinesPerDam : 0,
    motor: input.includeMotor, dosing: input.includeAutoMixture,
    sensors: r.sensorLines.map(s => ({ code: codes.get(s.id) ?? s.category, qty: s.qty })),
  };
}

export type Layout = ReturnType<typeof layout>;

// Only swap the displayed model for a valid field value. NumericInput permits
// out-of-range drafts until blur, including very large strings of digits.
export function drawable(input: ModelInput) {
  return input.lengthM >= 4 && input.lengthM <= 150 &&
    input.widthM >= 3 && input.widthM <= 60 &&
    input.gutterHeightM >= 2 && input.gutterHeightM <= 8 &&
    input.result.effectiveRidgeHeightM <= 12 &&
    input.result.damWidthM <= 2.5 && input.result.damGapCm <= 120;
}

export function roofProfile(m: Layout) {
  const half = m.span / 2;
  const h = m.ridge - m.eave;
  if (m.roof === "InverseV") return [[-half, m.eave], [0, m.ridge], [half, m.eave]];
  const angle = 2 * Math.atan(h / half);
  const radius = half / Math.sin(angle);
  return Array.from({ length: 33 }, (_, i) => {
    const t = (i - 16) / 16;
    // A very tall manual arch must remain within its own span.
    if (h > half) return [half * Math.sin(t * Math.PI / 2), m.eave + h * Math.cos(t * Math.PI / 2)];
    return [radius * Math.sin(t * angle), m.ridge - radius * (1 - Math.cos(t * angle))];
  });
}
