import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Download, Eye, Plus, Printer, Receipt as ReceiptIcon } from 'lucide-react'
import { api } from '../../services/api'
import { useAsync, usePagination } from '../../hooks/useAsync'
import { useSession } from '../../contexts/AuthContext'
import { useToast } from '../../contexts/ToastContext'
import { Badge, Button, Card, EmptyState, ErrorState, IconButton, LoadingRows, Modal, PageHeader, Pagination, SearchInput, Select, Table, Td, Th } from '../../components/common/ui'
import { PeriodFilter, usePeriod } from '../../components/dashboard/PeriodFilter'
import { printReceipt, Receipt } from '../../components/pos/Receipt'
import { downloadCsv, errorMessage, formatDateTime, formatRupiah, PAYMENT_LABEL } from '../../utils/format'
import { sumSales } from '../../utils/analytics'
import type { PaymentMethod, Transaction } from '../../types'

export default function TransactionsPage({ scope }: { scope: 'all' | 'mine' }) {
  const session = useSession()
  const toast = useToast()
  const period = usePeriod(scope === 'mine' ? '7d' : 'month')
  const [q, setQ] = useState('')
  const [staff, setStaff] = useState('')
  const [method, setMethod] = useState<PaymentMethod | ''>('')
  const [sort, setSort] = useState<'new' | 'old' | 'high' | 'low'>('new')
  const [detail, setDetail] = useState<Transaction | null>(null)
  const { from, to } = period.range

  const { data, loading, error, reload } = useAsync(async () => {
    const [txs, members, settings] = await Promise.all([
      api.listTransactions({ from, to, mine: scope === 'mine' }),
      scope === 'all' ? api.listMembers() : Promise.resolve([]),
      api.getSettings(),
    ])
    return { txs, members, settings }
  }, [from.getTime(), to.getTime(), scope])

  const list = useMemo(() => {
    const s = q.trim().toLowerCase()
    const r = (data?.txs ?? []).filter((t) =>
      (!s || t.transaction_number.toLowerCase().includes(s) || t.items.some((i) => i.product_name_snapshot.toLowerCase().includes(s)))
      && (!staff || t.staff_id === staff) && (!method || t.payment_method === method))
    return r.sort((a, b) => sort === 'new' ? b.created_at.localeCompare(a.created_at) : sort === 'old' ? a.created_at.localeCompare(b.created_at)
      : sort === 'high' ? b.total_amount - a.total_amount : a.total_amount - b.total_amount)
  }, [data, q, staff, method, sort])
  const pg = usePagination(list, 12)
  const sum = sumSales(list)

  const exportCsv = () => downloadCsv(`transaksi-${new Date().toISOString().slice(0, 10)}.csv`, [
    ['No. Transaksi', 'Waktu', 'Kasir', 'Item', 'Subtotal', 'Diskon', 'Total', 'Metode', 'Bayar', 'Kembalian'],
    ...list.map((t) => [t.transaction_number, formatDateTime(t.created_at), t.staff_name, t.items.map((i) => `${i.product_name_snapshot} x${i.quantity}`).join('; '),
      t.subtotal, t.discount, t.total_amount, PAYMENT_LABEL[t.payment_method], t.paid_amount, t.change_amount]),
  ])

  const cashierPath = session.role === 'admin' ? '/admin/cashier' : '/staff/cashier'
  return (
    <>
      <PageHeader title={scope === 'mine' ? 'Transaksi Saya' : 'Transaksi'}
        description={scope === 'mine' ? 'Riwayat transaksi yang kamu buat.' : 'Seluruh transaksi bisnis, termasuk yang dibuat Staff.'}
        actions={<>
          <Button variant="outline" icon={<Download className="size-4" />} onClick={exportCsv} disabled={!list.length}>Ekspor CSV</Button>
          <Link to={cashierPath} className="inline-flex h-10 items-center gap-2 rounded-xl bg-pw-700 px-4 text-sm font-semibold text-white hover:bg-pw-800"><Plus className="size-4" /> Transaksi baru</Link>
        </>} />
      <Card>
        <div className="mb-4 flex flex-wrap gap-2">
          <PeriodFilter period={period} />
          <SearchInput value={q} onChange={(v) => { setQ(v); pg.setPage(1) }} placeholder="Cari no. transaksi / produk…" className="w-full sm:w-64" />
          {scope === 'all' && (
            <Select value={staff} onChange={(e) => { setStaff(e.target.value); pg.setPage(1) }} className="w-auto" aria-label="Filter kasir">
              <option value="">Semua kasir</option>
              {data?.members.map((m) => <option key={m.user_id} value={m.user_id}>{m.full_name}</option>)}
            </Select>
          )}
          <Select value={method} onChange={(e) => { setMethod(e.target.value as PaymentMethod | ''); pg.setPage(1) }} className="w-auto" aria-label="Filter metode">
            <option value="">Semua metode</option>
            {Object.entries(PAYMENT_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </Select>
          <Select value={sort} onChange={(e) => setSort(e.target.value as typeof sort)} className="w-auto" aria-label="Urutkan">
            <option value="new">Terbaru</option><option value="old">Terlama</option><option value="high">Total tertinggi</option><option value="low">Total terendah</option>
          </Select>
        </div>
        {!loading && !error && (
          <div className="mb-4 flex flex-wrap gap-2 text-sm">
            <Badge tone="brand">{sum.count} transaksi</Badge>
            <Badge tone="brand">Total {formatRupiah(sum.revenue)}</Badge>
            <Badge tone="neutral">Rata-rata {formatRupiah(sum.avg)}</Badge>
          </div>
        )}
        {error ? <ErrorState message={error} onRetry={reload} /> : loading ? <LoadingRows rows={8} /> : list.length === 0 ? (
          <EmptyState icon={<ReceiptIcon className="size-7" />} title="Belum ada transaksi" description="Tidak ada transaksi pada periode/filter ini." />
        ) : (
          <>
            <Table>
              <thead><tr><Th>No. transaksi</Th><Th>Waktu</Th>{scope === 'all' && <Th>Kasir</Th>}<Th>Item</Th><Th>Metode</Th><Th className="text-right">Total</Th><Th className="text-right">Aksi</Th></tr></thead>
              <tbody>
                {pg.slice.map((t) => (
                  <tr key={t.id} className="hover:bg-pw-50">
                    <Td className="font-semibold">{t.transaction_number}</Td>
                    <Td className="whitespace-nowrap text-slate">{formatDateTime(t.created_at)}</Td>
                    {scope === 'all' && <Td>{t.staff_name}</Td>}
                    <Td className="max-w-[220px] truncate text-slate">{t.items.map((i) => `${i.product_name_snapshot} ×${i.quantity}`).join(', ')}</Td>
                    <Td><Badge>{PAYMENT_LABEL[t.payment_method]}</Badge></Td>
                    <Td className="text-right font-semibold">{formatRupiah(t.total_amount)}</Td>
                    <Td className="text-right"><IconButton label="Lihat detail" onClick={() => setDetail(t)}><Eye className="size-4" /></IconButton></Td>
                  </tr>
                ))}
              </tbody>
            </Table>
            <Pagination page={pg.page} pages={pg.pages} total={pg.total} onChange={pg.setPage} />
          </>
        )}
      </Card>
      <Modal open={!!detail} onClose={() => setDetail(null)} title="Detail transaksi" size="sm"
        footer={<Button variant="outline" icon={<Printer className="size-4" />} onClick={() => { try { printReceipt(detail!, session.business.business_name, session.business.address, data?.settings.receipt_footer) } catch (e) { toast.error(errorMessage(e)) } }}>Cetak struk</Button>}>
        {detail && <Receipt tx={detail} businessName={session.business.business_name} address={session.business.address} footer={data?.settings.receipt_footer} />}
      </Modal>
    </>
  )
}
