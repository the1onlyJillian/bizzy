import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { MailCheck } from 'lucide-react'
import { AuthShell } from './AuthShell'
import { Button, Field, Input, Select } from '../../components/common/ui'
import { api } from '../../services/api'
import { useAuth } from '../../contexts/AuthContext'
import { useToast } from '../../contexts/ToastContext'
import { errorMessage } from '../../utils/format'

const BUSINESS_TYPES = ['Kafe & Minuman', 'Makanan', 'Fashion', 'Kecantikan', 'Kelontong / Retail', 'Kerajinan', 'Jasa', 'Lainnya']

// Catatan: tidak ada pilihan role. Pendaftar publik selalu menjadi Admin bisnis barunya.
const schema = z.object({
  fullName: z.string().trim().min(2, 'Nama minimal 2 karakter').max(80),
  businessName: z.string().trim().min(2, 'Nama bisnis minimal 2 karakter').max(120),
  businessType: z.string().optional(),
  email: z.string().trim().min(1, 'Email wajib diisi').email('Format email tidak valid'),
  password: z.string().min(8, 'Password minimal 8 karakter').regex(/[A-Za-z]/, 'Harus mengandung huruf').regex(/\d/, 'Harus mengandung angka'),
  confirm: z.string(),
}).refine((v) => v.password === v.confirm, { path: ['confirm'], message: 'Konfirmasi password tidak sama' })
type Form = z.infer<typeof schema>

export default function RegisterPage() {
  const { setSession } = useAuth()
  const toast = useToast()
  const navigate = useNavigate()
  const [error, setError] = useState<string | null>(null)
  const [sentTo, setSentTo] = useState<string | null>(null)
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<Form>({ resolver: zodResolver(schema) })

  const onSubmit = async (v: Form) => {
    setError(null)
    try {
      const res = await api.signUp({ fullName: v.fullName, email: v.email, password: v.password, businessName: v.businessName, businessType: v.businessType })
      if (res.needsEmailConfirmation) { setSentTo(v.email); return }
      setSession(res.session)
      toast.success('Bisnis berhasil dibuat. Selamat datang di BIZZY! 🎉')
      navigate('/admin', { replace: true })
    } catch (e) {
      setError(errorMessage(e))
    }
  }

  if (sentTo) {
    return (
      <AuthShell title="Cek email kamu" footer={<Link to="/login" className="font-semibold text-pw-700 hover:underline">Kembali ke halaman masuk</Link>}>
        <div className="rounded-2xl bg-success-bg p-5 text-success-fg">
          <MailCheck className="mb-2 size-7" />
          <p className="text-sm">Kami mengirim tautan verifikasi ke <strong>{sentTo}</strong>. Setelah diverifikasi, masuk untuk mulai memakai BIZZY.</p>
        </div>
      </AuthShell>
    )
  }

  return (
    <AuthShell title="Daftarkan bisnismu" subtitle="Akun pertama otomatis menjadi Admin bisnis."
      footer={<>Sudah punya akun? <Link to="/login" className="font-semibold text-pw-700 hover:underline">Masuk</Link></>}>
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        {error && <p className="rounded-xl bg-danger-bg px-4 py-3 text-sm font-medium text-danger-fg" role="alert">{error}</p>}
        <Field label="Nama lengkap" required error={errors.fullName?.message} htmlFor="fullName">
          <Input id="fullName" autoComplete="name" invalid={!!errors.fullName} {...register('fullName')} />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Nama bisnis" required error={errors.businessName?.message} htmlFor="businessName">
            <Input id="businessName" invalid={!!errors.businessName} {...register('businessName')} />
          </Field>
          <Field label="Jenis bisnis" htmlFor="businessType">
            <Select id="businessType" {...register('businessType')}>
              <option value="">Pilih…</option>
              {BUSINESS_TYPES.map((t) => <option key={t}>{t}</option>)}
            </Select>
          </Field>
        </div>
        <Field label="Email" required error={errors.email?.message} htmlFor="email">
          <Input id="email" type="email" autoComplete="email" invalid={!!errors.email} {...register('email')} />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Password" required error={errors.password?.message} hint="Min. 8 karakter, huruf & angka" htmlFor="password">
            <Input id="password" type="password" autoComplete="new-password" invalid={!!errors.password} {...register('password')} />
          </Field>
          <Field label="Ulangi password" required error={errors.confirm?.message} htmlFor="confirm">
            <Input id="confirm" type="password" autoComplete="new-password" invalid={!!errors.confirm} {...register('confirm')} />
          </Field>
        </div>
        <Button type="submit" variant="primary" size="lg" className="w-full" loading={isSubmitting}>Buat akun & bisnis</Button>
        <p className="text-center text-xs text-slate">Staff tidak mendaftar di sini — Admin menambahkan staff dari menu Staff.</p>
      </form>
    </AuthShell>
  )
}
