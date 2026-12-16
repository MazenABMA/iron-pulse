import type { Request, Response } from 'express';
import type { OrderStatus, Prisma } from '@prisma/client';
import { prisma } from '../config/prisma';
import { ApiError } from '../utils/ApiError';
import { getPagination, pageMeta, qs } from '../utils/pagination';
import { publicSettings, publicUser, serializeOrder, serializeProduct } from '../utils/serializers';
import { toMoney } from '../utils/money';
import { deleteImage, saveImage } from '../services/fileService';
import { getSettings } from '../services/settingsService';
import { isEmailConfigured } from '../services/emailService';
import { buildProductWhere } from './catalogController';
import { uuidParam } from '../validators/common';

const idOr404 = (raw: unknown, what = 'Resource') => {
  const r = uuidParam.safeParse(raw);
  if (!r.success) throw ApiError.notFound(`${what} not found`);
  return r.data;
};

// ---------------- Dashboard ----------------
export async function stats(_req: Request, res: Response) {
  const [products, availableProducts, customers, orders, pending, recentOrders, recentProducts, revenue, settings] = await Promise.all([
    prisma.product.count(),
    prisma.product.count({ where: { isAvailable: true } }),
    prisma.user.count({ where: { role: 'CUSTOMER' } }),
    prisma.order.count(),
    prisma.order.count({ where: { status: 'PENDING' } }),
    prisma.order.findMany({ orderBy: { createdAt: 'desc' }, take: 6, include: { items: true } }),
    prisma.product.findMany({ orderBy: { createdAt: 'desc' }, take: 5, include: { category: true } }),
    prisma.order.aggregate({ _sum: { total: true }, where: { status: 'CONFIRMED' } }),
    getSettings(),
  ]);
  const byStatus = await prisma.order.groupBy({ by: ['status'], _count: { _all: true } });
  res.json({
    stats: {
      products,
      availableProducts,
      customers,
      orders,
      pending,
      confirmedValue: toMoney(revenue._sum.total ?? 0),
      byStatus: Object.fromEntries(byStatus.map((s) => [s.status, s._count._all])),
    },
    recentOrders: recentOrders.map((o) => serializeOrder(o)),
    recentProducts: recentProducts.map(serializeProduct),
    system: {
      emailConfigured: isEmailConfigured(),
      whatsappConfigured: settings.whatsappNumber.length >= 8,
      currency: settings.currency,
    },
  });
}

// ---------------- Products ----------------
export async function adminListProducts(req: Request, res: Response) {
  const { page, limit, skip } = getPagination(req, 20, 100);
  const where = buildProductWhere(req);
  const status = qs(req.query.status);
  if (status === 'available') where.isAvailable = true;
  if (status === 'unavailable') where.isAvailable = false;
  const [total, products] = await Promise.all([
    prisma.product.count({ where }),
    prisma.product.findMany({ where, include: { category: true }, orderBy: { createdAt: 'desc' }, skip, take: limit }),
  ]);
  res.json({ products: products.map(serializeProduct), pagination: pageMeta(page, limit, total) });
}

async function assertCategory(categoryId: string | null) {
  if (categoryId && !(await prisma.category.findUnique({ where: { id: categoryId } }))) {
    throw ApiError.badRequest('Selected category does not exist', { fields: { categoryId: 'Category not found' } });
  }
}

export async function createProduct(req: Request, res: Response) {
  await assertCategory(req.body.categoryId);
  const product = await prisma.product.create({ data: req.body, include: { category: true } });
  res.status(201).json({ product: serializeProduct(product) });
}

export async function updateProduct(req: Request, res: Response) {
  const id = idOr404(req.params.id, 'Product');
  await assertCategory(req.body.categoryId);
  const product = await prisma.product.update({ where: { id }, data: req.body, include: { category: true } });
  res.json({ product: serializeProduct(product) });
}

export async function deleteProduct(req: Request, res: Response) {
  const id = idOr404(req.params.id, 'Product');
  // Order items keep their name/price snapshot; their productId is set to NULL by the FK.
  const product = await prisma.product.delete({ where: { id } });
  await deleteImage(product.image);
  res.json({ ok: true });
}

export async function uploadProductImage(req: Request, res: Response) {
  const id = idOr404(req.params.id, 'Product');
  const existing = await prisma.product.findUnique({ where: { id } });
  if (!existing) throw ApiError.notFound('Product not found');
  const image = await saveImage(req.file, 'products');
  const product = await prisma.product.update({ where: { id }, data: { image }, include: { category: true } });
  await deleteImage(existing.image);
  res.json({ product: serializeProduct(product) });
}

export async function removeProductImage(req: Request, res: Response) {
  const id = idOr404(req.params.id, 'Product');
  const existing = await prisma.product.findUnique({ where: { id } });
  if (!existing) throw ApiError.notFound('Product not found');
  const product = await prisma.product.update({ where: { id }, data: { image: null }, include: { category: true } });
  await deleteImage(existing.image);
  res.json({ product: serializeProduct(product) });
}

