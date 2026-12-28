import { PrismaClient } from "@prisma/client";
import { calculateGreenhouseEstimate } from "../lib/calculator";
import type { CalculationInput, MasterCatalog } from "../lib/types";

const prisma = new PrismaClient();

async function main() {
  console.log("Seeding Nepal Greenhouse BOQ Master Data...");

  // 1. Company Settings — Real Aagami Agriculture Suppliers (Pokhara) details
  await prisma.companySettings.upsert({
    where: { id: "default" },
    update: {
      companyName: "Aagami Agriculture Suppliers",
      companyTagline: "Greenhouse, Polyhouse & Protected Cultivation Infrastructure",
      companyAddress: "Birauta, Pokhara-17, Kaski, Nepal",
      companyPhone: "061-455304",
      companyEmail: "info@aagamiagriculture.com.np",
      companyOpeningHours: "Sunday to Friday, 7 am to 8 pm · Closed on Saturday",
    },
    create: {
      id: "default",
      companyName: "Aagami Agriculture Suppliers",
      companyTagline: "Greenhouse, Polyhouse & Protected Cultivation Infrastructure",
      companyAddress: "Birauta, Pokhara-17, Kaski, Nepal",
      companyPhone: "061-455304",
      companyEmail: "info@aagamiagriculture.com.np",
      companyOpeningHours: "Sunday to Friday, 7 am to 8 pm · Closed on Saturday",
      companyPanVat: "",
      transportMode: "FLAT",
      transportRateNPR: 15000,
      insuranceMode: "PERCENT",
      insuranceRate: 1.5,
      laborMode: "PER_SQM",
      laborRateNPR: 220,
      vatRatePercent: 13.0,
      vatEnabledByDefault: true,
      pipeWastagePercent: 5.0,
      filmWastagePercent: 10.0,
      defaultQuotationValidityDays: 30,
    },
  });

  // 2. Pipe Master (MS & GI)
  const existingPipes = await prisma.pipeMaster.count();
  if (existingPipes === 0) {
    await prisma.pipeMaster.createMany({
      data: [
        // GI Pipes (Hot-Dip Galvanized Iron, Nepal market standard 6m length)
        {
          materialType: "GI Pipe",
          name: 'GI Pipe 2" (60mm OD, B-Class)',
          outerDiameterMm: 60.3,
          thicknessMm: 2.5,
          standardLengthM: 6.0,
          weightPerMeterKg: 4.0,
          unit: "pcs",
          rateNPR: 4250,
          usageRole: "Main Column",
        },
        {
          materialType: "GI Pipe",
          name: 'GI Pipe 2.5" (76mm OD, Heavy Duty)',
          outerDiameterMm: 76.1,
          thicknessMm: 2.9,
          standardLengthM: 6.0,
          weightPerMeterKg: 5.4,
          unit: "pcs",
          rateNPR: 5850,
          usageRole: "Main Column",
        },
        {
          materialType: "GI Pipe",
          name: 'GI Pipe 1.5" (48mm OD, B-Class)',
          outerDiameterMm: 48.3,
          thicknessMm: 2.0,
          standardLengthM: 6.0,
          weightPerMeterKg: 2.45,
          unit: "pcs",
          rateNPR: 2780,
          usageRole: "Arch / Truss",
        },
        {
          materialType: "GI Pipe",
          name: 'GI Pipe 1.25" (42mm OD, Standard)',
          outerDiameterMm: 42.4,
          thicknessMm: 2.0,
          standardLengthM: 6.0,
          weightPerMeterKg: 2.05,
          unit: "pcs",
          rateNPR: 2350,
          usageRole: "Arch / Truss",
        },
        {
          materialType: "GI Pipe",
          name: 'GI Pipe 1" (33.7mm OD)',
          outerDiameterMm: 33.7,
          thicknessMm: 1.8,
          standardLengthM: 6.0,
          weightPerMeterKg: 1.5,
          unit: "pcs",
          rateNPR: 1760,
          usageRole: "Purlin",
        },
        {
          materialType: "GI Pipe",
          name: 'GI Pipe 3/4" (26.9mm OD)',
          outerDiameterMm: 26.9,
          thicknessMm: 1.6,
          standardLengthM: 6.0,
          weightPerMeterKg: 1.05,
          unit: "pcs",
          rateNPR: 1290,
          usageRole: "Bracing",
        },
        {
          materialType: "GI Pipe",
          name: 'GI Square Pipe 1.5"×1.5" (40mm)',
          outerDiameterMm: 40.0,
          thicknessMm: 1.8,
          standardLengthM: 6.0,
          weightPerMeterKg: 2.1,
          unit: "pcs",
          rateNPR: 2420,
          usageRole: "Door Frame",
        },
        // MS Pipes (Mild Steel Black Pipe, economical, painted on site)
        {
          materialType: "MS Pipe",
          name: 'MS Pipe 2" (60mm OD, 2.2mm)',
          outerDiameterMm: 60.3,
          thicknessMm: 2.2,
          standardLengthM: 6.0,
          weightPerMeterKg: 3.25,
          unit: "pcs",
          rateNPR: 3180,
          usageRole: "Main Column",
        },
        {
          materialType: "MS Pipe",
          name: 'MS Pipe 2.5" (76mm OD, Heavy)',
          outerDiameterMm: 76.1,
          thicknessMm: 2.6,
          standardLengthM: 6.0,
          weightPerMeterKg: 4.75,
          unit: "pcs",
          rateNPR: 4650,
          usageRole: "Main Column",
        },
        {
          materialType: "MS Pipe",
          name: 'MS Pipe 1.5" (48mm OD, 2.0mm)',
          outerDiameterMm: 48.3,
          thicknessMm: 2.0,
          standardLengthM: 6.0,
          weightPerMeterKg: 2.3,
          unit: "pcs",
          rateNPR: 2220,
          usageRole: "Arch / Truss",
        },
        {
          materialType: "MS Pipe",
          name: 'MS Pipe 1.25" (42mm OD, Economy)',
          outerDiameterMm: 42.4,
          thicknessMm: 1.8,
          standardLengthM: 6.0,
          weightPerMeterKg: 1.85,
          unit: "pcs",
          rateNPR: 1790,
          usageRole: "Arch / Truss",
        },
        {
          materialType: "MS Pipe",
          name: 'MS Pipe 1" (33.7mm OD, 1.6mm)',
          outerDiameterMm: 33.7,
          thicknessMm: 1.6,
          standardLengthM: 6.0,
          weightPerMeterKg: 1.32,
          unit: "pcs",
          rateNPR: 1340,
          usageRole: "Purlin",
        },
        {
          materialType: "MS Pipe",
          name: 'MS Pipe 3/4" (26.9mm OD, 1.6mm)',
          outerDiameterMm: 26.9,
          thicknessMm: 1.6,
          standardLengthM: 6.0,
          weightPerMeterKg: 1.0,
          unit: "pcs",
          rateNPR: 990,
          usageRole: "Bracing",
        },
        {
          materialType: "MS Pipe",
          name: 'MS Square Pipe 1.5"×1.5" (40mm)',
          outerDiameterMm: 40.0,
          thicknessMm: 1.6,
          standardLengthM: 6.0,
          weightPerMeterKg: 1.9,
          unit: "pcs",
          rateNPR: 1860,
          usageRole: "Door Frame",
        },
      ],
    });
  }

  // 3. Polymer / UV Film & Seal Polymer (GSM) Master
  const polymersSeed = [
    {
      name: "200 Micron UV Stabilized Clear",
      polymerCategory: "UV Polymer",
      specValue: 200,
      specUnit: "micron",
      thicknessMicron: 200,
      rollWidthM: 9.0,
      ratePerSqmNPR: 115,
      warrantyYears: 5,
      description: "High light transmission 5-layer UV stabilized film ideal for Nepal mid-hills & valleys",
    },
    {
      name: "200 Micron Diffused Anti-Dust Film",
      polymerCategory: "UV Polymer",
      specValue: 200,
      specUnit: "micron",
      thicknessMicron: 200,
      rollWidthM: 9.0,
      ratePerSqmNPR: 132,
      warrantyYears: 5,
      description: "Uniform light diffusion reducing crop scorching in Terai & commercial tomato/capsicum farms",
    },
    {
      name: "150 Micron Economy UV Film",
      polymerCategory: "UV Polymer",
      specValue: 150,
      specUnit: "micron",
      thicknessMicron: 150,
      rollWidthM: 7.0,
      ratePerSqmNPR: 85,
      warrantyYears: 3,
      description: "Cost-effective UV stabilized poly film for seasonal vegetables & small nurseries",
    },
    {
      name: "200 Micron Thermal Anti-Drip Film",
      polymerCategory: "UV Polymer",
      specValue: 200,
      specUnit: "micron",
      thicknessMicron: 200,
      rollWidthM: 9.0,
      ratePerSqmNPR: 155,
      warrantyYears: 5,
      description: "IR-thermal retention + anti-condensation coating for high-altitude & floriculture houses",
    },
    {
      name: "120 GSM Seal Polymer (Silpaulin)",
      polymerCategory: "Seal Polymer",
      specValue: 120,
      specUnit: "GSM",
      thicknessMicron: 120,
      rollWidthM: 6.0,
      ratePerSqmNPR: 72,
      warrantyYears: 2,
      description: "Lightweight cross-laminated waterproof Seal Polymer (GSM grade)",
    },
    {
      name: "200 GSM Heavy Seal Polymer (Silpaulin)",
      polymerCategory: "Seal Polymer",
      specValue: 200,
      specUnit: "GSM",
      thicknessMicron: 200,
      rollWidthM: 6.0,
      ratePerSqmNPR: 105,
      warrantyYears: 4,
      description: "Durable tear-resistant Seal Polymer suited for Nepali hills & wind zones",
    },
    {
      name: "250 GSM Premium Seal Polymer (Silpaulin)",
      polymerCategory: "Seal Polymer",
      specValue: 250,
      specUnit: "GSM",
      thicknessMicron: 250,
      rollWidthM: 6.0,
      ratePerSqmNPR: 128,
      warrantyYears: 5,
      description: "Heavy-duty multi-layer Seal Polymer for harsh hail & wind belts",
    },
  ];
  for (const poly of polymersSeed) {
    const exists = await prisma.polymerMaster.findFirst({ where: { name: poly.name } });
    if (!exists) {
      await prisma.polymerMaster.create({ data: poly });
    } else {
      await prisma.polymerMaster.update({
        where: { id: exists.id },
        data: {
          polymerCategory: poly.polymerCategory,
          specValue: poly.specValue,
          specUnit: poly.specUnit,
        },
      });
    }
  }

  // 3b. Sensor Master (Multi-select Agent Estimation sensors)
  const sensorsSeed = [
    {
      code: "TEMP_SENSOR",
      name: "Temperature Sensor (Digital Air Probe)",
      category: "Climate",
      unit: "pcs",
      rateNPR: 2800,
      description: "Monitors interior greenhouse air temperature (°C)",
    },
    {
      code: "HUMIDITY_SENSOR",
      name: "Relative Humidity (RH) Sensor",
      category: "Climate",
      unit: "pcs",
      rateNPR: 3200,
      description: "Tracks interior humidity (%) to prevent fungal stress",
    },
    {
      code: "SOIL_MOISTURE",
      name: "Soil Moisture & EC Probe",
      category: "Soil",
      unit: "pcs",
      rateNPR: 3600,
      description: "Measures root-zone moisture inside raised crop dams",
    },
    {
      code: "LIGHT_LUX",
      name: "Light / Solar Radiation (PAR) Sensor",
      category: "Climate",
      unit: "pcs",
      rateNPR: 4200,
      description: "Tracks daylight intensity through polymer roof cover",
    },
    {
      code: "CO2_SENSOR",
      name: "CO₂ Concentration Sensor",
      category: "Climate",
      unit: "pcs",
      rateNPR: 6800,
      description: "Monitors canopy CO₂ levels for commercial crops",
    },
    {
      code: "CLIMATE_HUB",
      name: "Smart Display & Mobile Alert Controller Hub",
      category: "Control",
      unit: "set",
      rateNPR: 12500,
      description: "Connects selected sensors with relay triggers & mobile alerts",
    },
  ];
  for (const sensor of sensorsSeed) {
    await prisma.sensorMaster.upsert({
      where: { code: sensor.code },
      update: {},
      create: sensor,
    });
  }

  // 4. Mesh / जाली Master
  const existingMeshes = await prisma.meshMaster.count();
  if (existingMeshes === 0) {
    await prisma.meshMaster.createMany({
      data: [
        {
          name: "40-Mesh UV Insect Net (जाली)",
          meshCategory: "Insect Net",
          rollWidthM: 3.0,
          ratePerSqmNPR: 95,
          description: "Standard white UV HDPE insect barrier protecting against whitefly, aphids & leafminer",
        },
        {
          name: "50-Mesh Anti-Virus Insect Net (जाली)",
          meshCategory: "Insect Net",
          rollWidthM: 3.0,
          ratePerSqmNPR: 125,
          description: "Fine-weave thrips & virus-vector exclusion mesh for nurseries and high-value crops",
        },
        {
          name: "50% Green Agro Shade Net (जाली)",
          meshCategory: "Shade Net",
          rollWidthM: 4.0,
          ratePerSqmNPR: 65,
          description: "Knitted HDPE shade net for nurseries, leafy greens, and Terai summer heat reduction",
        },
        {
          name: "75% Black Agro Shade Net (जाली)",
          meshCategory: "Shade Net",
          rollWidthM: 4.0,
          ratePerSqmNPR: 75,
          description: "Heavy shade net for shade-loving ornamentals, cardamom/ginger nurseries & floriculture",
        },
      ],
    });
  }

  // 5. Covering Accessories Master
  const accessoriesSeed = [
    {
      code: "C_PROFILE",
      name: "GI / Aluminum C-Profile (Locking Channel)",
      unit: "meter",
      rateNPR: 95,
      defaultFormulaRule: "PERIMETER_AND_GABLES",
      formulaMultiplier: 1.0,
    },
    {
      code: "ZIGZAG_WIRE",
      name: "Zigzag Spring Wire (PVC Coated Wiggle Wire)",
      unit: "meter",
      rateNPR: 42,
      defaultFormulaRule: "LOCKING_WIRE_105PCT",
      formulaMultiplier: 1.0,
    },
    {
      code: "PIPE_CLAMP",
      name: "GI Pipe Clamps / Cross Connectors",
      unit: "pcs",
      rateNPR: 110,
      defaultFormulaRule: "COLUMN_PURLIN_INTERSECTIONS",
      formulaMultiplier: 1.0,
    },
    {
      code: "NUT_BOLTS",
      name: "Nut-Bolts & Self-Drilling Tek Screws",
      unit: "kg",
      rateNPR: 480,
      defaultFormulaRule: "HARDWARE_PER_COLUMN",
      formulaMultiplier: 1.0,
    },
    {
      code: "APRON_SHEET",
      name: "UV Poly Apron Sheet (300 GSM Silpaulin)",
      unit: "sqm",
      rateNPR: 90,
      defaultFormulaRule: "PERIMETER_APRON",
      formulaMultiplier: 1.0,
    },
    {
      code: "FOUNDATION_CONCRETE",
      name: "Foundation Cement / PCC Concrete Mix (50kg)",
      unit: "bag",
      rateNPR: 780,
      defaultFormulaRule: "FOOTINGS_PER_COLUMN",
      formulaMultiplier: 1.0,
    },
    {
      code: "DOOR_KIT",
      name: "Sliding / Hinged Entry Door Kit (Complete)",
      unit: "set",
      rateNPR: 12500,
      defaultFormulaRule: "FIXED_PER_ORDER",
      formulaMultiplier: 1.0,
    },
    {
      code: "GUTTER_CHANNEL",
      name: "GI Rainwater Gutter Channel (Multi-Span Valley)",
      unit: "meter",
      rateNPR: 450,
      defaultFormulaRule: "MULTISPAN_VALLEY_LENGTH",
      formulaMultiplier: 1.0,
    },
  ];
  for (const acc of accessoriesSeed) {
    await prisma.accessoryMaster.upsert({
      where: { code: acc.code },
      update: {},
      create: acc,
    });
  }

  // 6. Drip Irrigation Master
  const dripSeed = [
    {
      code: "MAINLINE_PIPE",
      name: "Mainline HDPE/PVC Pipe (50mm, 6kg/cm²)",
      unit: "meter",
      rateNPR: 185,
      category: "Mainline",
    },
    {
      code: "SUBMAIN_PIPE",
      name: "Sub-main PVC/LDPE Pipe (32mm)",
      unit: "meter",
      rateNPR: 110,
      category: "Sub-main",
    },
    {
      code: "DRIP_LATERAL_30",
      name: "16mm Inline Drip Lateral (30cm spacing, 2 LPH)",
      unit: "meter",
      rateNPR: 28,
      category: "Lateral",
    },
    {
      code: "DRIP_LATERAL_40",
      name: "16mm Inline Drip Lateral (40cm spacing, 2 LPH)",
      unit: "meter",
      rateNPR: 25,
      category: "Lateral",
    },
    {
      code: "SCREEN_FILTER",
      name: '1.5" Screen / Disc Filter (120 Mesh)',
      unit: "pcs",
      rateNPR: 3800,
      category: "Filtration",
    },
    {
      code: "VENTURI_INJECTOR",
      name: '1" Venturi Fertilizer Injector with Bypass Assembly',
      unit: "set",
      rateNPR: 4500,
      category: "Fertigation",
    },
    {
      code: "CONTROL_VALVE",
      name: "PVC Ball Control & Flush Valves (32mm/50mm)",
      unit: "pcs",
      rateNPR: 650,
      category: "Valves",
    },
    {
      code: "GROMMET_TAKEOFF",
      name: "16mm Grommet & Take-off Connector",
      unit: "pcs",
      rateNPR: 22,
      category: "Fittings",
    },
    {
      code: "END_CAP",
      name: "16mm Lateral End Cap (Figure-8)",
      unit: "pcs",
      rateNPR: 12,
      category: "Fittings",
    },
    {
      code: "WATER_TANK_PUMP",
      name: "2000L Poly Water Tank + 1HP Booster Pump Kit",
      unit: "set",
      rateNPR: 38500,
      category: "Pump & Tank",
    },
  ];
  for (const d of dripSeed) {
    await prisma.dripMaster.upsert({
      where: { code: d.code },
      update: {},
      create: d,
    });
  }

  // 7. Seed 2 realistic sample Nepal orders if none exist
  const existingOrders = await prisma.greenhouseOrder.count();
  if (existingOrders === 0) {
    const [pipes, polymers, meshes, accessories, drips, settings] = await Promise.all([
      prisma.pipeMaster.findMany(),
      prisma.polymerMaster.findMany(),
      prisma.meshMaster.findMany(),
      prisma.accessoryMaster.findMany(),
      prisma.dripMaster.findMany(),
      prisma.companySettings.findUniqueOrThrow({ where: { id: "default" } }),
    ]);

    const catalog: MasterCatalog = { pipes, polymers, meshes, accessories, drips, settings };

    const findPipe = (type: string, role: string) =>
      pipes.find((p) => p.materialType === type && p.usageRole === role)!.id;

    // Sample Order 1: Curved GI Polyhouse in Kavrepalanchok (Terraced / Hilly Land)
    const input1: CalculationInput = {
      fieldType: "Terraced / Hilly Land",
      lengthM: 24,
      widthM: 8,
      gutterHeightM: 3.0,
      ridgeHeightM: 4.5,
      roofShape: "Curve",
      columnSpacingM: 3.0,
      maxSpanWidthM: 8.0,
      pipeMaterialType: "GI Pipe",
      columnPipeId: findPipe("GI Pipe", "Main Column"),
      trussPipeId: findPipe("GI Pipe", "Arch / Truss"),
      purlinPipeId: findPipe("GI Pipe", "Purlin"),
      bracingPipeId: findPipe("GI Pipe", "Bracing"),
      doorPipeId: findPipe("GI Pipe", "Door Frame"),
      polymerId: polymers[0].id,
      meshId: meshes[0].id,
      sidewallVentHeightM: 2.0,
      apronHeightM: 0.7,
      includeDrip: true,
      bedSpacingM: 1.2,
      dripLinesPerBed: 2,
      dripLateralId: drips.find((d) => d.code === "DRIP_LATERAL_30")?.id ?? null,
      mainlineDistanceM: 15,
      includeFertigation: true,
      includeWaterTank: false,
      transportEnabled: true,
      transportMode: "FLAT",
      transportValue: 18000,
      insuranceEnabled: true,
      insuranceMode: "PERCENT",
      insuranceValue: 1.5,
      laborMode: "PER_SQM",
      laborRateNPR: 220,
      discountMode: "PERCENT",
      discountValue: 0,
      vatEnabled: true,
      vatRatePercent: 13,
    };

    const result1 = calculateGreenhouseEstimate(input1, catalog);

    await prisma.greenhouseOrder.create({
      data: {
        quoteNumber: "GH-2026-0001",
        status: "Quoted",
        clientName: "Panchkhal Organic Agro Farm Pvt. Ltd.",
        clientPanNo: "609482315",
        clientPhone: "98412-67890",
        clientAddress: "Panchkhal-04, Tamaghat",
        clientDistrict: "Kavrepalanchok",
        orderDate: new Date("2026-12-20T00:00:00Z"),
        validityDays: 30,
        fieldType: input1.fieldType,
        lengthM: input1.lengthM,
        widthM: input1.widthM,
        areaSqm: result1.geometry.areaSqm,
        gutterHeightM: input1.gutterHeightM,
        ridgeHeightM: input1.ridgeHeightM,
        roofShape: input1.roofShape,
        columnSpacingM: input1.columnSpacingM,
        maxSpanWidthM: 8.0,
        pipeMaterialType: input1.pipeMaterialType,
        columnPipeId: input1.columnPipeId,
        trussPipeId: input1.trussPipeId,
        purlinPipeId: input1.purlinPipeId,
        bracingPipeId: input1.bracingPipeId,
        doorPipeId: input1.doorPipeId,
        polymerId: input1.polymerId,
        meshId: input1.meshId,
        sidewallVentHeightM: input1.sidewallVentHeightM,
        apronHeightM: input1.apronHeightM,
        includeDrip: input1.includeDrip,
        bedSpacingM: input1.bedSpacingM,
        dripLinesPerBed: input1.dripLinesPerBed,
        dripLateralId: input1.dripLateralId,
        mainlineDistanceM: input1.mainlineDistanceM,
        includeFertigation: input1.includeFertigation,
        includeWaterTank: input1.includeWaterTank,
        transportEnabled: input1.transportEnabled,
        transportMode: input1.transportMode,
        transportValue: input1.transportValue,
        insuranceEnabled: input1.insuranceEnabled,
        insuranceMode: input1.insuranceMode,
        insuranceValue: input1.insuranceValue,
        laborMode: input1.laborMode,
        laborRateNPR: input1.laborRateNPR,
        discountMode: input1.discountMode,
        discountValue: input1.discountValue,
        vatEnabled: input1.vatEnabled,
        vatRatePercent: input1.vatRatePercent,
        structureBoqJson: JSON.stringify(result1.structureBoq),
        coveringBoqJson: JSON.stringify(result1.coveringBoq),
        dripBoqJson: JSON.stringify(result1.dripBoq),
        summaryJson: JSON.stringify(result1.summary),
        overridesJson: "{}",
        notes: "Off-season tomato & capsicum commercial production unit with wind-reinforced footings.",
        subTotalNPR: result1.summary.subTotalNPR,
        taxableAmountNPR: result1.summary.taxableAmountNPR,
        vatAmountNPR: result1.summary.vatAmountNPR,
        grandTotalNPR: result1.summary.grandTotalNPR,
        costPerSqmNPR: result1.summary.costPerSqmNPR,
      },
    });

    // Sample Order 2: Multi-Span V-Shape MS Greenhouse in Chitwan (Commercial Vegetable Farm)
    const input2: CalculationInput = {
      fieldType: "Commercial Vegetable Farm",
      lengthM: 25,
      widthM: 16,
      gutterHeightM: 3.2,
      ridgeHeightM: 5.0,
      roofShape: "V",
      columnSpacingM: 2.5,
      maxSpanWidthM: 8.0,
      pipeMaterialType: "MS Pipe",
      columnPipeId: findPipe("MS Pipe", "Main Column"),
      trussPipeId: findPipe("MS Pipe", "Arch / Truss"),
      purlinPipeId: findPipe("MS Pipe", "Purlin"),
      bracingPipeId: findPipe("MS Pipe", "Bracing"),
      doorPipeId: findPipe("MS Pipe", "Door Frame"),
      polymerId: polymers[1].id,
      meshId: meshes[1].id,
      sidewallVentHeightM: 2.2,
      apronHeightM: 0.7,
      includeDrip: true,
      bedSpacingM: 1.5,
      dripLinesPerBed: 2,
      dripLateralId: drips.find((d) => d.code === "DRIP_LATERAL_40")?.id ?? null,
      mainlineDistanceM: 20,
      includeFertigation: true,
      includeWaterTank: true,
      transportEnabled: true,
      transportMode: "FLAT",
      transportValue: 26000,
      insuranceEnabled: true,
      insuranceMode: "PERCENT",
      insuranceValue: 1.5,
      laborMode: "PER_SQM",
      laborRateNPR: 210,
      discountMode: "PERCENT",
      discountValue: 3,
      vatEnabled: true,
      vatRatePercent: 13,
    };

    const result2 = calculateGreenhouseEstimate(input2, catalog);

    await prisma.greenhouseOrder.create({
      data: {
        quoteNumber: "GH-2026-0002",
        status: "Approved",
        clientName: "Narayani Krishi Sahakari Sanstha",
        clientPanNo: "304518290",
        clientPhone: "98550-23145",
        clientAddress: "Bharatpur-18, Gunjanagar",
        clientDistrict: "Chitwan",
        orderDate: new Date("2026-12-24T00:00:00Z"),
        validityDays: 30,
        fieldType: input2.fieldType,
        lengthM: input2.lengthM,
        widthM: input2.widthM,
        areaSqm: result2.geometry.areaSqm,
        gutterHeightM: input2.gutterHeightM,
        ridgeHeightM: input2.ridgeHeightM,
        roofShape: input2.roofShape,
        columnSpacingM: input2.columnSpacingM,
        maxSpanWidthM: 8.0,
        pipeMaterialType: input2.pipeMaterialType,
        columnPipeId: input2.columnPipeId,
        trussPipeId: input2.trussPipeId,
        purlinPipeId: input2.purlinPipeId,
        bracingPipeId: input2.bracingPipeId,
        doorPipeId: input2.doorPipeId,
        polymerId: input2.polymerId,
        meshId: input2.meshId,
        sidewallVentHeightM: input2.sidewallVentHeightM,
        apronHeightM: input2.apronHeightM,
        includeDrip: input2.includeDrip,
        bedSpacingM: input2.bedSpacingM,
        dripLinesPerBed: input2.dripLinesPerBed,
        dripLateralId: input2.dripLateralId,
        mainlineDistanceM: input2.mainlineDistanceM,
        includeFertigation: input2.includeFertigation,
        includeWaterTank: input2.includeWaterTank,
        transportEnabled: input2.transportEnabled,
        transportMode: input2.transportMode,
        transportValue: input2.transportValue,
        insuranceEnabled: input2.insuranceEnabled,
        insuranceMode: input2.insuranceMode,
        insuranceValue: input2.insuranceValue,
        laborMode: input2.laborMode,
        laborRateNPR: input2.laborRateNPR,
        discountMode: input2.discountMode,
        discountValue: input2.discountValue,
        vatEnabled: input2.vatEnabled,
        vatRatePercent: input2.vatRatePercent,
        structureBoqJson: JSON.stringify(result2.structureBoq),
        coveringBoqJson: JSON.stringify(result2.coveringBoq),
        dripBoqJson: JSON.stringify(result2.dripBoq),
        summaryJson: JSON.stringify(result2.summary),
        overridesJson: "{}",
        notes: "2-span V-shape commercial vegetable greenhouse with diffused UV film, 50-mesh anti-virus net & complete pump/tank drip setup.",
        subTotalNPR: result2.summary.subTotalNPR,
        taxableAmountNPR: result2.summary.taxableAmountNPR,
        vatAmountNPR: result2.summary.vatAmountNPR,
        grandTotalNPR: result2.summary.grandTotalNPR,
        costPerSqmNPR: result2.summary.costPerSqmNPR,
      },
    });
  }

  console.log("Seed completed successfully!");
}

main()
  .catch((e) => {
    console.error("Seed failed:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
