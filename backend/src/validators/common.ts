import { z } from 'zod';

/** Removes control chars and angle brackets from free-text fields (React escapes output too). */
export const cleanText = (s: string) => s.replace(/[\u0000-\u001F\u007F]/g, ' ').replace(/[<>]/g, '').trim();
export const cleanMultiline = (s: string) => s.replace(/[\u0000-\u0009\u000B-\u001F\u007F]/g, '').replace(/[<>]/g, '').trim();

export const nameField = z
  .string({ required_error: 'Name is required' })
  .transform(cleanText)
  .pipe(z.string().min(2, 'Name must be at least 2 characters').max(80, 'Name is too long'));

export const emailField = z
  .string({ required_error: 'Email is required' })
  .trim()
  .toLowerCase()
  .pipe(z.string().email('Enter a valid email address').max(160));

export const phoneField = z
  .string({ required_error: 'Phone number is required' })
  .trim()
  .regex(/^\+?[0-9\s\-()]{7,20}$/, 'Enter a valid phone number');

export const addressField = z
  .string({ required_error: 'Address is required' })
  .transform(cleanMultiline)
  .pipe(z.string().min(5, 'Enter your full address').max(300, 'Address is too long'));

export const passwordField = z
  .string({ required_error: 'Password is required' })
  .min(8, 'Password must be at least 8 characters')
  .max(128, 'Password is too long')
  .regex(/[a-z]/, 'Password must contain a lowercase letter')
  .regex(/[A-Z]/, 'Password must contain an uppercase letter')
  .regex(/[0-9]/, 'Password must contain a number');

export const uuidParam = z.string().uuid();
