import type { Request } from 'express';

export function getPagination(req: Request, defaultLimit = 12, maxLimit = 100) {
  const page = Math.max(1, Math.min(10_000, parseInt(String(req.query.page ?? '1'), 10) || 1));
  const limit = Math.max(1, Math.min(maxLimit, parseInt(String(req.query.limit ?? defaultLimit), 10) || defaultLimit));
  return { page, limit, skip: (page - 1) * limit };
}

export const pageMeta = (page: number, limit: number, total: number) => ({
  page,
  limit,
  total,
  totalPages: Math.max(1, Math.ceil(total / limit)),
});

/** Safe single string query param (arrays / objects are ignored). */
export const qs = (v: unknown, max = 100): string => (typeof v === 'string' ? v.trim().slice(0, max) : '');
