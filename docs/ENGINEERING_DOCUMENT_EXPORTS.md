# Engineering document exports

Open Agent Estimation and select **Eng. Package**. The first panel offers three independent project documents.

1. **Measurement Book** contains the configured quantities, dimensions, formulas and measurement references. It excludes pricing and zero-quantity items. It is a preliminary takeoff for site verification.
2. **Abstract of Cost** contains work-group totals, the effective VAT amount, the grand total and cost per square metre.
3. **Engineering Estimate** contains the priced BOQ, measurement references, work-group subtotals and total cost.

Each document can be opened through **Print / Save PDF**, downloaded as a standalone HTML file, or exported as a UTF-8 CSV for Excel. The three-file ZIP contains exactly the three HTML documents. Their fonts are embedded so the downloaded files work offline, including Devanagari text. PDF creation uses the browser's print dialog. The abstract uses portrait A4 and the wider schedules use landscape A4.

The **Internal Rate Analysis** card produces a separate engineer's file. It is excluded from the three-file ZIP. This separation does not implement role-based access control.

The internal analysis records the quantities, resource rates and costs that produced the current BOQ. Irrigation contains the six resources captured by the calculator, including connectors and end caps. Coefficients and unit costs are expressed per unit of the associated BOQ item. Other items retain the existing catalogue or composite rate. Separate foundation labour, equipment, overhead and profit inputs do not exist in the current calculator, so the file identifies those limitations without adding assumed costs. Rounding adjustments reconcile displayed resource amounts to the adopted BOQ amount.

The exports use the current estimate and its configured options. They do not introduce the photographed reference project's quantities or historical prices. They do not change the customer bill, estimation formulas or stored records. The original combined engineering reference and CAD/calculation bundle remain available below the new panel.

`lib/engineering-documents.ts` builds the document contents and formats them for HTML and CSV. `components/EngineeringDocumentExports.tsx` handles embedded fonts, downloads and the browser print action. Regression tests cover document separation, financial reconciliation, optional equipment, language, escaped user text and the three-file customer bundle.
