# FreshLoop frontend

React JavaScript and Vite provide the product and supplier catalog screens. Both use the existing Spring Boot API and PostgreSQL records.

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
- src/shared/api contains the HTTP client and API error handling.
- src/shared/hooks contains the catalog fetching and search debounce hooks.
- src/shared/components contains shared form fields and the modal drawer.
- src/styles.css defines typography, layout, responsive rules and interaction states.

A form keeps unsaved values in React, calls its feature API function, and sends JSON through the shared HTTP client. Spring Boot validates and saves the request. The client unwraps ApiResponse.data. A successful write refreshes the catalog and counts from the server. API fieldErrors appear beside the appropriate input.

## Implemented screens

Products support name/SKU search, active-status filtering, sorting, pagination, creation and detail viewing. A duplicate SKU keeps the form open and shows an inline error.

Suppliers support name search, sorting, pagination, creation, contact editing, contact clearing and deactivation. Editing sends the original version. A version conflict preserves the form, refreshes the list, and asks the user to close and reopen the supplier to review the latest record.

The interface includes loading, empty and backend-error states, a retry action, success notifications, labeled inputs, focus indicators and keyboard-cancellable dialogs. The table scrolls inside its region on narrow screens.

Security is currently deferred in the backend. This development workspace uses no sign-in flow.

## Build

```powershell
npm.cmd run build
```

The output is dist. The development proxy belongs to Vite's development server. A production server must forward /api to the backend under the same origin.

The visual design uses charcoal navigation (#292625), ivory surfaces (#fffdfa), copper actions (#a54d31) and warm taupe secondary text (#71645b). Shared CSS variables in src/styles.css define the palette for buttons, focus rings, statuses, tables, forms and notifications. Typography uses DM Sans and Bricolage Grotesque, loaded from Google Fonts with local sans-serif fallbacks.

## Browser verification

Browser checks used an isolated PostgreSQL database and synthetic records. Product creation, search, pagination, detail loading, empty filters, duplicate-SKU feedback with retained form values, supplier creation, clearing an email, supplier deactivation and stale-version feedback passed through the running backend. Escape closed a dialog and restored focus to its opening button. The production build passed.

The charcoal/ivory/copper refresh was visually checked at 360, 768 and 1280 pixels. An accessibility label was contained within the scrolling table region to prevent horizontal page overflow. Eight primary text/background color combinations passed a 4.5:1 contrast threshold.
