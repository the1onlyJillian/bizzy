import { useMemo, useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { AlertTriangle, Boxes, History, PackageX, SlidersHorizontal } from 'lucide-react'
import { api } from '../../services/api'
import { useAsync, usePagination } from '../../hooks/useAsync'
import { useToast } from '../../contexts/ToastContext'
import {
  Badge, Button, Card, EmptyState, ErrorState, Field, IconButton, Input, LoadingRows, Modal, PageHeader, Pagination, ProductThumb,
  SearchInput, Select, StatCard, StockBadge, Table, Td, Textarea, Th, type Tone,
} from '../../components/common/ui'
import { errorMessage, formatDateTime, formatNumber } from '../../utils/format'
import { lowStock, outOfStock } from '../../utils/analytics'
import type { MovementType, Product } from '../../types'

const MOVE: Record<MovementType, { label: string; tone: Tone }> = {
  in: { label: 'Stok masuk', tone: 'success' },
  out: { label: 'Stok keluar', tone: 'danger' },
  adjustment: { label: 'Penyesuaian', tone: 'info' },
  sale: { label: 'Penjualan', tone: 'brand' },
  initial: { label: 'Stok awal', tone: 'neutral' },
}

export default function InventoryPage() {
  const [tab, setTab] = useState<'stock' | 'history'>('stock')
  const [q, setQ] = useState('')
  const [filter, setFilter] = useState('')
  const [adjusting, setAdjusting] = useState<Product | null>(null)
  const [historyFor, setHistoryFor] = useState('')
  const products = useAsync(() => api.listProducts(), [])
  const movements = useAsync(() => api.listStockMovements(historyFor ? { productId: historyFor } : undefined), [historyFor])

  const list = useMemo(() => (products.data ?? []).filter((p) => {
    if (q && !p.product_name.toLowerCase().includes(q.toLowerCase()) && !p.sku.toLowerCase().includes(q.toLowerCase())) return false
    if (filter === 'low') return p.stock <= p.minimum_stock && p.stock > 0
    if (filter === 'out') return p.stock === 0
    return true
  }).sort((a, b) => (a.stock - a.minimum_stock) - (b.stock - b.minimum_stock)), [products.data, q, filter])
  const pg = usePagination(list, 10)
  const mpg = usePagination(movements.data ?? [], 15)
  const low = lowStock(products.data ?? [])
  const out = outOfStock(products.data ?? [])

  return (
    <>
      <PageHeader title="Inventaris" description="Pantau stok, lakukan penyesuaian, dan lihat riwayat perubahan." />
      <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="Produk aktif" value={formatNumber(products.data?.length ?? 0)} icon={<Boxes className="size-5" />} />
        <StatCard label="Total unit stok" value={formatNumber((products.data ?? []).reduce((s, p) => s + p.stock, 0))} icon={<SlidersHorizontal className="size-5" />} />
        <StatCard label="Stok menipis" value={formatNumber(low.length - out.length)} icon={<AlertTriangle className="size-5" />} tone={low.length - out.length ? 'warning' : undefined} />
        <StatCard label="Stok habis" value={formatNumber(out.length)} icon={<PackageX className="size-5" />} tone={out.length ? 'danger' : undefined} />
      </div>

      <div className="mb-4 inline-flex rounded-xl border border-line bg-white p-1" role="tablist">
        {([['stock', 'Stok produk'], ['history', 'Riwayat perubahan']] as const).map(([k, l]) => (
          <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)}
            className={`rounded-lg px-4 py-1.5 text-sm font-semibold ${tab === k ? 'bg-pw-100 text-pw-800' : 'text-slate hover:text-ink'}`}>{l}</button>
        ))}
      </div>

      {tab === 'stock' ? (
        <Card>
          <div className="mb-4 flex flex-wrap gap-2">
            <SearchInput value={q} onChange={(v) => { setQ(v); pg.setPage(1) }} placeholder="Cari produk…" className="w-full sm:w-72" />
            <Select value={filter} onChange={(e) => { setFilter(e.target.value); pg.setPage(1) }} className="w-auto" aria-label="Filter stok">
              <option value="">Semua</option><option value="low">Stok menipis</option><option value="out">Stok habis</option>
            </Select>
          </div>
          {products.error ? <ErrorState message={products.error} onRetry={products.reload} /> : products.loading ? <LoadingRows /> : list.length === 0 ? (
            <EmptyState title="Tidak ada produk" description="Tidak ada produk yang cocok dengan filter." />
          ) : (
            <>
              <Table>
                <thead><tr><Th>Produk</Th><Th className="text-right">Stok</Th><Th className="text-right">Minimum</Th><Th>Status</Th><Th className="text-right">Aksi</Th></tr></thead>
                <tbody>
                  {pg.slice.map((p) => (
                    <tr key={p.id} className="hover:bg-pw-50">
                      <Td><div className="flex items-center gap-3"><ProductThumb name={p.product_name} url={p.image_url} /><div><p className="font-semibold">{p.product_name}</p><p className="text-xs text-slate">{p.sku}</p></div></div></Td>
                      <Td className="text-right font-semibold">{p.stock} <span className="text-xs font-normal text-slate">{p.unit}</span></Td>
                      <Td className="text-right text-slate">{p.minimum_stock}</Td>
                      <Td><StockBadge stock={p.stock} min={p.minimum_stock} /></Td>
                      <Td className="whitespace-nowrap text-right">
                        <IconButton label="Riwayat stok" onClick={() => { setHistoryFor(p.id); setTab('history') }}><History className="size-4" /></IconButton>
                        <Button size="sm" variant="outline" onClick={() => setAdjusting(p)}>Ubah stok</Button>
                      </Td>
                    </tr>
                  ))}
                </tbody>
              </Table>
              <Pagination page={pg.page} pages={pg.pages} total={pg.total} onChange={pg.setPage} />
            </>
          )}
        </Card>
      ) : (
        <Card>
          <Select value={historyFor} onChange={(e) => { setHistoryFor(e.target.value); mpg.setPage(1) }} className="mb-4 max-w-sm" aria-label="Filter produk">
            <option value="">Semua produk</option>
            {products.data?.map((p) => <option key={p.id} value={p.id}>{p.product_name}</option>)}
          </Select>
          {movements.error ? <ErrorState message={movements.error} onRetry={movements.reload} /> : movements.loading ? <LoadingRows /> : !movements.data?.length ? (
            <EmptyState title="Belum ada riwayat" />
          ) : (
            <>
              <Table>
                <thead><tr><Th>Waktu</Th><Th>Produk</Th><Th>Jenis</Th><Th className="text-right">Jumlah</Th><Th className="text-right">Sebelum → Sesudah</Th><Th>Alasan</Th><Th>Oleh</Th></tr></thead>
                <tbody>
                  {mpg.slice.map((m) => (
                    <tr key={m.id}>
                      <Td className="whitespace-nowrap text-slate">{formatDateTime(m.created_at)}</Td>
                      <Td className="font-semibold">{m.product_name}</Td>
                      <Td><Badge tone={MOVE[m.movement_type].tone}>{MOVE[m.movement_type].label}</Badge></Td>
                      <Td className="text-right font-semibold">{m.quantity > 0 ? '+' : ''}{m.quantity}</Td>
                      <Td className="whitespace-nowrap text-right text-slate">{m.stock_before} → <span className="font-semibold text-ink">{m.stock_after}</span></Td>
                      <Td className="max-w-[200px] truncate text-slate">{m.notes || '—'}</Td>
                      <Td className="text-slate">{m.user_name}</Td>
                    </tr>
                  ))}
                </tbody>
              </Table>
              <Pagination page={mpg.page} pages={mpg.pages} total={mpg.total} onChange={mpg.setPage} />
            </>
          )}
        </Card>
      )}

      {adjusting && <AdjustModal product={adjusting} onClose={() => setAdjusting(null)} onSaved={() => { products.reload(); movements.reload() }} />}
    </>
  )
}

