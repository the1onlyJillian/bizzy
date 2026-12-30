import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { AuthShell } from './AuthShell'
import { Button, Field, Input } from '../../components/common/ui'
import { api } from '../../services/api'
import { useToast } from '../../contexts/ToastContext'
import { errorMessage } from '../../utils/format'

const schema = z.object({
  password: z.string().min(8, 'Password minimal 8 karakter').regex(/[A-Za-z]/, 'Harus mengandung huruf').regex(/\d/, 'Harus mengandung angka'),
  confirm: z.string(),
}).refine((v) => v.password === v.confirm, { path: ['confirm'], message: 'Konfirmasi password tidak sama' })
type Form = z.infer<typeof schema>

export default function ResetPasswordPage() {
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const toast = useToast()
  const [error, setError] = useState<string | null>(null)
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<Form>({ resolver: zodResolver(schema) })

  const onSubmit = async (v: Form) => {
    setError(null)
    try {
      await api.resetPassword(v.password, params.get('token') ?? undefined)
      if (api.mode === 'supabase') await api.signOut()
      toast.success('Password berhasil diubah. Silakan masuk dengan password baru.')
      navigate('/login', { replace: true })
    } catch (e) {
      setError(errorMessage(e))
    }
  }

  return (
    <AuthShell title="Buat password baru" footer={<Link to="/login" className="font-semibold text-pw-700 hover:underline">Kembali ke halaman masuk</Link>}>
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        {error && <p className="rounded-xl bg-danger-bg px-4 py-3 text-sm font-medium text-danger-fg" role="alert">{error}</p>}
        <Field label="Password baru" error={errors.password?.message} hint="Min. 8 karakter, huruf & angka" htmlFor="password">
          <Input id="password" type="password" autoComplete="new-password" invalid={!!errors.password} {...register('password')} />
        </Field>
        <Field label="Ulangi password baru" error={errors.confirm?.message} htmlFor="confirm">
          <Input id="confirm" type="password" autoComplete="new-password" invalid={!!errors.confirm} {...register('confirm')} />
        </Field>
        <Button type="submit" variant="primary" size="lg" className="w-full" loading={isSubmitting}>Simpan password</Button>
      </form>
    </AuthShell>
  )
}
