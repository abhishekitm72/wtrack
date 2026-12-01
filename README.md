# wtrack

Full-stack TypeScript web application optimized as an iOS Safari Home Screen Web App (PWA) for iPhone (including iPhone 17 safe areas and Dynamic Island):

- **Frontend (`wtrack-frontend`):** React, TypeScript, Vite, and [Material UI (MUI)](https://mui.com/material-ui/all-components/)
- **Backend (`wtrack-backend`):** Node.js, Express, and TypeScript

## Project Structure

```text
wtrack/
├── wtrack-frontend/   # React + TypeScript + MUI frontend (Vite, iOS PWA-ready)
└── wtrack-backend/    # Node.js + Express + TypeScript backend
```

## Getting Started

1. Install dependencies:
   ```bash
   npm install
   ```

2. Create a local environment file for the backend (optional, defaults are provided):
   ```bash
   cp wtrack-backend/.env.example wtrack-backend/.env
   ```

3. Start both frontend and backend in development mode:
   ```bash
   npm run dev
   ```
   - Frontend: `http://localhost:5173` (and LAN IP for testing on iPhone)
   - Backend: `http://localhost:5000` (proxied from the frontend under `/api`)

## iPhone Add to Home Screen

Open the deployed site in Safari on iPhone → tap **Share** → select **Add to Home Screen** → enable **Open as Web App** (if shown) → tap **Add**.

The frontend includes:
- Standalone iOS web app meta tags (`apple-mobile-web-app-capable`, `black-translucent` status bar, `viewport-fit=cover`)
- Web App Manifest (`public/manifest.webmanifest`) and opaque PNG `apple-touch-icon.png` (`180x180`) + PWA icons (`192x192`, `512x512`)
- Safe-area inset handling (`env(safe-area-inset-*)`) for Dynamic Island and Home Indicator
- 44px+ Apple HIG touch targets and 16px input font sizing to prevent Safari auto-zoom

## Available Scripts

- `npm run dev` — Run both backend and frontend concurrently
- `npm run dev:frontend` — Run only the React frontend
- `npm run dev:backend` — Run only the Node.js backend
- `npm run build` — Build both backend and frontend for production
- `npm run typecheck` — Run TypeScript type checking across both workspaces
