import type { NextFunction, Request, Response } from 'express';
import { env } from '../config/env';
import { ApiError } from '../utils/ApiError';

const SAFE = new Set(['GET', 'HEAD', 'OPTIONS']);

/**
 * Baseline CSRF protection (in addition to SameSite=Lax cookies + strict CORS):
 * state-changing requests must come from the configured frontend origin.
 * Browsers always send Origin on cross-site POST/PUT/PATCH/DELETE requests.
 */
export function originCheck(req: Request, _res: Response, next: NextFunction) {
  if (SAFE.has(req.method)) return next();
  const allowed = new URL(env.FRONTEND_URL).origin;
  const origin = req.get('origin');
  if (origin) {
    if (origin !== allowed && origin !== new URL(env.API_PUBLIC_URL).origin) {
      return next(ApiError.forbidden('Request origin not allowed'));
    }
    return next();
  }
  const referer = req.get('referer');
  if (referer) {
    try {
      const refOrigin = new URL(referer).origin;
      if (refOrigin !== allowed && refOrigin !== new URL(env.API_PUBLIC_URL).origin) {
        return next(ApiError.forbidden('Request origin not allowed'));
      }
    } catch {
      return next(ApiError.forbidden('Request origin not allowed'));
    }
  }
  // No Origin/Referer: non-browser client (curl, server-to-server). Cookies are not sent
  // cross-site by browsers in that case, so this is not a CSRF vector.
  next();
}
