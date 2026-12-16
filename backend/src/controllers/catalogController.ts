import type { Request, Response } from 'express';
import type { Prisma } from '@prisma/client';
import { prisma } from '../config/prisma';
import { ApiError } from '../utils/ApiError';
import { getPagination, pageMeta, qs } from '../utils/pagination';
import { publicSettings, serializeProduct } from '../utils/serializers';
import { getSettings } from '../services/settingsService';
import { uuidParam } from '../validators/common';

const SORTS: Record<string, Prisma.ProductOrderByWithRelationInput> = {
  newest: { createdAt: 'desc' },
  price_asc: { price: 'asc' },
  price_desc: { price: 'desc' },
  name: { name: 'asc' },
};

export function buildProductWhere(req: Request, includeUnavailable = true): Prisma.ProductWhereInput {
  const search = qs(req.query.search);
  const category = qs(req.query.category);
  const where: Prisma.ProductWhereInput = {};
  if (search) {
    where.OR = [
      { name: { contains: search, mode: 'insensitive' } },
      { description: { contains: search, mode: 'insensitive' } },
    ];
  }
  if (category && uuidParam.safeParse(category).success) where.categoryId = category;
  if (req.query.featured === 'true') where.isFeatured = true;
  if (!includeUnavailable || req.query.available === 'true') where.isAvailable = true;
  return where;
}

export async function listProducts(req: Request, res: Response) {
  const { page, limit, skip } = getPagination(req, 12, 48);
  const where = buildProductWhere(req);
  const orderBy = SORTS[qs(req.query.sort)] ?? SORTS.newest;
  const [total, products] = await Promise.all([
    prisma.product.count({ where }),
    prisma.product.findMany({
      where,
      include: { category: true },
      orderBy: [{ isAvailable: 'desc' }, orderBy],
      skip,
      take: limit,
    }),
  ]);
  res.json({ products: products.map(serializeProduct), pagination: pageMeta(page, limit, total) });
}

export async function getProduct(req: Request, res: Response) {
  const id = uuidParam.safeParse(req.params.id);
  if (!id.success) throw ApiError.notFound('Product not found');
  const product = await prisma.product.findUnique({ where: { id: id.data }, include: { category: true } });
  if (!product) throw ApiError.notFound('Product not found');

  let related = await prisma.product.findMany({
    where: { id: { not: product.id }, isAvailable: true, ...(product.categoryId ? { categoryId: product.categoryId } : {}) },
    include: { category: true },
    take: 4,
    orderBy: { createdAt: 'desc' },
  });
  if (related.length < 4) {
    const more = await prisma.product.findMany({
      where: { id: { notIn: [product.id, ...related.map((r) => r.id)] }, isAvailable: true },
      include: { category: true },
      take: 4 - related.length,
      orderBy: { createdAt: 'desc' },
    });
    related = [...related, ...more];
  }
  res.json({ product: serializeProduct(product), related: related.map(serializeProduct) });
}

export async function listCategories(_req: Request, res: Response) {
  const categories = await prisma.category.findMany({
    orderBy: { name: 'asc' },
    include: { _count: { select: { products: true } } },
  });
  res.json({
    categories: categories.map((c) => ({
      id: c.id,
      name: c.name,
      description: c.description,
      productCount: c._count.products,
    })),
  });
}

export async function getPublicSettings(_req: Request, res: Response) {
  res.json({ settings: publicSettings(await getSettings()) });
}
