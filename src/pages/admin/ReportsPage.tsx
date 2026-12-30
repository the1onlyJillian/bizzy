import { useMemo, useState } from 'react'
import { ArrowDownUp, Banknote, Download, Receipt, ShoppingBag, TrendingUp } from 'lucide-react'
import { api } from '../../services/api'
import { useAsync, usePagination } from '../../hooks/useAsync'
import { Badge, Button, Card, cx, EmptyState, ErrorState, LoadingRows, PageHeader, Pagination, SearchInput, StatCard, StockBadge, Table, Td, Th } from '../../components/common/ui'
import { PeriodFilter, usePeriod } from '../../components/dashboard/PeriodFilter'
import { IncomeExpenseChart, SalesAreaChart, SimpleBarChart, TopProductsChart } from '../../components/charts/Charts'
import { categorySales, productSales, sumSales, timeSeries } from '../../utils/analytics'
import { downloadCsv, formatDate, formatDateTime, formatRupiah, PAYMENT_LABEL } from '../../utils/format'
import type { Category, Expense, Member, Product, Transaction } from '../../types'

type Tab = 'sales' | 'finance' | 'products' | 'staff'
const TABS: [Tab, string][] = [['sales', 'Penjualan'], ['finance', 'Pendapatan & Pengeluaran'], ['products', 'Produk'], ['staff', 'Staff']]

export default function ReportsPage() {
  const [tab, setTab] = useState<Tab>('sales')
  const period = usePeriod('month')
  const { from, to } = period.range
  const { data, loading, error, reload } = useAsync(async () => {
    const [txs, expenses, products, categories, members] = await Promise.all([
      api.listTransactions({ from, to }), api.listExpenses({ from, to }), api.listProducts({ includeInactive: true }), api.listCategories(), api.listMembers(),
    ])
    return { txs, expenses, products, categories, members }
  }, [from.getTime(), to.getTime()])

  return (
    <>
      <PageHeader title="Laporan Bisnis" description="Analisis penjualan, keuangan sederhana, produk, dan performa staff." actions={<PeriodFilter period={period} />} />
      <div className="mb-5 flex gap-1 overflow-x-auto rounded-xl border border-line bg-white p-1" role="tablist">
        {TABS.map(([k, l]) => (
          <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)}
            className={cx('whitespace-nowrap rounded-lg px-4 py-1.5 text-sm font-semibold', tab === k ? 'bg-pw-100 text-pw-800' : 'text-slate hover:text-ink')}>{l}</button>
        ))}
      </div>
      {error ? <ErrorState message={error} onRetry={reload} /> : loading || !data ? <Card><LoadingRows rows={8} /></Card> : (
        tab === 'sales' ? <SalesReport data={data} range={period.range} />
          : tab === 'finance' ? <FinanceReport data={data} range={period.range} />
            : tab === 'products' ? <ProductReport data={data} />
              : <StaffReport data={data} />
      )}
    </>
  )
}

type Data = { txs: Transaction[]; expenses: Expense[]; products: Product[]; categories: Category[]; members: Member[] }

