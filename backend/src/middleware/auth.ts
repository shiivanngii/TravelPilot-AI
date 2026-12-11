import crypto from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';
import { config } from '../config.js';
import { getDb } from '../database/db.js';

export const SESSION_COOKIE_NAME = 'tp_session';
const SESSION_TTL_MS = 24 * 60 * 60 * 1000;

export interface AuthenticatedRequest extends Request {
  ownerId?: string;
}

function hashToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

function constantTimeMatch(provided: string, expected: string): boolean {
  if (!provided || !expected) return false;
  const a = Buffer.from(provided, 'utf8');
  const b = Buffer.from(expected, 'utf8');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export function createSession(ownerId = 'local-owner'): { token: string; expiresAt: string } {
  const token = crypto.randomBytes(32).toString('hex');
  const tokenHash = hashToken(token);
  const now = new Date();
  const expiresAt = new Date(now.getTime() + SESSION_TTL_MS).toISOString();

  const db = getDb();
  db.prepare(
    'INSERT INTO sessions (token_hash, owner_id, created_at, expires_at) VALUES (?, ?, ?, ?)'
  ).run(tokenHash, ownerId, now.toISOString(), expiresAt);

  return { token, expiresAt };
}

export function deleteSession(token: string): void {
  const db = getDb();
  db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(hashToken(token));
}

export function verifySessionToken(token: string): { ownerId: string } | null {
  if (!token) return null;
  const db = getDb();
  const row = db
    .prepare('SELECT owner_id, expires_at FROM sessions WHERE token_hash = ?')
    .get(hashToken(token)) as { owner_id: string; expires_at: string } | undefined;

  if (!row) return null;
  if (row.expires_at < new Date().toISOString()) {
    db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(hashToken(token));
    return null;
  }
  return { ownerId: row.owner_id };
}

export function verifyApiKey(providedKey: string): boolean {
  if (!config.appApiKey) return false;
  return constantTimeMatch(providedKey.trim(), config.appApiKey);
}

export function requireAuth(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  const cookieToken = req.cookies?.[SESSION_COOKIE_NAME];
  if (typeof cookieToken === 'string') {
    const session = verifySessionToken(cookieToken);
    if (session) {
      req.ownerId = session.ownerId;
      next();
      return;
    }
  }

  const headerKey = req.header('x-api-key');
  if (typeof headerKey === 'string' && verifyApiKey(headerKey)) {
    req.ownerId = 'local-owner';
    next();
    return;
  }

  res.status(401).json({
    error: 'unauthorized',
    message: 'Authentication required. Sign in with your local APP_API_KEY.',
  });
}
