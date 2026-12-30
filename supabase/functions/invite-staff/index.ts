// Tambah / undang Staff. Memakai service role HANYA di server (environment Edge Function),
// setelah memverifikasi bahwa pemanggil adalah Admin aktif dari bisnisnya.
import { createClient } from 'npm:@supabase/supabase-js@2'
import { HttpError, json, requireAdmin, serve } from '../_shared/core.ts'

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

serve(async (req) => {
  const ctx = await requireAdmin(req)
  const body = await req.json().catch(() => ({}))
  const email = String(body.email ?? '').trim().toLowerCase()
  const fullName = String(body.fullName ?? '').trim()
  const password = body.password ? String(body.password) : ''
  if (!EMAIL_RE.test(email)) throw new HttpError(400, 'Format email tidak valid.')
  if (fullName.length < 2) throw new HttpError(400, 'Nama staff minimal 2 karakter.')
  if (password && password.length < 8) throw new HttpError(400, 'Password minimal 8 karakter.')

  const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!)
  let userId: string
  if (password) {
    const { data, error } = await admin.auth.admin.createUser({ email, password, email_confirm: true, user_metadata: { full_name: fullName } })
    if (error) throw new HttpError(400, error.message.includes('already') ? 'Email sudah terdaftar.' : 'Gagal membuat akun staff.')
    userId = data.user.id
  } else {
    const { data, error } = await admin.auth.admin.inviteUserByEmail(email, {
      data: { full_name: fullName },
      redirectTo: `${req.headers.get('origin') ?? ''}/reset-password`,
    })
    if (error) throw new HttpError(400, error.message.includes('already') ? 'Email sudah terdaftar.' : 'Gagal mengirim undangan.')
    userId = data.user.id
  }

  const { data: existing } = await admin.from('business_members').select('id').eq('user_id', userId).maybeSingle()
  if (existing) throw new HttpError(409, 'Pengguna ini sudah terdaftar pada sebuah bisnis.')
  await admin.from('profiles').upsert({ id: userId, email, full_name: fullName })
  const { error } = await admin.from('business_members').insert({
    business_id: ctx.businessId, user_id: userId, role: 'staff', status: password ? 'active' : 'invited',
  })
  if (error) throw new HttpError(500, 'Gagal menambahkan staff.')
  return json({ ok: true, userId })
})
