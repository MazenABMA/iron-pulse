import { prisma } from '../config/prisma';
import { serializeProduct } from '../utils/serializers';
import { Decimal, toMoney } from '../utils/money';

export const MAX_QTY = 99;

/** Returns the user's cart with CURRENT product prices from the database. */
export async function getCart(userId: string) {
  const items = await prisma.cartItem.findMany({
    where: { userId },
    include: { product: { include: { category: true } } },
    orderBy: { createdAt: 'asc' },
  });
  let total = new Decimal(0);
  const lines = items.map((i) => {
    const lineTotal = i.product.price.mul(i.quantity);
    if (i.product.isAvailable) total = total.add(lineTotal);
    return {
      id: i.id,
      productId: i.productId,
      quantity: i.quantity,
      lineTotal: toMoney(lineTotal),
      product: serializeProduct(i.product),
    };
  });
  return {
    items: lines,
    itemCount: lines.filter((l) => l.product.isAvailable).reduce((n, l) => n + l.quantity, 0),
    total: toMoney(total),
    hasUnavailable: lines.some((l) => !l.product.isAvailable),
  };
}
