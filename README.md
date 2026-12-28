# Ledgerly — Personal Budget Planner

A clean, private budget planner. Built with **Svelte 5**, **Vite**, and **IndexedDB**, with
sign-in and sync through **Supabase**. Only people the owner has added can use it; everyone
else sees a private-project screen with a button to email the owner. This website is heavily
aided and utilized the use of Artificial Intelligence Agents. 

Checkout this link for more details and a tutorial:
https://angello-leo.github.io/Welcome_to_Ledgerly/

## Copyright and license

**Copyright © 2026 Angello Leo. All rights reserved.**

Ledgerly is **proprietary software**, not open source. The source code in this
repository is published for **viewing and reference only**. No license is
granted to use, copy, modify, fork, redistribute, sublicense, or create
derivative works from any part of the code, designs, branding, or documentation.

If you want to use Ledgerly or build something with it, ask first:
**gellovisto@gmail.com**.

Unauthorized copying, reproduction, distribution, or use of this project or its
code is a violation of applicable copyright law and may result in civil action,
criminal liability, and DMCA or equivalent takedown notices. Angello Leo
actively monitors for unauthorized use.

The full terms are in [`LICENSE`](LICENSE). The app also shows an attribution
and copyright notice in its footer on every page.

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
  and a one-click reset.
- **Sync** — sign in on each device to see the same transactions, budgets and settings. The
  app syncs as soon as you open it, and shows a **Sync now** popup if it falls out of sync.
  Once signed in, a device works offline and catches up when you reconnect.
- **Private access** — no sign-ups. The owner adds and removes people in Supabase, and each
  person sees only their own data. The side menu shows the name from their profile.

  ## Changelog
See [CHANGELOG.md](CHANGELOG.md) for all updates.

## Getting started

```bash
npm install
npm run dev
```

Then open the URL Vite prints (usually http://localhost:5173/) and sign in. A new account
is asked for a name, currency and income, then starts empty — the analytics and Insights fill
in as you add your own transactions.

## Access and sync

The settings are in `.env`. Everything in it is public, because it ships in the website's
JavaScript:

| Variable                        | What it is                                           |
| ------------------------------- | ---------------------------------------------------- |
| `VITE_SUPABASE_URL`             | The Supabase project                                 |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Its publishable key                                  |
| `VITE_CONTACT_EMAIL`            | Where the **Email the owner** button sends people    |

Without the two Supabase values the app runs as a local planner: no sign-in, no sync.

**Add someone:** in the Supabase dashboard, open **Authentication → Users → Add user →
Create new user**, enter their email and a long password, and keep **Auto Confirm User**
checked. Give them the password. New sign-ups are turned off, so this is the only way in.
(The app has no screen for invite or password-reset emails.)

**Remove someone:** delete the user on the same page. This also deletes their online data,
and their devices lock the next time they open the site with a connection. Export from their
**Settings** first if the data should be kept.

**Forgotten password:** there's no reset screen. Don't delete and re-add the person, which
deletes their data. Set a new password in the dashboard's **SQL Editor** instead:

```sql
update auth.users
set encrypted_password = extensions.crypt('a-new-long-password', extensions.gen_salt('bf'))
where email = 'person@example.com';
```

The private screen keeps visitors out of the planner, but like any website its code can be
downloaded by anyone. The source is published for reference only — reuse requires written
permission (see [Copyright and license](#copyright-and-license)). The data itself is
protected by the database: row level security limits each account to its own rows.

The database setup is in `supabase/migrations/`; apply the files in order to a new project.

Free Supabase projects pause after a week without use. Signed-in devices keep working while
paused, but nobody can sign in; restore the project in the dashboard to resume.

## Commands

| Command             | What it does                              |
| ------------------- | ----------------------------------------- |
| `npm run dev`       | Dev server with hot reload                |
| `npm run build`     | Production build into `dist/`             |
| `npm run preview`   | Serve the production build locally        |

## How it works

- **Storage** — all data (transactions, budgets, settings) lives in the browser’s
  IndexedDB, so the app works without a connection. Each account that signs in on a device
  gets its own database there. Use **Settings → Export** to download a JSON backup, or
  **Clear all data** to reset (this clears every device signed in to that account).
- **Access** — `src/lib/sync.svelte.js` shows the private screen until someone signs in.
  A device remembers who signed in, so it opens without a connection; signing out, or the
  server no longer accepting the account, locks it again.
- **Sync** — the same file sends local changes to Supabase and fetches changes made
  elsewhere: on opening, after edits, on reconnecting or returning to the tab, live while
  open, and every minute as a fallback. The newest change to an item wins, and deletions are
  kept as markers so they reach every device. The theme stays per device.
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
    sync.svelte.js    sign-in, access and sync with Supabase
    categories.js     categories + colors
    format.js         currency symbols/locales, formatters
    date.js           month-key helpers (YYYY-MM)
    analytics.js      aggregates for dashboards & charts
    ml.js             forecasting / anomaly / recurring / insights engine
    theme.svelte.js   theme state (light/dark)
    components/       Nav, Modal, charts, lists, toggles, private screen, sync popup
    views/            Dashboard, Expenses, Analytics, Budget, Insights, Settings
  app.css             design tokens, layout, cards, charts (light + dark)
  main.js             entry point
supabase/migrations/  database tables and access rules
index.html
```

## Notes

- Amounts are stored in the chosen base currency and displayed via the selected
  display currency’s symbol and locale.
- The app is intentionally dependency-light: Svelte, Vite and the Supabase client. The
  charts are hand-drawn SVG — no chart library.
