import type { Request, Response } from 'express';
import { prisma } from '../config/prisma';
import { ApiError } from '../utils/ApiError';
import { MAX_QTY, getCart } from '../services/cartService';
import { uuidParam } from '../validators/common';

// The cart only stores product ids and quantities. Prices are ALWAYS read from the DB.

export async function showCart(req: Request, res: Response) {
  res.json({ cart: await getCart(req.user!.id) });
}

async function assertProductAddable(productId: string) {
  const product = await prisma.product.findUnique({ where: { id: productId } });
  if (!product) throw ApiError.notFound('Product not found');
  if (!product.isAvailable) throw ApiError.badRequest(`${product.name} is currently unavailable`);
  return product;
}

export async function addItem(req: Request, res: Response) {
  const { productId, quantity } = req.body as { productId: string; quantity: number };
  await assertProductAddable(productId);
  const userId = req.user!.id;
  const existing = await prisma.cartItem.findUnique({ where: { userId_productId: { userId, productId } } });
  const next = Math.min(MAX_QTY, (existing?.quantity ?? 0) + quantity);
  await prisma.cartItem.upsert({
    where: { userId_productId: { userId, productId } },
    update: { quantity: next },
    create: { userId, productId, quantity: next },
  });
  res.json({ cart: await getCart(userId) });
}

export async function setQuantity(req: Request, res: Response) {
  const id = uuidParam.safeParse(req.params.productId);
  if (!id.success) throw ApiError.notFound('Cart item not found');
  const userId = req.user!.id;
  const item = await prisma.cartItem.findUnique({ where: { userId_productId: { userId, productId: id.data } } });
  if (!item) throw ApiError.notFound('Cart item not found');
  await prisma.cartItem.update({ where: { id: item.id }, data: { quantity: req.body.quantity } });
  res.json({ cart: await getCart(userId) });
}

export async function removeItem(req: Request, res: Response) {
  const id = uuidParam.safeParse(req.params.productId);
  if (!id.success) throw ApiError.notFound('Cart item not found');
  await prisma.cartItem.deleteMany({ where: { userId: req.user!.id, productId: id.data } });
  res.json({ cart: await getCart(req.user!.id) });
}

export async function clearCart(req: Request, res: Response) {
  await prisma.cartItem.deleteMany({ where: { userId: req.user!.id } });
  res.json({ cart: await getCart(req.user!.id) });
}

/** Merges a guest (localStorage) cart into the server cart after login. Unknown/unavailable products are skipped. */
export async function mergeCart(req: Request, res: Response) {
  const userId = req.user!.id;
  const items = req.body.items as { productId: string; quantity: number }[];
  if (items.length) {
    const products = await prisma.product.findMany({
      where: { id: { in: items.map((i) => i.productId) }, isAvailable: true },
      select: { id: true },
    });
    const valid = new Set(products.map((p) => p.id));
    for (const it of items) {
      if (!valid.has(it.productId)) continue;
      const existing = await prisma.cartItem.findUnique({ where: { userId_productId: { userId, productId: it.productId } } });
      const qty = Math.min(MAX_QTY, (existing?.quantity ?? 0) + it.quantity);
      await prisma.cartItem.upsert({
        where: { userId_productId: { userId, productId: it.productId } },
        update: { quantity: qty },
        create: { userId, productId: it.productId, quantity: qty },
      });
    }
  }
  res.json({ cart: await getCart(userId) });
}
