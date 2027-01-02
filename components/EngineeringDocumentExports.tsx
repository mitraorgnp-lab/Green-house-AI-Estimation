"use client";

import { useState } from "react";
import { Download, FileSpreadsheet, FolderArchive, LockKeyhole, Printer } from "lucide-react";
import {
  buildCustomerDocumentEntries,
  buildEngineeringDocument,
  CUSTOMER_DOCUMENT_KINDS,
  engineeringDocumentCsv,
  engineeringDocumentHtml,
  engineeringDocumentTitle,
  type EngineeringDocumentContext,
  type EngineeringDocumentKind,
} from "@/lib/engineering-documents";
import { buildZipArchive } from "@/lib/zip-export";

let embeddedFonts: Promise<string> | undefined;
async function documentFonts(): Promise<string> {
  if (!embeddedFonts) {
    embeddedFonts = Promise.all([
      ["Export Inter", "/fonts/estimation/inter-latin-wght-normal.woff2"],
      ["Export Noto", "/fonts/estimation/noto-sans-devanagari-devanagari-wght-normal.woff2"],
    ].map(async ([family, path]) => {
      const response = await fetch(path);
      if (!response.ok) throw new Error("Could not load document fonts.");
      const blob = await response.blob();
      const data = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => reject(new Error("Could not prepare document fonts."));
        reader.readAsDataURL(blob);
      });
      return `@font-face{font-family:"${family}";font-style:normal;font-weight:100 900;src:url("${data}") format("woff2");}`;
    })).then(css => css.join("\n")).catch(error => { embeddedFonts = undefined; throw error; });
  }
  return embeddedFonts;
}

