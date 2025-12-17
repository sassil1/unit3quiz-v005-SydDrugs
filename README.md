# Drug Overdose Dashboard (Vite + React)

Single-page dashboard that loads the CDC/Data.gov overdose CSV, charts trends by drug over time, and includes Firestore-backed voting with live totals.

## Local dev

```bash
npm install
npm run dev
```

## Firebase setup (voting)

1. In the Firebase console, create a **Web App** inside your Firebase project (this generates the config values).
2. Create a root `.env` file (do not commit it) with:

```bash
VITE_FIREBASE_API_KEY=...
VITE_FIREBASE_AUTH_DOMAIN=...
VITE_FIREBASE_PROJECT_ID=...
VITE_FIREBASE_STORAGE_BUCKET=...
VITE_FIREBASE_MESSAGING_SENDER_ID=...
VITE_FIREBASE_APP_ID=...
```

3. Restart the dev server after changing `.env`.

Firestore collections used:
- `meta/votes` (single doc for totals)
- `voteEvents/*` (one doc per vote cast)

## Deploy (Firebase Hosting)

This repo is configured to deploy the Vite build output (`dist/`) and rewrite all routes to `index.html` (SPA).

```bash
npm run build
firebase deploy
```
