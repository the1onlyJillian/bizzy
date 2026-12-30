import { supabase as sb } from '../lib/supabase'
import type { Api } from './api'
import type { Business, Expense, Member, Product, Session, StockMovement, Transaction } from '../types'
import { resizeImage } from '../utils/image'

/* eslint-disable @typescript-eslint/no-explicit-any */
const client = () => {
  if (!sb) throw new Error('Supabase belum dikonfigurasi')
  return sb
}

let cached: Session | null = null
const session = () => {
  if (!cached) throw new Error('Sesi berakhir. Silakan login ulang.')
  return cached
}

/** Terjemahkan error teknis menjadi pesan yang ramah tanpa membocorkan detail sensitif. */
function friendly(e: any): Error {
  const msg: string = e?.message ?? ''
  if (/Invalid login credentials/i.test(msg)) return new Error('Email atau password salah.')
  if (/Email not confirmed/i.test(msg)) return new Error('Email belum diverifikasi. Cek kotak masuk Anda.')
  if (/already registered|already exists/i.test(msg)) return new Error('Email sudah terdaftar.')
  if (/duplicate key.*sku/i.test(msg)) return new Error('SKU sudah dipakai produk lain.')
  if (/duplicate key.*category_name/i.test(msg)) return new Error('Nama kategori sudah ada.')
  if (/violates foreign key.*categor/i.test(msg)) return new Error('Kategori masih dipakai produk.')
  if (/row-level security|permission denied|Akses ditolak/i.test(msg)) return new Error('Anda tidak memiliki akses untuk tindakan ini.')
  if (/Password should be/i.test(msg)) return new Error('Password minimal 8 karakter.')
  // Pesan dari RPC kita sudah berbahasa Indonesia & aman ditampilkan
  if (msg && !/(syntax|relation|column|function|JWT)/i.test(msg)) return new Error(msg)
  return new Error('Terjadi kesalahan. Coba lagi ya.')
}

async function run<T>(p: PromiseLike<{ data: T; error: any }>): Promise<T> {
  const { data, error } = await p
  if (error) throw friendly(error)
  return data
}

async function loadSession(): Promise<Session | null> {
  const c = client()
  const { data: { user } } = await c.auth.getUser()
  if (!user) { cached = null; return null }
  let member = await run(c.from('business_members').select('id, role, status, business_id, businesses(*)').eq('user_id', user.id).maybeSingle())
  // Registrasi dengan verifikasi email: buat bisnis saat login pertama
  if (!member && user.user_metadata?.business_name) {
    await run(c.rpc('register_business', { p_business_name: user.user_metadata.business_name, p_business_type: user.user_metadata.business_type ?? null }))
    member = await run(c.from('business_members').select('id, role, status, business_id, businesses(*)').eq('user_id', user.id).maybeSingle())
  }
  if (!member) { await c.auth.signOut(); throw new Error('Akun ini belum terdaftar pada bisnis mana pun.') }
  if (member.status === 'inactive') { await c.auth.signOut(); throw new Error('Akun Anda dinonaktifkan oleh Admin.') }
  if (member.status === 'invited') await run(c.rpc('accept_invitation')) // undangan diterima saat login pertama
  const profile = await run(c.from('profiles').select('id, full_name, email, avatar_url').eq('id', user.id).single())
  cached = { user: profile as any, business: (member as any).businesses as Business, role: member.role as any, memberId: member.id }
  return cached
}

const mapTx = (t: any): Transaction => ({
  ...t,
  subtotal: Number(t.subtotal), discount: Number(t.discount), total_amount: Number(t.total_amount),
  paid_amount: Number(t.paid_amount), change_amount: Number(t.change_amount),
  staff_name: t.staff?.full_name ?? '-',
  items: (t.transaction_items ?? []).map((i: any) => ({
    ...i, cost_price_snapshot: Number(i.cost_price_snapshot), selling_price_snapshot: Number(i.selling_price_snapshot), subtotal: Number(i.subtotal),
  })),
})
const mapProduct = (p: any): Product => ({ ...p, cost_price: Number(p.cost_price), selling_price: Number(p.selling_price) })
const mapExpense = (e: any): Expense => ({ ...e, amount: Number(e.amount), user_name: e.profiles?.full_name ?? '-' })
const TX_SELECT = '*, transaction_items(*), staff:profiles(full_name)'

