import { Request, Response, NextFunction } from 'express';
import { getAuth } from 'firebase-admin/auth';
import { mockUsers } from './mockUsers';

// Extend Express Request to carry the verified Firebase user ID
declare global {
  namespace Express {
    interface Request {
      userId?: string;
      userEmail?: string;
      userDisplayName?: string;
    }
  }
}

export async function verifyFirebaseToken(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  const authHeader = req.headers.authorization;

  if (!authHeader?.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Missing or malformed Authorization header' });
    return;
  }

  const idToken = authHeader.split('Bearer ')[1];

  // Dev/Test Mock Auth Bypass
  if (process.env.ALLOW_MOCK_AUTH === 'true' && idToken.startsWith('mock-user-')) {
    const mockUser = mockUsers.find((u) => u.uid === idToken);
    if (mockUser) {
      req.userId = mockUser.uid;
      req.userEmail = mockUser.email;
      req.userDisplayName = mockUser.name;
      next();
      return;
    }
  }

  try {
    const decoded = await getAuth().verifyIdToken(idToken);
    req.userId = decoded.uid;
    req.userEmail = decoded.email;
    req.userDisplayName = decoded.name;
    next();
  } catch (err) {
    console.error('[auth] Token verification failed:', err);
    res.status(401).json({ error: 'Invalid or expired token' });
  }
}

