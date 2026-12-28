"use client";

import { Printer } from "lucide-react";

export function PrintReportButton() {
  return (
    <button type="button" onClick={() => window.print()} className="inline-flex items-center gap-2 rounded-xl bg-emerald-800 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-900">
      <Printer size={16} /> Print / Save as PDF
    </button>
  );
}
