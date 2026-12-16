import { z } from 'zod';
import { cleanMultiline, emailField, nameField, phoneField } from './common';

export const cartItemSchema = z
  .object({ productId: z.string().uuid('Invalid product'), quantity: z.coerce.number().int().min(1).max(99) })
  .strict();

export const cartQuantitySchema = z.object({ quantity: z.coerce.number().int().min(1).max(99) }).strict();

export const cartMergeSchema = z
  .object({
    items: z
      .array(z.object({ productId: z.string().uuid(), quantity: z.coerce.number().int().min(1).max(99) }).strict())
      .max(100),
  })
  .strict();

// NOTE: the client never sends prices or totals. Items come from the server-side cart.
export const createOrderSchema = z
  .object({
    customerName: nameField,
    customerEmail: emailField,
    customerPhone: phoneField,
    notes: z.string().transform(cleanMultiline).pipe(z.string().max(1000)).optional().nullable(),
  })
  .strict();

export const orderStatusSchema = z
  .object({ status: z.enum(['PENDING', 'CONTACTED', 'CONFIRMED', 'CANCELLED']) })
  .strict();
