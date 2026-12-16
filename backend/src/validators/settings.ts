import { z } from 'zod';
import { cleanMultiline, cleanText } from './common';

const text = (max: number) => z.string().transform(cleanText).pipe(z.string().max(max));

export const settingsSchema = z
  .object({
    companyName: text(80).pipe(z.string().min(2, 'Company name is required')),
    companyEmail: z.union([z.literal(''), z.string().trim().toLowerCase().email('Enter a valid email')]),
    whatsappNumber: z
      .string()
      .transform((v) => v.replace(/\D/g, ''))
      .refine((v) => v === '' || (v.length >= 8 && v.length <= 15), 'Use international format: country code + number (8–15 digits)'),
    currency: z
      .string()
      .trim()
      .toUpperCase()
      .regex(/^[A-Z]{3}$/, 'Use a 3-letter ISO currency code, e.g. USD'),
    tagline: text(140),
    aboutText: z.string().transform(cleanMultiline).pipe(z.string().max(2000)),
    contactPhone: text(30),
    address: text(200),
    instagramUrl: z.union([
      z.literal(''),
      z
        .string()
        .trim()
        .url('Enter a valid URL')
        .refine((u) => /^https:\/\//i.test(u), 'URL must start with https://'),
    ]),
  })
  .strict();
