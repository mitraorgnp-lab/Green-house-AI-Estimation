# AAGAMI Shop-Counter Product Workflow

## Main product promise
A customer explains the greenhouse/tunnel they need. Staff enter a short structured brief (or use AI-assisted Nepali voice/text intake). The system turns it into a configurable design, itemized BOQ, editable estimate and clear printable drawing package.

## Counter wizard
1. **Customer & location:** customer name/contact, district/local level/ward, site elevation, plot dimensions, terrain, access and water/power.
2. **Purpose:** crop, season, protected-cultivation goal, approximate budget, expected area and future expansion.
3. **Structure family:** low tunnel, walk-in/rain shelter, naturally ventilated single-span, multi-span, net/shade house, fan & pad, high-altitude or terraced custom.
4. **Size & layout:** small/medium/large preset or custom length/width/height, span/bay, doors, corridors and orientation.
5. **Materials & systems:** GI/MS/bamboo frame; PE film/net/shade; civil foundation/flooring; irrigation/fertigation; optional automation.
6. **Design options:** produce alternative configurations and show cost/benefit, site-fit warnings and missing engineering inputs.
7. **BOQ & pricing:** quantity formulas locked/versioned; engineer may edit rate, supplier/source, quantity with a reason. Rates are not a blocker for concept design.
8. **Preview & print:** concept plan/elevation/section, BOQ, cost summary, quotation and review copy.
9. **Approval & issue:** engineer review; final construction-oriented documents only for approved revision.

## Output modes
- Quick customer estimate: short, easy-to-understand.
- Detailed BOQ and editable cost estimate: materials, units, quantities, rates, line totals, labour, transport, tax and exclusions.
- Design sheets: site plan, floor plan, elevations, cross-section, foundation detail (only when reviewed), member schedule, automation layout.
- Government submission report and commercial customer proposal.
- A4 PDF and XLSX/CSV; print layout must be configurable for continuous-feed / tractor-feed printers once printer paper dimensions are known.

## Rate editing is separate from design calculation
- Quantity and geometry engine produces traceable quantities independent of live rates.
- Engineer may enter or edit any line rate, supplier, source, VAT/transport inclusion, and effective date.
- Preserve rate history and rate-source note. Never overwrite an issued estimate snapshot.
- Missing rate displays “Rate pending” while allowing a design/quantity-only draft.
- Final commercial total cannot be marked complete while required rates remain pending.

## AI assistant behaviour
- Parse free-text requests in Nepali or English into structured project inputs.
- Ask only for missing critical values (e.g. plot dimensions, location/terrain, crop/use).
- Suggest relevant profiles; clearly distinguish recommendation from approved design.
- Explain why site inputs affect ventilation, anchorage, drainage, cover, automation.
- Generate draft notes and compare options, but never invent structural sizes or approve designs.
- Allow human correction of every AI-extracted field; preserve prompt and accepted values in audit trail.

## Counter acceptance test
A staff member can create a draft customer project, select a tunnel/greenhouse family, enter site/size, calculate a quantity-only BOQ without rates, manually add/edit rates, view a concept drawing, print a customer sheet and submit it for Engineer review without switching to Excel.
