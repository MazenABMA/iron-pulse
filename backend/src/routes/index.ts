import { Router } from 'express';
import * as auth from '../controllers/authController';
import * as catalog from '../controllers/catalogController';
import * as cart from '../controllers/cartController';
import * as orders from '../controllers/orderController';
import * as admin from '../controllers/adminController';
import { requireAdmin, requireAuth } from '../middleware/auth';
import { validateBody } from '../middleware/validate';
import { imageUpload } from '../middleware/upload';
import { loginLimiter, orderLimiter, sensitiveLimiter } from '../middleware/rateLimit';
import {
  changePasswordSchema,
  forgotPasswordSchema,
  loginSchema,
  registerSchema,
  resetPasswordSchema,
  updateProfileSchema,
} from '../validators/auth';
import { categorySchema, productSchema } from '../validators/catalog';
import { cartItemSchema, cartMergeSchema, cartQuantitySchema, createOrderSchema, orderStatusSchema } from '../validators/order';
import { settingsSchema } from '../validators/settings';

export const router = Router();

router.get('/health', (_req, res) => {
  res.json({ ok: true });
});

// ---------- Auth ----------
router.post('/auth/register', sensitiveLimiter, validateBody(registerSchema), auth.register);
router.post('/auth/login', loginLimiter, validateBody(loginSchema), auth.login);
router.post('/auth/logout', auth.logout);
router.get('/auth/me', auth.me);
router.post('/auth/forgot-password', sensitiveLimiter, validateBody(forgotPasswordSchema), auth.forgotPassword);
router.post('/auth/reset-password', sensitiveLimiter, validateBody(resetPasswordSchema), auth.resetPassword);
router.patch('/auth/profile', requireAuth, validateBody(updateProfileSchema), auth.updateProfile);
router.post('/auth/change-password', requireAuth, loginLimiter, validateBody(changePasswordSchema), auth.changePassword);

// ---------- Public catalog ----------
router.get('/products', catalog.listProducts);
router.get('/products/:id', catalog.getProduct);
router.get('/categories', catalog.listCategories);
router.get('/settings/public', catalog.getPublicSettings);

// ---------- Cart (any signed-in user, only their own cart) ----------
router.get('/cart', requireAuth, cart.showCart);
router.post('/cart/items', requireAuth, validateBody(cartItemSchema), cart.addItem);
router.patch('/cart/items/:productId', requireAuth, validateBody(cartQuantitySchema), cart.setQuantity);
router.delete('/cart/items/:productId', requireAuth, cart.removeItem);
router.delete('/cart', requireAuth, cart.clearCart);
router.post('/cart/merge', requireAuth, validateBody(cartMergeSchema), cart.mergeCart);

// ---------- Orders (owner or admin) ----------
router.post('/orders', requireAuth, orderLimiter, validateBody(createOrderSchema), orders.createOrder);
router.get('/orders', requireAuth, orders.myOrders);
router.get('/orders/:id', requireAuth, orders.getOrder);
router.get('/orders/:id/pdf', requireAuth, orders.downloadPdf);
router.post('/orders/:id/resend-email', requireAuth, sensitiveLimiter, orders.resendEmail);

// ---------- Admin (server-side role check on EVERY route) ----------
const a = Router();
a.use(requireAdmin);
a.get('/stats', admin.stats);

a.get('/products', admin.adminListProducts);
a.post('/products', validateBody(productSchema), admin.createProduct);
a.put('/products/:id', validateBody(productSchema), admin.updateProduct);
a.delete('/products/:id', admin.deleteProduct);
a.post('/products/:id/image', imageUpload.single('image'), admin.uploadProductImage);
a.delete('/products/:id/image', admin.removeProductImage);

a.post('/categories', validateBody(categorySchema), admin.createCategory);
a.put('/categories/:id', validateBody(categorySchema), admin.updateCategory);
a.delete('/categories/:id', admin.deleteCategory);

a.get('/orders', admin.adminListOrders);
a.get('/orders/:id', admin.adminGetOrder);
a.patch('/orders/:id/status', validateBody(orderStatusSchema), admin.updateOrderStatus);

a.get('/customers', admin.listCustomers);
a.get('/customers/:id', admin.getCustomer);

a.get('/settings', admin.adminGetSettings);
a.put('/settings', validateBody(settingsSchema), admin.updateSettings);
a.post('/settings/logo', imageUpload.single('logo'), admin.uploadLogo);
a.delete('/settings/logo', admin.removeLogo);

router.use('/admin', a);
