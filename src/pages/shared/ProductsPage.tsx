import { useMemo, useState } from 'react'
import { Archive, ArchiveRestore, Eye, Package, Pencil, Plus } from 'lucide-react'
import { api } from '../../services/api'
import { useAsync, usePagination } from '../../hooks/useAsync'
import { useToast } from '../../contexts/ToastContext'
import {
  Badge, Button, Card, ConfirmDialog, EmptyState, ErrorState, IconButton, LoadingRows, Modal, PageHeader, Pagination,
  ProductThumb, SearchInput, Select, StockBadge, Table, Td, Th,
} from '../../components/common/ui'
import { ProductForm } from '../../components/forms/ProductForm'
import { errorMessage, formatDate, formatRupiah } from '../../utils/format'
import type { Product } from '../../types'

/** Admin: kelola produk. Staff: hanya melihat produk & stok (tanpa tombol ubah/arsip). */
export default function ProductsPage({ canManage }: { canManage: boolean }) {
  const toast = useToast()
  const [q, setQ] = useState('')
  const [cat, setCat] = useState('')
  const [status, setStatus] = useState<'active' | 'archived' | 'all'>('active')
  const [stockFilter, setStockFilter] = useState('')
  const [editing, setEditing] = useState<Product | null | undefined>(undefined)
  const [detail, setDetail] = useState<Product | null>(null)
  const [toggle, setToggle] = useState<Product | null>(null)
  const [busy, setBusy] = useState(false)

  const { data, loading, error, reload } = useAsync(async () => {
    const [products, categories] = await Promise.all([api.listProducts({ includeInactive: canManage }), api.listCategories()])
    return { products, categories }
  }, [canManage])

  const catName = useMemo(() => new Map(data?.categories.map((c) => [c.id, c.category_name]) ?? []), [data])
  const filtered = useMemo(() => (data?.products ?? []).filter((p) => {
    const s = q.trim().toLowerCase()
    if (s && !p.product_name.toLowerCase().includes(s) && !p.sku.toLowerCase().includes(s)) return false
    if (cat && (cat === 'none' ? p.category_id : p.category_id !== cat)) return false
    if (status === 'active' && !p.is_active) return false
    if (status === 'archived' && p.is_active) return false
    if (stockFilter === 'low' && !(p.stock <= p.minimum_stock && p.stock > 0)) return false
    if (stockFilter === 'out' && p.stock !== 0) return false
    return true
  }), [data, q, cat, status, stockFilter])
  const pg = usePagination(filtered, 10)

  const doToggle = async () => {
    if (!toggle) return
    setBusy(true)
    try {
      await api.setProductActive(toggle.id, !toggle.is_active)
      toast.success(toggle.is_active ? 'Produk diarsipkan.' : 'Produk diaktifkan kembali.')
      setToggle(null)
      reload()
    } catch (e) { toast.error(errorMessage(e)) } finally { setBusy(false) }
  }

  return (
    <>
      <PageHeader title="Produk" description={canManage ? 'Kelola katalog, harga, dan gambar produk.' : 'Daftar produk dan informasi stok.'}
        actions={canManage && <Button variant="primary" icon={<Plus className="size-4" />} onClick={() => setEditing(null)}>Tambah produk</Button>} />
      <Card>
        <div className="mb-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
          <SearchInput value={q} onChange={(v) => { setQ(v); pg.setPage(1) }} placeholder="Cari nama atau SKU…" />
          <Select value={cat} onChange={(e) => { setCat(e.target.value); pg.setPage(1) }} aria-label="Filter kategori">
            <option value="">Semua kategori</option>
            {data?.categories.map((c) => <option key={c.id} value={c.id}>{c.category_name}</option>)}
            <option value="none">Tanpa kategori</option>
          </Select>
          <Select value={stockFilter} onChange={(e) => { setStockFilter(e.target.value); pg.setPage(1) }} aria-label="Filter stok">
            <option value="">Semua stok</option>
            <option value="low">Stok menipis</option>
            <option value="out">Stok habis</option>
          </Select>
          {canManage && (
            <Select value={status} onChange={(e) => { setStatus(e.target.value as typeof status); pg.setPage(1) }} aria-label="Filter status">
              <option value="active">Aktif</option>
              <option value="archived">Diarsipkan</option>
              <option value="all">Semua status</option>
            </Select>
          )}
        </div>
        {error ? <ErrorState message={error} onRetry={reload} /> : loading ? <LoadingRows /> : filtered.length === 0 ? (
          <EmptyState icon={<Package className="size-7" />} title={data?.products.length ? 'Produk tidak ditemukan' : 'Belum ada produk'}
            description={data?.products.length ? 'Coba ubah kata kunci atau filter.' : canManage ? 'Tambahkan produk pertamamu untuk mulai berjualan.' : 'Admin belum menambahkan produk.'}
            action={canManage && !data?.products.length && <Button variant="primary" onClick={() => setEditing(null)}>Tambah produk</Button>} />
        ) : (
          <>
            <Table>
              <thead><tr><Th>Produk</Th><Th>Kategori</Th>{canManage && <Th className="text-right">Modal</Th>}<Th className="text-right">Harga jual</Th><Th className="text-right">Stok</Th><Th>Status</Th><Th className="text-right">Aksi</Th></tr></thead>
              <tbody>
                {pg.slice.map((p) => (
                  <tr key={p.id} className="hover:bg-pw-50">
                    <Td>
                      <div className="flex items-center gap-3">
                        <ProductThumb name={p.product_name} url={p.image_url} />
                        <div><p className="font-semibold">{p.product_name}</p><p className="text-xs text-slate">{p.sku}</p></div>
                      </div>
                    </Td>
                    <Td className="text-slate">{(p.category_id && catName.get(p.category_id)) || '—'}</Td>
                    {canManage && <Td className="text-right text-slate">{formatRupiah(p.cost_price)}</Td>}
                    <Td className="text-right font-semibold">{formatRupiah(p.selling_price)}</Td>
                    <Td className="text-right"><span className="font-semibold">{p.stock}</span> <span className="text-xs text-slate">{p.unit}</span></Td>
                    <Td>{p.is_active ? <StockBadge stock={p.stock} min={p.minimum_stock} /> : <Badge>Diarsipkan</Badge>}</Td>
                    <Td className="text-right whitespace-nowrap">
                      <IconButton label="Lihat detail" onClick={() => setDetail(p)}><Eye className="size-4" /></IconButton>
                      {canManage && <>
                        <IconButton label="Edit produk" onClick={() => setEditing(p)}><Pencil className="size-4" /></IconButton>
                        <IconButton label={p.is_active ? 'Arsipkan' : 'Aktifkan kembali'} onClick={() => setToggle(p)}>
                          {p.is_active ? <Archive className="size-4" /> : <ArchiveRestore className="size-4" />}
                        </IconButton>
                      </>}
                    </Td>
                  </tr>
                ))}
              </tbody>
            </Table>
            <Pagination page={pg.page} pages={pg.pages} total={pg.total} onChange={pg.setPage} />
          </>
        )}
      </Card>

      {canManage && editing !== undefined && data && (
        <ProductForm key={editing?.id ?? 'new'} open onClose={() => setEditing(undefined)} product={editing} categories={data.categories} onSaved={reload} />
      )}

      <Modal open={!!detail} onClose={() => setDetail(null)} title="Detail produk">
        {detail && (
          <div className="space-y-4">
            <div className="flex items-center gap-4">
              <ProductThumb name={detail.product_name} url={detail.image_url} className="size-20 text-2xl" />
              <div>
                <p className="font-display text-lg font-semibold">{detail.product_name}</p>
                <p className="text-sm text-slate">{detail.sku} • {(detail.category_id && catName.get(detail.category_id)) || 'Tanpa kategori'}</p>
                <div className="mt-1">{detail.is_active ? <StockBadge stock={detail.stock} min={detail.minimum_stock} /> : <Badge>Diarsipkan</Badge>}</div>
              </div>
            </div>
            <dl className="grid grid-cols-2 gap-3 text-sm">
              {([
                canManage && ['Harga modal', formatRupiah(detail.cost_price)],
                ['Harga jual', formatRupiah(detail.selling_price)],
                ['Stok', `${detail.stock} ${detail.unit}`],
                ['Stok minimum', `${detail.minimum_stock} ${detail.unit}`],
                canManage && ['Margin kotor', detail.selling_price ? `${Math.round(((detail.selling_price - detail.cost_price) / detail.selling_price) * 100)}%` : '—'],
                ['Dibuat', formatDate(detail.created_at)],
              ].filter(Boolean) as [string, string][]).map(([k, v]) => (
                <div key={k} className="rounded-xl bg-pw-50 p-3"><dt className="text-xs text-slate">{k}</dt><dd className="font-semibold">{v}</dd></div>
              ))}
            </dl>
            {detail.description && <p className="text-sm text-slate">{detail.description}</p>}
          </div>
        )}
      </Modal>

      <ConfirmDialog open={!!toggle} onClose={() => setToggle(null)} onConfirm={doToggle} loading={busy}
        title={toggle?.is_active ? 'Arsipkan produk?' : 'Aktifkan produk?'}
        confirmLabel={toggle?.is_active ? 'Arsipkan' : 'Aktifkan'}
        message={toggle?.is_active
          ? <>Produk <strong>{toggle?.product_name}</strong> tidak akan muncul di kasir. Riwayat transaksi tetap tersimpan dan produk bisa diaktifkan lagi kapan saja.</>
          : <>Produk <strong>{toggle?.product_name}</strong> akan muncul kembali di kasir.</>} />
    </>
  )
}
