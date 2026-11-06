// ============================================================================
// AUTHENTICATION & ROLE-BASED ACCESS CONTROL MIDDLEWARE
// Standalone module to avoid circular dependencies between routes and main app.
// ============================================================================

import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { Role } from '@prisma/client';

const getSigningSecret = (name: string, testFallback: string) => {
  const value = process.env[name];
  if (value && value.length >= 32) return value;
  if (process.env.NODE_ENV === 'test') return testFallback;
  throw new Error(`${name} must be configured with at least 32 characters`);
};

export const JWT_SECRET = getSigningSecret('JWT_SECRET', 'test-only-access-token-secret-32-chars');
export const JWT_REFRESH_SECRET = getSigningSecret('JWT_REFRESH_SECRET', 'test-only-refresh-token-secret-32');

declare global {
  namespace Express {
    interface Request {
      user?: {
        id: string;
        role: Role;
        email: string;
        name: string;
        assignedSites?: string[];
        allowedModules?: string[];
        allowedSubtabs?: Record<string, string[]>;
      };
      auditLog?: { action: string; entityType: string; entityId?: string; before?: any };
    }
  }
}

export const authenticateToken = (req: Request, res: Response, next: NextFunction) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];
  if (!token) return res.status(401).json({ error: 'Token required' });

  jwt.verify(token, JWT_SECRET, (err: any, user: any) => {
    if (err) return res.status(403).json({ error: 'Invalid token' });
    req.user = user;
    next();
  });
};

export const requireRole = (roles: Role[]) => {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({ error: `Insufficient permissions. Allowed roles: ${roles.join(', ')}` });
    }
    next();
  };
};
