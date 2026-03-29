import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { Database } from '../database/db.js';

interface JwtPayload {
  userId: number;
  email: string;
  role: string;
}

export const authenticateToken = (req: Request, res: Response, next: NextFunction) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];
  const url = req.url;

  console.log('[Middleware authenticateToken]', { url, hasToken: !!token });

  if (!token) {
    console.log('[Middleware authenticateToken] No token found, returning 401');
    return res.status(401).json({ error: 'Access token required' });
  }

  try {
    const jwtSecret = process.env.JWT_SECRET || 'fallback-secret';
    const decoded = jwt.verify(token, jwtSecret) as JwtPayload;
    console.log('[Middleware authenticateToken] Token valid, userId:', decoded.userId);
    (req as any).user = decoded;
    next();
  } catch (error: any) {
    console.log('[Middleware authenticateToken] Token verification failed:', error.message);
    return res.status(403).json({ error: 'Invalid or expired token' });
  }
};

export const authorizeRoles = (...roles: string[]) => {
  return (req: Request, res: Response, next: NextFunction) => {
    const user = (req as any).user;
    if (!user || !roles.includes(user.role)) {
      return res.status(403).json({ error: 'Insufficient permissions' });
    }
    next();
  };
};

export const getCurrentUser = async (req: Request) => {
  const userId = (req as any).user?.userId;
  if (!userId) return null;

  return await Database.findById('users', userId);
};
