# AAGAMI Greenhouse Design & Estimation — Product Requirements (Reframed)

**Version:** 1.1  
**Status:** Product direction confirmed; engineering profiles require review  
**Primary goal:** Shop-counter design-to-print workflow for Nepal  
**Currency:** NPR | **Languages:** Nepali and English

## 1. Product objective

Build a practical greenhouse and agricultural tunnel design/estimation application. A customer comes to the shop, describes the requirement, staff enter the information (with agentic AI assistance), and the application produces a configurable design, full material take-off, editable cost estimate and printable engineering drawing/report.

This is not primarily a rate database. Design geometry, traceable quantity take-off, reusable material schedules and clear drawings are the core. Rates are editable by the Engineer and can be left pending while preparing a quantity-only draft.

## 2. Confirmed operating model

- Build on the existing Green-house-AI-Estimation repository; preserve its working calculator, catalogues, quotation, drawing and export capabilities while auditing their assumptions.
- Exactly two accounts: Owner (Super Admin privileges) and Engineer. No public registration or separate Super Admin account.
- Maximum two authorized devices/sessions total, enforced server-side.
- Standard and Custom design modes; Standard Design pre-fills reviewed parameters. Custom Design requires Engineer approval.
- GI and MS pipe structures must both be supported; roof/profile options must be extensible.
- Engineer may edit rates, quantities and material specifications with an audit reason.
- Final engineering report only after Engineer review and approval.
- Separate Government submission and Commercial customer reports; Nepali and English; same underlying saved calculations.
- A4 PDF and XLSX/CSV; configurable printer layout for the actual shop printer.
- Preserve immutable snapshots and revision history.

## 3. Structure catalogue

The system must support a wide catalogue from small to large:
1. Low tunnel / mini tunnel.
2. Walk-in tunnel / rain shelter / plastic tunnel.
3. Naturally ventilated single-span polyhouse.
4. Naturally ventilated multi-span / gutter-connected polyhouse.
5. Net house / shade house / screen house.
6. Fan & Pad greenhouse.
7. High-altitude / cold-climate protected house.
8. Terraced / sloping-site greenhouse.
9. Engineer-defined custom / hybrid structure.

Each family has size presets (small/medium/large) only as editable starting points. Actual dimensions depend on site, crop and reviewed design profile. First development milestone is a generic parametric structure model and a complete quantity/BOQ pipeline; then populate and validate profiles family by family.

## 4. Site-specific Nepal inputs

Capture district/local level, elevation, terrain/slope, surveyed levels, soil/bearing data (if available), wind exposure and design basis, rainfall/drainage, hail/frost/snow risk, temperature/humidity, prevailing wind, crop, water and electricity. A district or altitude can guide questions but cannot substitute for soil and structural load assessment.

## 5. Full BOQ scope

Every estimate must be able to include:
- Survey, site clearance, excavation, cut/fill, compaction, terracing, retaining and drainage.
- PCC, RCC, reinforcement, formwork, masonry/plinth/curb, pedestal, anchor bolts, embedded sleeves, floor/path and equipment foundations.
- GI/MS round and hollow-section pipes, columns, arches, trusses, chords, purlins, bracing, door frames, plates, angles, channels and connection parts.
- Welding, bolts, nuts, washers, clamps, couplers, screws, turnbuckles, galvanizing, primer and paint.
- UV PE film, anti-drip/anti-fog/thermal film, polycarbonate where selected, insect net, shade/thermal/hail/bird/safety net, mulch, apron, gutter, poly-grip profile and zig-zag spring.
- Doors, roll-up curtains, gear/winch, ventilation openings, screens and accessories.
- Water tank, pump, filters, valves, main/submain, laterals, drip emitters, foggers, fertigation and drainage.
- Electrical panel, protection, cables, conduits, earthing, sensors, controller, gateway, relays/contactors, fans, pumps, solenoid valves, motors, solar/UPS/back-up and commissioning.
- Labour, fabrication, transport, erection, testing, calibration, training, warranty and handover.

