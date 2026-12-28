import type { RoofShape } from "./types";

export type VisualViewType = "exterior-cutaway" | "interior-drip" | "aerial-site";

export interface VisualSpecInput {
  quoteNumber: string;
  clientName: string;
  clientDistrict: string;
  fieldType: string;
  lengthM: number;
  widthM: number;
  areaSqm: number;
  gutterHeightM: number;
  ridgeHeightM: number;
  roofShape: RoofShape;
  columnSpacingM: number;
  numBaysLength: number;
  numSpansWidth: number;
  pipeMaterialType: string;
  polymerName: string;
  meshName: string;
  includeDrip: boolean;
  numDripBeds: number;
  dripLinesPerBed: number;
  viewType: VisualViewType;
}

export function buildGreenhouseVisualPrompt(spec: VisualSpecInput): string {
  const roofLabel =
    spec.roofShape === "V"
      ? "V-shaped gable truss roof"
      : "curved gothic/tunnel arch hoop roof";
  const spanLabel =
    spec.numSpansWidth > 1
      ? `${spec.numSpansWidth}-span gutter-connected`
      : "single-span";
  const pipeLabel =
    spec.pipeMaterialType === "GI Pipe"
      ? "hot-dip galvanized silver GI steel pipes"
      : "painted dark charcoal MS structural steel pipes";

  const landscapeMap: Record<string, string> = {
    "Terraced / Hilly Land":
      "scenic terraced green mid-hill farmland in Nepal with distant Himalayan foothills",
    "Open Plain Field":
      "fertile flat Terai agricultural plain in Nepal with lush open fields",
    "Commercial Vegetable Farm":
      "modern commercial agricultural farm estate in Nepal with access pathways",
    "Nursery / Seedling":
      "tidy horticultural nursery compound in Nepal with seedling benches and shade trees",
    Floriculture:
      "vibrant mountain-valley floriculture farm in Nepal with manicured surroundings",
  };
  const landscape =
    landscapeMap[spec.fieldType] ??
    "scenic agricultural landscape in Nepal with natural daylight";

  const dripPhrase = spec.includeDrip
    ? `showing ${spec.numDripBeds} neatly mulched raised crop beds inside with ${spec.dripLinesPerBed} inline black 16mm drip irrigation lines per bed, thriving trellised tomato and capsicum plants, and a visible white PVC filter/venturi fertigation manifold near the entrance`
    : "showing neat raised soil crop beds and clean central concrete walkway inside";

  const anglePhrase =
    spec.viewType === "interior-drip"
      ? "Wide-angle architectural interior perspective looking down the central aisle"
      : spec.viewType === "aerial-site"
        ? "Elevated 45-degree architectural drone aerial view showing full footprint and surroundings"
        : "Photorealistic architectural 3/4 exterior perspective with a partial cutaway front gable revealing the internal structure";

  return `${anglePhrase} of a ${spec.lengthM}m × ${spec.widthM}m (${spec.areaSqm} sq.m) ${spanLabel} ${roofLabel} commercial polyhouse greenhouse in ${spec.clientDistrict}, Nepal. Built with ${pipeLabel} columns spaced precisely at ${spec.columnSpacingM}m intervals (${spec.numBaysLength} bays), gutter height ${spec.gutterHeightM}m and ridge height ${spec.ridgeHeightM}m, concrete foundation footings, covered with translucent ${spec.polymerName} roof film secured by C-profile locking channels and ${spec.meshName} ventilated sidewalls above a protective perimeter apron skirt, ${dripPhrase}. Situated in ${landscape}, crisp morning golden sunlight, ultra-detailed architectural visualization, clean photorealistic render, no text watermark.`;
}

function escapeXml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

/**
 * Generates an architectural 3D isometric parametric illustration as an SVG data URI.
 * Used as a rich instant fallback when GEMINI_API_KEY / OPENAI_API_KEY are not configured.
 */
