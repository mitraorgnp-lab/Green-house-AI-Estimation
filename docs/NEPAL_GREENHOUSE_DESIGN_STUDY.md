# Nepal Greenhouse & Tunnel Design Study — AAGAMI

**Revision:** 0.1 — research baseline  
**Purpose:** Define the product's design catalogue and calculation inputs. This is a research and software specification, not a construction drawing or structural certification.

## 1. Evidence-led design principles

Nepal's protected-cultivation structures vary by altitude, temperature, rainfall, wind exposure, terrain, crop and budget. A single nationwide dimension or footing schedule is not technically defensible. The software must collect site conditions and select a reviewed profile; it must not automatically infer structural safety from district name or elevation alone.

Evidence reviewed:
- Government of Nepal, Department of Agriculture, *कृषि प्रसार प्राविधिक पुस्तिका*, FY 2080/81. The published naturally ventilated polyhouse and high-tech greenhouse specifications include member schedules, ventilation, foundations, covering, gutter and civil works. These are reference specifications to be checked against the current project, not universal defaults.
- PMAMP, *कृषि प्रविधि / Agricultural Technology*, Vol. 1 No. 1 (June 2022), article “Polyhouse Engineering: a Technology Intervention in Protected Cropping” and the greenhouse technology overview. It documents low-cost bamboo structures, medium-tech GI/MS structures, and automated high-tech greenhouses, and describes elevation-related variation and local examples.
- Nepal Horticulture Society, *Precision and Protected Horticulture in Nepal: Sustainability and Future Needs* (2020). It identifies the need for location-specific design and notes challenges around altitude, wind, temperature, humidity, topography, film quality and ventilation.
- Nepal Government agro-climatic zoning reference (DSCWM, 2016) uses elevation, temperature and rainfall to describe climate zones. These are useful site descriptors, not a structural load standard.

## 2. Product catalogue: structure families

The product should support the following families. Each family can have Small / Medium / Large templates, but dimensions are configurable and must be checked against site and crop.

| Family | Typical use | Main configuration dimensions | Key design considerations |
|---|---|---|---|
| Low tunnel / mini tunnel | Small plots, seasonal crop protection | bed width, tunnel length, hoop spacing, height | low-cost hoops, anchoring, film opening, ventilation |
| Walk-in / rain shelter tunnel | Small to medium commercial plots | width, length, eave/ridge height, bay spacing | GI/MS/bamboo option, end walls, side openings, rain run-off |
| Naturally ventilated single-span polyhouse | Small/medium commercial protected cultivation | width, length, gutter/eave and ridge height, roof profile, bay spacing | side and roof ventilation, wind exposure, drainage, covering |
| Naturally ventilated multi-span / gutter-connected | Larger commercial farms | span count/width, length, gutter line, ridge, gutter fall | gutter drainage, frame continuity, wind, access/corridors |
| Net house / shade house | Insect exclusion, shade, nursery | footprint, height, net type, shade percentage, openings | mesh size, shade factor, crop-specific airflow |
| Fan & pad greenhouse | Higher-control production in suitable climates | pad wall, fan wall, air path length, cross-section, fan capacity | psychrometric suitability, air flow, cooling load, power, water |
| High-altitude / cold-climate protected house | Cold/windy/high elevation sites | site-specific geometry, cladding layers, vent control | snow/wind, thermal performance, condensation, anchorage |
| Terraced / sloping-site custom structure | Hill and mountain plots | surveyed levels, retaining/benching, stepped foundation levels | cut/fill, retaining works, drainage, differential footing levels |
| Custom / hybrid | Non-standard client requirements | all parameters exposed under engineer control | engineer approval required |

Do not hard-code “small = X m” or “large = Y m” as engineering limits. Templates are convenience presets only.

## 3. Nepal site and geography inputs

