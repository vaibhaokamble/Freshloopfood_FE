# FreshLoop frontend

React JavaScript and Vite provide dashboard, catalog, receiving, inventory, sales, waste and risk review screens connected to the Spring Boot API and PostgreSQL records.

## Start locally

Start the backend with its database environment variables set. Then open PowerShell in this frontend folder.

```powershell
npm.cmd ci
npm.cmd run dev
```

Open the Local URL printed by Vite. The default is http://127.0.0.1:5173. Vite forwards /api requests to http://localhost:8080, so frontend requests use the same origin during development.

For a backend on another port, set the target before starting Vite.

```powershell
$env:FRESHLOOP_API_TARGET = 'http://localhost:8081'
npm.cmd run dev
```

## Folder structure and request flow

- src/app contains the workspace layout and catalog view state.
- src/features/products contains the product form, detail view and product API functions.
- src/features/suppliers contains the supplier form and supplier API functions.
- src/features/inventory contains receiving entry/review, batch listing, batch detail/history and inventory API functions.
- src/features/sales contains sale entry/review, immutable confirmation/detail, filtered history and sales API functions.
- src/features/waste contains disposal entry/confirmation, cost snapshots, retry recovery, history/detail and waste API functions.
- src/features/risk contains manual analysis, generation status, filtered snapshots and calculation details.
- src/features/dashboard contains the store overview and dashboard API function.
- src/shared/formatters contains the common INR currency formatter.
- src/shared/api contains the HTTP client and API error handling.
- src/shared/hooks contains the catalog fetching and search debounce hooks.
- src/shared/components contains shared form fields and the modal drawer.
- src/styles.css defines typography, layout, responsive rules and interaction states.

A form keeps unsaved values in React, calls its feature API function, and sends JSON through the shared HTTP client. Spring Boot validates and saves the request. The client unwraps ApiResponse.data. A successful write refreshes the catalog and counts from the server. API fieldErrors appear beside the appropriate input.

## Implemented screens

Dashboard opens first and reads `GET /api/v1/dashboard`. Its near-expiry stock area links to inventory; compact alert, batch and product rows link to their owning screens. Saved sales and waste costs are shown separately from the latest estimated retail exposure. The waste range can be changed with inclusive dates. Missing or stale analysis is explained in place. The layout follows a FreshLoop-specific unslop pass: one stock decision focal area, quiet operational rows and ledger-style money values, using charcoal, ivory, copper and taupe. V010 is required for the scheduled trigger. On 5 December 2026, the backend disposable PostgreSQL suite passed 88 tests, the frontend production build and three risk formatter tests passed. Isolated HTTP/browser QA showed one near-expiry batch and alert, ₹60.00 sales, ₹22.00 waste, a prior-day waste filter of ₹0.00 and reset to ₹22.00; alert/inventory links worked and page widths fit 360/768/1280 pixels.

Alert review verification on 5 December 2026: the backend's disposable PostgreSQL suite passed 86 tests, and this frontend passed its production build plus three risk formatter tests. Connected browser checks showed synthetic near-expiry/blocked alerts, acknowledgment, note-based resolution, immutable review history, state filtering, hidden UUIDs and no document overflow at 360/768/1280 pixels. Temporary QA services were stopped; development data was untouched.

Risk Review runs manual demand analysis and shows the last successful immutable generation. Product/band filters and pagination use the backend. Details explain observed days, historical sales, cumulative FEFO allocations, surplus, band and estimated retail exposure using captured inputs. No complete history is unavailable rather than zero; zero recent sales and low confidence have explicit explanations. Failed/latest attempts and stale snapshots remain distinct, and a failed run preserves published rows. Stockouts/promotions are not corrected by this baseline. Risk percentages retain six-decimal display precision near band boundaries. UUIDs remain internal. Backend V008 is required.

The Alert queue below the estimates shows episodes from the latest successful analysis. Filter by condition type or review state, include past episodes, and open a batch alert to see its detection/review history. Acknowledge or resolve with a required note; a conflict reloads the latest alert before another decision. A resolved condition remains resolved until it clears and later recurs as a new episode. Review does not change stock or price. UUIDs stay internal, including in the detail drawer. Backend V009 is required. Daily scheduling and the dashboard are described above.

Waste records confirmed physical disposal from a chosen product/batch. All products are available, including inactive ones; positive stock may be blocked or expired. Quantity cannot exceed physical balance, OTHER requires a note, and EXPIRED becomes available once expiry is reached. Review explicitly confirms actual disposal. The server captures cost and product/batch facts, and the result links to disposal detail and batch ledger. History includes actor, cost basis, product/date filters and pagination. Leave both dates blank for the rolling server-local default range; applied explicit dates remain fixed. UUIDs stay internal. Network uncertainty freezes the same request/key until Retry same disposal recovers it; App guards navigation and browser unload. Forcing reload discards memory-only retry state. Backend V007 is required.