// ---------------- Categories ----------------
export async function createCategory(req: Request, res: Response) {
  const category = await prisma.category.create({ data: req.body });
  res.status(201).json({ category });
}

export async function updateCategory(req: Request, res: Response) {
  const category = await prisma.category.update({ where: { id: idOr404(req.params.id, 'Category') }, data: req.body });
  res.json({ category });
}

export async function deleteCategory(req: Request, res: Response) {
  // Products in this category become uncategorized (FK onDelete: SetNull).
  await prisma.category.delete({ where: { id: idOr404(req.params.id, 'Category') } });
  res.json({ ok: true });
}

// ---------------- Orders ----------------
const STATUSES = ['PENDING', 'CONTACTED', 'CONFIRMED', 'CANCELLED'];

export async function adminListOrders(req: Request, res: Response) {
  const { page, limit, skip } = getPagination(req, 20, 100);
  const search = qs(req.query.search);
  const status = qs(req.query.status).toUpperCase();
  const where: Prisma.OrderWhereInput = {};
  if (STATUSES.includes(status)) where.status = status as OrderStatus;
  if (search) {
    where.OR = [
      { orderReference: { contains: search, mode: 'insensitive' } },
      { customerName: { contains: search, mode: 'insensitive' } },
      { customerEmail: { contains: search, mode: 'insensitive' } },
    ];
  }
  const [total, orders] = await Promise.all([
    prisma.order.count({ where }),
    prisma.order.findMany({ where, include: { items: true }, orderBy: { createdAt: 'desc' }, skip, take: limit }),
  ]);
  res.json({ orders: orders.map((o) => serializeOrder(o)), pagination: pageMeta(page, limit, total) });
}

export async function adminGetOrder(req: Request, res: Response) {
  const order = await prisma.order.findUnique({
    where: { id: idOr404(req.params.id, 'Order') },
    include: { items: true, user: true },
  });
  if (!order) throw ApiError.notFound('Order not found');
  res.json({
    order: { ...serializeOrder(order, await getSettings()), emailError: order.emailError },
    customer: order.user ? publicUser(order.user) : null,
  });
}

export async function updateOrderStatus(req: Request, res: Response) {
  // Status changes never modify products or inventory.
  const order = await prisma.order.update({
    where: { id: idOr404(req.params.id, 'Order') },
    data: { status: req.body.status },
    include: { items: true },
  });
  res.json({ order: serializeOrder(order) });
}

// ---------------- Customers ----------------
export async function listCustomers(req: Request, res: Response) {
  const { page, limit, skip } = getPagination(req, 20, 100);
  const search = qs(req.query.search);
  const where: Prisma.UserWhereInput = { role: 'CUSTOMER' };
  if (search) {
    where.OR = [
      { name: { contains: search, mode: 'insensitive' } },
      { email: { contains: search, mode: 'insensitive' } },
      { phone: { contains: search } },
    ];
  }
  const [total, users] = await Promise.all([
    prisma.user.count({ where }),
    prisma.user.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip,
      take: limit,
      include: { _count: { select: { orders: true } } },
    }),
  ]);
  res.json({
    customers: users.map((u) => ({ ...publicUser(u), orderCount: u._count.orders })),
    pagination: pageMeta(page, limit, total),
  });
}

export async function getCustomer(req: Request, res: Response) {
  const user = await prisma.user.findFirst({
    where: { id: idOr404(req.params.id, 'Customer'), role: 'CUSTOMER' },
    include: { orders: { include: { items: true }, orderBy: { createdAt: 'desc' } } },
  });
  if (!user) throw ApiError.notFound('Customer not found');
  res.json({ customer: publicUser(user), orders: user.orders.map((o) => serializeOrder(o)) });
}

// ---------------- Settings ----------------
export async function adminGetSettings(_req: Request, res: Response) {
  res.json({ settings: publicSettings(await getSettings()), system: { emailConfigured: isEmailConfigured() } });
}

export async function updateSettings(req: Request, res: Response) {
  await getSettings();
  const s = await prisma.settings.update({ where: { id: 1 }, data: req.body });
  res.json({ settings: publicSettings(s) });
}

export async function uploadLogo(req: Request, res: Response) {
  const current = await getSettings();
  const logo = await saveImage(req.file, 'branding');
  const s = await prisma.settings.update({ where: { id: 1 }, data: { logo } });
  await deleteImage(current.logo);
  res.json({ settings: publicSettings(s) });
}

export async function removeLogo(_req: Request, res: Response) {
  const current = await getSettings();
  const s = await prisma.settings.update({ where: { id: 1 }, data: { logo: null } });
  await deleteImage(current.logo);
  res.json({ settings: publicSettings(s) });
}
