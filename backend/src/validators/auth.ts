import { z } from 'zod';
import { addressField, emailField, nameField, passwordField, phoneField } from './common';

// .strict() rejects unknown keys — e.g. a client trying to send { role: "ADMIN" }.
export const registerSchema = z
  .object({
    name: nameField,
    email: emailField,
    phone: phoneField,
    address: addressField,
    password: passwordField,
    confirmPassword: z.string(),
  })
  .strict()
  .refine((d) => d.password === d.confirmPassword, { message: 'Passwords do not match', path: ['confirmPassword'] });

export const loginSchema = z
  .object({ email: emailField, password: z.string().min(1, 'Password is required').max(128), remember: z.boolean().optional().default(true) })
  .strict();

export const forgotPasswordSchema = z.object({ email: emailField }).strict();

export const resetPasswordSchema = z
  .object({
    token: z.string().regex(/^[a-f0-9]{64}$/, 'Invalid or expired reset link'),
    password: passwordField,
    confirmPassword: z.string(),
  })
  .strict()
  .refine((d) => d.password === d.confirmPassword, { message: 'Passwords do not match', path: ['confirmPassword'] });

// Address is optional here so accounts created before it existed (and admins) can still save their profile.
export const updateProfileSchema = z
  .object({ name: nameField, phone: phoneField, address: z.union([addressField, z.literal('')]).optional() })
  .strict();

export const changePasswordSchema = z
  .object({ currentPassword: z.string().min(1).max(128), newPassword: passwordField, confirmPassword: z.string() })
  .strict()
  .refine((d) => d.newPassword === d.confirmPassword, { message: 'Passwords do not match', path: ['confirmPassword'] });