Sales loads active products, current eligible stock and price. Enter a whole quantity, review and confirm; the server captures price and allocates earliest-expiring eligible batches. The confirmed result shows names, SKU, unit, amount, actor/time and batch allocations without UUIDs. History supports product and inclusive store-local date filters, pagination, refresh and detail. Backend V006 must be applied before use. Known errors preserve form values and refresh availability. An uncertain response freezes its original body/key and offers Retry same sale, guards in-app navigation and warns on browser unload. Pending retry state is memory-only; forcing reload discards it. No sale edit/delete, payment or return flow is implemented. Inventory stock history displays negative Stock sold movements.

Inventory opens a dedicated batch inspection screen. Filter by product, review status and inclusion of empty stock. Physical quantity, review status and computed eligibility have separate labels. Open a batch to block/unblock with a required reason and confirmation. Status reviews show transition, reason, actor and time separately from stock movements. The same controls work from Receive stock. Saving disables drawer dismissal; stale versions or uncertain responses require reloading the latest batch before another review. New inventory components remain under src/features/inventory and share the established charcoal/ivory/copper palette. Restart the backend to apply V005 before using the new review history route.

Product, supplier and received-batch detail drawers show business information without displaying UUIDs. Product details retain SKU, price, unit, status and creation time; supplier details retain contact information and status; batch details retain names, quantities, dates, cost, eligibility and stock history. API UUID fields remain available internally for loading records, edits, deletion and receipt/movement links.

Catalog maintenance adds product editing, activation/deactivation and deletion of unused products/suppliers. Open View on a catalog row, then Edit or Delete. SKU remains read-only; unit becomes read-only after the first receipt. A referenced record cannot be deleted: the server returns a conflict and the confirmation offers Edit & deactivate. Stale product versions preserve the form and require closing/reopening the latest record. Successful changes refresh server lists and counts. Supplier details now load through GET /suppliers/{supplierId}.

Receive stock loads all pages of the product and supplier catalogs, offers active records in the receiving form, and reads the business date from the backend. Each delivery is reviewed before POST /receipts. The request includes a UUID Idempotency-Key. An uncertain network outcome freezes the original payload and key and offers a retry. Known validation errors preserve the form for correction.

Saved batches appear in expiry order below the form. Filter by product, paginate the list, and open a batch to inspect its delivery facts and stock movements. Physical quantity includes expired stock, with eligibility shown separately. Actor labels currently say Local development while Spring Security is deferred.

Products support name/SKU search, active-status filtering, sorting, pagination, creation and detail viewing. A duplicate SKU keeps the form open and shows an inline error.

Suppliers support name search, sorting, pagination, creation, contact editing, contact clearing and deactivation. Editing sends the original version. A version conflict preserves the form, refreshes the list, and asks the user to close and reopen the supplier to review the latest record.

The interface includes loading, empty and backend-error states, a retry action, success notifications, labeled inputs, focus indicators and keyboard-cancellable dialogs. The table scrolls inside its region on narrow screens.

Authentication uses the backend session flow with OTP verification, password recovery, and role-based workspace access. Start the backend and sign in through the frontend before using protected screens.

## Build

```powershell
npm.cmd run build
```

The output is dist. The development proxy belongs to Vite's development server. A production server must forward /api to the backend under the same origin.