Collect at project level:
- Province, district, municipality, ward; coordinates optional.
- Site elevation (m above mean sea level) and source/measurement method.
- Terrain: flat, gentle slope, terraced, steep slope, valley, ridge/exposed.
- Ground slope along length and width, surveyed level differences.
- Soil description and bearing-capacity report if available; groundwater/drainage observations.
- Local design wind speed/basis and exposure category, if known; source and date.
- Rainfall intensity / monsoon exposure, hail risk, frost/snow risk, temperature range, humidity.
- Prevailing wind direction, nearby windbreaks and obstructions.
- Water source, water quality, flow and pressure; electricity availability and reliability.
- Crop, crop height/load, growing season, target environment and operational access.

A location's district or broad agro-climatic zone may prefill advisory questions, but cannot substitute for site survey, wind basis, soil information or engineer assessment.

## 4. Bill of quantities — complete work breakdown

### A. Survey, site preparation and earthworks
- Site inspection, layout/setting out, benchmarks and levels.
- Clearing, excavation, cut/fill, levelling and compaction.
- Terracing/benching, retaining wall where required.
- Surface drains, perimeter drains, rainwater discharge, erosion protection.
- Access path, loading/unloading area and internal aisle.

### B. Foundations and civil works
- Excavation for isolated footings, strip footings, pedestals or other approved foundation type.
- PCC blinding/levelling course; mix/grade and thickness from approved detail.
- RCC footing/pedestal/grade beam where designed; rebar, formwork, concrete, curing.
- Embedded GI/MS sleeves/inserts, base plates, anchor bolts, nuts and washers.
- Masonry/low wall/curb/plinth; plastering and damp protection if specified.
- Floor treatment: compacted soil, gravel, PCC path, full slab only when requested and justified.
- Door threshold, equipment pads, fan/pad wall and water tank/pump bases.
- Construction joints, drainage falls and curing/quality-control tasks.

The software must separate PCC, RCC, masonry, excavation, reinforcement, formwork and backfill as independent measurable BOQ lines. It must not assume every greenhouse needs a full concrete slab.

### C. Structural frame and metal works
- GI round pipe, GI square/rectangular hollow section, MS round/square pipe, angle, channel, flat bar and plate.
- Columns/posts, arches/rafters, trusses, top/bottom chords, purlins, ridge members, eave/gutter members.
- Longitudinal and cross bracing, knee braces, wind bracing, door frames, end frames.
- Base plates, sleeves, clamps, saddles, couplers, flanges, cleats, gussets.
- Bolts, nuts, washers, self-drilling screws, U-bolts, turnbuckles, tensioners.
- Welding electrodes, cutting/grinding consumables and corrosion protection.
- Hot-dip galvanizing/coating, zinc repair, primer and paint for MS members.
- Structural identification: section shape, OD/width/depth, wall thickness, grade, mass per metre, coating class, standard, supplier and certificate.

GI and MS are both supported. They must not be treated as equivalent: coating/corrosion protection, grade, section properties, joint details and service life must be recorded.

### D. Covering and crop-protection materials
- UV-stabilized greenhouse PE film, anti-drip/anti-fog/thermal/diffused film options.
- Polycarbonate or other rigid cladding where specifically selected.
- Insect-proof net by mesh count and opening size; shade net by shade factor/GSM.
- Thermal/aluminet screen, hail net, bird net and safety net.
- Ground mulch film and weed mat.
- Gutter sheet, flashing, apron/skirt film, ridge cap and end-wall film.
- Aluminium/poly-grip profiles, zig-zag spring wire, locking channels, ropes and film clips.
- Roll-up curtain pipe, gear/winch, crank, rope, bearings and guide hardware.
- Doors, double-door/vestibule, hinges, locks and insect-screen door.

Record film thickness (micron), UV life/warranty, width/roll length, GSM where relevant, mesh size, shade %, light transmission if available, colour, supplier and installation overlap/wastage rules. Avoid a generic “plastic” item.

### E. Irrigation, drainage and fertigation
- Water tank/reservoir, pump, filters (screen/disc/sand as appropriate), valves, pressure gauges.
- Mainline, sub-main, manifolds, laterals, drip tape/emitters, connectors and flush ends.
- Fertigation tank/doser/venturi, injector, non-return valves, EC/pH monitoring.
- Fogger/mister, micro-sprinkler, overhead irrigation.
- Drain channels, collection tank and rainwater harvesting components.
- Water meter, flow sensor, pressure sensor and leak detection.