function SalesReport({ data, range }: { data: Data; range: { from: Date; to: Date } }) {
  const [q, setQ] = useState('')
  const s = sumSales(data.txs)
  const series = timeSeries(data.txs, data.expenses, range)
  const list = data.txs.filter((t) => !q || t.transaction_number.toLowerCase().includes(q.toLowerCase()) || t.staff_name.toLowerCase().includes(q.toLowerCase()))
  const pg = usePagination(list, 10)
  const sold = productSales(data.txs)
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="Total penjualan" value={formatRupiah(s.revenue)} icon={<Banknote className="size-5" />} />
        <StatCard label="Jumlah transaksi" value={s.count} icon={<Receipt className="size-5" />} />
        <StatCard label="Rata-rata transaksi" value={formatRupiah(s.avg)} icon={<TrendingUp className="size-5" />} />
        <StatCard label="Produk terjual" value={`${s.itemsSold} item`} icon={<ShoppingBag className="size-5" />} />
      </div>
      <Card title="Penjualan per periode"><SalesAreaChart data={series} /></Card>
      <div className="grid gap-6 xl:grid-cols-2">
        <Card title="Jumlah transaksi per periode"><SimpleBarChart data={series} dataKey="transaksi" label="Transaksi" /></Card>
        <Card title="Produk terjual" action={<Button size="sm" variant="outline" icon={<Download className="size-4" />} disabled={!sold.length}
          onClick={() => downloadCsv('produk-terjual.csv', [['Produk', 'Jumlah', 'Pendapatan', 'HPP'], ...sold.map((p) => [p.name, p.qty, p.revenue, p.cogs])])}>CSV</Button>}>
          {sold.length ? (
            <ul className="max-h-64 divide-y divide-line overflow-y-auto text-sm">
              {sold.map((p) => <li key={p.key} className="flex justify-between py-2"><span>{p.name}</span><span><strong>{p.qty}</strong> • {formatRupiah(p.revenue)}</span></li>)}
            </ul>
          ) : <EmptyState title="Belum ada produk terjual" />}
        </Card>
      </div>
      <Card title="Daftar transaksi" action={<Button size="sm" variant="outline" icon={<Download className="size-4" />} disabled={!list.length}
        onClick={() => downloadCsv('laporan-penjualan.csv', [['No.', 'Waktu', 'Kasir', 'Metode', 'Total'], ...list.map((t) => [t.transaction_number, formatDateTime(t.created_at), t.staff_name, PAYMENT_LABEL[t.payment_method], t.total_amount])])}>Ekspor CSV</Button>}>
        <SearchInput value={q} onChange={(v) => { setQ(v); pg.setPage(1) }} placeholder="Cari no. transaksi / kasir…" className="mb-4 max-w-sm" />
        {list.length ? (
          <>
            <Table>
              <thead><tr><Th>No.</Th><Th>Waktu</Th><Th>Kasir</Th><Th>Metode</Th><Th className="text-right">Total</Th></tr></thead>
              <tbody>{pg.slice.map((t) => (
                <tr key={t.id}><Td className="font-semibold">{t.transaction_number}</Td><Td className="text-slate">{formatDateTime(t.created_at)}</Td><Td>{t.staff_name}</Td><Td>{PAYMENT_LABEL[t.payment_method]}</Td><Td className="text-right font-semibold">{formatRupiah(t.total_amount)}</Td></tr>
              ))}</tbody>
            </Table>
            <Pagination page={pg.page} pages={pg.pages} total={pg.total} onChange={pg.setPage} />
          </>
        ) : <EmptyState title="Tidak ada transaksi" />}
      </Card>
    </div>
  )
}

function FinanceReport({ data, range }: { data: Data; range: { from: Date; to: Date } }) {
  const s = sumSales(data.txs)
  const exp = data.expenses.reduce((a, e) => a + e.amount, 0)
  const op = s.grossProfit - exp
  const series = timeSeries(data.txs, data.expenses, range)
  const rows: [string, number, string?][] = [
    ['Pendapatan penjualan', s.revenue, 'Total penjualan yang valid'],
    ['HPP (harga pokok penjualan)', -s.cogs, 'Modal produk terjual berdasarkan snapshot saat transaksi'],
    ['Laba kotor', s.grossProfit],
    ['Pengeluaran tercatat', -exp],
    ['Hasil operasional sederhana', op, 'Laba kotor − pengeluaran tercatat. Bukan laba bersih akuntansi.'],
  ]
  const byCat = new Map<string, number>()
  data.expenses.forEach((e) => byCat.set(e.category, (byCat.get(e.category) ?? 0) + e.amount))
  return (
    <div className="space-y-6">
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)]">
        <Card title="Ringkasan hasil usaha" subtitle={`${formatDate(range.from)} – ${formatDate(range.to)}`}
          action={<Button size="sm" variant="outline" icon={<Download className="size-4" />} onClick={() => downloadCsv('pendapatan-pengeluaran.csv', [['Pos', 'Nominal'], ...rows.map(([k, v]) => [k, v])])}>CSV</Button>}>
          <dl className="divide-y divide-line">
            {rows.map(([k, v, hint], i) => (
              <div key={k} className={cx('flex items-start justify-between gap-4 py-3', (i === 2 || i === 4) && 'font-semibold')}>
                <dt><p>{k}</p>{hint && <p className="text-xs font-normal text-slate">{hint}</p>}</dt>
                <dd className="whitespace-nowrap">{v < 0 ? '−' + formatRupiah(-v) : formatRupiah(v)}</dd>
              </div>
            ))}
          </dl>
          <div className="mt-3">{op >= 0 ? <Badge tone="success">Hasil operasional positif</Badge> : <Badge tone="danger">Hasil operasional negatif</Badge>}</div>
        </Card>
        <Card title="Grafik pendapatan & pengeluaran"><IncomeExpenseChart data={series} /></Card>
      </div>
      <Card title="Pengeluaran per kategori">
        {byCat.size ? (
          <SimpleBarChart money label="Pengeluaran" dataKey="value" data={[...byCat].sort((a, b) => b[1] - a[1]).map(([label, value]) => ({ label, value }))} />
        ) : <EmptyState title="Belum ada pengeluaran" />}
      </Card>
    </div>
  )
}

