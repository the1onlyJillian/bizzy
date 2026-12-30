// Implementasi API mode demo. Meniru aturan keamanan backend (RLS + RPC) yang sama
// dengan versi Supabase: setiap operasi memeriksa sesi, keanggotaan bisnis, dan role.
import type { Api } from '../api'
import type { Expense, Member, Product, Session, StockMovement, Transaction } from '../../types'
import { blobToDataUrl, resizeImage } from '../../utils/image'
import { type DemoDB, hashPassword, loadDb, saveDb, SESSION_KEY, uid } from './db'
import { buildSeed } from './seed'
import { chatReply, contentLab, growthInsights, salesDetective, stockBuddy, type AiData } from './aiEngine'

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const delay = (ms = 220) => new Promise((r) => setTimeout(r, ms))
const listeners = new Set<(e: string) => void>()
const emit = (e: string) => listeners.forEach((l) => l(e))

let ready: Promise<DemoDB> | null = null
async function db(): Promise<DemoDB> {
  if (!ready) {
    ready = (async () => {
      const existing = loadDb()
      if (existing) return existing
      const seeded = await buildSeed()
      saveDb(seeded)
      return seeded
    })()
  }
  return ready
}

function currentUserId(): string | null {
  try { return localStorage.getItem(SESSION_KEY) } catch { return null }
}

function buildSession(d: DemoDB, userId: string): Session | null {
  const user = d.users.find((u) => u.id === userId)
  const member = d.members.find((m) => m.user_id === userId)
  if (!user || !member) return null
  if (member.status !== 'active') return null
  const business = d.businesses.find((b) => b.id === member.business_id)!
  return { user: { id: user.id, email: user.email, full_name: user.full_name, avatar_url: user.avatar_url }, business, role: member.role, memberId: member.id }
}

/** Setara auth.uid() + is_member(). */
async function ctx() {
  const d = await db()
  const id = currentUserId()
  const s = id ? buildSession(d, id) : null
  if (!s) throw new Error('Sesi berakhir. Silakan login ulang.')
  await delay()
  return { d, s }
}
/** Setara is_admin(). */
async function adminCtx() {
  const c = await ctx()
  if (c.s.role !== 'admin') throw new Error('Anda tidak memiliki akses untuk tindakan ini.')
  return c
}

const nameOf = (d: DemoDB, userId: string | null) => d.users.find((u) => u.id === userId)?.full_name ?? 'Sistem'
const strip = <T extends { business_id?: string }>(o: T) => { const { business_id: _b, ...rest } = o; void _b; return rest }

function toTx(d: DemoDB, t: DemoDB['transactions'][number]): Transaction {
  const { business_id: _b, client_request_id: _c, ...rest } = t
  void _b; void _c
  return { ...rest, staff_name: nameOf(d, t.staff_id), items: t.items.map((i) => ({ ...i })) }
}
function toExpense(d: DemoDB, e: DemoDB['expenses'][number]): Expense {
  const { business_id: _b, user_id, ...rest } = e
  void _b
  return { ...rest, user_name: nameOf(d, user_id) }
}

function aiData(d: DemoDB, s: Session): AiData {
  const b = s.business.id
  return {
    businessName: s.business.business_name,
    products: d.products.filter((p) => p.business_id === b),
    categories: d.categories.filter((c) => c.business_id === b),
    transactions: d.transactions.filter((t) => t.business_id === b && t.status === 'completed').map((t) => toTx(d, t)),
    expenses: d.expenses.filter((e) => e.business_id === b).map((e) => toExpense(d, e)),
  }
}

function saveExchange(d: DemoDB, s: Session, conversationId: string | null, title: string, userText: string, reply: string) {
  const now = new Date().toISOString()
  let conv = conversationId ? d.conversations.find((c) => c.id === conversationId && c.user_id === s.user.id) : undefined
  if (conversationId && !conv) throw new Error('Percakapan tidak ditemukan.')
  if (!conv) {
    conv = { id: uid(), business_id: s.business.id, user_id: s.user.id, title: title.slice(0, 80), created_at: now, updated_at: now }
    d.conversations.push(conv)
  }
  conv.updated_at = now
  d.messages.push({ id: uid(), conversation_id: conv.id, role: 'user', content: userText, created_at: now })
  d.messages.push({ id: uid(), conversation_id: conv.id, role: 'assistant', content: reply, created_at: new Date(Date.now() + 1).toISOString() })
  saveDb(d)
  return conv.id
}

