import { useMemo, useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { format } from 'date-fns'
import { Download, Paperclip, Pencil, Plus, Trash2, Wallet } from 'lucide-react'
import { api } from '../../services/api'
import { useAsync, usePagination } from '../../hooks/useAsync'
import { useToast } from '../../contexts/ToastContext'
import { Badge, Button, Card, ConfirmDialog, EmptyState, ErrorState, Field, IconButton, Input, LoadingRows, Modal, PageHeader, Pagination, SearchInput, Select, Table, Td, Textarea, Th } from '../../components/common/ui'
import { PeriodFilter, usePeriod } from '../../components/dashboard/PeriodFilter'
import { downloadCsv, errorMessage, EXPENSE_CATEGORIES, formatDate, formatRupiah } from '../../utils/format'
import { blobToDataUrl, resizeImage } from '../../utils/image'
import type { Expense } from '../../types'

export default function ExpensesPage() {
  const toast = useToast()
  const period = usePeriod('month')
  const [q, setQ] = useState('')
  const [cat, setCat] = useState('')
  const [editing, setEditing] = useState<Expense | null | undefined>(undefined)
  const [deleting, setDeleting] = useState<Expense | null>(null)
  const [busy, setBusy] = useState(false)
  const { from, to } = period.range
  const { data, loading, error, reload } = useAsync(() => api.listExpenses({ from, to }), [from.getTime(), to.getTime()])

  const list = useMemo(() => (data ?? []).filter((e) =>
    (!cat || e.category === cat) && (!q || e.expense_name.toLowerCase().includes(q.toLowerCase()))), [data, q, cat])
  const pg = usePagination(list, 12)
  const total = list.reduce((s, e) => s + e.amount, 0)
  const byCat = useMemo(() => {
    const m = new Map<string, number>()
    list.forEach((e) => m.set(e.category, (m.get(e.category) ?? 0) + e.amount))
    return [...m].sort((a, b) => b[1] - a[1])
  }, [list])

  const doDelete = async () => {
    if (!deleting) return
    setBusy(true)
    try { await api.deleteExpense(deleting.id); toast.success('Pengeluaran dihapus.'); setDeleting(null); reload() }
    catch (e) { toast.error(errorMessage(e)) } finally { setBusy(false) }
  }

  return (
    <>
      <PageHeader title="Pengeluaran" description="Catat biaya operasional agar laporan hasil usaha lebih akurat."
        actions={<>
          <Button variant="outline" icon={<Download className="size-4" />} disabled={!list.length} onClick={() => downloadCsv('pengeluaran.csv', [
            ['Tanggal', 'Nama', 'Kategori', 'Nominal', 'Deskripsi', 'Dicatat oleh'],
            ...list.map((e) => [e.expense_date, e.expense_name, e.category, e.amount, e.description ?? '', e.user_name]),
          ])}>Ekspor CSV</Button>
          <Button variant="primary" icon={<Plus className="size-4" />} onClick={() => setEditing(null)}>Tambah pengeluaran</Button>
        </>} />
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_300px]">
        <Card>
          <div className="mb-4 flex flex-wrap gap-2">
            <PeriodFilter period={period} />
            <SearchInput value={q} onChange={(v) => { setQ(v); pg.setPage(1) }} placeholder="Cari pengeluaran…" className="w-full sm:w-56" />
            <Select value={cat} onChange={(e) => { setCat(e.target.value); pg.setPage(1) }} className="w-auto" aria-label="Filter kategori">
              <option value="">Semua kategori</option>
              {EXPENSE_CATEGORIES.map((c) => <option key={c}>{c}</option>)}
            </Select>
          </div>
          {error ? <ErrorState message={error} onRetry={reload} /> : loading ? <LoadingRows rows={8} /> : list.length === 0 ? (
            <EmptyState icon={<Wallet className="size-7" />} title="Belum ada pengeluaran" description="Tidak ada pengeluaran pada periode/filter ini." />
          ) : (
            <>
              <Table>
                <thead><tr><Th>Tanggal</Th><Th>Pengeluaran</Th><Th>Kategori</Th><Th className="text-right">Nominal</Th><Th>Dicatat oleh</Th><Th className="text-right">Aksi</Th></tr></thead>
                <tbody>
                  {pg.slice.map((e) => (
                    <tr key={e.id} className="hover:bg-pw-50">
                      <Td className="whitespace-nowrap text-slate">{formatDate(e.expense_date)}</Td>
                      <Td><p className="font-semibold">{e.expense_name}</p>{e.description && <p className="max-w-xs truncate text-xs text-slate">{e.description}</p>}</Td>
                      <Td><Badge>{e.category}</Badge></Td>
                      <Td className="text-right font-semibold">{formatRupiah(e.amount)}</Td>
                      <Td className="text-slate">{e.user_name}</Td>
                      <Td className="whitespace-nowrap text-right">
                        {e.receipt_url && <a href={e.receipt_url} target="_blank" rel="noreferrer" className="inline-flex size-8 items-center justify-center rounded-lg text-pw-800 hover:bg-pw-100" aria-label="Lihat bukti" title="Lihat bukti"><Paperclip className="size-4" /></a>}
                        <IconButton label="Edit" onClick={() => setEditing(e)}><Pencil className="size-4" /></IconButton>
                        <IconButton label="Hapus" onClick={() => setDeleting(e)}><Trash2 className="size-4" /></IconButton>
                      </Td>
                    </tr>
                  ))}
                </tbody>
              </Table>
              <Pagination page={pg.page} pages={pg.pages} total={pg.total} onChange={pg.setPage} />
            </>
          )}
        </Card>
        <Card title="Ringkasan" subtitle="Sesuai filter">
          <p className="font-display text-2xl font-semibold">{formatRupiah(total)}</p>
          <p className="mb-4 text-xs text-slate">{list.length} catatan pengeluaran</p>
          <ul className="space-y-2.5">
            {byCat.map(([c, v]) => (
              <li key={c}>
                <div className="flex justify-between text-sm"><span>{c}</span><span className="font-semibold">{formatRupiah(v)}</span></div>
                <div className="mt-1 h-2 rounded-full bg-mist"><div className="h-2 rounded-full bg-pw-500" style={{ width: `${total ? (v / total) * 100 : 0}%` }} /></div>
              </li>
            ))}
          </ul>
        </Card>
      </div>
      {editing !== undefined && <ExpenseForm key={editing?.id ?? 'new'} expense={editing} onClose={() => setEditing(undefined)} onSaved={reload} />}
      <ConfirmDialog open={!!deleting} onClose={() => setDeleting(null)} onConfirm={doDelete} loading={busy} destructive title="Hapus pengeluaran?" confirmLabel="Hapus"
        message={<>Catatan <strong>{deleting?.expense_name}</strong> ({formatRupiah(deleting?.amount ?? 0)}) akan dihapus permanen dan tidak bisa dikembalikan.</>} />
    </>
  )
}

