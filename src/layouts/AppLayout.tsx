import { useEffect, useState } from 'react'
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import {
  BarChart3, Boxes, CreditCard, FolderTree, LayoutDashboard, LogOut, Menu, Package, Receipt, Settings, ShoppingCart,
  Sparkles, UserCircle, Users, Wallet, X,
} from 'lucide-react'
import { useAuth, useSession } from '../contexts/AuthContext'
import { cx, Logo } from '../components/common/ui'
import { api } from '../services/api'

type NavItem = { to: string; label: string; icon: typeof LayoutDashboard; end?: boolean }

const ADMIN_NAV: NavItem[] = [
  { to: '/admin', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/admin/products', label: 'Produk', icon: Package },
  { to: '/admin/categories', label: 'Kategori', icon: FolderTree },
  { to: '/admin/inventory', label: 'Inventaris', icon: Boxes },
  { to: '/admin/transactions', label: 'Transaksi', icon: Receipt },
  { to: '/admin/expenses', label: 'Pengeluaran', icon: Wallet },
  { to: '/admin/staff', label: 'Staff', icon: Users },
  { to: '/admin/reports', label: 'Laporan', icon: BarChart3 },
  { to: '/admin/ai', label: 'Bizzy AI', icon: Sparkles },
  { to: '/admin/settings', label: 'Pengaturan', icon: Settings },
]

const STAFF_NAV: NavItem[] = [
  { to: '/staff', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/staff/cashier', label: 'Kasir', icon: ShoppingCart },
  { to: '/staff/products', label: 'Produk', icon: Package },
  { to: '/staff/transactions', label: 'Transaksi Saya', icon: CreditCard },
  { to: '/staff/profile', label: 'Profil Saya', icon: UserCircle },
]

export function AppLayout() {
  const session = useSession()
  const { signOut } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [open, setOpen] = useState(false)
  const nav = session.role === 'admin' ? ADMIN_NAV : STAFF_NAV

  useEffect(() => { setOpen(false) }, [location.pathname])

  const logout = async () => {
    await signOut()
    navigate('/login', { replace: true })
  }

  const sidebar = (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between px-5 py-5">
        <Logo />
        <button className="rounded-lg p-1 text-pw-800 hover:bg-pw-100 lg:hidden" onClick={() => setOpen(false)} aria-label="Tutup menu"><X className="size-5" /></button>
      </div>
      <div className="mx-4 mb-4 rounded-2xl bg-pw-100 px-4 py-3">
        <p className="truncate text-sm font-semibold text-pw-900">{session.business.business_name}</p>
        <p className="text-xs text-slate">{session.role === 'admin' ? 'Admin' : 'Staff'}</p>
      </div>
      <nav className="flex-1 space-y-1 overflow-y-auto px-3" aria-label="Navigasi utama">
        {nav.map(({ to, label, icon: Icon, end }) => (
          <NavLink key={to} to={to} end={end}
            className={({ isActive }) => cx(
              'flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition',
              isActive ? 'bg-pw-100 text-pw-800' : 'text-slate hover:bg-pw-50 hover:text-ink',
            )}>
            <Icon className="size-[18px]" aria-hidden /> {label}
          </NavLink>
        ))}
      </nav>
      <div className="border-t border-line p-3">
        <div className="mb-2 flex items-center gap-3 px-2">
          <span className="flex size-9 items-center justify-center rounded-full bg-pw-200 font-semibold text-pw-900">{session.user.full_name.slice(0, 1).toUpperCase()}</span>
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold">{session.user.full_name}</p>
            <p className="truncate text-xs text-slate">{session.user.email}</p>
          </div>
        </div>
        <button onClick={logout} className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold text-slate hover:bg-pw-50 hover:text-ink">
          <LogOut className="size-[18px]" /> Keluar
        </button>
      </div>
    </div>
  )

  return (
    <div className="min-h-screen bg-pw-50">
      {/* Sidebar desktop */}
      <aside className="fixed inset-y-0 left-0 hidden w-64 border-r border-line bg-white lg:block">{sidebar}</aside>
      {/* Drawer mobile */}
      {open && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 bg-pw-950/40" onClick={() => setOpen(false)} />
          <aside className="animate-pop absolute inset-y-0 left-0 w-72 bg-white shadow-soft">{sidebar}</aside>
        </div>
      )}
      <div className="lg:pl-64">
        <header className="sticky top-0 z-30 flex items-center gap-3 border-b border-line bg-white/90 px-4 py-3 backdrop-blur lg:hidden">
          <button onClick={() => setOpen(true)} className="rounded-lg p-1.5 text-pw-800 hover:bg-pw-100" aria-label="Buka menu"><Menu className="size-5" /></button>
          <Logo size="sm" />
        </header>
        {api.mode === 'demo' && (
          <div className="border-b border-line bg-info-bg px-4 py-2 text-center text-xs font-medium text-info-fg">
            Mode demo — data tersimpan di browser ini. Hubungkan Supabase (lihat README) untuk database & AI sungguhan.
          </div>
        )}
        <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