### F. Electrical and automation
- Distribution board, isolator, MCB/RCCB/RCBO, contactors, overload protection, surge/lightning protection and earthing.
- Cables by conductor size/type, conduit/tray, junction boxes, glands, terminals and weatherproof enclosures.
- Sensors: air temperature/RH, soil moisture, soil temperature, light/PAR, CO2, leaf wetness, rain, wind, water level, flow and pressure.
- Controllers: PLC/industrial controller, microcontroller/IoT gateway, data logger, display, relays, contactors, VFD where required.
- Actuators: exhaust/circulation fans, pad pump, fogger valve, solenoid valves, irrigation pump, motorized roll-up curtain, roof vent, shade screen and dosing pump.
- Network: Wi-Fi/Ethernet/RS485/Modbus/LoRa as applicable; antenna, router, SIM/data service.
- Power: mains supply, solar panel, charge controller, battery, inverter/UPS and backup generator interface.
- Software: schedules, thresholds, alarms, manual override, fail-safe state, local control when internet is unavailable, event log and remote dashboard.

Automation must be modular. Every actuator needs a load/power entry and a manual override. A sensor/control package is not complete until power, protection, wiring, enclosure, communication and commissioning are included.

### G. Installation, commissioning and handover
- Fabrication, transport, erection, alignment, bolting/welding, coating repair.
- Film/net installation and tensioning.
- Hydraulic pressure/leak test; irrigation flushing and flow test.
- Electrical insulation/earthing/protection test.
- Sensor calibration, controller configuration, actuator test and alarm test.
- As-built drawings, operation manual, training, warranty and handover.

## 5. Parametric quantity take-off rules

Each BOQ quantity must be derived from explicit geometry or a reviewed rule:
- Plan area = length × width; distinguish footprint, growing area and corridors.
- Perimeter and end-wall areas from actual profile geometry.
- Roof/arch surface from the selected cross-section geometry, not plan area alone.
- Film/net quantity from surface area + approved overlap + edge anchoring + wastage; show the allowance.
- Pipe take-off by member mark: number × cut length; add splice/standard-stock optimization separately.
- Pipe mass = total cut length × verified kg/m from the selected section record.
- Concrete volume = sum of each footing/pedestal/beam/slab volume; do not use a fixed “bags per column” shortcut.
- Excavation volume, reinforcement mass, formwork area, masonry volume and plaster area are separately calculated.
- Irrigation pipe lengths from measured layout; emitters/foggers from spacing and zone plan.
- Cable lengths from panel-to-load route and routing allowance; protection/control devices from circuit schedule.
- Labour and installation quantities are distinct from material quantities.

Every formula stores: rule ID/version, units, inputs, formula explanation, source, effective date, test case, engineer author/reviewer. Any unverified or missing critical input is flagged.

## 6. Drawing output specification

Generate parametric vector drawings from the same design model used for BOQ:
1. Site/setting-out plan with orientation, dimensions, levels and setbacks.
2. Floor plan with columns, bays, spans, doors, beds, aisles, drains and equipment.
3. Front/end elevation and side elevation.
4. Typical cross-section showing eave/gutter/ridge, roof curve/slope, vent and cover.
5. Foundation plan and footing/pedestal detail with level references.
6. Member layout and member schedule (mark, section, length, count).
7. Cladding/ventilation/curtain layout.
8. Irrigation schematic and zone layout.
9. Electrical single-line / panel / cable / sensor-actuator layout for automation options.
10. General notes, design assumptions, revision, scale, units, legend, prepared/checked/approved.

The system may issue a concept drawing automatically. Structural member sizing, foundation reinforcement and connection details must be marked “Engineer Review Required” until approved by the responsible engineer.

## 7. Counter workflow and print outputs