PCC, RCC, excavation, rebar, formwork, masonry, floor/slab and drainage are separate BOQ lines. A full slab is optional, not a universal assumption.

## 6. Design and calculation engine

- Separate geometry and quantity take-off from pricing.
- Each quantity references the source dimensions, member mark, formula/rule ID, version, unit and allowance.
- Pipe schedule supports shape, material, OD/section dimensions, thickness, grade, mass per metre, coating, standard and certificate.
- Covering calculation distinguishes each surface, roll width, overlap, anchoring and wastage.
- Foundation quantities derive from selected footing/pedestal/beam geometry and approved details; no fixed concrete bags per column shortcut.
- Civil quantities calculate excavation, PCC/RCC volume, rebar mass, formwork, masonry and plaster independently.
- Irrigation and automation quantities derive from zone/layout and circuit schedules.
- Missing critical input yields a warning/block; no silent guess.
- Structural adequacy (wind/seismic/snow loads, member sizing, connections, anchorage, foundations) requires an approved engineering basis and qualified Engineer review.

## 7. Shop-counter workflow

Customer → site/plot → crop/use → structure family and size preset → materials/systems → design options → quantity BOQ → editable rates → drawing preview → print customer copy → Engineer review → final issue.

The UI should be fast and simple, use Nepali labels by default, use dropdowns/search rather than unnecessary free text, and ask only missing essential questions.

## 8. Drawing and print outputs

Generate vector-based, parametric:
- Site/setting-out plan.
- Floor plan with columns, spans, doors, beds, aisles, drains and equipment.
- Front/end and side elevations.
- Cross-section with heights, roof geometry, vents and covering.
- Foundation plan and details when approved.
- Member layout and cut/member schedule.
- Covering, ventilation and curtain layout.
- Irrigation schematic.
- Electrical single-line and sensor/actuator layout for automation.

Each sheet needs title block, scale, dimensions, units, revision, legend, assumptions and prepared/checked/approved fields. Concept drawings are clearly marked as draft. No AI-generated illustration may be presented as a construction drawing.

Print packages: quick customer estimate, detailed BOQ/cost sheet, design sheets, Engineer review copy, Government report, Commercial proposal. A4 PDF first; configure continuous-feed/tractor-feed page size after actual printer specification is known.

## 9. Agentic AI

AI assists with Nepali/English intake, extracting structured values from text/voice, asking missing-input questions, suggesting reviewed profiles, comparing options, explaining warnings, searching approved reference documents, and drafting scope/notes. Human must confirm extracted inputs. AI cannot invent structural values, modify approved formulas, approve reports or issue final engineering documents.

## 10. Development sequence

1. Audit and stabilize current repository; keep legacy calculator behaviour covered by tests.
2. Build canonical structure/site/material/member data model and configurable design families.
3. Build geometry + complete BOQ quantity engine independent of rates.
4. Build drawing generator from the same parametric model.
5. Build counter wizard and rate/quantity editing.
6. Add automation configuration and schedules.
7. Add bilingual report/print pipeline and XLSX.
8. Add agentic AI intake and reference search with approval boundaries.
9. Populate and validate each Standard Design using official documents, field drawings, supplier specifications and qualified engineering review.
10. Run CI, security checks, database migration rehearsal and deployment acceptance.

## 11. Acceptance criteria

- A shop staff member can create a draft estimate without a rate list.
- A design option generates consistent dimensions, drawing geometry and BOQ quantities.
- GI and MS member schedules are supported independently.
- Civil works and automation can be included/omitted by configuration.
- Rate edits do not alter the quantity formulas or previous issued snapshots.
- Nepali/English reports share identical numeric data.
- No draft or unreviewed drawing is labelled approved for construction.
- The existing app's current features pass regression tests.
