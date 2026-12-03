# wtrack

Offline-first workout, meal and body-stats tracker built as an iOS Safari Home Screen Web App (PWA).
All data is stored locally on the device in IndexedDB (via Dexie) — there is no backend.

- **Stack:** React, TypeScript, Vite, [Material UI (MUI)](https://mui.com/material-ui/all-components/), Dexie

## Project Structure

```text
wtrack/
└── wtrack-frontend/   # React + TypeScript + MUI app (Vite, PWA, offline service worker)
```

## Getting Started

```bash
npm install
npm run dev
```

The dev server runs at `http://localhost:5173` (also exposed on your LAN IP for testing on iPhone).

## Deployment (Vercel)

- **Root Directory:** `wtrack-frontend`
- **Framework Preset:** Vite
- **Build Command:** `npm run build`
- **Output Directory:** `dist`

`wtrack-frontend/vercel.json` provides the SPA rewrite and cache headers for the service worker, manifest and hashed assets.

## iPhone Add to Home Screen

Open the deployed site in Safari on iPhone → tap **Share** → select **Add to Home Screen** → enable **Open as Web App** (if shown) → tap **Add**.

## Available Scripts

- `npm run dev` — Start the Vite dev server
- `npm run build` — Type-check and build for production
- `npm run preview` — Preview the production build locally
- `npm run typecheck` — Run TypeScript type checking