function checkDailyLimit(d: DemoDB, s: Session, limit = 60) {
  const since = Date.now() - 86400000
  const mine = new Set(d.conversations.filter((c) => c.user_id === s.user.id).map((c) => c.id))
  const n = d.messages.filter((m) => mine.has(m.conversation_id) && m.role === 'user' && new Date(m.created_at).getTime() > since).length
  if (n >= limit) throw new Error(`Batas ${limit} pertanyaan AI per 24 jam sudah tercapai.`)
}

function validateProduct(d: DemoDB, businessId: string, input: Partial<Product>, id?: string) {
  if (!input.product_name?.trim()) throw new Error('Nama produk wajib diisi.')
  if (!input.sku?.trim()) throw new Error('SKU wajib diisi.')
  if ((input.cost_price ?? 0) < 0 || (input.selling_price ?? 0) < 0) throw new Error('Harga tidak boleh negatif.')
  if ((input.stock ?? 0) < 0 || (input.minimum_stock ?? 0) < 0) throw new Error('Stok tidak boleh negatif.')
  if (d.products.some((p) => p.business_id === businessId && p.sku.toLowerCase() === input.sku!.trim().toLowerCase() && p.id !== id)) throw new Error('SKU sudah dipakai produk lain.')
  if (input.category_id && !d.categories.some((c) => c.id === input.category_id && c.business_id === businessId)) throw new Error('Kategori tidak valid.')
}