const schema = z.object({
  type: z.enum(['in', 'out', 'adjustment']),
  quantity: z.number({ message: 'Wajib diisi angka' }).int('Harus bilangan bulat').min(0, 'Tidak boleh negatif'),
  notes: z.string().trim().min(3, 'Alasan minimal 3 karakter').max(200),
})
type Form = z.infer<typeof schema>

function AdjustModal({ product, onClose, onSaved }: { product: Product; onClose: () => void; onSaved: () => void }) {
  const toast = useToast()
  const { register, handleSubmit, watch, formState: { errors, isSubmitting } } = useForm<Form>({
    resolver: zodResolver(schema), defaultValues: { type: 'in', quantity: 0, notes: '' },
  })
  const type = watch('type'), qty = Number(watch('quantity')) || 0
  const after = type === 'in' ? product.stock + qty : type === 'out' ? product.stock - qty : qty
  const onSubmit = async (v: Form) => {
    if (after < 0) { toast.error('Stok tidak boleh negatif.'); return }
    try {
      await api.adjustStock({ productId: product.id, type: v.type, quantity: v.quantity, notes: v.notes })
      toast.success('Stok berhasil diperbarui.')
      onSaved()
      onClose()
    } catch (e) { toast.error(errorMessage(e)) }
  }
  return (
    <Modal open onClose={onClose} title={`Ubah stok — ${product.product_name}`} size="sm"
      footer={<><Button variant="outline" onClick={onClose}>Batal</Button><Button variant="primary" type="submit" form="adj-form" loading={isSubmitting}>Simpan</Button></>}>
      <form id="adj-form" onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        <Field label="Jenis perubahan" htmlFor="type">
          <Select id="type" {...register('type')}>
            <option value="in">Tambah stok (barang masuk)</option>
            <option value="out">Kurangi stok (rusak/hilang/dipakai)</option>
            <option value="adjustment">Set stok ke jumlah tertentu (stock opname)</option>
          </Select>
        </Field>
        <Field label={type === 'adjustment' ? 'Stok sebenarnya' : 'Jumlah'} required error={errors.quantity?.message} htmlFor="qty">
          <Input id="qty" type="number" min={0} inputMode="numeric" invalid={!!errors.quantity} {...register('quantity', { valueAsNumber: true })} />
        </Field>
        <Field label="Alasan" required error={errors.notes?.message} htmlFor="notes">
          <Textarea id="notes" rows={2} placeholder="Contoh: restok dari supplier" invalid={!!errors.notes} {...register('notes')} />
        </Field>
        <div className={`rounded-xl p-3 text-sm ${after < 0 ? 'bg-danger-bg text-danger-fg' : 'bg-pw-50'}`}>
          Stok: <strong>{product.stock}</strong> → <strong>{after}</strong> {product.unit}
          {after < 0 && ' — stok tidak boleh negatif'}
        </div>
      </form>
    </Modal>
  )
}
