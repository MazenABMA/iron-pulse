import type { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import type { User } from '@prisma/client';
import { env, isProd } from '../config/env';
import { prisma } from '../config/prisma';
import { ApiError } from '../utils/ApiError';

export const AUTH_COOKIE = 'ip_session';

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      user?: User;
    }
  }
}

interface TokenPayload {
  sub: string;
}

/**
 * remember=true  -> persistent cookie valid for JWT_EXPIRES_IN_DAYS.
 * remember=false -> browser-session cookie; the token itself expires after 1 day.
 */
export function setAuthCookie(res: Response, userId: string, remember = true) {
  const days = remember ? env.JWT_EXPIRES_IN_DAYS : 1;
  const token = jwt.sign({ sub: userId } satisfies TokenPayload, env.JWT_SECRET, {
    expiresIn: `${days}d`,
    algorithm: 'HS256',
  });
  res.cookie(AUTH_COOKIE, token, {
    httpOnly: true,
    secure: isProd,
    sameSite: 'lax',
    path: '/',
    ...(remember ? { maxAge: days * 24 * 60 * 60 * 1000 } : {}),
  });
}

export function clearAuthCookie(res: Response) {
  res.clearCookie(AUTH_COOKIE, { httpOnly: true, secure: isProd, sameSite: 'lax', path: '/' });
}

/**
 * Reads the session cookie (if any) and attaches the user loaded FROM THE DATABASE.
 * The role is never taken from the token or the client — always from the DB row.
 */
export async function loadUser(req: Request, _res: Response, next: NextFunction) {
  const token = req.cookies?.[AUTH_COOKIE];
  if (!token) return next();
  try {
    const payload = jwt.verify(token, env.JWT_SECRET, { algorithms: ['HS256'] }) as TokenPayload;
    const user = await prisma.user.findUnique({ where: { id: payload.sub } });
    if (user) req.user = user;
  } catch {
    // invalid / expired token -> treated as anonymous
  }
  next();
}

export function requireAuth(req: Request, _res: Response, next: NextFunction) {
  if (!req.user) return next(ApiError.unauthorized());
  next();
}

export function requireAdmin(req: Request, _res: Response, next: NextFunction) {
  if (!req.user) return next(ApiError.unauthorized());
  if (req.user.role !== 'ADMIN') return next(ApiError.forbidden());
  next();
}
