import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { formatNPR } from "@/lib/nepal-format";
import type {
  EstimateSummary,
  StandardBoqItem,
  StructuralGeometry,
  StructureBoqItem,
} from "@/lib/types";
import { PrintReportButton } from "./PrintReportButton";

interface EngineeringReportOrder {
  id: string;
  quoteNumber: string;
  status: string;
  clientName: string;
  clientPanNo: string | null;
  clientPhone: string;
  clientAddress: string;
  clientDistrict: string;
  orderDate: string;
  validityDays: number;
  fieldType: string;
  lengthM: number;
  widthM: number;
  areaSqm: number;
  gutterHeightM: number;
  ridgeHeightM: number;
  roofShape: string;
  columnSpacingM: number;
  pipeMaterialType: string;
  polymerName: string;
  meshName: string;
  sidewallVentHeightM: number;
  apronHeightM: number;
  includeDrip: boolean;
  includeFertigation: boolean;
  includeWaterTank: boolean;
  bedSpacingM: number;
  dripLinesPerBed: number;
  vatEnabled: boolean;
  vatRatePercent: number;
  notes: string | null;
}

interface EngineeringEstimateReportProps {
  order: EngineeringReportOrder;
  company: { name: string; address: string; phone: string; email: string; panVat: string };
  geometry: StructuralGeometry;
  structureBoq: StructureBoqItem[];
  coveringBoq: StandardBoqItem[];
  dripBoq: StandardBoqItem[];
  summary: EstimateSummary;
}

function TableHead({ labels }: { labels: string[] }) {
  return <thead><tr className="bg-slate-100 text-left text-[9px] uppercase tracking-wide text-slate-600">{labels.map((label) => <th key={label} className="border border-slate-300 px-2 py-2">{label}</th>)}</tr></thead>;
}

function MoneyRow({ label, value, strong = false }: { label: string; value: number; strong?: boolean }) {
  return <tr className={strong ? "font-bold text-slate-950" : ""}><td className="border border-slate-300 px-3 py-2" colSpan={2}>{label}</td><td className="border border-slate-300 px-3 py-2 text-right tabular-nums">{formatNPR(value)}</td></tr>;
}

