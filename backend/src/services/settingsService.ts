import type { Settings } from '@prisma/client';
import { prisma } from '../config/prisma';

export async function getSettings(): Promise<Settings> {
  const existing = await prisma.settings.findUnique({ where: { id: 1 } });
  if (existing) return existing;
  return prisma.settings.upsert({ where: { id: 1 }, update: {}, create: { id: 1 } });
}
