import type { Request, Response } from 'express';
import { prisma } from '../config/prisma';
import { ApiError } from '../utils/ApiError';
import { serializeOrder } from '../utils/serializers';
import { getPagination, pageMeta } from '../utils/pagination';
import { createOrderFromCart, deliverReceiptEmail, ensureReceiptPdf } from '../services/orderService';
import { getSettings } from '../services/settingsService';
import { uuidParam } from '../validators/common';

/** Loads an order the current user is allowed to see: their own, or any order for admins. */
async function findAuthorizedOrder(req: Request) {
  const id = uuidParam.safeParse(req.params.id);
  if (!id.success) throw ApiError.notFound('Order not found');
  const order = await prisma.order.findUnique({ where: { id: id.data }, include: { items: true } });
  // Same 404 for "missing" and "not yours" so ids cannot be probed.
  if (!order || (req.user!.role !== 'ADMIN' && order.userId !== req.user!.id)) throw ApiError.notFound('Order not found');
  return order;
}

export async function createOrder(req: Request, res: Response) {
  const order = await createOrderFromCart(req.user!.id, req.body);

  let pdfReady = true;
  try {
    await ensureReceiptPdf(order.id);
  } catch (err) {
    pdfReady = false;
    console.error(`[pdf] generation failed for ${order.orderReference}:`, err);
  }
  const email = pdfReady ? await deliverReceiptEmail(order.id) : { sent: false, error: 'PDF could not be generated' };

  const fresh = await prisma.order.findUniqueOrThrow({ where: { id: order.id }, include: { items: true } });
  res.status(201).json({
    order: serializeOrder(fresh, await getSettings()),
    email: { sent: email.sent, error: email.sent ? undefined : email.error },
  });
}

export async function myOrders(req: Request, res: Response) {
  const { page, limit, skip } = getPagination(req, 10, 50);
  const where = { userId: req.user!.id };
  const [total, orders] = await Promise.all([
    prisma.order.count({ where }),
    prisma.order.findMany({ where, include: { items: true }, orderBy: { createdAt: 'desc' }, skip, take: limit }),
  ]);
  const settings = await getSettings();
  res.json({ orders: orders.map((o) => serializeOrder(o, settings)), pagination: pageMeta(page, limit, total) });
}

export async function getOrder(req: Request, res: Response) {
  const order = await findAuthorizedOrder(req);
  res.json({ order: serializeOrder(order, await getSettings()) });
}

export async function downloadPdf(req: Request, res: Response) {
  const order = await findAuthorizedOrder(req);
  const abs = await ensureReceiptPdf(order.id);
  res.setHeader('Cache-Control', 'private, no-store');
  res.download(abs, `IRON-PULSE-${order.orderReference}.pdf`, { headers: { 'Content-Type': 'application/pdf' } });
}

export async function resendEmail(req: Request, res: Response) {
  const order = await findAuthorizedOrder(req);
  const result = await deliverReceiptEmail(order.id);
  if (!result.sent) throw new ApiError(502, result.error ?? 'Email could not be sent. Please try again later.');
  res.json({ message: `Receipt sent to ${order.customerEmail}` });
}