export const localApi: Api = {
  mode: 'demo',

  // ---------- Auth ----------
  async getSession() {
    const d = await db()
    const id = currentUserId()
    return id ? buildSession(d, id) : null
  },
  async signIn(email, password) {
    const d = await db()
    await delay(350)
    const user = d.users.find((u) => u.email.toLowerCase() === email.trim().toLowerCase())
    if (!user || (await hashPassword(password, user.salt)) !== user.password_hash) throw new Error('Email atau password salah.')
    const member = d.members.find((m) => m.user_id === user.id)
    if (!member) throw new Error('Akun ini belum terdaftar pada bisnis mana pun.')
    if (member.status === 'inactive') throw new Error('Akun Anda dinonaktifkan oleh Admin.')
    if (member.status === 'invited') { member.status = 'active'; member.joined_at = new Date().toISOString(); saveDb(d) }
    localStorage.setItem(SESSION_KEY, user.id)
    emit('SIGNED_IN')
    return buildSession(d, user.id)!
  },
  async signUp({ fullName, email, password, businessName, businessType }) {
    const d = await db()
    await delay(400)
    const e = email.trim().toLowerCase()
    if (!EMAIL_RE.test(e)) throw new Error('Format email tidak valid.')
    if (password.length < 8) throw new Error('Password minimal 8 karakter.')
    if (d.users.some((u) => u.email === e)) throw new Error('Email sudah terdaftar.')
    const salt = uid()
    const userId = uid()
    const businessId = uid()
    const now = new Date().toISOString()
    d.users.push({ id: userId, email: e, full_name: fullName.trim(), avatar_url: null, salt, password_hash: await hashPassword(password, salt) })
    // Setara RPC register_business: pendaftar pertama menjadi Admin
    d.businesses.push({ id: businessId, business_name: businessName.trim(), business_type: businessType || null, description: null, phone: null, address: null, logo_url: null, created_at: now })
    d.members.push({ id: uid(), business_id: businessId, user_id: userId, role: 'admin', status: 'active', joined_at: now })
    d.settings.push({ business_id: businessId, currency: 'IDR', timezone: 'Asia/Jakarta', receipt_footer: 'Terima kasih sudah berbelanja!', low_stock_notification: true })
    saveDb(d)
    localStorage.setItem(SESSION_KEY, userId)
    emit('SIGNED_IN')
    return { session: buildSession(d, userId), needsEmailConfirmation: false }
  },
  async signOut() {
    try { localStorage.removeItem(SESSION_KEY) } catch { /* abaikan */ }
    emit('SIGNED_OUT')
  },
  async requestPasswordReset(email) {
    const d = await db()
    await delay(400)
    const user = d.users.find((u) => u.email === email.trim().toLowerCase())
    // Demi keamanan, respons sama walau email tidak terdaftar
    if (!user) return {}
    const token = uid()
    d.resetTokens.push({ token, user_id: user.id, expires: Date.now() + 3600000 })
    saveDb(d)
    return { demoResetLink: `/reset-password?token=${token}` }
  },
  async resetPassword(newPassword, token) {
    const d = await db()
    await delay()
    if (newPassword.length < 8) throw new Error('Password minimal 8 karakter.')
    const t = d.resetTokens.find((r) => r.token === token)
    if (!t || t.expires < Date.now()) throw new Error('Tautan reset tidak valid atau sudah kedaluwarsa.')
    const user = d.users.find((u) => u.id === t.user_id)!
    user.salt = uid()
    user.password_hash = await hashPassword(newPassword, user.salt)
    d.resetTokens = d.resetTokens.filter((r) => r.token !== token)
    saveDb(d)
  },
  onAuthStateChange(cb) {
    listeners.add(cb)
    return () => { listeners.delete(cb) }
  },

  // ---------- Bisnis & profil ----------
  async updateBusiness(patch) {
    const { d, s } = await adminCtx()
    const b = d.businesses.find((x) => x.id === s.business.id)!
    if (patch.business_name !== undefined && patch.business_name.trim().length < 2) throw new Error('Nama bisnis minimal 2 karakter.')
    Object.assign(b, patch)
    saveDb(d)
    return { ...b }
  },
  async getSettings() {
    const { d, s } = await ctx()
    return { ...d.settings.find((x) => x.business_id === s.business.id)! }
  },
  async updateSettings(patch) {
    const { d, s } = await adminCtx()
    const st = d.settings.find((x) => x.business_id === s.business.id)!
    Object.assign(st, patch)
    saveDb(d)
    return { ...st }
  },
  async updateProfile(patch) {
    const { d, s } = await ctx()
    const u = d.users.find((x) => x.id === s.user.id)!
    if (patch.full_name !== undefined) {
      if (patch.full_name.trim().length < 2) throw new Error('Nama minimal 2 karakter.')
      u.full_name = patch.full_name.trim()
    }
    if (patch.avatar_url !== undefined) u.avatar_url = patch.avatar_url
    saveDb(d)
    return { id: u.id, email: u.email, full_name: u.full_name, avatar_url: u.avatar_url }
  },
  async changePassword(pw) {
    const { d, s } = await ctx()
    if (pw.length < 8) throw new Error('Password minimal 8 karakter.')
    const u = d.users.find((x) => x.id === s.user.id)!
    u.salt = uid()
    u.password_hash = await hashPassword(pw, u.salt)
    saveDb(d)
  },

  // ---------- Kategori ----------
  async listCategories() {
    const { d, s } = await ctx()
    return d.categories.filter((c) => c.business_id === s.business.id).map(strip).sort((a, b) => a.category_name.localeCompare(b.category_name))
  },
  async createCategory(input) {
    const { d, s } = await adminCtx()
    const name = input.category_name.trim()
    if (!name) throw new Error('Nama kategori wajib diisi.')
    if (d.categories.some((c) => c.business_id === s.business.id && c.category_name.toLowerCase() === name.toLowerCase())) throw new Error('Nama kategori sudah ada.')
    const c = { id: uid(), business_id: s.business.id, category_name: name, description: input.description, created_at: new Date().toISOString() }
    d.categories.push(c)
    saveDb(d)
    return strip(c)
  },
  async updateCategory(id, input) {
    const { d, s } = await adminCtx()
    const c = d.categories.find((x) => x.id === id && x.business_id === s.business.id)
    if (!c) throw new Error('Kategori tidak ditemukan.')
    const name = input.category_name.trim()
    if (d.categories.some((x) => x.business_id === s.business.id && x.id !== id && x.category_name.toLowerCase() === name.toLowerCase())) throw new Error('Nama kategori sudah ada.')
    c.category_name = name
    c.description = input.description
    saveDb(d)
    return strip(c)
  },
  async deleteCategory(id) {
    const { d, s } = await adminCtx()
    if (d.products.some((p) => p.category_id === id)) throw new Error('Kategori masih dipakai produk, tidak bisa dihapus.')
    d.categories = d.categories.filter((c) => !(c.id === id && c.business_id === s.business.id))
    saveDb(d)
  },

  // ---------- Produk ----------
  async listProducts(opts) {
    const { d, s } = await ctx()
    return d.products
      .filter((p) => p.business_id === s.business.id && (opts?.includeInactive ? true : p.is_active))
      .map(strip)
      .sort((a, b) => a.product_name.localeCompare(b.product_name))
  },
  async createProduct(input) {
    const { d, s } = await adminCtx()
    validateProduct(d, s.business.id, input)
    const now = new Date().toISOString()
    const p = { ...input, sku: input.sku.trim(), product_name: input.product_name.trim(), id: uid(), business_id: s.business.id, is_active: true, created_at: now }
    d.products.push(p)
    if (p.stock > 0) d.movements.push({ id: uid(), business_id: s.business.id, product_id: p.id, user_id: s.user.id, movement_type: 'initial', quantity: p.stock, stock_before: 0, stock_after: p.stock, notes: 'Stok awal', created_at: now })
    saveDb(d)
    return strip(p)
  },
  async updateProduct(id, input) {
    const { d, s } = await adminCtx()
    const p = d.products.find((x) => x.id === id && x.business_id === s.business.id)
    if (!p) throw new Error('Produk tidak ditemukan.')
    validateProduct(d, s.business.id, { ...input, stock: p.stock }, id)
    Object.assign(p, input, { sku: input.sku.trim(), product_name: input.product_name.trim() })
    saveDb(d)
    return strip(p)
  },
  async setProductActive(id, active) {
    const { d, s } = await adminCtx()
    const p = d.products.find((x) => x.id === id && x.business_id === s.business.id)
    if (!p) throw new Error('Produk tidak ditemukan.')
    p.is_active = active
    saveDb(d)
  },
  async uploadProductImage(file) {
    await adminCtx()
    return blobToDataUrl(await resizeImage(file, 320))
  },

  // ---------- Stok (setara RPC adjust_stock) ----------
  async adjustStock({ productId, type, quantity, notes }) {
    const { d, s } = await adminCtx()
    const p = d.products.find((x) => x.id === productId && x.business_id === s.business.id)
    if (!p) throw new Error('Produk tidak ditemukan.')
    if (!Number.isInteger(quantity) || quantity < 0) throw new Error('Jumlah tidak valid.')
    if (!notes.trim()) throw new Error('Alasan perubahan wajib diisi.')
    const after = type === 'in' ? p.stock + quantity : type === 'out' ? p.stock - quantity : quantity
    if (after < 0) throw new Error('Stok tidak boleh negatif.')
    d.movements.push({ id: uid(), business_id: s.business.id, product_id: p.id, user_id: s.user.id, movement_type: type, quantity: after - p.stock, stock_before: p.stock, stock_after: after, notes: notes.trim(), created_at: new Date().toISOString() })
    p.stock = after
    saveDb(d)
    return after
  },
  async listStockMovements(opts) {
    const { d, s } = await adminCtx()
    return d.movements
      .filter((m) => m.business_id === s.business.id && (!opts?.productId || m.product_id === opts.productId))
      .sort((a, b) => b.created_at.localeCompare(a.created_at))
      .slice(0, 500)
      .map((m): StockMovement => {
        const { business_id: _b, user_id, ...rest } = m
        void _b
        return { ...rest, product_name: d.products.find((p) => p.id === m.product_id)?.product_name ?? '-', user_name: nameOf(d, user_id) }
      })
  },

  // ---------- Transaksi (setara RPC create_sale, atomik) ----------
  async createSale(input) {
    const { d, s } = await ctx()
    const b = s.business.id
    const dup = d.transactions.find((t) => t.business_id === b && t.client_request_id === input.clientRequestId)
    if (dup) return toTx(d, dup)
    if (!input.items.length) throw new Error('Keranjang masih kosong.')
    if (input.discount < 0) throw new Error('Diskon tidak boleh negatif.')
    if (!['cash', 'transfer', 'qris', 'ewallet', 'other'].includes(input.paymentMethod)) throw new Error('Metode pembayaran tidak valid.')
    // Validasi semua item dulu (tidak ada perubahan bila satu item gagal)
    const lines = input.items.map((i) => {
      const p = d.products.find((x) => x.id === i.productId && x.business_id === b)
      if (!p || !p.is_active) throw new Error('Produk tidak ditemukan atau tidak aktif.')
      if (!Number.isInteger(i.quantity) || i.quantity <= 0) throw new Error('Jumlah produk tidak valid.')
      if (p.stock < i.quantity) throw new Error(`Stok ${p.product_name} tidak mencukupi (tersisa ${p.stock}).`)
      return { p, qty: i.quantity }
    })
    const subtotal = lines.reduce((sum, l) => sum + l.p.selling_price * l.qty, 0)
    const total = Math.max(subtotal - input.discount, 0)
    let paid = input.paidAmount
    if (input.paymentMethod === 'cash' && paid < total) throw new Error('Nominal pembayaran kurang dari total.')
    if (input.paymentMethod !== 'cash') paid = total
    const now = new Date()
    const number = `TRX-${now.toISOString().slice(2, 10).replace(/-/g, '')}-${uid().slice(0, 6).toUpperCase()}`
    const tx = {
      id: uid(), business_id: b, transaction_number: number, staff_id: s.user.id, subtotal, discount: input.discount, total_amount: total,
      payment_method: input.paymentMethod, paid_amount: paid, change_amount: paid - total, status: 'completed' as const,
      client_request_id: input.clientRequestId, created_at: now.toISOString(),
      items: lines.map((l) => ({ id: uid(), product_id: l.p.id, product_name_snapshot: l.p.product_name, quantity: l.qty, cost_price_snapshot: l.p.cost_price, selling_price_snapshot: l.p.selling_price, subtotal: l.p.selling_price * l.qty })),
    }
    for (const l of lines) {
      d.movements.push({ id: uid(), business_id: b, product_id: l.p.id, user_id: s.user.id, movement_type: 'sale', quantity: -l.qty, stock_before: l.p.stock, stock_after: l.p.stock - l.qty, notes: 'Penjualan ' + number, created_at: tx.created_at })
      l.p.stock -= l.qty
    }
    d.transactions.push(tx)
    saveDb(d)
    return toTx(d, tx)
  },
  async listTransactions(q = {}) {
    const { d, s } = await ctx()
    // Setara RLS: staff hanya melihat transaksi miliknya sendiri
    const onlyMine = q.mine || s.role === 'staff'
    return d.transactions
      .filter((t) => t.business_id === s.business.id
        && (!onlyMine || t.staff_id === s.user.id)
        && (onlyMine || !q.staffId || t.staff_id === q.staffId)
        && (!q.from || new Date(t.created_at) >= q.from)
        && (!q.to || new Date(t.created_at) <= q.to))
      .sort((a, b) => b.created_at.localeCompare(a.created_at))
      .slice(0, q.limit ?? 5000)
      .map((t) => toTx(d, t))
  },

  // ---------- Pengeluaran (admin) ----------
  async listExpenses(q = {}) {
    const { d, s } = await adminCtx()
    const from = q.from?.toISOString().slice(0, 10)
    const to = q.to?.toISOString().slice(0, 10)
    return d.expenses
      .filter((e) => e.business_id === s.business.id && (!from || e.expense_date >= from) && (!to || e.expense_date <= to))
      .sort((a, b) => b.expense_date.localeCompare(a.expense_date) || b.created_at.localeCompare(a.created_at))
      .map((e) => toExpense(d, e))
  },
  async createExpense(input) {
    const { d, s } = await adminCtx()
    if (!(input.amount > 0)) throw new Error('Nominal harus lebih dari 0.')
    const e = { ...input, id: uid(), business_id: s.business.id, user_id: s.user.id, created_at: new Date().toISOString() }
    d.expenses.push(e)
    saveDb(d)
    return toExpense(d, e)
  },
  async updateExpense(id, input) {
    const { d, s } = await adminCtx()
    const e = d.expenses.find((x) => x.id === id && x.business_id === s.business.id)
    if (!e) throw new Error('Pengeluaran tidak ditemukan.')
    if (!(input.amount > 0)) throw new Error('Nominal harus lebih dari 0.')
    Object.assign(e, input, { user_id: s.user.id })
    saveDb(d)
    return toExpense(d, e)
  },
  async deleteExpense(id) {
    const { d, s } = await adminCtx()
    d.expenses = d.expenses.filter((e) => !(e.id === id && e.business_id === s.business.id))
    saveDb(d)
  },

  // ---------- Staff (admin) ----------
  async listMembers() {
    const { d, s } = await adminCtx()
    return d.members.filter((m) => m.business_id === s.business.id).map((m): Member => {
      const u = d.users.find((x) => x.id === m.user_id)!
      return { id: m.id, user_id: m.user_id, full_name: u.full_name, email: u.email, role: m.role, status: m.status, joined_at: m.joined_at }
    })
  },
  async inviteStaff({ fullName, email, password }) {
    const { d, s } = await adminCtx()
    const e = email.trim().toLowerCase()
    if (!EMAIL_RE.test(e)) throw new Error('Format email tidak valid.')
    if (fullName.trim().length < 2) throw new Error('Nama staff minimal 2 karakter.')
    if (!password || password.length < 8) throw new Error('Di mode demo, isi password awal minimal 8 karakter (email tidak dikirim).')
    if (d.users.some((u) => u.email === e)) throw new Error('Email sudah terdaftar.')
    const salt = uid()
    const userId = uid()
    d.users.push({ id: userId, email: e, full_name: fullName.trim(), avatar_url: null, salt, password_hash: await hashPassword(password, salt) })
    d.members.push({ id: uid(), business_id: s.business.id, user_id: userId, role: 'staff', status: 'active', joined_at: new Date().toISOString() })
    saveDb(d)
  },
  async setMemberStatus(memberId, status) {
    const { d, s } = await adminCtx()
    const m = d.members.find((x) => x.id === memberId && x.business_id === s.business.id)
    if (!m) throw new Error('Anggota tidak ditemukan.')
    if (m.user_id === s.user.id || m.role === 'admin') throw new Error('Status Admin tidak dapat diubah.')
    m.status = status
    saveDb(d)
  },

  // ---------- AI (admin) ----------
  async listConversations() {
    const { d, s } = await adminCtx()
    return d.conversations.filter((c) => c.user_id === s.user.id && c.business_id === s.business.id)
      .sort((a, b) => b.updated_at.localeCompare(a.updated_at))
      .map((c) => ({ id: c.id, title: c.title, updated_at: c.updated_at }))
  },
  async getMessages(conversationId) {
    const { d, s } = await adminCtx()
    if (!d.conversations.some((c) => c.id === conversationId && c.user_id === s.user.id)) throw new Error('Percakapan tidak ditemukan.')
    return d.messages.filter((m) => m.conversation_id === conversationId).sort((a, b) => a.created_at.localeCompare(b.created_at))
      .map(({ conversation_id: _c, ...m }) => { void _c; return m })
  },
  async deleteConversation(conversationId) {
    const { d, s } = await adminCtx()
    d.conversations = d.conversations.filter((c) => !(c.id === conversationId && c.user_id === s.user.id))
    d.messages = d.messages.filter((m) => d.conversations.some((c) => c.id === m.conversation_id))
    saveDb(d)
  },
  async sendChat(message, conversationId) {
    const { d, s } = await adminCtx()
    const text = message.trim()
    if (!text) throw new Error('Pertanyaan tidak boleh kosong.')
    if (text.length > 2000) throw new Error('Pertanyaan terlalu panjang (maks. 2000 karakter).')
    checkDailyLimit(d, s)
    await delay(700)
    const reply = chatReply(aiData(d, s), text)
    return { reply, conversationId: saveExchange(d, s, conversationId, text, text, reply) }
  },
  async runAiTool(tool, input) {
    const { d, s } = await adminCtx()
    checkDailyLimit(d, s)
    await delay(800)
    const data = aiData(d, s)
    const days = Number(input.days) || 30
    let title = '', prompt = '', reply = ''
    switch (tool) {
      case 'sales-analysis': title = 'Sales Detective'; prompt = `Analisis penjualan ${days} hari terakhir${input.focus ? ` (fokus: ${input.focus})` : ''}`; reply = salesDetective(data, days, input.focus); break
      case 'stock-insights': title = 'Stock Buddy'; prompt = 'Analisis stok dan rekomendasi restock'; reply = stockBuddy(data); break
      case 'growth-insights': title = 'Growth Insights'; prompt = `Wawasan pertumbuhan ${days} hari terakhir`; reply = growthInsights(data, days); break
      case 'content-generation':
        if (!input.product?.trim()) throw new Error('Nama produk wajib diisi.')
        title = `Content Lab: ${input.product}`; prompt = `Buat konten ${input.contentType || 'promosi'} untuk ${input.product} di ${input.platform} (gaya ${input.style})`; reply = contentLab(data, input); break
    }
    return { reply, conversationId: saveExchange(d, s, null, title, prompt, reply) }
  },
}
