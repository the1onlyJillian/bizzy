import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { api } from '../../services/api'
import { useAuth, useSession } from '../../contexts/AuthContext'
import { useToast } from '../../contexts/ToastContext'
import { Badge, Button, Card, Field, Input, PageHeader } from '../../components/common/ui'
import { errorMessage, formatDate } from '../../utils/format'

const nameSchema = z.object({ full_name: z.string().trim().min(2, 'Nama minimal 2 karakter').max(80) })
const pwSchema = z.object({
  password: z.string().min(8, 'Password minimal 8 karakter').regex(/[A-Za-z]/, 'Harus mengandung huruf').regex(/\d/, 'Harus mengandung angka'),
  confirm: z.string(),
}).refine((v) => v.password === v.confirm, { path: ['confirm'], message: 'Konfirmasi password tidak sama' })

/** Form profil pribadi & ganti password (dipakai Admin di Pengaturan dan Staff di Profil Saya). */
export function ProfileForms() {
  const session = useSession()
  const { refresh } = useAuth()
  const toast = useToast()
  const nf = useForm<z.infer<typeof nameSchema>>({ resolver: zodResolver(nameSchema), defaultValues: { full_name: session.user.full_name } })
  const pf = useForm<z.infer<typeof pwSchema>>({ resolver: zodResolver(pwSchema), defaultValues: { password: '', confirm: '' } })

  return (
    <>
      <Card title="Profil saya">
        <form onSubmit={nf.handleSubmit(async (v) => {
          try { await api.updateProfile({ full_name: v.full_name }); await refresh(); toast.success('Profil diperbarui.') } catch (e) { toast.error(errorMessage(e)) }
        })} className="space-y-4" noValidate>
          <Field label="Nama lengkap" required error={nf.formState.errors.full_name?.message} htmlFor="fn"><Input id="fn" {...nf.register('full_name')} /></Field>
          <Field label="Email" hint="Email tidak dapat diubah dari sini"><Input value={session.user.email} disabled /></Field>
          <div className="flex items-center gap-2 text-sm text-slate">Role: <Badge tone="brand">{session.role === 'admin' ? 'Admin' : 'Staff'}</Badge></div>
          <Button type="submit" variant="primary" loading={nf.formState.isSubmitting}>Simpan profil</Button>
        </form>
      </Card>
      <Card title="Ganti password">
        <form onSubmit={pf.handleSubmit(async (v) => {
          try { await api.changePassword(v.password); pf.reset(); toast.success('Password berhasil diganti.') } catch (e) { toast.error(errorMessage(e)) }
        })} className="space-y-4" noValidate>
          <Field label="Password baru" error={pf.formState.errors.password?.message} hint="Min. 8 karakter, huruf & angka" htmlFor="np"><Input id="np" type="password" autoComplete="new-password" {...pf.register('password')} /></Field>
          <Field label="Ulangi password baru" error={pf.formState.errors.confirm?.message} htmlFor="cp"><Input id="cp" type="password" autoComplete="new-password" {...pf.register('confirm')} /></Field>
          <Button type="submit" variant="outline" loading={pf.formState.isSubmitting}>Ganti password</Button>
        </form>
      </Card>
    </>
  )
}

export default function ProfilePage() {
  const session = useSession()
  return (
    <>
      <PageHeader title="Profil Saya" description={`Anggota ${session.business.business_name} sejak ${formatDate(session.business.created_at)}`} />
      <div className="grid gap-6 xl:grid-cols-2"><ProfileForms /></div>
    </>
  )
}
