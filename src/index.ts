import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import { initializeApp, cert } from 'firebase-admin/app';

// ---------------------------------------------------------------------------
// Firebase Admin — initialise once at startup
// ---------------------------------------------------------------------------
initializeApp({
  credential: cert({
    projectId: process.env.FIREBASE_PROJECT_ID,
    clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
    // Replace escaped newlines that often appear when pasting PEM keys into .env
    privateKey: process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, '\n'),
  }),
});

// ---------------------------------------------------------------------------
// Routes
// ---------------------------------------------------------------------------
import syncRouter from './routes/sync';
import authRouter from './routes/auth';
import { verifyFirebaseToken } from './auth/middleware';

const app = express();
const PORT = process.env.PORT ?? 3000;

app.use(cors());
app.use(express.json());

// Health check — unauthenticated
app.get('/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Auth endpoints (Firebase authenticated)
app.use('/auth', verifyFirebaseToken, authRouter);

// Sync endpoints (WatermelonDB protocol)
app.use('/sync', syncRouter);

app.listen(PORT, () => {
  console.log(`[mealko-server] Listening on port ${PORT}`);
});

export default app;