export function generateParametricArchitecturalRenderSvg(
  spec: VisualSpecInput
): string {
  const isGI = spec.pipeMaterialType === "GI Pipe";
  const steelStroke = isGI ? "#94a3b8" : "#334155";
  const steelHighlight = isGI ? "#e2e8f0" : "#64748b";
  const isHilly = spec.fieldType === "Terraced / Hilly Land" || spec.fieldType === "Floriculture";
  const isShadeNet = spec.meshName.toLowerCase().includes("shade");
  const meshFill = isShadeNet
    ? spec.meshName.toLowerCase().includes("black")
      ? "rgba(30, 41, 59, 0.42)"
      : "rgba(21, 128, 61, 0.34)"
    : "rgba(241, 245, 249, 0.42)";

  // Isometric projection helper (origin near center-bottom)
  const visibleBays = Math.min(spec.numBaysLength, 10);
  const spans = Math.min(spec.numSpansWidth, 3);

  // Scale structure neatly into 1200x700 viewport
  const isoX = (x: number, y: number) => 430 + x * 46 - y * 28;
  const isoY = (x: number, y: number, z: number) => 465 + x * 17 + y * 20 - z * 42;

  const lengthUnits = Math.min(10.5, Math.max(5.5, visibleBays * 0.95));
  const widthUnits = Math.min(7.5, Math.max(3.8, spans * 3.4));
  const gutterZ = Math.min(3.2, Math.max(1.8, spec.gutterHeightM * 0.72));
  const ridgeZ = gutterZ + Math.min(2.1, Math.max(0.9, (spec.ridgeHeightM - spec.gutterHeightM) * 0.85));
  const apronZ = gutterZ * 0.28;

  const bayStep = lengthUnits / visibleBays;
  const spanStep = widthUnits / spans;

  // Build roof arch / gable curve points for a single frame at xPos across one span yStart..yEnd
  const roofCurvePoints = (xPos: number, yStart: number, yEnd: number): Array<[number, number]> => {
    const pts: Array<[number, number]> = [];
    const yMid = (yStart + yEnd) / 2;
    if (spec.roofShape === "V") {
      pts.push([isoX(xPos, yStart), isoY(xPos, yStart, gutterZ)]);
      pts.push([isoX(xPos, yMid), isoY(xPos, yMid, ridgeZ)]);
      pts.push([isoX(xPos, yEnd), isoY(xPos, yEnd, gutterZ)]);
    } else {
      const steps = 12;
      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        const y = yStart + (yEnd - yStart) * t;
        const z = gutterZ + (ridgeZ - gutterZ) * Math.sin(Math.PI * t);
        pts.push([isoX(xPos, y), isoY(xPos, y, z)]);
      }
    }
    return pts;
  };

  // Ground pad polygon
  const padPts = [
    [isoX(-0.4, -0.4), isoY(-0.4, -0.4, 0)],
    [isoX(lengthUnits + 0.4, -0.4), isoY(lengthUnits + 0.4, -0.4, 0)],
    [isoX(lengthUnits + 0.4, widthUnits + 0.4), isoY(lengthUnits + 0.4, widthUnits + 0.4, 0)],
    [isoX(-0.4, widthUnits + 0.4), isoY(-0.4, widthUnits + 0.4, 0)],
  ]
    .map((p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`)
    .join(" ");

  // Interior crop beds + drip lines
  const bedsSvg: string[] = [];
  const bedCount = spec.includeDrip ? Math.min(Math.max(spec.numDripBeds, 3), 8) : 4;
  const bedGap = widthUnits / (bedCount + 0.6);
  for (let b = 0; b < bedCount; b++) {
    const y0 = 0.35 + b * bedGap;
    const y1 = y0 + bedGap * 0.64;
    const bedPoly = [
      [isoX(0.4, y0), isoY(0.4, y0, 0.08)],
      [isoX(lengthUnits - 0.35, y0), isoY(lengthUnits - 0.35, y0, 0.08)],
      [isoX(lengthUnits - 0.35, y1), isoY(lengthUnits - 0.35, y1, 0.08)],
      [isoX(0.4, y1), isoY(0.4, y1, 0.08)],
    ]
      .map((p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`)
      .join(" ");
    bedsSvg.push(`<polygon points="${bedPoly}" fill="#4d3b2c" stroke="#2d2219" stroke-width="0.9" opacity="0.88" />`);

    // Green crop foliage clusters along bed
    for (let cx = 0.8; cx < lengthUnits - 0.5; cx += 0.85) {
      const ym = (y0 + y1) / 2;
      const px = isoX(cx, ym);
      const py = isoY(cx, ym, 0.28);
      bedsSvg.push(
        `<ellipse cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" rx="10" ry="6.5" fill="#15803d" opacity="0.82" />` +
          `<ellipse cx="${(px - 2).toFixed(1)}" cy="${(py - 2).toFixed(1)}" rx="6" ry="4" fill="#22c55e" opacity="0.82" />`
      );
    }

    // Blue/black drip laterals if enabled
    if (spec.includeDrip) {
      const lines = Math.min(2, spec.dripLinesPerBed);
      for (let l = 0; l < lines; l++) {
        const ly = y0 + ((l + 1) / (lines + 1)) * (y1 - y0);
        bedsSvg.push(
          `<line x1="${isoX(0.4, ly).toFixed(1)}" y1="${isoY(0.4, ly, 0.1).toFixed(1)}" x2="${isoX(lengthUnits - 0.35, ly).toFixed(1)}" y2="${isoY(lengthUnits - 0.35, ly, 0.1).toFixed(1)}" stroke="#0284c7" stroke-width="1.6" stroke-dasharray="4 2" />`
        );
      }
    }
  }

  // Submain manifold pipe in front when drip enabled
  if (spec.includeDrip) {
    bedsSvg.push(
      `<line x1="${isoX(0.32, 0.15).toFixed(1)}" y1="${isoY(0.32, 0.15, 0.12).toFixed(1)}" x2="${isoX(0.32, widthUnits - 0.15).toFixed(1)}" y2="${isoY(0.32, widthUnits - 0.15, 0.12).toFixed(1)}" stroke="#0369a1" stroke-width="3" />`
    );
  }

  // Back wall, frames, purlins, translucent roof panels, and front sidewall mesh
  const framesSvg: string[] = [];
  const roofPanelsSvg: string[] = [];

  // Translucent roof film surfaces per span
  for (let s = 0; s < spans; s++) {
    const yStart = s * spanStep;
    const yEnd = (s + 1) * spanStep;
    // Cutaway first bay on exterior-cutaway view so structure & drip beds show clearly!
    const roofStartX = spec.viewType === "exterior-cutaway" ? bayStep * 1.15 : 0;
    const frontPts = roofCurvePoints(roofStartX, yStart, yEnd);
    const backPts = roofCurvePoints(lengthUnits, yStart, yEnd).reverse();
    const polyStr = [...frontPts, ...backPts]
      .map((p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`)
      .join(" ");
    roofPanelsSvg.push(
      `<polygon points="${polyStr}" fill="url(#polyFilmGrad)" stroke="#bae6fd" stroke-width="1.2" opacity="0.72" />`
    );
  }

  // Steel frames (columns + roof arches/rafters + tie beams) at every bay <= 3m
  for (let i = visibleBays; i >= 0; i--) {
    const xPos = i * bayStep;
    const strokeW = i === 0 || i === visibleBays ? 2.8 : 2.0;

    // Columns along width
    for (let s = 0; s <= spans; s++) {
      const yPos = s * spanStep;
      const bx = isoX(xPos, yPos);
      const by = isoY(xPos, yPos, 0);
      const tx = isoX(xPos, yPos);
      const ty = isoY(xPos, yPos, gutterZ);

      // Concrete footing block
      framesSvg.push(
        `<circle cx="${bx.toFixed(1)}" cy="${by.toFixed(1)}" r="4.2" fill="#64748b" stroke="#334155" stroke-width="1" />`
      );
      framesSvg.push(
        `<line x1="${bx.toFixed(1)}" y1="${by.toFixed(1)}" x2="${tx.toFixed(1)}" y2="${ty.toFixed(1)}" stroke="${steelStroke}" stroke-width="${strokeW}" stroke-linecap="round" />`
      );
      framesSvg.push(
        `<line x1="${(bx - 0.7).toFixed(1)}" y1="${by.toFixed(1)}" x2="${(tx - 0.7).toFixed(1)}" y2="${ty.toFixed(1)}" stroke="${steelHighlight}" stroke-width="0.7" opacity="0.65" />`
      );
    }

    // Roof arch / V-truss per span
    for (let s = 0; s < spans; s++) {
      const yStart = s * spanStep;
      const yEnd = (s + 1) * spanStep;
      const yMid = (yStart + yEnd) / 2;
      const pts = roofCurvePoints(xPos, yStart, yEnd);
      const pathD = pts
        .map((p, idx) => `${idx === 0 ? "M" : "L"} ${p[0].toFixed(1)} ${p[1].toFixed(1)}`)
        .join(" ");
      framesSvg.push(
        `<path d="${pathD}" fill="none" stroke="${steelStroke}" stroke-width="${strokeW}" stroke-linejoin="round" />`
      );
      // Horizontal truss tie beam & center king post
      framesSvg.push(
        `<line x1="${isoX(xPos, yStart).toFixed(1)}" y1="${isoY(xPos, yStart, gutterZ).toFixed(1)}" x2="${isoX(xPos, yEnd).toFixed(1)}" y2="${isoY(xPos, yEnd, gutterZ).toFixed(1)}" stroke="${steelStroke}" stroke-width="1.3" opacity="0.8" />`
      );
      framesSvg.push(
        `<line x1="${isoX(xPos, yMid).toFixed(1)}" y1="${isoY(xPos, yMid, gutterZ).toFixed(1)}" x2="${isoX(xPos, yMid).toFixed(1)}" y2="${isoY(xPos, yMid, ridgeZ).toFixed(1)}" stroke="${steelStroke}" stroke-width="1.2" opacity="0.8" />`
      );
    }
  }

  // Longitudinal Purlins (Ridge & Gutter rails)
  for (let s = 0; s <= spans; s++) {
    const yPos = s * spanStep;
    framesSvg.push(
      `<line x1="${isoX(0, yPos).toFixed(1)}" y1="${isoY(0, yPos, gutterZ).toFixed(1)}" x2="${isoX(lengthUnits, yPos).toFixed(1)}" y2="${isoY(lengthUnits, yPos, gutterZ).toFixed(1)}" stroke="${steelStroke}" stroke-width="2.2" />`
    );
  }
  for (let s = 0; s < spans; s++) {
    const yMid = (s + 0.5) * spanStep;
    framesSvg.push(
      `<line x1="${isoX(0, yMid).toFixed(1)}" y1="${isoY(0, yMid, ridgeZ).toFixed(1)}" x2="${isoX(lengthUnits, yMid).toFixed(1)}" y2="${isoY(lengthUnits, yMid, ridgeZ).toFixed(1)}" stroke="${steelStroke}" stroke-width="2.2" />`
    );
  }

  // Front-facing sidewall Mesh (जाली) & Bottom Apron Skirt along y = widthUnits
  const meshStartX = spec.viewType === "exterior-cutaway" ? bayStep * 1.15 : 0;
  const sideMeshPoly = [
    [isoX(meshStartX, widthUnits), isoY(meshStartX, widthUnits, apronZ)],
    [isoX(lengthUnits, widthUnits), isoY(lengthUnits, widthUnits, apronZ)],
    [isoX(lengthUnits, widthUnits), isoY(lengthUnits, widthUnits, gutterZ)],
    [isoX(meshStartX, widthUnits), isoY(meshStartX, widthUnits, gutterZ)],
  ]
    .map((p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`)
    .join(" ");

  const sideApronPoly = [
    [isoX(meshStartX, widthUnits), isoY(meshStartX, widthUnits, 0)],
    [isoX(lengthUnits, widthUnits), isoY(lengthUnits, widthUnits, 0)],
    [isoX(lengthUnits, widthUnits), isoY(lengthUnits, widthUnits, apronZ)],
    [isoX(meshStartX, widthUnits), isoY(meshStartX, widthUnits, apronZ)],
  ]
    .map((p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`)
    .join(" ");

  // Entry Door on front gable (x = 0, centered on first span)
  const doorY1 = spanStep * 0.36;
  const doorY2 = spanStep * 0.64;
  const doorZ = gutterZ * 0.8;
  const doorPoly = [
    [isoX(0, doorY1), isoY(0, doorY1, 0)],
    [isoX(0, doorY2), isoY(0, doorY2, 0)],
    [isoX(0, doorY2), isoY(0, doorY2, doorZ)],
    [isoX(0, doorY1), isoY(0, doorY1, doorZ)],
  ]
    .map((p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`)
    .join(" ");

  const backdropMountains = isHilly
    ? `
    <!-- Himalayan peaks & terraced Nepal hills -->
    <polygon points="0,330 140,145 270,260 440,115 620,245 790,130 980,220 1200,150 1200,380 0,380" fill="url(#mtnGrad)" opacity="0.72"/>
    <polygon points="140,145 178,195 152,202 122,190" fill="#ffffff" opacity="0.82"/>
    <polygon points="440,115 495,180 460,188 435,172 405,184" fill="#ffffff" opacity="0.88"/>
    <polygon points="790,130 835,182 802,188 765,175" fill="#ffffff" opacity="0.82"/>
    <path d="M0,375 Q300,320 620,360 T1200,340 L1200,700 L0,700 Z" fill="url(#hillGrad)"/>
    <path d="M0,435 Q340,400 660,425 T1200,415 L1200,700 L0,700 Z" fill="#15803d" opacity="0.22"/>
  `
    : `
    <!-- Fertile Terai plain horizon -->
    <path d="M0,340 Q400,315 800,335 T1200,325 L1200,380 L0,380 Z" fill="#86efac" opacity="0.45"/>
    <rect x="0" y="365" width="1200" height="335" fill="url(#plainGrad)"/>
  `;

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 700" width="1200" height="700">
  <defs>
    <linearGradient id="skyGrad" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#dcebd7"/>
      <stop offset="55%" stop-color="#edf2e4"/>
      <stop offset="100%" stop-color="#f6f4ec"/>
    </linearGradient>
    <linearGradient id="mtnGrad" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#6c8b74"/>
      <stop offset="100%" stop-color="#a9c2ad"/>
    </linearGradient>
    <linearGradient id="hillGrad" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#8ab382"/>
      <stop offset="45%" stop-color="#5d8c61"/>
      <stop offset="100%" stop-color="#355e41"/>
    </linearGradient>
    <linearGradient id="plainGrad" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#a9c79c"/>
      <stop offset="50%" stop-color="#739d70"/>
      <stop offset="100%" stop-color="#4e8059"/>
    </linearGradient>
    <linearGradient id="polyFilmGrad" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#ffffff" stop-opacity="0.90"/>
      <stop offset="50%" stop-color="#e8f1e5" stop-opacity="0.62"/>
      <stop offset="100%" stop-color="#b7d4bc" stop-opacity="0.72"/>
    </linearGradient>
    <pattern id="meshPattern" width="6" height="6" patternUnits="userSpaceOnUse">
      <path d="M 6 0 L 0 0 0 6" fill="none" stroke="#ffffff" stroke-width="0.65" opacity="0.55"/>
    </pattern>
  </defs>

  <!-- Warm Botanical Sky & Sun -->
  <rect width="1200" height="700" fill="url(#skyGrad)"/>
  <circle cx="1020" cy="105" r="46" fill="#f3d99a" opacity="0.9"/>
  <circle cx="1020" cy="105" r="76" fill="#f3d99a" opacity="0.28"/>

  ${backdropMountains}

  <!-- Ground Pad -->
  <polygon points="${padPts}" fill="#e6e1d3" stroke="#9b9586" stroke-width="2"/>

  <!-- Interior Crop Beds & Drip Laterals -->
  ${bedsSvg.join("\n  ")}

  <!-- Structural Steel Frame -->
  ${framesSvg.join("\n  ")}

  <!-- Translucent UV Polymer Roof Film -->
  ${roofPanelsSvg.join("\n  ")}

  <!-- Sidewall Apron & Insect/Shade Mesh (जाली) -->
  <polygon points="${sideApronPoly}" fill="#f1efe7" stroke="#728274" stroke-width="1.2" opacity="0.9"/>
  <polygon points="${sideMeshPoly}" fill="${meshFill}" stroke="#8aab8d" stroke-width="1.2"/>
  <polygon points="${sideMeshPoly}" fill="url(#meshPattern)"/>

  <!-- Entry Vestibule Door -->
  <polygon points="${doorPoly}" fill="rgba(232, 241, 229, 0.72)" stroke="${steelStroke}" stroke-width="2.5"/>

  <!-- Editorial Spec Title Overlay -->
  <rect x="28" y="24" width="480" height="92" rx="16" fill="rgba(21, 61, 43, 0.90)"/>
  <text x="48" y="54" fill="#d7edc9" font-family="system-ui, -apple-system, sans-serif" font-size="12" font-weight="700" letter-spacing="1.4">
    AAGAMI CONCEPT RENDER · ${escapeXml(spec.quoteNumber)}
  </text>
  <text x="48" y="79" fill="#ffffff" font-family="system-ui, -apple-system, sans-serif" font-size="19" font-weight="700">
    ${spec.lengthM}m × ${spec.widthM}m (${spec.areaSqm} sq.m) · ${spec.roofShape === "V" ? "V-Shape Gable" : "Curved Arch"}
  </text>
  <text x="48" y="102" fill="#c2d2c3" font-family="system-ui, -apple-system, sans-serif" font-size="12.5">
    ${escapeXml(spec.pipeMaterialType)} @ ${spec.columnSpacingM}m bays · ${escapeXml(spec.fieldType)} · ${escapeXml(spec.clientDistrict)}, Nepal
  </text>

  <!-- Bottom Legend Pill -->
  <rect x="28" y="642" width="1144" height="36" rx="10" fill="rgba(21, 61, 43, 0.86)"/>
  <text x="48" y="665" fill="#e4eddd" font-family="system-ui, -apple-system, sans-serif" font-size="12.5" font-weight="500">
    Roof: ${escapeXml(spec.polymerName)}   ·   Sidewall: ${escapeXml(spec.meshName)}   ·   Drip: ${spec.includeDrip ? `${spec.numDripBeds} Beds × ${spec.dripLinesPerBed} Laterals` : "Not Included"}   ·   Gutter ${spec.gutterHeightM}m / Ridge ${spec.ridgeHeightM}m
  </text>
</svg>`;

  const base64 = Buffer.from(svg, "utf-8").toString("base64");
  return `data:image/svg+xml;base64,${base64}`;
}
