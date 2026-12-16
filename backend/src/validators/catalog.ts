import { z } from 'zod';
import { cleanMultiline, cleanText } from './common';

const boolish = z.union([z.boolean(), z.enum(['true', 'false'])]).transform((v) => v === true || v === 'true');

export const productSchema = z
  .object({
    name: z.string().transform(cleanText).pipe(z.string().min(2, 'Name is required').max(120)),
    description: z.string().transform(cleanMultiline).pipe(z.string().min(5, 'Description is too short').max(4000)),
    price: z.coerce
      .number({ invalid_type_error: 'Price must be a number' })
      .positive('Price must be greater than 0')
      .max(1_000_000, 'Price is too high')
      .refine((v) => Number.isInteger(Math.round(v * 100)) && Math.abs(v * 100 - Math.round(v * 100)) < 1e-6, 'Max 2 decimals'),
    categoryId: z
      .union([z.string().uuid(), z.literal(''), z.null()])
      .optional()
      .transform((v) => (v ? v : null)),
    isAvailable: boolish.optional().default(true),
    isFeatured: boolish.optional().default(false),
  })
  .strict();

export const categorySchema = z
  .object({
    name: z.string().transform(cleanText).pipe(z.string().min(2, 'Name is required').max(60)),
    description: z
      .string()
      .transform(cleanMultiline)
      .pipe(z.string().max(500))
      .optional()
      .nullable()
      .transform((v) => v || null),
  })
  .strict();