The visual design uses charcoal navigation (#292625), ivory surfaces (#fffdfa), copper actions (#a54d31) and warm taupe secondary text (#71645b). Shared CSS variables in src/styles.css define the palette for buttons, focus rings, statuses, tables, forms and notifications. Typography uses DM Sans and Bricolage Grotesque, loaded from Google Fonts with local sans-serif fallbacks.

## Browser verification

Risk Review passed connected browser verification on 5 December 2026 after all 83 backend tests, three frontend formatter tests and the production build passed. Checks covered never-run/manual analysis, exact 24/36 allocation detail, blocked/missing-history/zero-sales states, a deliberately failed generation retaining prior snapshots, stale price change and refreshed 560/840 exposures, product/band/empty filters, hidden UUIDs, persisted reload and 360/768/1280 layouts without horizontal document overflow. Final API checks confirmed calculations and unchanged reconciled stock. Temporary services were stopped; development data was untouched. Alert review, scheduling, dashboard, security and load/component tests remain outside this increment.

Waste verification passed on 4 December 2026 after all 54 backend tests (14 Waste tests) and the frontend production build passed. Browser checks covered two-from-five disposal at 22.00 cost (44.00 total), OTHER-note validation, expired/blocked/inactive stock, deliberate loss of a committed response, same-key recovery and navigation guard, saved detail/ledger links, history product/date/empty states and actor labels, hidden UUIDs and persistence after reload. Three waste events reconciled costs and movement links with balances 3/2/4. Entry/history/detail layouts were inspected at 360, 768 and 1280 pixels without horizontal document overflow. Review gaps in saved links, actor display and rolling default dates were fixed and re-reviewed. Midnight behavior is covered in backend tests and request defaults; the browser was not held open over real midnight. Automated React component/load tests and authentication remain pending.

Sales checks passed on 4 December 2026 after all 40 backend tests (13 sales tests) and the production frontend build passed. Browser checks covered a 50-packet split (40 + 10) at 1500.00, two-tab stock changes with a rejected stale quantity and successful correction, lost committed response recovered through Retry same sale, frozen inputs/navigation guard, zero-stock feedback, product/empty history, immutable detail without visible UUIDs, signed batch ledger and saved history after reload. Five completed sales reconciled allocation sums and batch balances; recovery produced one sale and one deduction. Layouts were visually checked at 360, 768 and 1280 pixels without horizontal document overflow. Isolated services were stopped and development data was untouched. Automated React component tests, load tests, waste and security remain pending.

Inventory inspection/control checks passed on 4 December 2026. The backend suite passed all 27 tests before browser verification. Browser tests covered reason validation and confirmation, block/unblock, separate status reviews and stock movements, a two-tab version conflict, recovery after a committed response was deliberately dropped, product/status filters, unmatched results, empty-stock filter controls and expired stock remaining ineligible after unblock. Quantities and receipt movements stayed unchanged. Layouts fit at 360, 768 and 1280 pixels; the new reason-field helper spacing was corrected and rechecked. Long reasons wrap within the mobile drawer. The final production build passed. Security, eligibility/date filters, sales/waste and automated React component coverage remain later work.

The detail-screen cleanup was checked on 4 December 2026. Before editing the UI, all 19 backend tests passed against disposable PostgreSQL, followed by direct product/supplier/batch detail and 40-unit movement checks. Browser baselines confirmed the three UUID rows. After removal, each rendered detail drawer contained no visible UUID, business fields remained present, the product edit form opened with saved values, supplier deletion confirmation selected the correct name, and stock history still showed +40. Escape restored focus to the supplier View action. All three detail drawers fit at 360 pixels without horizontal overflow, and the production frontend build passed. API/database identifiers were not changed.

Catalog CRUD was checked on 4 December 2026 against disposable PostgreSQL: product name/unit/price editing, immutable SKU, unused product/supplier deletion, supplier detail, referenced deletion conflicts, product deactivation and preserved 40-unit batch history passed. The new delete drawer fit at 360 pixels without horizontal document overflow. The production build passed after formatting. Backend maintenance tests cover stale versions and concurrent operations; new browser version-conflict scenarios and automated React component tests were not executed in this increment.

Browser checks used an isolated PostgreSQL database and synthetic records. Product creation, search, pagination, detail loading, empty filters, duplicate-SKU feedback with retained form values, supplier creation, clearing an email, supplier deactivation and stale-version feedback passed through the running backend. Escape closed a dialog and restored focus to its opening button. The production build passed.

The charcoal/ivory/copper refresh was visually checked at 360, 768 and 1280 pixels. An accessibility label was contained within the scrolling table region to prevent horizontal page overflow. Eight primary text/background color combinations passed a 4.5:1 contrast threshold.

Receiving was checked on 4 December 2026 using an isolated backend and PostgreSQL database. A 40-unit delivery and a 60-unit delivery with separate expiries saved correctly. A test proxy lost the second success response after commit; Retry same receipt recovered it and history showed one +60 movement. Duplicate batch feedback preserved the form, detail/history loaded and saved batches survived page reload. Receiving fit at 360, 768 and 1280 pixels without horizontal page overflow. The production build passed. Automated React component tests and the future receipt/sale/waste journey are not yet implemented.

Restart the updated backend to apply migration V004 before using Receive stock. Unsent receipt/retry state stays in React memory only; avoid leaving or reloading during an unconfirmed submission. Use an authorized signed-in account; actor labels come from the authenticated session or configured local development actor.
Supplier returns are recorded from Inventory → batch details. Choose **Record
supplier return**, enter the physical quantity and reason, review, and confirm.
The current balance is reduced without changing the original receipt or
purchase-order delivery. Uncertain submissions keep the original payload and
request key for retry; stale batches require reloading before another return.
Return history and the signed stock movement appear in the batch drawer.

Products now include an optional **Reorder point**. Set it to the number of
units at which managers should be prompted to replenish stock, or `0` to turn
the prompt off. After the next successful analysis, eligible stock at or below
that point appears as a **Low stock** alert in Risk Review, including eligible
zero-stock batches. Those batches are labeled out of stock rather than showing
a misleading forecast, and the alert detail links directly to Purchase Orders
with the affected product and reorder quantity prefilled for review.
Products may also store a preferred active supplier and default order quantity;
low-stock drafts prefill both when those settings are available, while keeping
the choices editable before submission.
