import { Suspense, lazy } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useParams } from 'react-router-dom';
import { ToastProvider } from './context/ToastContext';
import { SettingsProvider } from './context/SettingsContext';
import { AuthProvider } from './context/AuthContext';
import { CartProvider } from './context/CartContext';
import { MainLayout } from './layouts/MainLayout';
import { AdminLayout } from './layouts/AdminLayout';
import { OrderFlowLayout } from './layouts/OrderFlowLayout';
import { GuestOnly, RequireAdmin, RequireAuth } from './layouts/Guards';
import { Spinner } from './components/ui/Feedback';
import HomePage from './pages/HomePage';

const ProductsPage = lazy(() => import('./pages/ProductsPage'));
const ProductDetailPage = lazy(() => import('./pages/ProductDetailPage'));
const CartPage = lazy(() => import('./pages/CartPage'));
const CheckoutPage = lazy(() => import('./pages/CheckoutPage'));
const OrderRequestPage = lazy(() => import('./pages/OrderRequestPage'));
const AccountPage = lazy(() => import('./pages/account/AccountPage'));
const OrderDetailPage = lazy(() => import('./pages/account/OrderDetailPage'));
const LoginPage = lazy(() => import('./pages/auth/LoginPage'));
const RegisterPage = lazy(() => import('./pages/auth/RegisterPage'));
const ForgotPasswordPage = lazy(() => import('./pages/auth/ForgotPasswordPage'));
const ResetPasswordPage = lazy(() => import('./pages/auth/ResetPasswordPage'));
const NotFoundPage = lazy(() => import('./pages/NotFoundPage'));
const DashboardPage = lazy(() => import('./pages/admin/DashboardPage'));
const ProductsAdminPage = lazy(() => import('./pages/admin/ProductsAdminPage'));
const CategoriesPage = lazy(() => import('./pages/admin/CategoriesPage'));
const OrdersAdminPage = lazy(() => import('./pages/admin/OrdersAdminPage'));
const CustomersPage = lazy(() => import('./pages/admin/CustomersPage'));
const CustomerDetailPage = lazy(() => import('./pages/admin/CustomerDetailPage'));
const SettingsPage = lazy(() => import('./pages/admin/SettingsPage'));

export default function App() {
  return (
    <BrowserRouter>
      <ToastProvider>
        <SettingsProvider>
          <AuthProvider>
            <CartProvider>
              <Suspense fallback={<Spinner className="min-h-screen" />}>
                <Routes>
                  <Route element={<MainLayout />}>
                    <Route index element={<HomePage />} />
                    <Route path="products" element={<ProductsPage />} />
                    <Route path="products/:id" element={<ProductDetailPage />} />
                    <Route path="cart" element={<RequireAuth><CartPage /></RequireAuth>} />
                    <Route path="account" element={<RequireAuth><AccountPage /></RequireAuth>} />
                    <Route path="account/orders" element={<Navigate to="/account" replace />} />
                    <Route path="account/orders/:id" element={<RequireAuth><OrderDetailPage /></RequireAuth>} />
                    <Route path="*" element={<NotFoundPage />} />
                  </Route>

                  <Route element={<RequireAuth><OrderFlowLayout /></RequireAuth>}>
                    <Route path="checkout" element={<CheckoutPage />} />
                    <Route path="order-request/:id" element={<OrderRequestPage />} />
                  </Route>

                  <Route path="login" element={<GuestOnly><LoginPage /></GuestOnly>} />
                  <Route path="register" element={<GuestOnly><RegisterPage /></GuestOnly>} />
                  <Route path="forgot-password" element={<GuestOnly><ForgotPasswordPage /></GuestOnly>} />
                  <Route path="reset-password" element={<ResetPasswordPage />} />

                  <Route path="admin" element={<RequireAdmin><AdminLayout /></RequireAdmin>}>
                    <Route index element={<DashboardPage />} />
                    <Route path="products" element={<ProductsAdminPage />} />
                    <Route path="categories" element={<CategoriesPage />} />
                    <Route path="orders" element={<OrdersAdminPage />} />
                    <Route path="orders/:id" element={<OrderRedirect />} />
                    <Route path="customers" element={<CustomersPage />} />
                    <Route path="customers/:id" element={<CustomerDetailPage />} />
                    <Route path="settings" element={<SettingsPage />} />
                  </Route>
                </Routes>
              </Suspense>
            </CartProvider>
          </AuthProvider>
        </SettingsProvider>
      </ToastProvider>
    </BrowserRouter>
  );
}

function OrderRedirect() {
  const { id } = useParams();
  return <Navigate to={`/admin/orders?selected=${id}`} replace />;
}
