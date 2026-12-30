import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { endOfDay, startOfDay } from 'date-fns'
import { AlertTriangle, Banknote, Package, Receipt, ShoppingBag, Sparkles, TrendingUp, Wallet } from 'lucide-react'
import { api } from '../../services/api'
import { useAsync } from '../../hooks/useAsync'
import { useSession } from '../../contexts/AuthContext'
import { Badge, Card, EmptyState, ErrorState, PageHeader, Skeleton, StatCard, StockBadge } from '../../components/common/ui'
import { PeriodFilter, usePeriod } from '../../components/dashboard/PeriodFilter'
import { CategoryPie, IncomeExpenseChart, SalesAreaChart, TopProductsChart } from '../../components/charts/Charts'
import { categorySales, lowStock, productSales, sumSales, timeSeries } from '../../utils/analytics'
import { formatDateTime, formatNumber, formatRupiah, PAYMENT_LABEL } from '../../utils/format'

const DAYS = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu']

export default function OverviewPage() {
  const session = useSession()
  const period = usePeriod('7d')
  const { from, to } = period.range

  const { data, loading, error, reload } = useAsync(async () => {
    const now = new Date()
    const [products, categories, txs, expenses, today] = await Promise.all([
      api.listProducts(),
      api.listCategories(),
      api.listTransactions({ from, to }),
      api.listExpenses({ from, to }),
      api.listTransactions({ from: startOfDay(now), to: endOfDay(now) }),
    ])
    return { products, categories, txs, expenses, today }
  }, [from.getTime(), to.getTime()])

  const view = useMemo(() => {
    if (!data) return null
    const s = sumSales(data.txs)
    const t = sumSales(data.today)
    const expenseTotal = data.expenses.reduce((a, e) => a + e.amount, 0)
    const low = lowStock(data.products)
    const top = productSales(data.txs)
    const byDow = new Array(7).fill(0)
    for (const tx of data.txs) byDow[new Date(tx.created_at).getDay()] += tx.total_amount
    const staffActive = new Set(data.txs.map((x) => x.staff_id)).size
    const tips: string[] = []
    if (low.length) tips.push(`${low.length} produk perlu restock segera, terutama ${low.slice(0, 2).map((p) => p.product_name).join(' & ')}.`)
    if (top[0]) tips.push(`${top[0].name} paling laris di periode ini — pastikan stoknya selalu tersedia.`)
    if (s.count && Math.max(...byDow) > 0) tips.push(`Hari ${DAYS[byDow.indexOf(Math.max(...byDow))]} paling ramai. Siapkan stok & staff ekstra.`)
    if (s.grossProfit - expenseTotal < 0) tips.push('Pengeluaran periode ini melebihi laba kotor. Tinjau pos pengeluaran terbesar.')
    return {
      s, t, expenseTotal, low, top, staffActive, tips,
      series: timeSeries(data.txs, data.expenses, period.range),
      cats: categorySales(data.txs, data.products, data.categories),
    }
  }, [data, period.range])

  return (
    <>
      <PageHeader title={`Halo, ${session.user.full_name.split(' ')[0]}! 👋`} description="Ringkasan kondisi bisnismu." actions={<PeriodFilter period={period} />} />
      {error ? <ErrorState message={error} onRetry={reload} /> : loading || !view || !data ? <OverviewSkeleton /> : (
        <div className="space-y-6">
          <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
            <StatCard label="Penjualan hari ini" value={formatRupiah(view.t.revenue)} icon={<Banknote className="size-5" />} />
            <StatCard label="Transaksi hari ini" value={formatNumber(view.t.count)} icon={<Receipt className="size-5" />} />
            <StatCard label="Total produk" value={formatNumber(data.products.length)} icon={<Package className="size-5" />} hint="Produk aktif" />
            <StatCard label="Stok menipis" value={formatNumber(view.low.length)} icon={<AlertTriangle className="size-5" />} tone={view.low.length ? 'warning' : undefined} hint="≤ stok minimum" />
            <StatCard label="Pengeluaran" value={formatRupiah(view.expenseTotal)} icon={<Wallet className="size-5" />} hint="Periode dipilih" />
            <StatCard label="Estimasi laba kotor" value={formatRupiah(view.s.grossProfit)} icon={<TrendingUp className="size-5" />} hint="Periode dipilih" />
          </div>

          <div className="grid gap-6 xl:grid-cols-3">
            <Card title="Grafik penjualan" subtitle={`${formatRupiah(view.s.revenue)} dari ${view.s.count} transaksi`} className="xl:col-span-2">
              {view.s.count ? <SalesAreaChart data={view.series} /> : <EmptyState title="Belum ada penjualan" description="Belum ada transaksi pada periode ini." />}
            </Card>
            <Card title="Rekomendasi singkat BIZZY" action={<Sparkles className="size-5 text-pw-700" />}>
              {view.tips.length ? (
                <ul className="space-y-3 text-sm">
                  {view.tips.map((t) => <li key={t} className="rounded-xl bg-pw-50 p-3">{t}</li>)}
                </ul>
              ) : <p className="text-sm text-slate">Belum ada saran — catat lebih banyak transaksi agar BIZZY bisa membaca polanya.</p>}
              <Link to="/admin/ai" className="mt-4 inline-flex text-sm font-semibold text-pw-700 hover:underline">Tanya Bizzy AI →</Link>
            </Card>
          </div>

          <div className="grid gap-6 xl:grid-cols-2">
            <Card title="Pendapatan & pengeluaran">
              <IncomeExpenseChart data={view.series} />
            </Card>
            <Card title="Distribusi penjualan per kategori">
              {view.cats.length ? <CategoryPie data={view.cats} /> : <EmptyState title="Belum ada data kategori" />}
            </Card>
          </div>

          <div className="grid gap-6 xl:grid-cols-3">
            <Card title="Produk paling laris" className="xl:col-span-2">
              {view.top.length ? <TopProductsChart data={view.top.slice(0, 6)} /> : <EmptyState title="Belum ada produk terjual" />}
            </Card>
            <Card title="Ringkasan aktivitas">
              <dl className="space-y-3 text-sm">
                {[
                  ['Produk terjual', `${formatNumber(view.s.itemsSold)} item`],
                  ['Rata-rata transaksi', formatRupiah(view.s.avg)],
                  ['HPP (modal terjual)', formatRupiah(view.s.cogs)],
                  ['Hasil operasional sederhana', formatRupiah(view.s.grossProfit - view.expenseTotal)],
                  ['Staff yang bertransaksi', `${view.staffActive} orang`],
                ].map(([k, v]) => (
                  <div key={k} className="flex justify-between gap-3 border-b border-line pb-2 last:border-0"><dt className="text-slate">{k}</dt><dd className="font-semibold">{v}</dd></div>
                ))}
              </dl>
            </Card>
          </div>

          <div className="grid gap-6 xl:grid-cols-2">
            <Card title="Transaksi terbaru" action={<Link to="/admin/transactions" className="text-sm font-semibold text-pw-700 hover:underline">Lihat semua</Link>}>
              {data.txs.length ? (
                <ul className="divide-y divide-line">
                  {data.txs.slice(0, 6).map((t) => (
                    <li key={t.id} className="flex items-center justify-between gap-3 py-2.5">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold">{t.transaction_number}</p>
                        <p className="text-xs text-slate">{formatDateTime(t.created_at)} • {t.staff_name} • {PAYMENT_LABEL[t.payment_method]}</p>
                      </div>
                      <p className="shrink-0 font-semibold">{formatRupiah(t.total_amount)}</p>
                    </li>
                  ))}
                </ul>
              ) : <EmptyState title="Belum ada transaksi" icon={<ShoppingBag className="size-7" />} />}
            </Card>
            <Card title="Peringatan stok menipis" action={<Link to="/admin/inventory" className="text-sm font-semibold text-pw-700 hover:underline">Kelola stok</Link>}>
              {view.low.length ? (
                <ul className="divide-y divide-line">
                  {view.low.slice(0, 6).map((p) => (
                    <li key={p.id} className="flex items-center justify-between gap-3 py-2.5">
                      <div>
                        <p className="text-sm font-semibold">{p.product_name}</p>
                        <p className="text-xs text-slate">Stok {p.stock} {p.unit} • minimum {p.minimum_stock}</p>
                      </div>
                      <StockBadge stock={p.stock} min={p.minimum_stock} />
                    </li>
                  ))}
                </ul>
              ) : <EmptyState title="Semua stok aman" description="Tidak ada produk di bawah stok minimum." icon={<Badge tone="success">Aman</Badge>} />}
            </Card>
          </div>
        </div>
      )}
    </>
  )
}

function OverviewSkeleton() {
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">{Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-28" />)}</div>
      <div className="grid gap-6 xl:grid-cols-3"><Skeleton className="h-80 xl:col-span-2" /><Skeleton className="h-80" /></div>
    </div>
  )
}