The primary user journey is a shop-counter workflow:
1. Search/select customer or create quick customer record.
2. Choose structure family and size template (small/medium/large/custom).
3. Enter location, land dimensions, crop, budget and requested automation.
4. The app asks only essential follow-up questions; defaults are visible and editable.
5. Generate one or more design options with assumptions/warnings.
6. Show 2D preview, BOQ and itemized price; engineer can edit rates and quantities.
7. Save as draft, print customer copy, or submit for engineering review.
8. After approval, issue revision-controlled final document.

Print packages:
- Customer quick estimate / quotation.
- Detailed material take-off and cost sheet.
- Drawing sheets and member schedule.
- Engineer review copy with assumptions and warnings.
- Government or Commercial A4 report and XLSX export.

Use print CSS and vector PDF so drawings/text remain crisp. Support standard A4 first; keep page size/layout configurable for continuous-feed/tractor-feed and shop printers after the actual printer model and paper width are confirmed. Never rely on a raster screenshot for engineering drawings.

## 8. Agentic AI scope and guardrails

AI can:
- Convert a customer's Nepali/English free-text request into a structured draft.
- Ask missing-input questions and suggest candidate structure families.
- Explain trade-offs and compare options.
- Search approved design profiles, material catalogue and uploaded reference documents.
- Draft notes, scope, material descriptions and customer-facing summaries.
- Detect inconsistencies and flag missing site information.
- Produce a draft concept description for parametric drawing generation.

AI must not:
- Invent dimensions, structural capacities, footing sizes, wind/snow loads, official rates or code compliance.
- silently alter approved formulas or published standard profiles.
- approve its own calculations, issue final engineering reports, or bypass Engineer review.
- treat a generated illustrative image as a construction drawing.

AI output is a proposed draft. Deterministic calculation engine + versioned design profiles + Engineer approval remain authoritative.

## 9. Research gaps to resolve before releasing each profile

- Current applicable Nepal building/structural codes and local wind/seismic load basis.
- Verified local wind speed/exposure, snow/hail and rainfall design data by site.
- Soil investigation / allowable bearing pressure and foundation design method.
- Current crop-specific temperature, ventilation, shade and irrigation requirements.
- Approved GI/MS section properties, steel grades, galvanizing thickness/coating standards.
- Material test certificates and locally available roll widths/lengths.
- Fan and pad sizing method based on sensible/latent load, climate and air exchange.
- Electrical safety and IP rating for wet/humid agricultural environment.
- Actual user Excel workbooks and historical completed estimates for regression tests.

## 10. Reference sources

1. Department of Agriculture, Government of Nepal. *कृषि प्रसार प्राविधिक पुस्तिका*, FY 2080/81. Official norms and technical specifications, including naturally ventilated polyhouse, high-tech greenhouse, foundation, gutter, film, shading, ventilation, civil and automation items. https://doanepal.gov.np/downloadfile/Norms%20Book%202080_1760434635.pdf
2. PMAMP, Ministry of Agriculture and Livestock Development. *कृषि प्रविधि / Agricultural Technology*, Vol. 1 No. 1, June 2022. “Polyhouse Engineering: a Technology Intervention in Protected Cropping.” https://www.pmamp.gov.np/sites/default/files/2022-06/%E0%A4%95%E0%A5%83%E0%A4%B7%E0%A4%BF%20%E0%A4%AA%E0%A5%8D%E0%A4%B0%E0%A4%B5%E0%A4%BF%E0%A4%A7%E0%A4%BF.pdf
3. Atreya, P.N. et al. (2020). “Precision and Protected Horticulture in Nepal: Sustainability and Future Needs.” Nepal Horticulture Society, Proceedings of 11th National Horticulture Seminar. https://www.horticulturenepal.org/uploads/main_attachment/1630998476_31-39.pdf
4. DSCWM, Government of Nepal (2016). *Sub-watershed Planning Guideline*, Annex 5: Agro-climatic Zones for Nepal. https://giwmscdntwo.gov.np/media/pdf_upload/Sub-watershed%20Planning%20Guideline%20DSCWM%202016%20Print_9bu4xvu.pdf

**Interpretation note:** Government guideline values are reference baselines for the specified structure class and publication year. The engineer must verify the latest applicable edition, site loads, soil and approved drawing before converting any value into a live Standard Design profile.
