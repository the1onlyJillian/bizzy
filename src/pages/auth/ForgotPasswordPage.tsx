import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { AuthShell } from './AuthShell'
import { Button, Field, Input } from '../../components/common/ui'
import { api } from '../../services/api'
import { errorMessage } from '../../utils/format'

const schema = z.object({ email: z.string().trim().min(1, 'Email wajib diisi').email('Format email tidak valid') })

export default function ForgotPasswordPage() {
  const [done, setDone] = useState(false)
  const [demoLink, setDemoLink] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<{ email: string }>({ resolver: zodResolver(schema) })

  const onSubmit = async ({ email }: { email: string }) => {
    setError(null)
    try {
      const res = await api.requestPasswordReset(email)
      setDemoLink(res.demoResetLink ?? null)
      setDone(true)
    } catch (e) {
      setError(errorMessage(e))
    }
  }

  return (
    <AuthShell title="Lupa password?" subtitle="Masukkan email akunmu, kami kirimkan tautan untuk membuat password baru."
      footer={<Link to="/login" className="font-semibold text-pw-700 hover:underline">Kembali ke halaman masuk</Link>}>
      {done ? (
        <div className="space-y-3 rounded-2xl bg-success-bg p-5 text-sm text-success-fg">
          <p>Jika email terdaftar, tautan reset password sudah dikirim. Cek kotak masuk (dan folder spam) ya.</p>
          {demoLink && (
            <p className="rounded-xl bg-white p-3 text-ink">
              Mode demo tidak mengirim email. Gunakan tautan ini: <Link to={demoLink} className="font-semibold text-pw-700 underline">Atur password baru</Link>
            </p>
          )}
        </div>
      ) : (
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
          {error && <p className="rounded-xl bg-danger-bg px-4 py-3 text-sm font-medium text-danger-fg" role="alert">{error}</p>}
          <Field label="Email" error={errors.email?.message} htmlFor="email">
            <Input id="email" type="email" autoComplete="email" invalid={!!errors.email} {...register('email')} />
          </Field>
          <Button type="submit" variant="primary" size="lg" className="w-full" loading={isSubmitting}>Kirim tautan reset</Button>
        </form>
      )}
    </AuthShell>
  )
}
