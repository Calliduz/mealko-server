import { Router } from 'express';
import { db } from '../db/client';
import { users } from '../db/schema';
import { eq } from 'drizzle-orm';

const router = Router();

// POST /auth/provision — Provision user row in Neon Postgres on first sign-up/login
router.post('/provision', async (req, res) => {
  const userId = req.userId;
  const email = req.userEmail || req.body.email;
  const displayName = req.userDisplayName || req.body.displayName;

  if (!userId) {
    res.status(401).json({ error: 'Unauthorized: User ID not found' });
    return;
  }

  if (!email) {
    res.status(400).json({ error: 'Bad Request: Email is required' });
    return;
  }

  try {
    // Check if user already exists
    const [existingUser] = await db.select().from(users).where(eq(users.id, userId));

    if (existingUser) {
      res.status(200).json({ user: existingUser });
      return;
    }

    // Insert new user
    const [newUser] = await db
      .insert(users)
      .values({
        id: userId,
        email,
        displayName,
      })
      .returning();

    res.status(201).json({ user: newUser });
  } catch (error) {
    console.error('[auth] Error provisioning user:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// GET /auth/me — Return current user's profile
router.get('/me', async (req, res) => {
  const userId = req.userId;

  if (!userId) {
    res.status(401).json({ error: 'Unauthorized: User ID not found' });
    return;
  }

  try {
    const [user] = await db.select().from(users).where(eq(users.id, userId));

    if (!user) {
      res.status(404).json({ error: 'User not found' });
      return;
    }

    res.json({ user });
  } catch (error) {
    console.error('[auth] Error getting user profile:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// GET /auth/test — Protected test endpoint
router.get('/test', (req, res) => {
  res.json({ ok: true, userId: req.userId });
});

export default router;
