# AgroStruct Nepal — Greenhouse Order, BOQ, Detailed Estimate & AI Visuals Web App

A full-stack Next.js (App Router) + TypeScript + Tailwind CSS + Prisma (SQLite) web application tailored for Greenhouse / Polyhouse construction companies in **Nepal** (NPR South Asian currency formatting, **13% VAT toggle**, **9-digit PAN No.** validation, and Ropani/Aana/Kattha land conversions).

## Features

- **Module A — Pipe & Material Size Master (`/master-data`):** Full CRUD admin catalog for MS & GI Pipes (with gauge, 6m standard length, kg/m weight, and `pcs`/`meter`/`kg` pricing), UV Polymer Films, Mesh / जाली (Insect & Shade Nets), Covering Accessories, Drip Irrigation components, and Company Letterhead / Logistics / VAT settings.
- **Module B — Greenhouse Order Input Wizard (`/orders/new`, `/orders/[id]/edit`):** Split-screen React Hook Form + Zod validated wizard with live SVG structural blueprint preview and live NPR estimate sidebar. Enforces the hard **`columnSpacing <= 3.0m`** engineering rule, V-Shape vs. Curve roof cards, Field context structural adjustments, MS/GI pipe auto-filtering, Nepal Ropani/Kattha land converter, and Drip Irrigation controls.
- **Module C — Parametric BOQ Calculation Engine (`/lib/calculator.ts`):** Pure, unit-tested TypeScript module computing Structure BOQ (columns + underground footings, Pythagorean V-rafters vs. exact circular-segment Curve arches, purlins, end-wall framing, field-adjusted wind bracing, door frame), Covering & Accessories BOQ, Drip Irrigation BOQ, Labor, Transportation, Insurance, Discounts, 13% VAT, Cost/sq.m, and Nepalese Rupees in words (*Lakh / Crore*).
- **Module D — Official A4 Bill / PDF, Blueprints & AI Visuals (`/orders/[id]`):**
  - Print-ready A4 Quotation / Tax Invoice (`@media print` stylesheet) with manual line-item Qty/Rate override mode and Excel-ready UTF-8 CSV export.
  - Instant CAD-style SVG Front Cross-Section, Side Elevation (`≤ 3m` bays), and Top-Down Floor & Drip Plan with SVG download.
  - AI Visual Generator (`/api/generate-visual`) supporting Google Gemini Imagen (`GEMINI_API_KEY`) and OpenAI Images (`OPENAI_API_KEY`), with an instant parametric 3D isometric SVG fallback render when no API key is set, plus one-click pinning onto the PDF proposal header.

## Quick Start

```bash
npm install
npm run db:setup   # Generates Prisma client, pushes SQLite schema, seeds Nepal market rates & sample orders
npm test           # Runs Vitest unit tests for BOQ math & Nepal formatters
npm run dev        # Starts http://localhost:3000
```

## Optional AI Image Generation Keys

Add either key in `.env` to enable live photorealistic AI renders:

```env
DATABASE_URL="file:./dev.db"
GEMINI_API_KEY="your-gemini-api-key"
# or
OPENAI_API_KEY="your-openai-api-key"
```