const schema = z.object({
  expense_name: z.string().trim().min(1, 'Nama pengeluaran wajib diisi').max(120),
  category: z.string().min(1, 'Pilih kategori'),
  amount: z.number({ message: 'Wajib diisi angka' }).positive('Nominal harus lebih dari 0'),
  expense_date: z.string().min(1, 'Tanggal wajib diisi').refine((d) => d <= format(new Date(), 'yyyy-MM-dd'), 'Tanggal tidak boleh di masa depan'),
  description: z.string().max(500).optional(),
})
type Form = z.infer<typeof schema>

function ExpenseForm({ expense, onClose, onSaved }: { expense: Expense | null; onClose: () => void; onSaved: () => void }) {
  const toast = useToast()
  const [receipt, setReceipt] = useState<string | null>(expense?.receipt_url ?? null)
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<Form>({
    resolver: zodResolver(schema),
    defaultValues: expense
      ? { expense_name: expense.expense_name, category: expense.category, amount: expense.amount, expense_date: expense.expense_date, description: expense.description ?? '' }
      : { expense_name: '', category: '', amount: undefined as unknown as number, expense_date: format(new Date(), 'yyyy-MM-dd'), description: '' },
  })
  const onFile = async (f?: File) => {
    if (!f) return
    try { setReceipt(await blobToDataUrl(await resizeImage(f, 900))) } catch (e) { toast.error(errorMessage(e)) }
  }
  const onSubmit = async (v: Form) => {
    try {
      const input = { ...v, description: v.description?.trim() || null, receipt_url: receipt }
      if (expense) await api.updateExpense(expense.id, input)
      else await api.createExpense(input)
      toast.success(expense ? 'Pengeluaran diperbarui.' : 'Pengeluaran dicatat.')
      onSaved()
      onClose()
    } catch (e) { toast.error(errorMessage(e)) }
  }
  return (
    <Modal open onClose={onClose} title={expense ? 'Edit pengeluaran' : 'Tambah pengeluaran'}
      footer={<><Button variant="outline" onClick={onClose}>Batal</Button><Button variant="primary" type="submit" form="exp-form" loading={isSubmitting}>Simpan</Button></>}>
      <form id="exp-form" onSubmit={handleSubmit(onSubmit)} className="grid gap-4 sm:grid-cols-2" noValidate>
        <div className="sm:col-span-2"><Field label="Nama pengeluaran" required error={errors.expense_name?.message} htmlFor="en"><Input id="en" invalid={!!errors.expense_name} {...register('expense_name')} /></Field></div>
        <Field label="Kategori" required error={errors.category?.message} htmlFor="ec">
          <Select id="ec" invalid={!!errors.category} {...register('category')}><option value="">Pilih…</option>{EXPENSE_CATEGORIES.map((c) => <option key={c}>{c}</option>)}</Select>
        </Field>
        <Field label="Nominal (Rp)" required error={errors.amount?.message} htmlFor="ea"><Input id="ea" type="number" min={1} inputMode="numeric" invalid={!!errors.amount} {...register('amount', { valueAsNumber: true })} /></Field>
        <Field label="Tanggal" required error={errors.expense_date?.message} htmlFor="ed"><Input id="ed" type="date" invalid={!!errors.expense_date} {...register('expense_date')} /></Field>
        <Field label="Bukti pembayaran (opsional)" htmlFor="er">
          <div className="flex items-center gap-2">
            <label className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-xl border border-pw-400 bg-white px-3 text-sm font-semibold text-pw-800 hover:bg-pw-100">
              <Paperclip className="size-4" /> {receipt ? 'Ganti' : 'Unggah'}
              <input id="er" type="file" accept="image/*" className="sr-only" onChange={(e) => onFile(e.target.files?.[0])} />
            </label>
            {receipt && <Button type="button" size="sm" variant="ghost" onClick={() => setReceipt(null)}>Hapus</Button>}
          </div>
        </Field>
        <div className="sm:col-span-2"><Field label="Deskripsi" htmlFor="eds"><Textarea id="eds" rows={2} {...register('description')} /></Field></div>
      </form>
    </Modal>
  )
}
