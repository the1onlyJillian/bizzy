import { useMemo, useRef, useState } from 'react'
import { Minus, PackageSearch, Plus, Printer, ShoppingCart, Trash2 } from 'lucide-react'
import { api } from '../../services/api'
import { useAsync } from '../../hooks/useAsync'
import { useSession } from '../../contexts/AuthContext'
import { useToast } from '../../contexts/ToastContext'
import { Button, cx, EmptyState, ErrorState, Field, IconButton, Input, Modal, PageHeader, ProductThumb, SearchInput, Skeleton } from '../../components/common/ui'
import { printReceipt, Receipt } from '../../components/pos/Receipt'
import { errorMessage, formatRupiah, PAYMENT_LABEL } from '../../utils/format'
import type { PaymentMethod, Product, Transaction } from '../../types'

type Line = { product: Product; qty: number }

export default function CashierPage() {
  const session = useSession()
  const toast = useToast()
  const { data, loading, error, reload } = useAsync(async () => {
    const [products, categories, settings] = await Promise.all([api.listProducts(), api.listCategories(), api.getSettings()])
    return { products, categories, settings }
  })
  const [q, setQ] = useState('')
  const [cat, setCat] = useState('')
  const [cart, setCart] = useState<Line[]>([])
  const [method, setMethod] = useState<PaymentMethod>('cash')
  const [paidInput, setPaidInput] = useState('')
  const [discountInput, setDiscountInput] = useState('')
  const [saving, setSaving] = useState(false)
  const [receipt, setReceipt] = useState<Transaction | null>(null)
  const requestId = useRef(crypto.randomUUID())
  const savingRef = useRef(false)

  const products = useMemo(() => (data?.products ?? []).filter((p) => {
    const s = q.trim().toLowerCase()
    if (s && !p.product_name.toLowerCase().includes(s) && !p.sku.toLowerCase().includes(s)) return false
    if (cat && p.category_id !== cat) return false
    return true
  }), [data, q, cat])

  const subtotal = cart.reduce((s, l) => s + l.product.selling_price * l.qty, 0)
  const discount = Math.min(Math.max(Number(discountInput) || 0, 0), subtotal)
  const total = subtotal - discount
  const paid = method === 'cash' ? Number(paidInput) || 0 : total
  const change = paid - total
  const itemCount = cart.reduce((s, l) => s + l.qty, 0)

  const add = (p: Product) => {
    setCart((c) => {
      const line = c.find((l) => l.product.id === p.id)
      const inCart = line?.qty ?? 0
      if (inCart + 1 > p.stock) { toast.error(`Stok ${p.product_name} hanya ${p.stock}.`); return c }
      return line ? c.map((l) => (l.product.id === p.id ? { ...l, qty: l.qty + 1 } : l)) : [...c, { product: p, qty: 1 }]
    })
  }
  const setQty = (id: string, qty: number) => {
    setCart((c) => c.flatMap((l) => {
      if (l.product.id !== id) return [l]
      if (qty <= 0) return []
      if (qty > l.product.stock) { toast.error(`Stok ${l.product.product_name} hanya ${l.product.stock}.`); return [{ ...l, qty: l.product.stock }] }
      return [{ ...l, qty }]
    }))
  }
  const reset = () => { setCart([]); setPaidInput(''); setDiscountInput(''); setMethod('cash'); requestId.current = crypto.randomUUID() }

  const problem = !cart.length ? 'Keranjang masih kosong'
    : method === 'cash' && paid < total ? 'Nominal bayar kurang dari total'
      : null

  const save = async () => {
    // Cegah double-click: kunci sinkron + idempotency key di backend
    if (savingRef.current || problem) return
    savingRef.current = true
    setSaving(true)
    try {
      const tx = await api.createSale({
        items: cart.map((l) => ({ productId: l.product.id, quantity: l.qty })),
        paymentMethod: method, paidAmount: paid, discount, clientRequestId: requestId.current,
      })
      setReceipt(tx)
      toast.success(`Transaksi ${tx.transaction_number} berhasil disimpan.`)
      reset()
      reload()
    } catch (e) {
      toast.error(errorMessage(e))
      reload()
    } finally {
      savingRef.current = false
      setSaving(false)
    }
  }

  const quickCash = Array.from(new Set([total, Math.ceil(total / 10000) * 10000, Math.ceil(total / 50000) * 50000, Math.ceil(total / 100000) * 100000])).filter((v) => v > 0).slice(0, 4)

  return (
    <>
      <PageHeader title="Kasir" description="Pilih produk, atur pembayaran, lalu simpan transaksi." />
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
        {/* Produk */}
        <div className="min-w-0">
          <div className="mb-3 flex flex-col gap-3">
            <SearchInput value={q} onChange={setQ} placeholder="Cari produk atau SKU…" />
            <div className="flex gap-2 overflow-x-auto pb-1">
              {[{ id: '', category_name: 'Semua' }, ...(data?.categories ?? [])].map((c) => (
                <button key={c.id} onClick={() => setCat(c.id)}
                  className={cx('whitespace-nowrap rounded-full border px-3.5 py-1.5 text-sm font-semibold transition',
                    cat === c.id ? 'border-pw-200 bg-pw-200 text-pw-900' : 'border-line bg-white text-slate hover:border-pw-400')}>{c.category_name}</button>
              ))}
            </div>
          </div>
          {error ? <ErrorState message={error} onRetry={reload} /> : loading ? (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">{Array.from({ length: 8 }).map((_, i) => <Skeleton key={i} className="h-40" />)}</div>
          ) : products.length === 0 ? (
            <div className="rounded-2xl border border-line bg-white"><EmptyState icon={<PackageSearch className="size-7" />} title="Produk tidak ditemukan" description={data?.products.length ? 'Coba kata kunci lain.' : 'Belum ada produk aktif.'} /></div>
          ) : (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
              {products.map((p) => {
                const inCart = cart.find((l) => l.product.id === p.id)?.qty ?? 0
                const empty = p.stock === 0
                return (
                  <button key={p.id} onClick={() => add(p)} disabled={empty}
                    className={cx('relative flex flex-col rounded-2xl border bg-white p-3 text-left shadow-soft transition active:scale-[.98]',
                      inCart ? 'border-pw-600' : 'border-line hover:border-pw-400', empty && 'cursor-not-allowed opacity-60')}>
                    {inCart > 0 && <span className="absolute right-2 top-2 flex size-6 items-center justify-center rounded-full bg-pw-800 text-xs font-bold text-white">{inCart}</span>}
                    <ProductThumb name={p.product_name} url={p.image_url} className="mb-2 h-20 w-full rounded-xl text-2xl" />
                    <p className="line-clamp-2 text-sm font-semibold leading-snug">{p.product_name}</p>
                    <p className="mt-auto pt-1 font-display text-sm font-semibold text-pw-800">{formatRupiah(p.selling_price)}</p>
                    <p className={cx('text-xs font-medium', empty ? 'text-danger-fg' : p.stock <= p.minimum_stock ? 'text-warning-fg' : 'text-slate')}>
                      {empty ? 'Stok habis' : `Stok ${p.stock} ${p.unit}`}
                    </p>
                  </button>
                )
              })}
            </div>
          )}
        </div>

        {/* Keranjang */}
        <aside className="lg:sticky lg:top-6 lg:self-start">
          <div className="rounded-2xl border border-line bg-white shadow-soft">
            <div className="flex items-center justify-between border-b border-line px-5 py-4">
              <h2 className="flex items-center gap-2 font-display font-semibold"><ShoppingCart className="size-5 text-pw-700" /> Keranjang <span className="text-sm font-normal text-slate">({itemCount} item)</span></h2>
              {cart.length > 0 && <Button size="sm" variant="ghost" onClick={reset}>Kosongkan</Button>}
            </div>
            <div className="max-h-72 overflow-y-auto px-5">
              {cart.length === 0 ? <p className="py-10 text-center text-sm text-slate">Ketuk produk untuk menambahkannya ke keranjang.</p> : (
                <ul className="divide-y divide-line">
                  {cart.map((l) => (
                    <li key={l.product.id} className="py-3">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0"><p className="truncate text-sm font-semibold">{l.product.product_name}</p><p className="text-xs text-slate">{formatRupiah(l.product.selling_price)}</p></div>
                        <IconButton label="Hapus dari keranjang" onClick={() => setQty(l.product.id, 0)}><Trash2 className="size-4" /></IconButton>
                      </div>
                      <div className="mt-1 flex items-center justify-between">
                        <div className="flex items-center gap-1">
                          <IconButton label="Kurangi" onClick={() => setQty(l.product.id, l.qty - 1)} className="border border-line"><Minus className="size-3.5" /></IconButton>
                          <input type="number" min={1} max={l.product.stock} value={l.qty} aria-label={`Jumlah ${l.product.product_name}`}
                            onChange={(e) => setQty(l.product.id, Math.floor(Number(e.target.value) || 0))}
                            className="h-8 w-14 rounded-lg border border-line text-center text-sm font-semibold focus:border-pw-600 focus:outline-none" />
                          <IconButton label="Tambah" onClick={() => setQty(l.product.id, l.qty + 1)} disabled={l.qty >= l.product.stock} className="border border-line"><Plus className="size-3.5" /></IconButton>
                        </div>
                        <p className="font-semibold">{formatRupiah(l.product.selling_price * l.qty)}</p>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
            <div className="space-y-4 border-t border-line px-5 py-4">
              <Field label="Diskon (Rp)" htmlFor="disc">
                <Input id="disc" type="number" min={0} inputMode="numeric" placeholder="0" value={discountInput} onChange={(e) => setDiscountInput(e.target.value)} />
              </Field>
              <div>
                <p className="mb-1.5 text-sm font-semibold">Metode pembayaran</p>
                <div className="grid grid-cols-3 gap-1.5">
                  {(Object.keys(PAYMENT_LABEL) as PaymentMethod[]).map((m) => (
                    <button key={m} onClick={() => setMethod(m)} aria-pressed={method === m}
                      className={cx('rounded-lg border px-2 py-2 text-xs font-semibold transition', method === m ? 'border-pw-200 bg-pw-200 text-pw-900' : 'border-line text-slate hover:border-pw-400')}>
                      {PAYMENT_LABEL[m]}
                    </button>
                  ))}
                </div>
              </div>
              {method === 'cash' && (
                <Field label="Nominal bayar (Rp)" htmlFor="paid" error={cart.length && paidInput && paid < total ? 'Nominal kurang dari total' : undefined}>
                  <Input id="paid" type="number" min={0} inputMode="numeric" value={paidInput} onChange={(e) => setPaidInput(e.target.value)} invalid={!!(paidInput && paid < total)} />
                  {total > 0 && (
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {quickCash.map((v) => <button key={v} type="button" onClick={() => setPaidInput(String(v))} className="rounded-lg bg-pw-50 px-2.5 py-1 text-xs font-semibold text-pw-800 hover:bg-pw-100">{v === total ? 'Uang pas' : formatRupiah(v)}</button>)}
                    </div>
                  )}
                </Field>
              )}
              <dl className="space-y-1.5 text-sm">
                <div className="flex justify-between"><dt className="text-slate">Subtotal</dt><dd>{formatRupiah(subtotal)}</dd></div>
                {discount > 0 && <div className="flex justify-between"><dt className="text-slate">Diskon</dt><dd>-{formatRupiah(discount)}</dd></div>}
                <div className="flex justify-between font-display text-lg font-semibold"><dt>Total</dt><dd>{formatRupiah(total)}</dd></div>
                {method === 'cash' && <div className="flex justify-between"><dt className="text-slate">Kembalian</dt><dd className="font-semibold">{formatRupiah(Math.max(change, 0))}</dd></div>}
              </dl>
              <Button variant="primary" size="lg" className="w-full" onClick={save} loading={saving} disabled={!!problem}>
                {problem && cart.length ? problem : 'Simpan transaksi'}
              </Button>
            </div>
          </div>
        </aside>
      </div>

      <Modal open={!!receipt} onClose={() => setReceipt(null)} title="Transaksi berhasil 🎉" size="sm"
        footer={<>
          <Button variant="outline" icon={<Printer className="size-4" />} onClick={() => { try { printReceipt(receipt!, session.business.business_name, session.business.address, data?.settings.receipt_footer) } catch (e) { toast.error(errorMessage(e)) } }}>Cetak struk</Button>
          <Button variant="primary" onClick={() => setReceipt(null)}>Transaksi baru</Button>
        </>}>
        {receipt && <Receipt tx={receipt} businessName={session.business.business_name} address={session.business.address} footer={data?.settings.receipt_footer} />}
      </Modal>
    </>
  )
}
