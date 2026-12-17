import fs from 'node:fs';
import { Prisma, type User } from '@prisma/client';
import { prisma } from '../config/prisma';
import { ApiError } from '../utils/ApiError';
import { Decimal } from '../utils/money';
import { generateOrderReference } from '../utils/orderReference';
import { getSettings } from './settingsService';
import { generateReceiptPdf, receiptAbsolutePath } from './pdfService';
import { isEmailConfigured, sendOrderReceiptEmail } from './emailService';

interface CustomerDetails {
  customerName: string;
  customerPhone: string;
  customerAddress: string;
  notes?: string | null;
  saveToProfile?: boolean;
}

/**
 * Creates an order request from the user's SERVER-SIDE cart.
 * - Prices and totals are computed here from the database; nothing is taken from the client.
 * - Product names/prices are snapshotted into OrderItem rows.
 * - The receipt email is the account's own email (never taken from the request body).
 * - INVENTORY IS NEVER TOUCHED: no product row is updated by this function.
 */
export async function createOrderFromCart(user: User, details: CustomerDetails) {
  const settings = await getSettings();
  const userId = user.id;

  for (let attempt = 0; attempt < 5; attempt++) {
    const orderReference = generateOrderReference();
    try {
      return await prisma.$transaction(async (tx) => {
        const cart = await tx.cartItem.findMany({ where: { userId }, include: { product: true }, orderBy: { createdAt: 'asc' } });
        if (cart.length === 0) throw ApiError.badRequest('Your cart is empty');
        const unavailable = cart.filter((c) => !c.product.isAvailable);
        if (unavailable.length) {
          throw ApiError.badRequest(
            `Some products are currently unavailable: ${unavailable.map((u) => u.product.name).join(', ')}. Remove them to continue.`,
          );
        }

        let subtotal = new Decimal(0);
        const items = cart.map((c) => {
          const lineTotal = c.product.price.mul(c.quantity);
          subtotal = subtotal.add(lineTotal);
          return {
            productId: c.productId,
            productName: c.product.name,
            quantity: c.quantity,
            unitPrice: c.product.price,
            lineTotal,
          };
        });

        const order = await tx.order.create({
          data: {
            orderReference,
            userId,
            customerName: details.customerName,
            customerEmail: user.email,
            customerPhone: details.customerPhone,
            customerAddress: details.customerAddress,
            notes: details.notes || null,
            subtotal,
            total: subtotal, // no taxes/shipping/payment online — the company confirms the final amount
            currency: settings.currency,
            items: { create: items },
          },
          include: { items: true },
        });

        await tx.cartItem.deleteMany({ where: { userId } });
        if (details.saveToProfile) {
          await tx.user.update({ where: { id: userId }, data: { phone: details.customerPhone, address: details.customerAddress } });
        }
        return order;
      });
    } catch (err) {
      // Retry only on an order-reference collision.
      if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') continue;
      throw err;
    }
  }
  throw new Error('Could not allocate a unique order reference');
}

/** Ensures the PDF exists on disk (regenerating it if needed). Returns its absolute path. */
export async function ensureReceiptPdf(orderId: string): Promise<string> {
  const order = await prisma.order.findUniqueOrThrow({ where: { id: orderId }, include: { items: true } });
  if (order.pdfPath) {
    const abs = receiptAbsolutePath(order.pdfPath);
    if (abs && fs.existsSync(abs)) return abs;
  }
  const settings = await getSettings();
  const fileName = await generateReceiptPdf(order, settings);
  await prisma.order.update({ where: { id: order.id }, data: { pdfPath: fileName } });
  return receiptAbsolutePath(fileName)!;
}

/**
 * Emails the receipt to the customer. The order is never rolled back if delivery fails;
 * the failure is recorded so it can be retried. Success is only reported after SMTP accepted the message.
 */
export async function deliverReceiptEmail(orderId: string): Promise<{ sent: boolean; error?: string }> {
  const pdfAbs = await ensureReceiptPdf(orderId);
  const order = await prisma.order.findUniqueOrThrow({ where: { id: orderId }, include: { items: true } });
  const settings = await getSettings();

  if (!isEmailConfigured()) {
    const error = 'Email service is not configured';
    await prisma.order.update({ where: { id: orderId }, data: { emailStatus: 'FAILED', emailError: error } });
    return { sent: false, error };
  }
  try {
    await sendOrderReceiptEmail(order, settings, pdfAbs);
    await prisma.order.update({
      where: { id: orderId },
      data: { emailStatus: 'SENT', emailError: null, emailSentAt: new Date() },
    });
    return { sent: true };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    console.error(`[email] receipt for ${order.orderReference} failed:`, msg);
    await prisma.order.update({ where: { id: orderId }, data: { emailStatus: 'FAILED', emailError: msg.slice(0, 500) } });
    return { sent: false, error: 'We could not send the email right now.' };
  }
}
