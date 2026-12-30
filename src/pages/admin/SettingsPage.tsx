import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { api } from '../../services/api'
import { useAuth, useSession } from '../../contexts/AuthContext'
import { useToast } from '../../contexts/ToastContext'
import { useAsync } from '../../hooks/useAsync'
import { Button, Card, ConfirmDialog, ErrorState, Field, Input, LoadingRows, PageHeader, Select, Textarea } from '../../components/common/ui'
import { errorMessage } from '../../utils/format'
import { ProfileForms } from '../shared/ProfilePage'
import { resetDb } from '../../services/demo/db'

const bizSchema = z.object({
  business_name: z.string().trim().min(2, 'Nama bisnis minimal 2 karakter').max(120),
  business_type: z.string().max(60).optional(),
  phone: z.string().max(30).regex(/^[0-9+\-\s()]*$/, 'Nomor telepon tidak valid').optional(),
  address: z.string().max(300).optional(),
  description: z.string().max(500).optional(),
})
const setSchema = z.object({
  timezone: z.string().min(1),
  receipt_footer: z.string().max(120).optional(),
  low_stock_notification: z.boolean(),
})

export default function SettingsPage() {
  const session = useSession()
  const { refresh } = useAuth()
  const toast = useToast()
  const settings = useAsync(() => api.getSettings())
  const [confirmReset, setConfirmReset] = useState(false)

  const biz = useForm<z.infer<typeof bizSchema>>({
    resolver: zodResolver(bizSchema),
    defaultValues: {
      business_name: session.business.business_name, business_type: session.business.business_type ?? '', phone: session.business.phone ?? '',
      address: session.business.address ?? '', description: session.business.description ?? '',
    },
  })
  const set = useForm<z.infer<typeof setSchema>>({ resolver: zodResolver(setSchema) })
  useEffect(() => {
    if (settings.data) set.reset({ timezone: settings.data.timezone, receipt_footer: settings.data.receipt_footer ?? '', low_stock_notification: settings.data.low_stock_notification })
  }, [settings.data, set])

  const saveBiz = async (v: z.infer<typeof bizSchema>) => {
    try {
      await api.updateBusiness({ business_name: v.business_name, business_type: v.business_type || null, phone: v.phone || null, address: v.address || null, description: v.description || null })
      await refresh()
      toast.success('Informasi bisnis disimpan.')
    } catch (e) { toast.error(errorMessage(e)) }
  }
  const saveSet = async (v: z.infer<typeof setSchema>) => {
    try { await api.updateSettings({ ...v, receipt_footer: v.receipt_footer || null }); toast.success('Pengaturan disimpan.') } catch (e) { toast.error(errorMessage(e)) }
  }

  return (
    <>
      <PageHeader title="Pengaturan" description="Profil bisnis, preferensi, dan akun kamu." />
      <div className="grid gap-6 xl:grid-cols-2">
        <Card title="Informasi bisnis">
          <form onSubmit={biz.handleSubmit(saveBiz)} className="space-y-4" noValidate>
            <Field label="Nama bisnis" required error={biz.formState.errors.business_name?.message} htmlFor="bn"><Input id="bn" {...biz.register('business_name')} /></Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Jenis bisnis" htmlFor="bt"><Input id="bt" {...biz.register('business_type')} /></Field>
              <Field label="Telepon" error={biz.formState.errors.phone?.message} htmlFor="bp"><Input id="bp" inputMode="tel" {...biz.register('phone')} /></Field>
            </div>
            <Field label="Alamat" htmlFor="ba"><Textarea id="ba" rows={2} {...biz.register('address')} /></Field>
            <Field label="Deskripsi" htmlFor="bd"><Textarea id="bd" rows={2} {...biz.register('description')} /></Field>
            <Button type="submit" variant="primary" loading={biz.formState.isSubmitting}>Simpan informasi bisnis</Button>
          </form>
        </Card>
        <Card title="Preferensi">
          {settings.error ? <ErrorState message={settings.error} onRetry={settings.reload} /> : settings.loading ? <LoadingRows rows={3} /> : (
            <form onSubmit={set.handleSubmit(saveSet)} className="space-y-4" noValidate>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Mata uang" hint="Saat ini hanya Rupiah"><Input value="IDR — Rupiah" disabled /></Field>
                <Field label="Zona waktu" htmlFor="tz">
                  <Select id="tz" {...set.register('timezone')}>
                    <option value="Asia/Jakarta">WIB (Asia/Jakarta)</option><option value="Asia/Makassar">WITA (Asia/Makassar)</option><option value="Asia/Jayapura">WIT (Asia/Jayapura)</option>
                  </Select>
                </Field>
              </div>
              <Field label="Catatan kaki struk" error={set.formState.errors.receipt_footer?.message} htmlFor="rf"><Input id="rf" maxLength={120} {...set.register('receipt_footer')} /></Field>
              <label className="flex items-center gap-3 text-sm">
                <input type="checkbox" className="size-4 accent-pw-700" {...set.register('low_stock_notification')} /> Tampilkan peringatan stok menipis
              </label>
              <Button type="submit" variant="primary" loading={set.formState.isSubmitting}>Simpan preferensi</Button>
            </form>
          )}
        </Card>
        <ProfileForms />
        {api.mode === 'demo' && (
          <Card title="Data demo" subtitle="Hanya tersedia di mode demo">
            <p className="mb-4 text-sm text-slate">Kembalikan semua data ke contoh awal. Semua perubahan, transaksi, dan akun yang kamu buat di browser ini akan hilang.</p>
            <Button variant="danger" onClick={() => setConfirmReset(true)}>Reset data demo</Button>
          </Card>
        )}
        <ConfirmDialog open={confirmReset} onClose={() => setConfirmReset(false)} destructive title="Reset data demo?" confirmLabel="Reset"
          message="Semua data di browser ini akan diganti dengan data contoh awal. Tindakan ini tidak bisa dibatalkan."
          onConfirm={() => { resetDb(); window.location.href = '/login' }} />
      </div>
    </>
  )
}
