import type { Request, Response, NextFunction } from 'express';
import type { DecodedIdToken } from 'firebase-admin/auth';
import { adminAuth } from '../lib/firebase-admin.ts';
import { getOrCreateUser, type DbUser } from '../db/users.ts';

export interface AuthRequest extends Request {
  user?: DecodedIdToken;
  dbUser?: DbUser;
}

export const requireAuth = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Unauthorized: Missing token', detail: 'Please sign in to continue.' });
    return;
  }

  const token = authHeader.slice('Bearer '.length).trim();
  if (!token) {
    res.status(401).json({ error: 'Unauthorized: Empty token', detail: 'Please sign in to continue.' });
    return;
  }

  try {
    const decoded = await adminAuth.verifyIdToken(token);
    req.user = decoded;

    const displayParts = (decoded.name || '').trim().split(/\s+/);
    const dbUser = await getOrCreateUser(decoded.uid, decoded.email ?? '', {
      firstName: displayParts[0] || '',
      lastName: displayParts.slice(1).join(' ') || '',
      avatar: decoded.picture || '',
    });
    req.dbUser = dbUser;
    next();
  } catch (error) {
    console.error('Auth verification error:', error);
    res.status(401).json({ error: 'Unauthorized: Invalid token', detail: 'Your session expired. Please sign in again.' });
  }
};

export const requireVendor = (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): void => {
  if (!req.dbUser) {
    res.status(401).json({ error: 'Unauthorized' });
    return;
  }
  if (req.dbUser.role !== 'vendor' && req.dbUser.role !== 'admin') {
    res.status(403).json({ error: 'Forbidden: Vendor account required.' });
    return;
  }
  next();
};
