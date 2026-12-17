import type { Category, Order, OrderItem, Product, Settings, User } from '@prisma/client';
import { toMoney } from './money';
import { buildWhatsappUrl } from './whatsapp';

export const publicUser = (u: User) => ({
  id: u.id,
  name: u.name,
  email: u.email,
  phone: u.phone,
  address: u.address,
  role: u.role,
  createdAt: u.createdAt,
});

export const serializeProduct = (p: Product & { category?: Category | null }) => ({
  id: p.id,
  name: p.name,
  description: p.description,
  price: toMoney(p.price),
  image: p.image,
  categoryId: p.categoryId,
  category: p.category ? { id: p.category.id, name: p.category.name } : null,
  isAvailable: p.isAvailable,
  isFeatured: p.isFeatured,
  createdAt: p.createdAt,
  updatedAt: p.updatedAt,
});

export const serializeOrder = (o: Order & { items?: OrderItem[] }, settings?: Settings | null) => ({
  id: o.id,
  orderReference: o.orderReference,
  userId: o.userId,
  customerName: o.customerName,
  customerEmail: o.customerEmail,
  customerPhone: o.customerPhone,
  customerAddress: o.customerAddress,
  subtotal: toMoney(o.subtotal),
  total: toMoney(o.total),
  currency: o.currency,
  status: o.status,
  notes: o.notes,
  hasPdf: Boolean(o.pdfPath),
  emailStatus: o.emailStatus,
  emailSentAt: o.emailSentAt,
  createdAt: o.createdAt,
  updatedAt: o.updatedAt,
  whatsappUrl: settings ? buildWhatsappUrl(settings.whatsappNumber, o.orderReference, settings.companyName) : undefined,
  items: o.items?.map((i) => ({
    id: i.id,
    productId: i.productId,
    productName: i.productName,
    quantity: i.quantity,
    unitPrice: toMoney(i.unitPrice),
    lineTotal: toMoney(i.lineTotal),
  })),
});

export const publicSettings = (s: Settings) => ({
  companyName: s.companyName,
  companyEmail: s.companyEmail,
  whatsappNumber: s.whatsappNumber,
  logo: s.logo,
  currency: s.currency,
  tagline: s.tagline,
  aboutText: s.aboutText,
  contactPhone: s.contactPhone,
  address: s.address,
  instagramUrl: s.instagramUrl,
});
