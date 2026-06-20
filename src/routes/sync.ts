import { Router, Request, Response } from 'express';
import { verifyFirebaseToken } from '../auth/middleware';

// ---------------------------------------------------------------------------
// WatermelonDB Sync endpoints
// Implements the pull/push protocol that WatermelonDB's synchronize() expects.
// Full implementation comes in Phase 3.
// ---------------------------------------------------------------------------

const router = Router();

// All sync routes require a valid Firebase token
router.use(verifyFirebaseToken);

/**
 * GET /sync/pull
 * Returns changes from the server since lastPulledAt.
 * WatermelonDB calls this on every sync.
 */
router.get('/pull', async (req: Request, res: Response) => {
  const lastPulledAt = req.query.lastPulledAt
    ? Number(req.query.lastPulledAt)
    : null;

  // TODO (Phase 3): query Neon via Drizzle, scoped to req.userId
  // Return format must match WatermelonDB's SyncPullResult shape
  res.json({
    changes: {},
    timestamp: Date.now(),
  });
});

/**
 * POST /sync/push
 * Accepts client changes and applies them to Neon.
 */
router.post('/push', async (req: Request, res: Response) => {
  const { lastPulledAt, changes } = req.body;

  // TODO (Phase 3): apply changes from req.body.changes, scoped to req.userId
  res.status(200).json({ ok: true });
});

export default router;
