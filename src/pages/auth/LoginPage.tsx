import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Eye, EyeOff } from 'lucide-react'
import { AuthShell } from './AuthShell'
import { Button, Field, Input } from '../../components/common/ui'
import { api } from '../../services/api'
import { DEMO_ACCOUNTS } from '../../services/demo/seed'
import { useAuth } from '../../contexts/AuthContext'
import { useToast } from '../../contexts/ToastContext'
import { errorMessage } from '../../utils/format'
import { homeFor } from '../../routes/guards'

const schema = z.object({
  email: z.string().trim().min(1, 'Email wajib diisi').email('Format email tidak valid'),
  password: z.string().min(1, 'Password wajib diisi'),
})
type Form = z.infer<typeof schema>

export default function LoginPage() {
  const { setSession } = useAuth()
  const toast = useToast()
  const navigate = useNavigate()
  const location = useLocation()
  const [show, setShow] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<Form>({ resolver: zodResolver(schema) })

  const login = async (email: string, password: string) => {
    setError(null)
    try {
      const s = await api.signIn(email, password)
      setSession(s)
      toast.success(`Selamat datang, ${s.user.full_name}!`)
      const from = (location.state as { from?: string } | null)?.from
      navigate(from && from.startsWith(homeFor(s.role)) ? from : homeFor(s.role), { replace: true })
    } catch (e) {
      setError(errorMessage(e))
    }
  }

  return (
    <AuthShell title="Masuk ke BIZZY" subtitle="Senang melihatmu lagi! 👋"
      footer={<>Belum punya akun? <Link to="/register" className="font-semibold text-pw-700 hover:underline">Daftarkan bisnismu</Link></>}>
      <form onSubmit={handleSubmit((v) => login(v.email, v.password))} className="space-y-4" noValidate>
        {error && <p className="rounded-xl bg-danger-bg px-4 py-3 text-sm font-medium text-danger-fg" role="alert">{error}</p>}
        <Field label="Email" error={errors.email?.message} htmlFor="email">
          <Input id="email" type="email" autoComplete="email" placeholder="nama@bisnis.com" invalid={!!errors.email} {...register('email')} />
        </Field>
        <Field label="Password" error={errors.password?.message} htmlFor="password">
          <div className="relative">
            <Input id="password" type={show ? 'text' : 'password'} autoComplete="current-password" invalid={!!errors.password} className="pr-10" {...register('password')} />
            <button type="button" onClick={() => setShow(!show)} className="absolute right-2 top-1/2 -translate-y-1/2 rounded-lg p-1 text-slate hover:bg-pw-100" aria-label={show ? 'Sembunyikan password' : 'Tampilkan password'}>
              {show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
            </button>
          </div>
        </Field>
        <div className="flex justify-end">
          <Link to="/forgot-password" className="text-sm font-semibold text-pw-700 hover:underline">Lupa password?</Link>
        </div>
        <Button type="submit" variant="primary" size="lg" className="w-full" loading={isSubmitting}>Masuk</Button>
      </form>

      {api.mode === 'demo' && (
        <div className="mt-6 rounded-2xl border border-line bg-white p-4">
          <p className="text-sm font-semibold">Coba akun demo</p>
          <p className="mb-3 text-xs text-slate">Mode demo aktif: data contoh tersimpan di browser ini.</p>
          <div className="flex flex-wrap gap-2">
            {DEMO_ACCOUNTS.slice(0, 2).map((a) => (
              <Button key={a.email} variant="outline" size="sm" disabled={isSubmitting} onClick={() => login(a.email, a.password)}>
                Masuk sebagai {a.label} ({a.fullName.split(' ')[0]})
              </Button>
            ))}
          </div>
        </div>
      )}
    </AuthShell>
  )
}
