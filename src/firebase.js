import { initializeApp } from 'firebase/app'
import { getFirestore } from 'firebase/firestore'

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
}

export const firebaseConfigValid = Object.values(firebaseConfig).every(Boolean)

export const firebaseApp = firebaseConfigValid ? initializeApp(firebaseConfig) : null
export const db = firebaseApp ? getFirestore(firebaseApp) : null

if (!firebaseConfigValid) {
  // eslint-disable-next-line no-console
  console.warn(
    'Firebase env vars are missing. Create a .env file with VITE_FIREBASE_* values to enable voting.',
  )
}

// #region agent log
fetch('http://127.0.0.1:7242/ingest/5e1b3999-6d8a-4d1f-a87f-6bd9f2a4d0da', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    sessionId: 'debug-session',
    runId: 'run1',
    hypothesisId: 'H2',
    location: 'src/firebase.js:1',
    message: 'firebase_init',
    data: {
      firebaseConfigValid,
      projectId: firebaseConfig.projectId ? String(firebaseConfig.projectId) : null,
    },
    timestamp: Date.now(),
  }),
}).catch(() => {})
// #endregion


