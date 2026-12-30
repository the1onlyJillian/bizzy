import { useMemo, useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { subDays } from 'date-fns'
import { Eye, UserPlus, Users } from 'lucide-react'
import { api } from '../../services/api'
import { useAsync } from '../../hooks/useAsync'
import { useSession } from '../../contexts/AuthContext'
import { useToast } from '../../contexts/ToastContext'
import { Badge, Button, Card, ConfirmDialog, EmptyState, ErrorState, Field, IconButton, Input, LoadingRows, Modal, PageHeader, Table, Td, Th, type Tone } from '../../components/common/ui'
import { errorMessage, formatDate, formatDateTime, formatRupiah } from '../../utils/format'
import { sumSales } from '../../utils/analytics'
import type { Member, MemberStatus } from '../../types'

const STATUS: Record<MemberStatus, { label: string; tone: Tone }> = {
  active: { label: 'Aktif', tone: 'success' },
  inactive: { label: 'Nonaktif', tone: 'neutral' },
  invited: { label: 'Diundang', tone: 'warning' },
}

export default function StaffPage() {
  const session = useSession()
  const toast = useToast()
  const [adding, setAdding] = useState(false)
  const [toggling, setToggling] = useState<Member | null>(null)
  const [viewing, setViewing] = useState<Member | null>(null)
  const [busy, setBusy] = useState(false)
  const { data, loading, error, reload } = useAsync(async () => {
    const [members, txs] = await Promise.all([api.listMembers(), api.listTransactions({ from: subDays(new Date(), 30) })])
    return { members, txs }
  })
  const stats = useMemo(() => {
    const m = new Map<string, ReturnType<typeof sumSales>>()
    data?.members.forEach((mem) => m.set(mem.user_id, sumSales(data.txs.filter((t) => t.staff_id === mem.user_id))))
    return m
  }, [data])

  const doToggle = async () => {
    if (!toggling) return
    setBusy(true)
    try {
      await api.setMemberStatus(toggling.id, toggling.status === 'active' ? 'inactive' : 'active')
      toast.success(toggling.status === 'active' ? 'Akun staff dinonaktifkan.' : 'Akun staff diaktifkan.')
      setToggling(null)
      reload()
    } catch (e) { toast.error(errorMessage(e)) } finally { setBusy(false) }
  }

  return (
    <>
      <PageHeader title="Staff" description="Kelola akun karyawan yang bertugas di kasir."
        actions={<Button variant="primary" icon={<UserPlus className="size-4" />} onClick={() => setAdding(true)}>Tambah staff</Button>} />
      <Card>
        {error ? <ErrorState message={error} onRetry={reload} /> : loading ? <LoadingRows /> : !data?.members.length ? (
          <EmptyState icon={<Users className="size-7" />} title="Belum ada staff" />
        ) : (
          <Table>
            <thead><tr><Th>Nama</Th><Th>Role</Th><Th>Status</Th><Th>Bergabung</Th><Th className="text-right">Transaksi 30 hari</Th><Th className="text-right">Penjualan 30 hari</Th><Th className="text-right">Aksi</Th></tr></thead>
            <tbody>
              {data.members.map((m) => {
                const s = stats.get(m.user_id)
                const isSelf = m.user_id === session.user.id
                return (
                  <tr key={m.id} className="hover:bg-pw-50">
                    <Td><p className="font-semibold">{m.full_name}{isSelf && <span className="text-slate"> (kamu)</span>}</p><p className="text-xs text-slate">{m.email}</p></Td>
                    <Td><Badge tone={m.role === 'admin' ? 'brand' : 'neutral'}>{m.role === 'admin' ? 'Admin' : 'Staff'}</Badge></Td>
                    <Td><Badge tone={STATUS[m.status].tone}>{STATUS[m.status].label}</Badge></Td>
                    <Td className="text-slate">{formatDate(m.joined_at)}</Td>
                    <Td className="text-right">{s?.count ?? 0}</Td>
                    <Td className="text-right font-semibold">{formatRupiah(s?.revenue ?? 0)}</Td>
                    <Td className="whitespace-nowrap text-right">
                      <IconButton label="Riwayat transaksi" onClick={() => setViewing(m)}><Eye className="size-4" /></IconButton>
                      {m.role === 'staff' && (
                        <Button size="sm" variant={m.status === 'active' ? 'danger' : 'outline'} onClick={() => setToggling(m)}>
                          {m.status === 'active' ? 'Nonaktifkan' : 'Aktifkan'}
                        </Button>
                      )}
                    </Td>
                  </tr>
                )
              })}
            </tbody>
          </Table>
        )}
      </Card>

      {adding && <AddStaffModal onClose={() => setAdding(false)} onSaved={reload} />}

      <Modal open={!!viewing} onClose={() => setViewing(null)} title={`Transaksi ${viewing?.full_name ?? ''} (30 hari)`} size="lg">
        {viewing && (() => {
          const txs = data?.txs.filter((t) => t.staff_id === viewing.user_id) ?? []
          return txs.length ? (
            <ul className="divide-y divide-line">
              {txs.slice(0, 50).map((t) => (
                <li key={t.id} className="flex justify-between gap-3 py-2.5 text-sm">
                  <div><p className="font-semibold">{t.transaction_number}</p><p className="text-xs text-slate">{formatDateTime(t.created_at)} • {t.items.length} jenis produk</p></div>
                  <span className="font-semibold">{formatRupiah(t.total_amount)}</span>
                </li>
              ))}
            </ul>
          ) : <EmptyState title="Belum ada transaksi" />
        })()}
      </Modal>

      <ConfirmDialog open={!!toggling} onClose={() => setToggling(null)} onConfirm={doToggle} loading={busy} destructive={toggling?.status === 'active'}
        title={toggling?.status === 'active' ? 'Nonaktifkan staff?' : 'Aktifkan staff?'}
        confirmLabel={toggling?.status === 'active' ? 'Nonaktifkan' : 'Aktifkan'}
        message={toggling?.status === 'active'
          ? <><strong>{toggling?.full_name}</strong> tidak akan bisa masuk dan mengakses data bisnis. Riwayat transaksinya tetap tersimpan.</>
          : <><strong>{toggling?.full_name}</strong> bisa masuk kembali ke BIZZY.</>} />
    </>
  )
}

function AddStaffModal({ onClose, onSaved }: { onClose: () => void; onSaved: () => void }) {
  const toast = useToast()
  const demo = api.mode === 'demo'
  const schema = z.object({
    fullName: z.string().trim().min(2, 'Nama minimal 2 karakter').max(80),
    email: z.string().trim().min(1, 'Email wajib diisi').email('Format email tidak valid'),
    password: demo
      ? z.string().min(8, 'Password minimal 8 karakter')
      : z.string().refine((v) => v === '' || v.length >= 8, 'Password minimal 8 karakter'),
  })
  type Form = z.infer<typeof schema>
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<Form>({ resolver: zodResolver(schema), defaultValues: { fullName: '', email: '', password: '' } })
  const onSubmit = async (v: Form) => {
    try {
      await api.inviteStaff({ fullName: v.fullName, email: v.email, password: v.password || undefined })
      toast.success(v.password ? 'Akun staff berhasil dibuat.' : 'Undangan dikirim ke email staff.')
      onSaved()
      onClose()
    } catch (e) { toast.error(errorMessage(e)) }
  }
  return (
    <Modal open onClose={onClose} title="Tambah staff" size="sm"
      footer={<><Button variant="outline" onClick={onClose}>Batal</Button><Button variant="primary" type="submit" form="staff-form" loading={isSubmitting}>Simpan</Button></>}>
      <form id="staff-form" onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        <Field label="Nama lengkap" required error={errors.fullName?.message} htmlFor="sn"><Input id="sn" invalid={!!errors.fullName} {...register('fullName')} /></Field>
        <Field label="Email" required error={errors.email?.message} htmlFor="se"><Input id="se" type="email" invalid={!!errors.email} {...register('email')} /></Field>
        <Field label="Password awal" required={demo} error={errors.password?.message} htmlFor="sp"
          hint={demo ? 'Mode demo tidak mengirim email — berikan password ini ke staff.' : 'Kosongkan untuk mengirim undangan lewat email.'}>
          <Input id="sp" type="password" autoComplete="new-password" invalid={!!errors.password} {...register('password')} />
        </Field>
        <p className="rounded-xl bg-pw-50 p-3 text-xs text-slate">Staff hanya dapat mengakses kasir, daftar produk/stok, dan riwayat transaksinya sendiri.</p>
      </form>
    </Modal>
  )
}
