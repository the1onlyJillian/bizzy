import { lazy, Suspense } from 'react'
import { BrowserRouter, Link, Navigate, Route, Routes } from 'react-router-dom'
import { AuthProvider } from './contexts/AuthContext'
import { ToastProvider } from './contexts/ToastContext'
import { AppLayout } from './layouts/AppLayout'
import { PublicOnly, RequireRole } from './routes/guards'
import { Spinner } from './components/common/ui'

const LandingPage = lazy(() => import('./pages/LandingPage'))
const LoginPage = lazy(() => import('./pages/auth/LoginPage'))
const RegisterPage = lazy(() => import('./pages/auth/RegisterPage'))
const ForgotPasswordPage = lazy(() => import('./pages/auth/ForgotPasswordPage'))
const ResetPasswordPage = lazy(() => import('./pages/auth/ResetPasswordPage'))
const OverviewPage = lazy(() => import('./pages/admin/OverviewPage'))
const CategoriesPage = lazy(() => import('./pages/admin/CategoriesPage'))
const InventoryPage = lazy(() => import('./pages/admin/InventoryPage'))
const ExpensesPage = lazy(() => import('./pages/admin/ExpensesPage'))
const StaffPage = lazy(() => import('./pages/admin/StaffPage'))
const ReportsPage = lazy(() => import('./pages/admin/ReportsPage'))
const BizzyAiPage = lazy(() => import('./pages/admin/BizzyAiPage'))
const SettingsPage = lazy(() => import('./pages/admin/SettingsPage'))
const ProductsPage = lazy(() => import('./pages/shared/ProductsPage'))
const CashierPage = lazy(() => import('./pages/shared/CashierPage'))
const TransactionsPage = lazy(() => import('./pages/shared/TransactionsPage'))
const ProfilePage = lazy(() => import('./pages/shared/ProfilePage'))
const StaffDashboardPage = lazy(() => import('./pages/staff/StaffDashboardPage'))

function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-3 p-6 text-center">
      <p className="font-display text-6xl font-bold text-pw-700">404</p>
      <p className="text-slate">Halaman tidak ditemukan.</p>
      <Link to="/" className="rounded-xl bg-pw-700 px-5 py-2.5 font-semibold text-white hover:bg-pw-800">Ke beranda</Link>
    </div>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <ToastProvider>
        <AuthProvider>
          <Suspense fallback={<Spinner />}>
            <Routes>
              <Route path="/" element={<LandingPage />} />
              <Route path="/login" element={<PublicOnly><LoginPage /></PublicOnly>} />
              <Route path="/register" element={<PublicOnly><RegisterPage /></PublicOnly>} />
              <Route path="/forgot-password" element={<PublicOnly><ForgotPasswordPage /></PublicOnly>} />
              <Route path="/reset-password" element={<ResetPasswordPage />} />

              <Route path="/admin" element={<RequireRole role="admin"><AppLayout /></RequireRole>}>
                <Route index element={<OverviewPage />} />
                <Route path="products" element={<ProductsPage canManage />} />
                <Route path="categories" element={<CategoriesPage />} />
                <Route path="inventory" element={<InventoryPage />} />
                <Route path="transactions" element={<TransactionsPage scope="all" />} />
                <Route path="cashier" element={<CashierPage />} />
                <Route path="expenses" element={<ExpensesPage />} />
                <Route path="staff" element={<StaffPage />} />
                <Route path="reports" element={<ReportsPage />} />
                <Route path="ai" element={<BizzyAiPage />} />
                <Route path="settings" element={<SettingsPage />} />
              </Route>

              <Route path="/staff" element={<RequireRole role="staff"><AppLayout /></RequireRole>}>
                <Route index element={<StaffDashboardPage />} />
                <Route path="cashier" element={<CashierPage />} />
                <Route path="products" element={<ProductsPage canManage={false} />} />
                <Route path="transactions" element={<TransactionsPage scope="mine" />} />
                <Route path="profile" element={<ProfilePage />} />
              </Route>

              <Route path="/dashboard" element={<Navigate to="/login" replace />} />
              <Route path="*" element={<NotFound />} />
            </Routes>
          </Suspense>
        </AuthProvider>
      </ToastProvider>
    </BrowserRouter>
  )
}
