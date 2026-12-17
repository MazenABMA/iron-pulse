import crypto from 'node:crypto';
import bcrypt from 'bcrypt';
import type { Request, Response } from 'express';
import { env } from '../config/env';
import { prisma } from '../config/prisma';
import { clearAuthCookie, setAuthCookie } from '../middleware/auth';
import { ApiError } from '../utils/ApiError';
import { publicUser } from '../utils/serializers';
import { getSettings } from '../services/settingsService';
import { isEmailConfigured, sendPasswordResetEmail } from '../services/emailService';

// Used to keep login timing similar whether or not the email exists.
const DUMMY_HASH = bcrypt.hashSync('dummy-password-for-timing', 10);
const sha256 = (s: string) => crypto.createHash('sha256').update(s).digest('hex');

export async function register(req: Request, res: Response) {
  const { name, email, phone, address, password } = req.body;
  const exists = await prisma.user.findUnique({ where: { email } });
  if (exists) throw ApiError.conflict('An account with this email already exists');

  const passwordHash = await bcrypt.hash(password, env.BCRYPT_ROUNDS);
  // Role is hard-coded: public registration can ONLY create customers.
  const user = await prisma.user.create({ data: { name, email, phone, address, passwordHash, role: 'CUSTOMER' } });
  setAuthCookie(res, user.id);
  res.status(201).json({ user: publicUser(user) });
}

export async function login(req: Request, res: Response) {
  const { email, password, remember } = req.body;
  const user = await prisma.user.findUnique({ where: { email } });
  const ok = await bcrypt.compare(password, user?.passwordHash ?? DUMMY_HASH);
  if (!user || !ok) throw ApiError.unauthorized('Invalid email or password');
  setAuthCookie(res, user.id, remember);
  res.json({ user: publicUser(user) });
}

export async function logout(_req: Request, res: Response) {
  clearAuthCookie(res);
  res.json({ ok: true });
}

export async function me(req: Request, res: Response) {
  res.json({ user: req.user ? publicUser(req.user) : null });
}

export async function forgotPassword(req: Request, res: Response) {
  const generic = { message: 'If an account exists for this email, a password reset link has been sent.' };
  const user = await prisma.user.findUnique({ where: { email: req.body.email } });
  if (!user) return res.json(generic);

  const token = crypto.randomBytes(32).toString('hex');
  await prisma.passwordResetToken.deleteMany({ where: { userId: user.id } });
  await prisma.passwordResetToken.create({
    data: { userId: user.id, tokenHash: sha256(token), expiresAt: new Date(Date.now() + 60 * 60 * 1000) },
  });
  const resetUrl = `${env.FRONTEND_URL.replace(/\/$/, '')}/reset-password?token=${token}`;

  if (!isEmailConfigured()) {
    console.warn('[auth] SMTP not configured — password reset email not sent.');
    return res.json(generic);
  }
  try {
    await sendPasswordResetEmail(user.email, user.name, resetUrl, await getSettings());
  } catch (err) {
    console.error('[auth] password reset email failed:', err instanceof Error ? err.message : err);
  }
  res.json(generic);
}

export async function resetPassword(req: Request, res: Response) {
  const { token, password } = req.body;
  const record = await prisma.passwordResetToken.findUnique({ where: { tokenHash: sha256(token) } });
  if (!record || record.usedAt || record.expiresAt < new Date()) {
    throw ApiError.badRequest('This reset link is invalid or has expired. Please request a new one.');
  }
  const passwordHash = await bcrypt.hash(password, env.BCRYPT_ROUNDS);
  await prisma.$transaction([
    prisma.user.update({ where: { id: record.userId }, data: { passwordHash } }),
    prisma.passwordResetToken.update({ where: { id: record.id }, data: { usedAt: new Date() } }),
    prisma.passwordResetToken.deleteMany({ where: { userId: record.userId, id: { not: record.id } } }),
  ]);
  res.json({ message: 'Your password has been reset. You can now log in.' });
}

export async function updateProfile(req: Request, res: Response) {
  const user = await prisma.user.update({
    where: { id: req.user!.id },
    data: {
      name: req.body.name,
      phone: req.body.phone,
      ...(req.body.address !== undefined && { address: req.body.address || null }),
    },
  });
  res.json({ user: publicUser(user) });
}

export async function changePassword(req: Request, res: Response) {
  const ok = await bcrypt.compare(req.body.currentPassword, req.user!.passwordHash);
  if (!ok) throw ApiError.badRequest('Current password is incorrect', { fields: { currentPassword: 'Current password is incorrect' } });
  const passwordHash = await bcrypt.hash(req.body.newPassword, env.BCRYPT_ROUNDS);
  await prisma.user.update({ where: { id: req.user!.id }, data: { passwordHash } });
  res.json({ message: 'Password updated' });
}