function download(content: BlobPart, type: string, filename: string) {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

export function EngineeringDocumentExports({ context }: { context: EngineeringDocumentContext }) {
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const ne = context.lang === "ne";
  const tr = (en: string, np: string) => ne ? np : en;
  const descriptions: Record<EngineeringDocumentKind, string> = {
    "measurement-book": tr("Dimensions, quantities, formulas and measurement references.", "नाप, परिमाण, सूत्र र नाप सन्दर्भ।"),
    "abstract-of-cost": tr("Work group totals, VAT, grand total and cost per m².", "कार्य समूहको जम्मा, भ्याट, कुल रकम र प्रति व.मि. लागत।"),
    "engineering-estimate": tr("Item descriptions, measured quantities, unit rates and amounts.", "कामको विवरण, परिमाण, एकाइ दर र रकम।"),
    "internal-rate-analysis": tr("Resource quantities, rate basis and cost per BOQ unit. Download separately for engineers.", "स्रोत परिमाण, दरको आधार र प्रति BOQ इकाइ लागत। इन्जिनियरका लागि छुट्टै डाउनलोड।"),
  };

  async function exportDocument(kind: EngineeringDocumentKind, format: "html" | "csv" | "print") {
    // Open synchronously with the click so browsers can allow the print window.
    const printWindow = format === "print" ? window.open("", "_blank") : null;
    setBusy(kind);
    setError(null);
    try {
      if (format === "print" && !printWindow) throw new Error("popup");
      const doc = buildEngineeringDocument(kind, context);
      if (format === "csv") {
        download(engineeringDocumentCsv(doc, context), "text/csv;charset=utf-8", `${doc.filename}.csv`);
      } else {
        const html = engineeringDocumentHtml(doc, context, await documentFonts());
        if (printWindow) {
          if (printWindow.closed) return;
          printWindow.document.open();
          printWindow.document.write(html);
          printWindow.document.close();
          await printWindow.document.fonts.ready;
          if (!printWindow.closed) {
            printWindow.opener = null;
            printWindow.focus();
            printWindow.print();
          }
        } else {
          download(html, "text/html;charset=utf-8", `${doc.filename}.html`);
        }
      }
    } catch (err) {
      printWindow?.close();
      setError(err instanceof Error && err.message === "popup"
        ? tr("Allow pop-ups to print this document, or download its HTML file and open it to print.", "प्रिन्टका लागि पपअप अनुमति दिनुहोस् वा HTML फाइल डाउनलोड गरी खोलेर प्रिन्ट गर्नुहोस्।")
        : tr("The document could not be prepared. Please try again. Your estimate is unchanged.", "कागजात तयार भएन। फेरि प्रयास गर्नुहोस्। अनुमान उही छ।"));
    } finally {
      setBusy(null);
    }
  }

  async function exportCustomerBundle() {
    setBusy("bundle");
    setError(null);
    try {
      const entries = buildCustomerDocumentEntries(context, await documentFonts());
      const bytes = buildZipArchive(entries);
      const name = context.pkg.docNumber.replace(/[^a-zA-Z0-9_-]/g, "_");
      download(bytes.slice().buffer, "application/zip", `${name}-three-documents-${context.lang}.zip`);
    } catch {
      setError(tr("The download could not be prepared. Please try again.", "डाउनलोड तयार भएन। फेरि प्रयास गर्नुहोस्।"));
    } finally { setBusy(null); }
  }

  function card(kind: EngineeringDocumentKind, index?: number) {
    const internal = kind === "internal-rate-analysis";
    return <article key={kind} className={`ed-export-card${internal ? " ed-export-internal" : ""}`} data-document-kind={kind}>
      <div className="ed-export-heading">
        <span className="ed-export-number">{internal ? <LockKeyhole size={17} aria-hidden="true" /> : String(index! + 1).padStart(2, "0")}</span>
        <h3>{engineeringDocumentTitle(kind, context.lang)}</h3>
      </div>
      <p>{descriptions[kind]}</p>
      <div className="ed-export-actions">
        <button type="button" disabled={busy !== null} onClick={() => exportDocument(kind, "print")} className="ae-button"><Printer size={14} aria-hidden="true" />{tr("Print / Save PDF", "प्रिन्ट / PDF")}</button>
        <button type="button" disabled={busy !== null} onClick={() => exportDocument(kind, "html")} className="ae-button"><Download size={14} aria-hidden="true" />{tr("HTML file", "HTML फाइल")}</button>
        <button type="button" disabled={busy !== null} onClick={() => exportDocument(kind, "csv")} className="ae-button"><FileSpreadsheet size={14} aria-hidden="true" />{tr("CSV", "CSV")}</button>
      </div>
    </article>;
  }

  return <section className="ed-exports no-print" aria-labelledby="ed-exports-title" aria-busy={busy !== null}>
    <div className="ed-exports-header">
      <div><h2 id="ed-exports-title">{tr("Three separate project documents", "परियोजनाका तीन छुट्टाछुट्टै कागजात")}</h2><p>{tr("Open each document for print or Save as PDF. HTML downloads include fonts for offline use. CSV files open in Excel.", "हरेक कागजात छुट्टै प्रिन्ट वा PDF सेभ गर्नुहोस्। HTML मा अफलाइन प्रयोगका लागि फन्ट समावेश छन्। CSV फाइल Excel मा खुल्छ।")}</p></div>
      <button type="button" disabled={busy !== null} onClick={exportCustomerBundle} className="ae-button ae-primary"><FolderArchive size={15} aria-hidden="true" />{tr("Download 3 files (.ZIP)", "३ फाइल डाउनलोड (.ZIP)")}</button>
    </div>
    <div className="ed-export-grid">{CUSTOMER_DOCUMENT_KINDS.map((kind, i) => card(kind, i))}</div>
    {card("internal-rate-analysis")}
    <p className="ed-export-status" role={error ? "alert" : "status"}>{error ?? (busy ? tr("Preparing document…", "कागजात तयार हुँदैछ…") : tr("Internal rate analysis is downloaded separately and is excluded from the three-file ZIP.", "आन्तरिक दर विश्लेषण छुट्टै डाउनलोड हुन्छ। तीन फाइलको ZIP मा समावेश हुँदैन।"))}</p>
  </section>;
}