function ProductReport({ data }: { data: Data }) {
  const [sortKey, setSortKey] = useState<'qty' | 'revenue' | 'profit' | 'stock'>('qty')
  const [asc, setAsc] = useState(false)
  const sales = useMemo(() => new Map(productSales(data.txs).map((p) => [p.key, p])), [data.txs])
  const rows = data.products.map((p) => {
    const s = sales.get(p.id)
    return { p, qty: s?.qty ?? 0, revenue: s?.revenue ?? 0, profit: (s?.revenue ?? 0) - (s?.cogs ?? 0), stock: p.stock }
  }).sort((a, b) => (asc ? 1 : -1) * (a[sortKey] - b[sortKey]))
  const top = [...rows].filter((r) => r.qty > 0).sort((a, b) => b.qty - a.qty).slice(0, 6).map((r) => ({ name: r.p.product_name, qty: r.qty }))
  const least = [...rows].filter((r) => r.p.is_active).sort((a, b) => a.qty - b.qty).slice(0, 5)
  const cats = categorySales(data.txs, data.products, data.categories)
  const pg = usePagination(rows, 10)
  const sortBtn = (k: typeof sortKey, label: string) => (
    <button className="inline-flex items-center gap-1 uppercase" onClick={() => { if (sortKey === k) setAsc(!asc); else { setSortKey(k); setAsc(false) } }}>
      {label} <ArrowDownUp className={cx('size-3', sortKey === k ? 'text-pw-700' : 'opacity-40')} />
    </button>
  )
  return (
    <div className="space-y-6">
      <div className="grid gap-6 xl:grid-cols-2">
        <Card title="Produk terlaris">{top.length ? <TopProductsChart data={top} /> : <EmptyState title="Belum ada penjualan" />}</Card>
        <Card title="Kurang diminati">
          <ul className="divide-y divide-line text-sm">
            {least.map((r) => <li key={r.p.id} className="flex justify-between py-2.5"><span>{r.p.product_name}</span><span className="text-slate">{r.qty} terjual</span></li>)}
          </ul>
          {cats[0] && <p className="mt-4 rounded-xl bg-pw-50 p-3 text-sm">Kategori terbaik: <strong>{cats[0].name}</strong> ({formatRupiah(cats[0].value)})</p>}
        </Card>
      </div>
      <Card title="Performa & stok produk" action={<Button size="sm" variant="outline" icon={<Download className="size-4" />}
        onClick={() => downloadCsv('laporan-produk.csv', [['Produk', 'SKU', 'Terjual', 'Pendapatan', 'Laba kotor', 'Stok', 'Status stok'],
          ...rows.map((r) => [r.p.product_name, r.p.sku, r.qty, r.revenue, r.profit, r.stock, r.stock === 0 ? 'Habis' : r.stock <= r.p.minimum_stock ? 'Menipis' : 'Aman'])])}>Ekspor CSV</Button>}>
        <Table>
          <thead><tr><Th>Produk</Th><Th className="text-right">{sortBtn('qty', 'Terjual')}</Th><Th className="text-right">{sortBtn('revenue', 'Pendapatan')}</Th><Th className="text-right">{sortBtn('profit', 'Laba kotor')}</Th><Th className="text-right">{sortBtn('stock', 'Stok')}</Th><Th>Status</Th></tr></thead>
          <tbody>{pg.slice.map((r) => (
            <tr key={r.p.id}>
              <Td><p className="font-semibold">{r.p.product_name}</p><p className="text-xs text-slate">{r.p.sku}{!r.p.is_active && ' • diarsipkan'}</p></Td>
              <Td className="text-right">{r.qty}</Td><Td className="text-right">{formatRupiah(r.revenue)}</Td><Td className="text-right">{formatRupiah(r.profit)}</Td>
              <Td className="text-right">{r.stock}</Td><Td><StockBadge stock={r.stock} min={r.p.minimum_stock} /></Td>
            </tr>
          ))}</tbody>
        </Table>
        <Pagination page={pg.page} pages={pg.pages} total={pg.total} onChange={pg.setPage} />
      </Card>
    </div>
  )
}

