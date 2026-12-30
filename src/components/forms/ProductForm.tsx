import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { ImagePlus, Trash2 } from 'lucide-react'
import { Button, Field, Input, Modal, ProductThumb, Select, Textarea } from '../common/ui'
import { api } from '../../services/api'
import { useToast } from '../../contexts/ToastContext'
import { errorMessage } from '../../utils/format'
import type { Category, Product } from '../../types'

const money = z.number({ message: 'Wajib diisi angka' }).min(0, 'Tidak boleh negatif')
const schema = z.object({
  product_name: z.string().trim().min(1, 'Nama produk wajib diisi').max(120),
  sku: z.string().trim().min(1, 'SKU wajib diisi').max(40).regex(/^[A-Za-z0-9-_.]+$/, 'Hanya huruf, angka, - _ .'),
  category_id: z.string().optional(),
  description: z.string().max(500).optional(),
  cost_price: money,
  selling_price: money,
  stock: z.number({ message: 'Wajib diisi angka' }).int('Harus bilangan bulat').min(0, 'Tidak boleh negatif'),
  minimum_stock: z.number({ message: 'Wajib diisi angka' }).int('Harus bilangan bulat').min(0, 'Tidak boleh negatif'),
  unit: z.string().trim().min(1, 'Satuan wajib diisi').max(20),
})
type Form = z.infer<typeof schema>

export function ProductForm({ open, onClose, product, categories, onSaved }: {
  open: boolean; onClose: () => void; product: Product | null; categories: Category[]; onSaved: () => void
}) {
  const toast = useToast()
  const [image, setImage] = useState<string | null>(product?.image_url ?? null)
  const [uploading, setUploading] = useState(false)
  const { register, handleSubmit, watch, formState: { errors, isSubmitting } } = useForm<Form>({
    resolver: zodResolver(schema),
    defaultValues: product
      ? { ...product, category_id: product.category_id ?? '', description: product.description ?? '' }
      : { product_name: '', sku: '', category_id: '', description: '', cost_price: 0, selling_price: 0, stock: 0, minimum_stock: 5, unit: 'pcs' },
  })
  const cost = watch('cost_price'), sell = watch('selling_price')
  const margin = sell > 0 ? ((sell - cost) / sell) * 100 : 0

  const onUpload = async (file?: File) => {
    if (!file) return
    setUploading(true)
    try { setImage(await api.uploadProductImage(file)) } catch (e) { toast.error(errorMessage(e)) } finally { setUploading(false) }
  }

  const onSubmit = async (v: Form) => {
    try {
      const payload = { ...v, category_id: v.category_id || null, description: v.description?.trim() || null, image_url: image }
      if (product) {
        const { stock: _s, ...rest } = payload
        void _s
        await api.updateProduct(product.id, rest)
        toast.success('Produk berhasil diperbarui.')
      } else {
        await api.createProduct(payload)
        toast.success('Produk berhasil ditambahkan.')
      }
      onSaved()
      onClose()
    } catch (e) {
      toast.error(errorMessage(e))
    }
  }

  const num = { valueAsNumber: true }
  return (
    <Modal open={open} onClose={onClose} title={product ? 'Edit produk' : 'Tambah produk'} size="lg"
      footer={<>
        <Button variant="outline" onClick={onClose}>Batal</Button>
        <Button variant="primary" type="submit" form="product-form" loading={isSubmitting} disabled={uploading}>Simpan</Button>
      </>}>
      <form id="product-form" onSubmit={handleSubmit(onSubmit)} className="grid gap-4 sm:grid-cols-2" noValidate>
        <div className="flex items-center gap-4 sm:col-span-2">
          <ProductThumb name={watch('product_name') || '?'} url={image} className="size-20 text-2xl" />
          <div className="flex flex-wrap gap-2">
            <label className="inline-flex h-9 cursor-pointer items-center gap-2 rounded-xl border border-pw-400 bg-white px-3 text-sm font-semibold text-pw-800 hover:bg-pw-100">
              <ImagePlus className="size-4" /> {uploading ? 'Mengunggah…' : image ? 'Ganti gambar' : 'Unggah gambar'}
              <input type="file" accept="image/*" className="sr-only" onChange={(e) => onUpload(e.target.files?.[0])} disabled={uploading} />
            </label>
            {image && <Button type="button" variant="ghost" size="sm" icon={<Trash2 className="size-4" />} onClick={() => setImage(null)}>Hapus</Button>}
          </div>
        </div>
        <Field label="Nama produk" required error={errors.product_name?.message} htmlFor="pn">
          <Input id="pn" invalid={!!errors.product_name} {...register('product_name')} />
        </Field>
        <Field label="SKU / kode" required error={errors.sku?.message} hint="Unik dalam bisnismu" htmlFor="sku">
          <Input id="sku" invalid={!!errors.sku} {...register('sku')} />
        </Field>
        <Field label="Kategori" htmlFor="cat">
          <Select id="cat" {...register('category_id')}>
            <option value="">Tanpa kategori</option>
            {categories.map((c) => <option key={c.id} value={c.id}>{c.category_name}</option>)}
          </Select>
        </Field>
        <Field label="Satuan" required error={errors.unit?.message} htmlFor="unit">
          <Input id="unit" list="units" invalid={!!errors.unit} {...register('unit')} />
          <datalist id="units">{['pcs', 'cup', 'porsi', 'kg', 'gram', 'liter', 'botol', 'pack', 'box'].map((u) => <option key={u} value={u} />)}</datalist>
        </Field>
        <Field label="Harga modal / HPP (Rp)" required error={errors.cost_price?.message} htmlFor="cost">
          <Input id="cost" type="number" min={0} step={100} inputMode="numeric" invalid={!!errors.cost_price} {...register('cost_price', num)} />
        </Field>
        <Field label="Harga jual (Rp)" required error={errors.selling_price?.message} hint={sell > 0 ? `Margin kotor ${margin.toFixed(0)}%` : undefined} htmlFor="sell">
          <Input id="sell" type="number" min={0} step={100} inputMode="numeric" invalid={!!errors.selling_price} {...register('selling_price', num)} />
        </Field>
        <Field label={product ? 'Stok saat ini' : 'Stok awal'} error={errors.stock?.message} hint={product ? 'Ubah stok lewat menu Inventaris agar tercatat' : undefined} htmlFor="stock">
          <Input id="stock" type="number" min={0} inputMode="numeric" disabled={!!product} invalid={!!errors.stock} {...register('stock', num)} />
        </Field>
        <Field label="Stok minimum" error={errors.minimum_stock?.message} hint="Peringatan muncul saat stok ≤ angka ini" htmlFor="min">
          <Input id="min" type="number" min={0} inputMode="numeric" invalid={!!errors.minimum_stock} {...register('minimum_stock', num)} />
        </Field>
        <div className="sm:col-span-2">
          <Field label="Deskripsi" error={errors.description?.message} htmlFor="desc">
            <Textarea id="desc" rows={3} {...register('description')} />
          </Field>
        </div>
      </form>
    </Modal>
  )
}
