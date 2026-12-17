import React from "react";
import { createRoot } from "react-dom/client";
import App from "./app/App.jsx";
import "./styles.css";
import "./shared/styles/shell.css";
import "./shared/styles/retail.css";

// This isolated preview is compiled out of production. It never changes auth or API data.
const Root = import.meta.env.DEV && new URLSearchParams(window.location.search).has('design-preview')
  ? React.lazy(() => import('./app/preview/DesignSystemPreview.jsx'))
  : App;

createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <React.Suspense fallback={<p role="status">Opening FreshLoop…</p>}><Root /></React.Suspense>
  </React.StrictMode>,
);