export function EngineeringEstimateReport({
  order,
  company,
  geometry,
  structureBoq,
  coveringBoq,
  dripBoq,
  summary,
}: EngineeringEstimateReportProps) {
  const issuedDate = new Date(order.orderDate).toLocaleDateString("en-NP", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  return (
    <div className="engineering-report text-slate-900">
      <div className="no-print mb-4 flex items-center justify-between gap-3">
        <Link href={`/orders/${order.id}`} className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700">
          <ArrowLeft size={16} /> Back to estimate
        </Link>
        <PrintReportButton />
      </div>

      <article className="bg-white text-[11px] leading-5">
        <header className="border-b-2 border-emerald-800 pb-4">
          <div className="flex items-start justify-between gap-5">
            <div>
              <p className="text-lg font-extrabold tracking-tight text-emerald-900">{company.name || "Aagami Agriculture Suppliers"}</p>
              <p className="text-[10px] text-slate-600">{company.address}</p>
              <p className="text-[10px] text-slate-600">{company.phone} · {company.email}</p>
              {company.panVat && <p className="text-[10px] text-slate-600">PAN/VAT: {company.panVat}</p>}
            </div>
            <div className="text-right">
              <p className="font-bold uppercase tracking-[.14em] text-emerald-900">Engineering Estimate Sheet</p>
              <p className="font-semibold">हरितगृह इन्जिनियरिङ लागत अनुमान</p>
              <p className="mt-1 font-mono text-[10px]">{order.quoteNumber}</p>
              <p className="text-[10px] text-slate-600">Prepared / तयार मिति: {issuedDate}</p>
            </div>
          </div>
        </header>

        <section className="mt-4 rounded border border-amber-400 bg-amber-50 px-3 py-2 text-[10px] leading-4">
          <p className="font-bold text-amber-950">DRAFT ESTIMATE · ENGINEER REVIEW REQUIRED / प्रारम्भिक अनुमान · इन्जिनियर समीक्षा आवश्यक</p>
          <p className="mt-1 text-amber-950">This sheet summarizes the saved greenhouse estimate. It is not a certified structural design or an approval record. Site conditions, loads, foundation design and unverified rates require review before issue.</p>
          <p className="text-amber-950">यो पानाले सुरक्षित गरिएको हरितगृह अनुमान देखाउँछ। यो प्रमाणित संरचनात्मक डिजाइन वा स्वीकृति अभिलेख होइन। जारी गर्नुअघि साइट अवस्था, भार, जगको डिजाइन र अप्रमाणित दर समीक्षा गर्नुपर्छ।</p>
        </section>

        <section className="mt-4">
          <h2 className="mb-2 border-b border-slate-300 pb-1 text-xs font-bold uppercase tracking-wide">01 · Project and customer / परियोजना तथा ग्राहक</h2>
          <div className="grid grid-cols-2 gap-x-5">
            <p><b>Project / project ID:</b> {order.quoteNumber}</p>
            <p><b>Customer / ग्राहक:</b> {order.clientName}</p>
            <p><b>Contact / सम्पर्क:</b> {order.clientPhone}</p>
            <p><b>PAN:</b> {order.clientPanNo || "Not provided / उपलब्ध छैन"}</p>
            <p className="col-span-2"><b>Location / स्थान:</b> {order.clientAddress}, {order.clientDistrict}, Nepal</p>
            <p><b>Legacy order status / हालको अवस्था:</b> {order.status}</p>
            <p><b>Quotation validity / मान्य अवधि:</b> {order.validityDays} days</p>
          </div>
        </section>

        <section className="mt-4">
          <h2 className="mb-2 border-b border-slate-300 pb-1 text-xs font-bold uppercase tracking-wide">02 · Design basis / डिजाइन आधार</h2>
          <table className="w-full border-collapse">
            <tbody>
              <tr><td className="w-1/4 border border-slate-300 px-2 py-1"><b>Field / site type</b></td><td className="border border-slate-300 px-2 py-1">{order.fieldType}</td><td className="w-1/4 border border-slate-300 px-2 py-1"><b>Roof / छाना</b></td><td className="border border-slate-300 px-2 py-1">{order.roofShape === "V" ? "Gable / V-shape" : "Curved / वक्र"}</td></tr>
              <tr><td className="border border-slate-300 px-2 py-1"><b>Dimensions / नाप</b></td><td className="border border-slate-300 px-2 py-1">{order.lengthM} m × {order.widthM} m</td><td className="border border-slate-300 px-2 py-1"><b>Area / क्षेत्रफल</b></td><td className="border border-slate-300 px-2 py-1">{order.areaSqm} m²</td></tr>
              <tr><td className="border border-slate-300 px-2 py-1"><b>Gutter / eaves height</b></td><td className="border border-slate-300 px-2 py-1">{order.gutterHeightM} m</td><td className="border border-slate-300 px-2 py-1"><b>Ridge / center height</b></td><td className="border border-slate-300 px-2 py-1">{order.ridgeHeightM} m</td></tr>
              <tr><td className="border border-slate-300 px-2 py-1"><b>Requested bay spacing</b></td><td className="border border-slate-300 px-2 py-1">{order.columnSpacingM} m</td><td className="border border-slate-300 px-2 py-1"><b>Effective spacing</b></td><td className="border border-slate-300 px-2 py-1">{geometry.effectiveBaySpacingM} m</td></tr>
              <tr><td className="border border-slate-300 px-2 py-1"><b>Spans × bays</b></td><td className="border border-slate-300 px-2 py-1">{geometry.numSpansWidth} × {geometry.numBaysLength}</td><td className="border border-slate-300 px-2 py-1"><b>Calculated columns</b></td><td className="border border-slate-300 px-2 py-1">{geometry.totalColumns}</td></tr>
              <tr><td className="border border-slate-300 px-2 py-1"><b>Structure material</b></td><td className="border border-slate-300 px-2 py-1">{order.pipeMaterialType}</td><td className="border border-slate-300 px-2 py-1"><b>Foundation depth used</b></td><td className="border border-slate-300 px-2 py-1">{geometry.foundationDepthM} m · profile assumption</td></tr>
              <tr><td className="border border-slate-300 px-2 py-1"><b>Covering / film</b></td><td className="border border-slate-300 px-2 py-1">{order.polymerName}</td><td className="border border-slate-300 px-2 py-1"><b>Net / mesh</b></td><td className="border border-slate-300 px-2 py-1">{order.meshName}</td></tr>
              <tr><td className="border border-slate-300 px-2 py-1"><b>Irrigation options</b></td><td className="border border-slate-300 px-2 py-1" colSpan={3}>Drip: {order.includeDrip ? "Included" : "Not included"} · Fertigation: {order.includeFertigation ? "Included" : "Not included"} · Water tank/pump: {order.includeWaterTank ? "Included" : "Not included"}</td></tr>
              <tr><td className="border border-slate-300 px-2 py-1"><b>Ventilation inputs</b></td><td className="border border-slate-300 px-2 py-1" colSpan={3}>Side vent: {order.sidewallVentHeightM} m · Apron: {order.apronHeightM} m</td></tr>
            </tbody>
          </table>
        </section>

        <section className="mt-4">
          <h2 className="mb-2 border-b border-slate-300 pb-1 text-xs font-bold uppercase tracking-wide">03 · Quantity and cost summary / परिमाण तथा लागत सारांश</h2>
          <table className="w-full border-collapse">
            <TableHead labels={["Cost head / लागत शीर्षक", "Basis", "Amount (NPR)"]} />
            <tbody>
              <MoneyRow label="Structural works / संरचनात्मक सामग्री" value={summary.structureSubtotalNPR} />
              <MoneyRow label="Covering and accessories / कभर सामग्री" value={summary.coveringSubtotalNPR} />
              <MoneyRow label="Irrigation, fertigation and tank items / सिँचाइ, फर्टिगेसन र ट्याङ्की" value={summary.dripSubtotalNPR} />
              <MoneyRow label="Material subtotal / सामग्री उप-जम्मा" value={summary.materialSubtotalNPR} />
              <MoneyRow label={summary.laborDescription || "Labour / श्रम"} value={summary.laborCostNPR} />
              <MoneyRow label={summary.transportDescription || "Transportation / ढुवानी"} value={summary.transportCostNPR} />
              <MoneyRow label={summary.insuranceDescription || "Insurance / बीमा"} value={summary.insuranceCostNPR} />
              <MoneyRow label="Subtotal / उप-जम्मा" value={summary.subTotalNPR} />
              <MoneyRow label={summary.discountDescription || "Discount / छुट"} value={-summary.discountAmountNPR} />
              <MoneyRow label="Taxable amount / कर लाग्ने रकम" value={summary.taxableAmountNPR} />
              <MoneyRow label={`VAT / मूल्य अभिवृद्धि कर (${summary.vatEnabled ? summary.vatRatePercent : 0}%)`} value={summary.vatAmountNPR} />
              <MoneyRow label="TOTAL ESTIMATE / कुल अनुमानित लागत" value={summary.grandTotalNPR} strong />
            </tbody>
          </table>
          <div className="mt-2 flex justify-between gap-4 text-[10px]"><p><b>Cost per area / प्रति m²:</b> {formatNPR(summary.costPerSqmNPR)}</p><p><b>In words / अक्षरमा:</b> {summary.amountInWords}</p></div>
        </section>

        <section className="mt-4">
          <h2 className="mb-2 border-b border-slate-300 pb-1 text-xs font-bold uppercase tracking-wide">04 · Detailed BOQ / विस्तृत परिमाण सूची</h2>
          <BoqTable title="A. Structural works / संरचनात्मक काम" rows={structureBoq.map((row) => ({ item: row.item, spec: `${row.pipeSpec} · cut length ${row.netLengthM} m · ${row.pieces6m} standard pieces · approx. ${row.estimatedWeightKg} kg`, qty: row.unit === "pcs" ? row.pieces6m : row.unit === "kg" ? row.estimatedWeightKg : row.qtyMeters, unit: row.unit, rate: row.rateNPR, amount: row.amountNPR, formula: row.formulaNote, override: row.isOverridden, overrideNote: row.overrideNote }))} />
          <BoqTable title="B. Covering and accessories / कभर तथा सामग्री" rows={coveringBoq.map((row) => ({ item: row.item, spec: row.specification, qty: row.qty, unit: row.unit, rate: row.rateNPR, amount: row.amountNPR, formula: row.formulaNote, override: row.isOverridden, overrideNote: row.overrideNote }))} />
          {dripBoq.length > 0 ? <BoqTable title="C. Irrigation / सिँचाइ" rows={dripBoq.map((row) => ({ item: row.item, spec: row.specification, qty: row.qty, unit: row.unit, rate: row.rateNPR, amount: row.amountNPR, formula: row.formulaNote, override: row.isOverridden, overrideNote: row.overrideNote }))} /> : <p className="mt-2 text-[10px] text-slate-600">C. Irrigation / सिँचाइ: Not included in this estimate.</p>}
          <p className="mt-2 text-[9px] leading-4 text-slate-600">Rate source / दरको स्रोत: the legacy catalog does not record government schedule, supplier, district/year or verification status. Confirm each rate before external submission. VAT applicability and rate must also be confirmed for the intended report.</p>
        </section>

        <section className="mt-4 rounded border border-slate-300 p-3">
          <h2 className="text-xs font-bold uppercase tracking-wide">05 · Engineering review notes / इन्जिनियर समीक्षा टिप्पणी</h2>
          <p className="mt-1">This estimate uses the current software geometry and quantity rules. It does not include a complete wind/snow load analysis, soil bearing verification, structural member-capacity check, reinforcement design or site-specific foundation validation.</p>
          <p>यो अनुमान हालको सफ्टवेयरको geometry र quantity नियममा आधारित छ। यसमा पूर्ण wind/snow load analysis, माटोको क्षमता जाँच, structural member जाँच, reinforcement design वा साइटअनुसार जगको validation समावेश छैन।</p>
          {order.notes && <p className="mt-2"><b>Project notes / परियोजना टिप्पणी:</b> {order.notes}</p>}
        </section>

        <section className="mt-5 grid grid-cols-3 gap-4 break-inside-avoid">
          {["Prepared by / तयार गर्ने", "Reviewed by / जाँच गर्ने", "Approved by / स्वीकृत गर्ने"].map((label) => <div key={label} className="min-h-20 border-t border-slate-500 pt-2"><p className="font-semibold">{label}</p><p className="mt-1 text-[9px] text-slate-600">Name, date and signature / नाम, मिति र हस्ताक्षर</p></div>)}
        </section>

        <footer className="mt-4 border-t border-slate-300 pt-2 text-[9px] text-slate-600">
          <p>Legacy order status (“{order.status}”) is not an Engineer approval record. This report remains a draft until the review workflow is implemented and a qualified Engineer signs off.</p>
          <p className="mt-1">Document / कागजात: {order.quoteNumber} · Printed from AAGAMI AGRICULTURE OS · Page numbers are supplied by print settings.</p>
        </footer>
      </article>
    </div>
  );
}

function BoqTable({ title, rows }: { title: string; rows: Array<{ item: string; spec: string; qty: number; unit: string; rate: number; amount: number; formula: string; override: boolean; overrideNote?: string }> }) {
  return (
    <div className="mt-3 break-inside-avoid">
      <h3 className="mb-1 font-bold">{title}</h3>
      <table className="w-full border-collapse text-[9px] leading-4">
        <TableHead labels={["Item / सामग्री", "Specification / विवरण", "Qty", "Unit", "Rate NPR / unit", "Amount NPR", "Rate source", "Formula / note"]} />
        <tbody>
          {rows.map((row, index) => <tr key={index} className="align-top">
            <td className="border border-slate-300 px-1.5 py-1">{index + 1}. {row.item}{row.override && <span className="block font-bold text-amber-800">Override / परिवर्तन{row.overrideNote ? `: ${row.overrideNote}` : " (reason not recorded)"}</span>}</td>
            <td className="border border-slate-300 px-1.5 py-1">{row.spec}</td>
            <td className="border border-slate-300 px-1.5 py-1 text-right tabular-nums">{Number(row.qty).toFixed(2)}</td>
            <td className="border border-slate-300 px-1.5 py-1">{row.unit}</td>
            <td className="border border-slate-300 px-1.5 py-1 text-right tabular-nums">{formatNPR(row.rate)}</td>
            <td className="border border-slate-300 px-1.5 py-1 text-right tabular-nums">{formatNPR(row.amount)}</td>
            <td className="border border-slate-300 px-1.5 py-1">Legacy catalog · unverified</td>
            <td className="border border-slate-300 px-1.5 py-1">{row.formula}</td>
          </tr>)}
          {rows.length === 0 && <tr><td colSpan={8} className="border border-slate-300 px-2 py-2 text-center text-slate-500">No items / कुनै सामग्री छैन</td></tr>}
        </tbody>
      </table>
    </div>
  );
}
