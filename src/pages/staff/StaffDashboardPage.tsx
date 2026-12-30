import { Link } from 'react-router-dom'
import { endOfDay, startOfDay } from 'date-fns'
import { Banknote, PackageX, Receipt, ShoppingCart } from 'lucide-react'
import { api } from '../../services/api'
import { useAsync } from '../../hooks/useAsync'
import { useSession } from '../../contexts/AuthContext'
import { Card, EmptyState, ErrorState, Skeleton, StatCard, StockBadge } from '../../components/common/ui'
import { formatDateTime, formatRupiah, PAYMENT_LABEL } from '../../utils/format'
import { lowStock, sumSales } from '../../utils/analytics'

function greeting() {
  const h = new Date().getHours()
  return h < 11 ? 'Selamat pagi' : h < 15 ? 'Selamat siang' : h < 18 ? 'Selamat sore' : 'Selamat malam'
}

/** Dashboard Staff: hanya data milik staff + info stok. Tidak ada informasi keuangan bisnis. */
export default function StaffDashboardPage() {
  const session = useSession()
  const { data, loading, error, reload } = useAsync(async () => {
    const now = new Date()
    const [today, recent, products] = await Promise.all([
      api.listTransactions({ mine: true, from: startOfDay(now), to: endOfDay(now) }),
      api.listTransactions({ mine: true, limit: 6 }),
      api.listProducts(),
    ])
    return { today, recent, products }
  })
  const s = data ? sumSales(data.today) : null
  const low = data ? lowStock(data.products) : []

  return (
    <>
      <div className="mb-6 overflow-hidden rounded-3xl bg-pw-900 p-6 text-white sm:p-8">
        <p className="text-pw-200">{greeting()},</p>
        <h1 className="font-display text-2xl font-semibold sm:text-3xl">{session.user.full_name} 👋</h1>
        <p className="mt-1 text-pw-200">Semangat melayani pelanggan di {session.business.business_name} hari ini!</p>
        <Link to="/staff/cashier" className="mt-5 inline-flex items-center gap-2 rounded-xl bg-white px-5 py-3 font-semibold text-pw-900 hover:bg-pw-100">
          <ShoppingCart className="size-5" /> Buka Kasir
        </Link>
      </div>
      {error ? <ErrorState message={error} onRetry={reload} /> : loading || !data || !s ? (
        <div className="grid gap-3 sm:grid-cols-3">{[1, 2, 3].map((i) => <Skeleton key={i} className="h-28" />)}</div>
      ) : (
        <div className="space-y-6">
          <div className="grid gap-3 sm:grid-cols-3">
            <StatCard label="Transaksi saya hari ini" value={s.count} icon={<Receipt className="size-5" />} />
            <StatCard label="Penjualan saya hari ini" value={formatRupiah(s.revenue)} icon={<Banknote className="size-5" />} />
            <StatCard label="Produk stok menipis" value={low.length} icon={<PackageX className="size-5" />} tone={low.length ? 'warning' : undefined} />
          </div>
          <div className="grid gap-6 xl:grid-cols-2">
            <Card title="Transaksi terbaru saya" action={<Link to="/staff/transactions" className="text-sm font-semibold text-pw-700 hover:underline">Lihat semua</Link>}>
              {data.recent.length ? (
                <ul className="divide-y divide-line">
                  {data.recent.map((t) => (
                    <li key={t.id} className="flex justify-between gap-3 py-2.5">
                      <div><p className="text-sm font-semibold">{t.transaction_number}</p><p className="text-xs text-slate">{formatDateTime(t.created_at)} • {PAYMENT_LABEL[t.payment_method]}</p></div>
                      <span className="font-semibold">{formatRupiah(t.total_amount)}</span>
                    </li>
                  ))}
                </ul>
              ) : <EmptyState title="Belum ada transaksi" description="Transaksi yang kamu buat akan muncul di sini." />}
            </Card>
            <Card title="Info stok" action={<Link to="/staff/products" className="text-sm font-semibold text-pw-700 hover:underline">Semua produk</Link>}>
              {low.length ? (
                <ul className="divide-y divide-line">
                  {low.slice(0, 6).map((p) => (
                    <li key={p.id} className="flex items-center justify-between py-2.5">
                      <div><p className="text-sm font-semibold">{p.product_name}</p><p className="text-xs text-slate">Sisa {p.stock} {p.unit}</p></div>
                      <StockBadge stock={p.stock} min={p.minimum_stock} />
                    </li>
                  ))}
                </ul>
              ) : <EmptyState title="Stok aman" description={`${data.products.length} produk siap dijual.`} />}
              {low.length > 0 && <p className="mt-3 text-xs text-slate">Laporkan ke Admin jika produk perlu segera direstock.</p>}
            </Card>
          </div>
        </div>
      )}
    </>
  )
}
