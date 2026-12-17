import { z } from 'zod';
import { addressField, cleanMultiline, nameField, phoneField } from './common';

export const cartItemSchema = z
  .object({ productId: z.string().uuid('Invalid product'), quantity: z.coerce.number().int().min(1).max(99) })
  .strict();

export const cartQuantitySchema = z.object({ quantity: z.coerce.number().int().min(1).max(99) }).strict();

// NOTE: the client never sends prices, totals or the email. Items come from the server-side cart and the
// receipt email is always the signed-in account's email.
export const createOrderSchema = z
  .object({
    customerName: nameField,
    customerPhone: phoneField,
    customerAddress: addressField,
    saveToProfile: z.boolean().optional().default(false),
    notes: z.string().transform(cleanMultiline).pipe(z.string().max(1000)).optional().nullable(),
  })
  .strict();

export const orderStatusSchema = z
  .object({ status: z.enum(['PENDING', 'CONTACTED', 'CONFIRMED', 'CANCELLED']) })
  .strict();