function StaffReport({ data }: { data: Data }) {
  const [selected, setSelected] = useState<string | null>(null)
  const rows = data.members.map((m) => ({ m, ...sumSales(data.txs.filter((t) => t.staff_id === m.user_id)) })).sort((a, b) => b.revenue - a.revenue)
  const txs = data.txs.filter((t) => t.staff_id === selected)
  return (
    <div className="space-y-6">
      <Card title="Performa staff" action={<Button size="sm" variant="outline" icon={<Download className="size-4" />}
        onClick={() => downloadCsv('laporan-staff.csv', [['Nama', 'Role', 'Transaksi', 'Total penjualan', 'Rata-rata'], ...rows.map((r) => [r.m.full_name, r.m.role, r.count, r.revenue, Math.round(r.avg)])])}>Ekspor CSV</Button>}>
        <SimpleBarChart money label="Penjualan" dataKey="value" data={rows.map((r) => ({ label: r.m.full_name.split(' ')[0], value: r.revenue }))} />
        <Table>
          <thead><tr><Th>Nama</Th><Th className="text-right">Transaksi</Th><Th className="text-right">Total penjualan</Th><Th className="text-right">Rata-rata</Th><Th className="text-right">Riwayat</Th></tr></thead>
          <tbody>{rows.map((r) => (
            <tr key={r.m.id} className={selected === r.m.user_id ? 'bg-pw-50' : ''}>
              <Td><p className="font-semibold">{r.m.full_name}</p><p className="text-xs text-slate">{r.m.role === 'admin' ? 'Admin' : 'Staff'}</p></Td>
              <Td className="text-right">{r.count}</Td><Td className="text-right font-semibold">{formatRupiah(r.revenue)}</Td><Td className="text-right">{formatRupiah(r.avg)}</Td>
              <Td className="text-right"><Button size="sm" variant="outline" onClick={() => setSelected(selected === r.m.user_id ? null : r.m.user_id)}>{selected === r.m.user_id ? 'Tutup' : 'Lihat'}</Button></Td>
            </tr>
          ))}</tbody>
        </Table>
      </Card>
      {selected && (
        <Card title={`Riwayat transaksi — ${data.members.find((m) => m.user_id === selected)?.full_name}`}>
          {txs.length ? (
            <ul className="max-h-96 divide-y divide-line overflow-y-auto text-sm">
              {txs.map((t) => <li key={t.id} className="flex justify-between py-2"><span>{t.transaction_number} <span className="text-slate">• {formatDateTime(t.created_at)}</span></span><span className="font-semibold">{formatRupiah(t.total_amount)}</span></li>)}
            </ul>
          ) : <EmptyState title="Tidak ada transaksi pada periode ini" />}
        </Card>
      )}
    </div>
  )
}