async function invoke(name: string, body: Record<string, unknown>) {
  const { data, error } = await client().functions.invoke(name, { body })
  if (error) {
    let msg = 'Layanan sedang tidak tersedia. Coba lagi nanti.'
    try { msg = (await (error as any).context?.json())?.error ?? msg } catch { /* abaikan */ }
    throw new Error(msg)
  }
  return data
}

export const supabaseApi: Api = {
  mode: 'supabase',

  getSession: loadSession,
  async signIn(email, password) {
    const { error } = await client().auth.signInWithPassword({ email, password })
    if (error) throw friendly(error)
    const s = await loadSession()
    if (!s) throw new Error('Gagal memuat sesi.')
    return s
  },
  async signUp({ fullName, email, password, businessName, businessType }) {
    const { data, error } = await client().auth.signUp({
      email, password,
      options: { data: { full_name: fullName, business_name: businessName, business_type: businessType ?? null }, emailRedirectTo: `${location.origin}/login` },
    })
    if (error) throw friendly(error)
    if (!data.session) return { session: null, needsEmailConfirmation: true }
    return { session: await loadSession(), needsEmailConfirmation: false }
  },
  async signOut() { cached = null; await client().auth.signOut() },
  async requestPasswordReset(email) {
    const { error } = await client().auth.resetPasswordForEmail(email, { redirectTo: `${location.origin}/reset-password` })
    if (error) throw friendly(error)
    return {}
  },
  async resetPassword(newPassword) {
    const { error } = await client().auth.updateUser({ password: newPassword })
    if (error) throw friendly(error)
  },
  onAuthStateChange(cb) {
    const { data } = client().auth.onAuthStateChange((event) => cb(event))
    return () => data.subscription.unsubscribe()
  },

  async updateBusiness(patch) {
    const b = await run(client().from('businesses').update(patch).eq('id', session().business.id).select().single())
    cached = { ...session(), business: b as Business }
    return b as Business
  },
  async getSettings() {
    return run(client().from('business_settings').select('*').eq('business_id', session().business.id).single()) as any
  },
  async updateSettings(patch) {
    return run(client().from('business_settings').update(patch).eq('business_id', session().business.id).select().single()) as any
  },
  async updateProfile(patch) {
    const p = await run(client().from('profiles').update(patch).eq('id', session().user.id).select('id, full_name, email, avatar_url').single())
    cached = { ...session(), user: p as any }
    return p as any
  },
  async changePassword(pw) {
    const { error } = await client().auth.updateUser({ password: pw })
    if (error) throw friendly(error)
  },

  async listCategories() {
    return run(client().from('categories').select('*').eq('business_id', session().business.id).order('category_name')) as any
  },
  async createCategory(input) {
    return run(client().from('categories').insert({ ...input, business_id: session().business.id }).select().single()) as any
  },
  async updateCategory(id, input) {
    return run(client().from('categories').update(input).eq('id', id).select().single()) as any
  },
  async deleteCategory(id) {
    const { count } = await client().from('products').select('id', { count: 'exact', head: true }).eq('category_id', id)
    if (count) throw new Error('Kategori masih dipakai produk, tidak bisa dihapus.')
    await run(client().from('categories').delete().eq('id', id))
  },

  async listProducts(opts) {
    let q = client().from('products').select('*').eq('business_id', session().business.id).order('product_name')
    if (!opts?.includeInactive) q = q.eq('is_active', true)
    return ((await run(q)) as any[]).map(mapProduct)
  },
  async createProduct(input) {
    return mapProduct(await run(client().from('products').insert({ ...input, business_id: session().business.id }).select().single()))
  },
  async updateProduct(id, input) {
    return mapProduct(await run(client().from('products').update(input).eq('id', id).select().single()))
  },
  async setProductActive(id, active) {
    await run(client().from('products').update({ is_active: active }).eq('id', id))
  },
  async uploadProductImage(file) {
    const blob = await resizeImage(file)
    const path = `${session().business.id}/${crypto.randomUUID()}.jpg`
    const { error } = await client().storage.from('product-images').upload(path, blob, { contentType: 'image/jpeg' })
    if (error) throw friendly(error)
    return client().storage.from('product-images').getPublicUrl(path).data.publicUrl
  },

  async adjustStock({ productId, type, quantity, notes }) {
    return run(client().rpc('adjust_stock', { p_product_id: productId, p_type: type, p_quantity: quantity, p_notes: notes })) as any
  },
  async listStockMovements(opts) {
    let q = client().from('stock_movements').select('*, products(product_name), profiles(full_name)')
      .eq('business_id', session().business.id).order('created_at', { ascending: false }).limit(500)
    if (opts?.productId) q = q.eq('product_id', opts.productId)
    return ((await run(q)) as any[]).map((m): StockMovement => ({ ...m, product_name: m.products?.product_name ?? '-', user_name: m.profiles?.full_name ?? 'Sistem' }))
  },

  async createSale(input) {
    const id = await run(client().rpc('create_sale', {
      p_business_id: session().business.id,
      p_items: input.items.map((i) => ({ product_id: i.productId, quantity: i.quantity })),
      p_payment_method: input.paymentMethod,
      p_paid_amount: input.paidAmount,
      p_discount: input.discount,
      p_client_request_id: input.clientRequestId,
    }))
    return mapTx(await run(client().from('transactions').select(TX_SELECT).eq('id', id).single()))
  },
  async listTransactions(q = {}) {
    let query = client().from('transactions').select(TX_SELECT).eq('business_id', session().business.id).order('created_at', { ascending: false })
    if (q.from) query = query.gte('created_at', q.from.toISOString())
    if (q.to) query = query.lte('created_at', q.to.toISOString())
    if (q.mine || session().role === 'staff') query = query.eq('staff_id', session().user.id)
    else if (q.staffId) query = query.eq('staff_id', q.staffId)
    query = query.limit(q.limit ?? 5000)
    return ((await run(query)) as any[]).map(mapTx)
  },

  async listExpenses(q = {}) {
    let query = client().from('expenses').select('*, profiles(full_name)').eq('business_id', session().business.id).order('expense_date', { ascending: false })
    if (q.from) query = query.gte('expense_date', q.from.toISOString().slice(0, 10))
    if (q.to) query = query.lte('expense_date', q.to.toISOString().slice(0, 10))
    return ((await run(query)) as any[]).map(mapExpense)
  },
  async createExpense(input) {
    return mapExpense(await run(client().from('expenses').insert({ ...input, business_id: session().business.id, user_id: session().user.id }).select('*, profiles(full_name)').single()))
  },
  async updateExpense(id, input) {
    return mapExpense(await run(client().from('expenses').update({ ...input, user_id: session().user.id }).eq('id', id).select('*, profiles(full_name)').single()))
  },
  async deleteExpense(id) { await run(client().from('expenses').delete().eq('id', id)) },

  async listMembers() {
    const rows = await run(client().from('business_members').select('*, profiles(full_name, email)').eq('business_id', session().business.id).order('joined_at'))
    return (rows as any[]).map((m): Member => ({ ...m, full_name: m.profiles?.full_name ?? '-', email: m.profiles?.email ?? '-' }))
  },
  async inviteStaff(input) { await invoke('invite-staff', { ...input }) },
  async setMemberStatus(id, status) {
    await run(client().from('business_members').update({ status }).eq('id', id))
  },

  async listConversations() {
    return run(client().from('ai_conversations').select('id, title, updated_at').eq('user_id', session().user.id).order('updated_at', { ascending: false })) as any
  },
  async getMessages(id) {
    return run(client().from('ai_messages').select('*').eq('conversation_id', id).order('created_at')) as any
  },
  async deleteConversation(id) { await run(client().from('ai_conversations').delete().eq('id', id)) },
  async sendChat(message, conversationId) { return invoke('bizzy-chat', { message, conversationId }) },
  async runAiTool(tool, input) { return invoke(tool, input) },
}
