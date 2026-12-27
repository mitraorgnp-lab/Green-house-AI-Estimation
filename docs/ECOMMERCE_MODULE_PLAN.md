# AAGAMI AGRICULTURE OS — Public E-commerce Module Plan

**Status:** Approved product direction; implementation planned  
**Branch:** `aagami/phase-1-foundation`

## 1. Purpose

Add a public-facing online store to AAGAMI AGRICULTURE. Visitors can browse published products, see customer-facing prices and availability, add items to a cart, and submit an order without creating an internal staff account.

The storefront is separate from the internal Owner and Engineer workspace. Public customers do not consume either of the two internal user accounts or device slots.

## 2. Public customer journey

1. Storefront landing page with product categories, search and featured products.
2. Product listing with image, product name, short description, unit, published price (NPR), and availability.
3. Product detail page with specifications, unit/pack size, images, price, stock/availability status, and delivery notes.
4. Cart with editable quantities, line totals, subtotal, and clear stock/quantity validation.
5. Guest checkout collecting customer name, phone, delivery address/district, optional email, and order notes.
6. Order submission with a unique order number and confirmation screen.
7. Customer can check order status using a secure, unguessable order lookup token or verified contact flow; never expose sequential IDs or another customer's order.

All customer-facing pages should be mobile-first and support Nepali and English. NPR is the initial display currency.

## 3. Product catalog and pricing

Create a dedicated public product catalog rather than exposing engineering master-data APIs directly.

Each product should support:
- Stable internal ID and unique SKU/code.
- Nepali and English name/description where available.
- Category and optional subcategory.
- Product images with safe, validated storage URLs.
- Unit of sale (piece, meter, kg, roll, set, bag, square metre, etc.) and pack-size/minimum-quantity rules.
- Public selling price in NPR, tax inclusion/exclusion flag, and effective/updated timestamp.
- Optional compare-at price only when genuinely supported.
- Stock quantity or controlled availability state (in stock, low stock, out of stock, enquiry only).
- Published/unpublished state.
- Product specifications, warranty/brand/origin fields where applicable.
- Shipping/handling notes and product-specific restrictions.

Only published products and explicitly approved customer prices are public. Supplier purchase rates, internal margins, cost breakdowns, engineering formulas, unpublished items, and staff notes must never be returned by public APIs.

The existing PipeMaster, PolymerMaster, MeshMaster, AccessoryMaster and DripMaster records are engineering/estimation catalogs. Their current rates and seeded company data are not automatically valid public retail prices. Do not expose or copy them as selling prices. Owner must explicitly create/review public products and selling prices.

## 4. Orders and fulfillment

A public order should preserve a purchase-time snapshot of:
- Product SKU/name and selected variant/specification.
- Unit, quantity, unit selling price, tax treatment and line total.
- Delivery details and customer contact.
- Subtotal, delivery charge (if applicable), tax and grand total.
- Price/catalog version or timestamp and order creation time.

Changing a product price or description later must not alter an already submitted order.

Initial order lifecycle:
- Pending review
- Confirmed
- Processing
- Ready for dispatch
- Dispatched
- Delivered
- Cancelled

Owner manages order acceptance, fulfillment status, public product publication, selling prices and stock. Engineer has no automatic commercial pricing or order-management permission unless explicitly granted by the approved permission matrix.

## 5. Payments

Payment methods must be configured only after AAGAMI confirms its merchant/payment provider and settlement account.

Initial release may support:
- Cash on delivery / pay on delivery where AAGAMI enables it.
- Bank transfer instructions configured by Owner, with payment marked pending until reconciled.
- A future payment gateway integration after merchant onboarding, callback/signature verification, idempotency, refunds and reconciliation are implemented.

Never collect or store card numbers, CVV, banking passwords, or payment credentials. Never display unverified bank details or claim an online payment succeeded without provider confirmation.

## 6. Security and privacy

- Public catalog endpoints return a strict allowlist of public fields only.
- Public checkout is guest checkout; no public staff registration.
- Validate and normalize every input on the server; enforce quantity, length and request-size limits.
- Rate-limit checkout, order lookup and contact endpoints; add anti-spam controls.
- Use CSRF-safe patterns and secure cookies where applicable.
- Use unguessable public order references/tokens; do not expose internal database IDs.
- Never let the browser set trusted prices, tax, stock, discounts or totals. Recalculate all totals server-side from current approved catalog data within a database transaction.
- Reserve/decrement stock atomically according to the approved stock policy; prevent overselling under concurrent checkout.
- Log sensitive Owner actions such as price, stock, publication and order-status changes.
- Public routes must not expose staff dashboards, customer records, quotation data, or internal APIs.
- Retain only necessary customer data and define retention/deletion policy before production.

## 7. Data model direction

Add separate models for public commerce, subject to schema review:
- StoreCategory
- StoreProduct
- StoreProductImage or image metadata
- StoreStockMovement (or an auditable inventory ledger)
- StoreOrder
- StoreOrderItem (immutable purchase snapshot)
- StoreOrderStatusEvent
- Optional StorePaymentAttempt after payment provider selection

Do not overload GreenhouseOrder: an e-commerce purchase is a different workflow from a greenhouse engineering quotation/project.

## 8. Delivery sequence

1. Confirm public product taxonomy, unit conventions, stock policy and price display/tax policy.
2. Design Prisma models and migration with existing SQLite development database compatibility; production PostgreSQL remains a separate approved migration.
3. Build public read-only catalog API and storefront pages using only published products.
4. Build cart and server-validated guest checkout; create immutable order snapshots.
5. Build Owner product/pricing/stock/order management behind authentication and authorization.
6. Add notifications and order tracking with privacy safeguards.
7. Add payment integration only after provider and merchant account are confirmed.
8. Test authorization, price tampering, duplicate submissions, stock races, rate limits, privacy and mobile accessibility.

## 9. Acceptance criteria

- A visitor can browse published products and see approved public prices without staff login.
- Unpublished products and internal cost/rate fields are never returned publicly.
- Guest can submit a valid cart order without consuming an internal account/device slot.
- Server recalculates price/tax/totals and rejects tampered or stale cart prices.
- Concurrent orders cannot oversell stock under the chosen stock policy.
- Each order retains its original product/price/quantity snapshot.
- Customer cannot retrieve another customer's order.
- Only authorized Owner actions can publish products, change selling prices/stock and manage orders.
- Existing greenhouse estimate and quotation workflows remain separate and unchanged.
- Automated tests cover public data filtering, checkout validation, price tampering, stock concurrency, duplicate submissions and access control.

## 10. Decisions still required before implementation

- Whether displayed prices include VAT or show VAT separately.
- Initial product categories, sale units and minimum quantities.
- Whether stock is tracked as exact quantities or availability-only for the first release.
- Delivery fee rules and serviceable districts/areas.
- Initial payment methods and verified merchant/payment details.
- Whether customer order tracking is via private token link, OTP, or staff-assisted phone lookup.

Do not invent retail prices, stock counts, delivery charges, bank details or payment credentials. Mark unknown product data as pending Owner entry.
