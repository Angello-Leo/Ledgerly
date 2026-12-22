# Ledgerly — Personal Budget Planner

A clean, personal budget planner for one person. Built with **Svelte 5**, **Vite**, and
**IndexedDB** — no backend, no accounts, nothing leaves your browser.

## Features

- **Dashboard** — spending at a glance: spent, budget left, projected next month, top
  categories, and the spending trend with a seasonal-forecast projection.
- **Expenses** — every transaction in one place, filter by month, category, or note;
  add, edit, and delete inline.
- **Analytics** — category breakdown (donut), daily spend, weekday patterns, top merchants.
- **Budget** — monthly income, per-category limits with live progress bars, over-budget
  alerts, and an ML-powered **“Suggest from history”** button that proposes limits from
  your own forecasts.
- **Insights (ML)** — a lightweight, dependency-free forecasting engine:
  - seasonal (Holt-Winters-style) projection of next month’s spend, with a confidence
    interval and method noted honestly in the UI;
  - per-category forecasts (“where you’ll overspend”);
  - recurring-charge detection;
  - statistical anomaly detection.
- **Settings** — your name, currency, monthly income, light/dark theme, JSON export,
  sample-data loader, and a one-click reset.

## Getting started

```bash
npm install
npm run dev
```

Then open the URL Vite prints (usually http://localhost:5173/). On first run, the app
asks you to set your name/currency/income and can load realistic sample data so you can
see the analytics and Insights populated.

## Commands

| Command             | What it does                              |
| ------------------- | ----------------------------------------- |
| `npm run dev`       | Dev server with hot reload                |
| `npm run build`     | Production build into `dist/`             |
| `npm run preview`   | Serve the production build locally        |

## How it works

- **Storage** — all data (transactions, budgets, settings) lives in the browser’s
  IndexedDB. Nothing is uploaded. Use **Settings → Export** to download a JSON backup,
  or **Clear all data** to reset.
- **Analytics** — monthly/category/weekday/daily aggregates computed in
  `src/lib/analytics.js`.
- **Machine learning** — `src/lib/ml.js` is a small, honest forecasting layer:
  seasonal indices over a linear trend fit, a confidence interval from residual
  spread, anomaly detection with a `z`-score, and a rule-based recurring-charge
  detector. It degrades gracefully to a simple average until there’s enough history.
- **Themes** — a dedicated light and dark mode via `[data-theme]` on `<html>`; the
  preference is saved to `localStorage` and follows the OS on first run.

## Project structure

```
src/
  lib/
    store.svelte.js   reactive app store (single source of truth)
    db.js             tiny promise-based IndexedDB wrapper
    categories.js     categories + colors
    format.js         currency symbols/locales, formatters
    date.js           month-key helpers (YYYY-MM)
    analytics.js      aggregates for dashboards & charts
    ml.js             forecasting / anomaly / recurring / insights engine
    theme.svelte.js   theme state (light/dark)
    components/       Nav, Modal, charts, lists, toggles
    views/            Dashboard, Expenses, Analytics, Budget, Insights, Settings
  app.css             design tokens, layout, cards, charts (light + dark)
  main.js             entry point
index.html
```

## Notes

- Amounts are stored in the chosen base currency and displayed via the selected
  display currency’s symbol and locale.
- The app is intentionally dependency-light: Svelte + Vite only. The charts are hand-
  drawn SVG — no chart library.
