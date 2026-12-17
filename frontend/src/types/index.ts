export type Role = 'ADMIN' | 'CUSTOMER';
export type OrderStatus = 'PENDING' | 'CONTACTED' | 'CONFIRMED' | 'CANCELLED';
export type EmailStatus = 'PENDING' | 'SENT' | 'FAILED';

export interface User {
  id: string;
  name: string;
  email: string;
  phone: string;
  address: string | null;
  role: Role;
  createdAt: string;
}

export interface Category {
  id: string;
  name: string;
  description: string | null;
  productCount?: number;
}

export interface Product {
  id: string;
  name: string;
  description: string;
  price: number;
  image: string | null;
  categoryId: string | null;
  category: { id: string; name: string } | null;
  isAvailable: boolean;
  isFeatured: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CartLine {
  id?: string;
  productId: string;
  quantity: number;
  lineTotal: number;
  product: Product;
}

export interface Cart {
  items: CartLine[];
  itemCount: number;
  total: number;
  hasUnavailable: boolean;
}

export interface OrderItem {
  id: string;
  productId: string | null;
  productName: string;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
}

export interface Order {
  id: string;
  orderReference: string;
  userId: string | null;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  customerAddress: string | null;
  subtotal: number;
  total: number;
  currency: string;
  status: OrderStatus;
  notes: string | null;
  hasPdf: boolean;
  emailStatus: EmailStatus;
  emailSentAt: string | null;
  emailError?: string | null;
  createdAt: string;
  updatedAt: string;
  whatsappUrl?: string | null;
  items?: OrderItem[];
}

export interface Settings {
  companyName: string;
  companyEmail: string;
  whatsappNumber: string;
  logo: string | null;
  currency: string;
  tagline: string;
  aboutText: string;
  contactPhone: string;
  address: string;
  instagramUrl: string;
}

export interface Pagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface CustomerRow extends User {
  orderCount: number;
}

export interface DashboardData {
  stats: {
    products: number;
    availableProducts: number;
    customers: number;
    orders: number;
    pending: number;
    confirmedValue: number;
    byStatus: Partial<Record<OrderStatus, number>>;
  };
  recentOrders: Order[];
  recentProducts: Product[];
  system: { emailConfigured: boolean; whatsappConfigured: boolean; currency: string };
}
