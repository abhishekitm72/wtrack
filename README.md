# wtrack

Offline-first workout, meal and body-stats tracker built as an iOS Safari Home Screen Web App (PWA).

All data is read and written locally on the device in IndexedDB (via Dexie), so the app works without a connection. When signed in, it syncs with a small backend (Vercel serverless functions + MongoDB Atlas) so data survives a new device or a reinstall.

- **Frontend:** React, TypeScript, Vite, [Material UI (MUI)](https://mui.com/material-ui/all-components/), Dexie
- **Backend:** Vercel serverless functions (Node, TypeScript), MongoDB Atlas
- **Auth:** email + password, optional Google Sign-In; session kept in an HTTP-only cookie (30 days)

## How it fits together

```text
React app ──reads/writes──▶ IndexedDB (Dexie, on the device)
    │
    └── when signed in, syncs ──▶ /api/* (Vercel functions) ──▶ MongoDB Atlas
```

- The app opens from local data, even offline. A signed-in user is remembered on the device, and the session is confirmed in the background when the network is available.
- Sync runs after sign-in, on app start, and whenever the app comes back online or to the foreground (at most every 30 seconds). If it fails, a notice with **Retry** appears; if the session has expired, the app returns to sign-in and keeps the local data.
- Local data belongs to the account that last used it on the device. If a different account signs in, that data is cleared first.

### How sync resolves changes

Every record (an exercise, a food, a workout set, a meal slot…) syncs on its own:

- **Upload:** records changed since the last upload started (device clock), plus deletions.
- **Download:** records the server stored since the last download. The server stamps every write with its own time (`syncedAt`), so a change made offline on another device is never missed.
- **The same record changed on two devices:** the newer edit (`updatedAt`) wins, on the server and on each device.
- **Deletions** are kept on the server as `deleted: true` markers, so they reach other devices. An edit made after a deletion brings the record back.
- **Two devices opening the same day:** a day's workout, its planned exercises, the day's meal log and its planned meals get ids made from the date (`ws-2026-12-10`), so both devices create the *same* records instead of duplicates. A record nobody has edited yet (`updatedAt === createdAt`) always gives way to an edited one, so opening the app on a second device never undoes what you logged on the first. Sets and extra items logged on both devices are all kept.
- **Starter library:** every account gets a starter set of exercises (all body parts) and common Indian foods, once, after its first successful sync (`src/database/repositories/starterLibrary.repository.ts`). Items the user already has under the same name (ignoring case, spacing, punctuation and a plural ending) are skipped. Items get ids from their names (`starter-food-paneer`), so two devices adding them at once make one copy. A marker on the profile (`starterLibraryAddedAt`) stops it from running again, so deleted items stay deleted; the server keeps the marker whichever copy of the profile wins.

Server-side rules live in `api/_lib/syncStore.ts`; the client side in `src/services/sync.service.ts`. Data stored by the previous sync design (one nested document per day) is moved to the new layout the first time each user syncs (`api/_lib/syncLegacy.ts`).

### Backend safeguards

- Login is limited to 10 attempts per email and 30 per IP every 15 minutes; registration to 10 per IP per hour (stored in MongoDB, so the limit holds across serverless instances).
- Sync uploads are validated: server-owned fields (`userId`, `syncedAt`, `deleted`, …) are ignored, MongoDB operator keys are refused, and sizes are capped.
- Unexpected errors return a generic message; the details go to the Vercel function logs.

## Project Structure

```text
wtrack/
└── wtrack-frontend/
    ├── api/                  # Backend: Vercel serverless functions
    │   ├── _lib/             #   shared helpers (MongoDB, sessions, sync rules, validation, rate limits)
    │   ├── auth/             #   register, login, logout, me, Google OAuth
    │   └── sync.ts           #   GET = download changes, POST = upload changes
    ├── src/
    │   ├── database/         # Dexie schema and repositories (all local reads/writes)
    │   ├── services/         # sync.service.ts: builds uploads, applies downloads
    │   ├── context/          # AuthContext (session + sync triggers), ThemeContext
    │   └── features/         # pages: today, split, exercises, meals, you, profile, auth
    ├── vite.config.ts        # also builds the offline service worker and runs api/ in dev
    └── vercel.json           # SPA rewrite and cache headers
```

## Getting Started

```bash
npm install
npm run dev
```

`npm run dev` serves the app **and** the `api/` functions at `http://localhost:5173` (also exposed on your LAN IP for testing on iPhone).

### Development sign-in

In development the login page is pre-filled with `stackmax` / `stackmax` (from `wtrack-frontend/.env.development`), so one click on **Log in** signs you in. No setup is needed:

- That account is answered by `wtrack-frontend/dev/devLogin.ts`, which only the local dev server runs. It sits outside `api/`, so Vercel never deploys it, and the account has no password stored, so the production login can't sign into it.
- Production builds never read `.env.development`, so the production login page and sign-in work exactly as before.
- Without a database, you're signed in and the app runs on local data; cloud sync reports that it is off. To turn sync on locally, add your settings to `wtrack-frontend/.env.local`:

```bash
cp wtrack-frontend/.env.example wtrack-frontend/.env.local   # then fill in the values
```

| Variable | Required | Purpose |
| --- | --- | --- |
| `MONGODB_URI` | yes on Vercel; locally only for cloud sync | MongoDB Atlas connection string |
| `MONGODB_DB_NAME` | no | Database name (default `wtrack`; `wtrack-dev` in development, set by `.env.development` — override it in `.env.development.local`) |
| `JWT_SECRET` | yes on Vercel | Signs session cookies; at least 16 characters, use a long random value. Locally, a random secret is made once per machine when it isn't set |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | no | Enables Google Sign-In |

For Google Sign-In locally, add `http://localhost:5173/api/auth/google/callback` as an authorized redirect URI in the Google Cloud console.

## Deployment (Vercel)

- **Root Directory:** `wtrack-frontend`
- **Framework Preset:** Vite
- **Build Command:** `npm run build`
- **Output Directory:** `dist`
- **Environment Variables:** the ones in the table above, set in the Vercel project settings
- **Google redirect URI:** `https://<your-vercel-domain>/api/auth/google/callback`

Vercel deploys each file in `wtrack-frontend/api/` as a serverless function (files and folders starting with `_` are not exposed). `wtrack-frontend/vercel.json` provides the SPA rewrite and cache headers for the service worker, manifest and hashed assets.

## iPhone Add to Home Screen

Open the deployed site in Safari on iPhone → tap **Share** → select **Add to Home Screen** → enable **Open as Web App** (if shown) → tap **Add**.

## Available Scripts

- `npm run dev` — Start the Vite dev server with the API functions
- `npm run build` — Type-check and build for production
- `npm run preview` — Preview the production build locally (frontend only)
- `npm run typecheck` — Run TypeScript type checking for the app and the API
