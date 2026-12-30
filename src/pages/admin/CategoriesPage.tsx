import { useMemo, useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { FolderTree, List, Pencil, Plus, Trash2 } from 'lucide-react'
import { api } from '../../services/api'
import { useAsync } from '../../hooks/useAsync'
import { useToast } from '../../contexts/ToastContext'
import { Badge, Button, Card, ConfirmDialog, EmptyState, ErrorState, Field, IconButton, Input, LoadingRows, Modal, PageHeader, ProductThumb, SearchInput, StockBadge, Table, Td, Textarea, Th } from '../../components/common/ui'
import { errorMessage, formatDate, formatRupiah } from '../../utils/format'
import type { Category } from '../../types'

const schema = z.object({
  category_name: z.string().trim().min(1, 'Nama kategori wajib diisi').max(80),
  description: z.string().max(300).optional(),
})
type Form = z.infer<typeof schema>

export default function CategoriesPage() {
  const toast = useToast()
  const [q, setQ] = useState('')
  const [editing, setEditing] = useState<Category | null | undefined>(undefined)
  const [deleting, setDeleting] = useState<Category | null>(null)
  const [viewing, setViewing] = useState<Category | null>(null)
  const [busy, setBusy] = useState(false)
  const { data, loading, error, reload } = useAsync(async () => {
    const [categories, products] = await Promise.all([api.listCategories(), api.listProducts({ includeInactive: true })])
    return { categories, products }
  })
  const counts = useMemo(() => {
    const m = new Map<string, number>()
    data?.products.forEach((p) => p.category_id && m.set(p.category_id, (m.get(p.category_id) ?? 0) + 1))
    return m
  }, [data])
  const list = (data?.categories ?? []).filter((c) => c.category_name.toLowerCase().includes(q.trim().toLowerCase()))

  const doDelete = async () => {
    if (!deleting) return
    setBusy(true)
    try {
      await api.deleteCategory(deleting.id)
      toast.success('Kategori dihapus.')
      setDeleting(null)
      reload()
    } catch (e) { toast.error(errorMessage(e)) } finally { setBusy(false) }
  }

  return (
    <>
      <PageHeader title="Kategori" description="Kelompokkan produk agar mudah dicari di kasir dan laporan."
        actions={<Button variant="primary" icon={<Plus className="size-4" />} onClick={() => setEditing(null)}>Tambah kategori</Button>} />
      <Card>
        <SearchInput value={q} onChange={setQ} placeholder="Cari kategori…" className="mb-4 max-w-sm" />
        {error ? <ErrorState message={error} onRetry={reload} /> : loading ? <LoadingRows /> : list.length === 0 ? (
          <EmptyState icon={<FolderTree className="size-7" />} title={data?.categories.length ? 'Kategori tidak ditemukan' : 'Belum ada kategori'}
            description="Contoh: Minuman, Makanan, Snack." />
        ) : (
          <Table>
            <thead><tr><Th>Kategori</Th><Th>Deskripsi</Th><Th className="text-right">Produk</Th><Th>Dibuat</Th><Th className="text-right">Aksi</Th></tr></thead>
            <tbody>
              {list.map((c) => {
                const n = counts.get(c.id) ?? 0
                return (
                  <tr key={c.id} className="hover:bg-pw-50">
                    <Td className="font-semibold">{c.category_name}</Td>
                    <Td className="max-w-xs truncate text-slate">{c.description || '—'}</Td>
                    <Td className="text-right"><Badge tone={n ? 'brand' : 'neutral'}>{n} produk</Badge></Td>
                    <Td className="text-slate">{formatDate(c.created_at)}</Td>
                    <Td className="whitespace-nowrap text-right">
                      <IconButton label="Lihat produk" onClick={() => setViewing(c)}><List className="size-4" /></IconButton>
                      <IconButton label="Edit" onClick={() => setEditing(c)}><Pencil className="size-4" /></IconButton>
                      <IconButton label={n ? 'Kategori dipakai produk' : 'Hapus'} disabled={n > 0} onClick={() => setDeleting(c)}><Trash2 className="size-4" /></IconButton>
                    </Td>
                  </tr>
                )
              })}
            </tbody>
          </Table>
        )}
      </Card>

      {editing !== undefined && <CategoryForm key={editing?.id ?? 'new'} category={editing} onClose={() => setEditing(undefined)} onSaved={reload} />}

      <Modal open={!!viewing} onClose={() => setViewing(null)} title={`Produk dalam “${viewing?.category_name ?? ''}”`}>
        {viewing && (() => {
          const ps = data?.products.filter((p) => p.category_id === viewing.id) ?? []
          return ps.length ? (
            <ul className="divide-y divide-line">
              {ps.map((p) => (
                <li key={p.id} className="flex items-center gap-3 py-2.5">
                  <ProductThumb name={p.product_name} url={p.image_url} />
                  <div className="flex-1"><p className="font-semibold">{p.product_name}</p><p className="text-xs text-slate">{formatRupiah(p.selling_price)} • stok {p.stock}</p></div>
                  {p.is_active ? <StockBadge stock={p.stock} min={p.minimum_stock} /> : <Badge>Diarsipkan</Badge>}
                </li>
              ))}
            </ul>
          ) : <EmptyState title="Belum ada produk di kategori ini" />
        })()}
      </Modal>

      <ConfirmDialog open={!!deleting} onClose={() => setDeleting(null)} onConfirm={doDelete} loading={busy} destructive
        title="Hapus kategori?" confirmLabel="Hapus" message={<>Kategori <strong>{deleting?.category_name}</strong> akan dihapus permanen.</>} />
    </>
  )
}

function CategoryForm({ category, onClose, onSaved }: { category: Category | null; onClose: () => void; onSaved: () => void }) {
  const toast = useToast()
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<Form>({
    resolver: zodResolver(schema),
    defaultValues: { category_name: category?.category_name ?? '', description: category?.description ?? '' },
  })
  const onSubmit = async (v: Form) => {
    try {
      const input = { category_name: v.category_name, description: v.description?.trim() || null }
      if (category) await api.updateCategory(category.id, input)
      else await api.createCategory(input)
      toast.success(category ? 'Kategori diperbarui.' : 'Kategori ditambahkan.')
      onSaved()
      onClose()
    } catch (e) { toast.error(errorMessage(e)) }
  }
  return (
    <Modal open onClose={onClose} title={category ? 'Edit kategori' : 'Tambah kategori'} size="sm"
      footer={<><Button variant="outline" onClick={onClose}>Batal</Button><Button variant="primary" type="submit" form="cat-form" loading={isSubmitting}>Simpan</Button></>}>
      <form id="cat-form" onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        <Field label="Nama kategori" required error={errors.category_name?.message} htmlFor="cn"><Input id="cn" autoFocus invalid={!!errors.category_name} {...register('category_name')} /></Field>
        <Field label="Deskripsi" error={errors.description?.message} htmlFor="cd"><Textarea id="cd" {...register('description')} /></Field>
      </form>
    </Modal>
  )
}
