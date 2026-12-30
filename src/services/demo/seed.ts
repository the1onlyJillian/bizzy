// Data contoh untuk mode demo (bisnis fiktif). Akun uji di bawah hanya berlaku di mode demo lokal.
import { addMinutes, format, startOfDay, subDays } from 'date-fns'
import type { DemoDB, DExpense, DMovement, DTransaction, DUser } from './db'
import { hashPassword, uid } from './db'
import type { PaymentMethod } from '../../types'

export const DEMO_ACCOUNTS = [
  { label: 'Admin', email: 'admin@bizzy.test', password: 'demo12345', fullName: 'Rani Pratiwi' },
  { label: 'Staff', email: 'sari@bizzy.test', password: 'demo12345', fullName: 'Sari Wulandari' },
  { label: 'Staff', email: 'dimas@bizzy.test', password: 'demo12345', fullName: 'Dimas Saputra' },
]

function mulberry32(a: number) {
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const CATS = [
  { name: 'Kopi', desc: 'Minuman berbasis espresso & manual brew' },
  { name: 'Non-Kopi', desc: 'Teh, cokelat, dan minuman segar' },
  { name: 'Makanan', desc: 'Makanan berat & ringan' },
  { name: 'Snack', desc: 'Camilan & kue' },
]

// [nama, sku, kategori, modal, jual, stok akhir, stok min, satuan, bobot popularitas]
const PRODUCTS: [string, string, number, number, number, number, number, string, number][] = [
  ['Es Kopi Susu Gula Aren', 'KOP-001', 0, 7000, 18000, 42, 20, 'cup', 10],
  ['Americano', 'KOP-002', 0, 5000, 15000, 55, 15, 'cup', 5],
  ['Cappuccino', 'KOP-003', 0, 7500, 22000, 12, 15, 'cup', 4],
  ['Caramel Latte', 'KOP-004', 0, 8500, 25000, 30, 10, 'cup', 3],
  ['V60 Single Origin', 'KOP-005', 0, 10000, 28000, 18, 5, 'cup', 1],
  ['Matcha Latte', 'NKP-001', 1, 9000, 24000, 6, 10, 'cup', 4],
  ['Cokelat Panas', 'NKP-002', 1, 6000, 18000, 25, 8, 'cup', 2],
  ['Lemon Tea', 'NKP-003', 1, 3500, 12000, 60, 10, 'cup', 3],
  ['Nasi Goreng Kampung', 'MKN-001', 2, 12000, 28000, 0, 5, 'porsi', 3],
  ['Mie Goreng Spesial', 'MKN-002', 2, 10000, 25000, 20, 5, 'porsi', 2],
  ['Roti Bakar Cokelat Keju', 'MKN-003', 2, 7000, 20000, 15, 6, 'porsi', 3],
  ['Pisang Goreng Madu', 'SNK-001', 3, 5000, 15000, 24, 8, 'porsi', 3],
  ['Croissant Butter', 'SNK-002', 3, 9000, 22000, 4, 6, 'pcs', 2],
  ['Kentang Goreng', 'SNK-003', 3, 6000, 17000, 35, 8, 'porsi', 2],
]

export async function buildSeed(): Promise<DemoDB> {
  const rand = mulberry32(20261220)
  const now = new Date()
  const DAYS = 75
  const businessId = uid()
  const start = subDays(startOfDay(now), DAYS)

  const users: DUser[] = []
  for (const a of DEMO_ACCOUNTS) {
    const salt = uid()
    users.push({ id: uid(), email: a.email, full_name: a.fullName, avatar_url: null, salt, password_hash: await hashPassword(a.password, salt) })
  }
  const [admin, sari, dimas] = users

  const categories = CATS.map((c) => ({ id: uid(), business_id: businessId, category_name: c.name, description: c.desc, created_at: start.toISOString() }))
  const products = PRODUCTS.map(([name, sku, cat, cost, sell, , min, unit]) => ({
    id: uid(), business_id: businessId, category_id: categories[cat].id, product_name: name, sku, description: null,
    cost_price: cost, selling_price: sell, stock: 0, minimum_stock: min, unit, image_url: null, is_active: true, created_at: start.toISOString(),
  }))
  const weights = PRODUCTS.map((p) => p[8])
  const totalW = weights.reduce((a, b) => a + b, 0)
  const pick = () => {
    let r = rand() * totalW
    for (let i = 0; i < weights.length; i++) { r -= weights[i]; if (r <= 0) return i }
    return 0
  }

  // --- Transaksi ---
  const transactions: DTransaction[] = []
  const methods: PaymentMethod[] = ['cash', 'cash', 'cash', 'qris', 'qris', 'transfer', 'ewallet']
  const sold = new Array(products.length).fill(0)
  for (let d = 0; d <= DAYS; d++) {
    const day = addMinutes(start, d * 1440)
    const dow = day.getDay()
    const growth = 0.75 + (d / DAYS) * 0.45
    const base = (dow === 0 || dow === 6 ? 13 : dow === 5 ? 11 : 8) * growth
    const count = Math.max(2, Math.round(base + (rand() - 0.5) * 5))
    const times = Array.from({ length: count }, () => Math.floor(8 * 60 + rand() * 13 * 60)).sort((a, b) => a - b)
    for (const minute of times) {
      const created = addMinutes(day, minute)
      if (created > now) continue
      const lines = new Map<number, number>()
      const n = 1 + Math.floor(rand() * 3)
      for (let k = 0; k < n; k++) { const i = pick(); lines.set(i, (lines.get(i) ?? 0) + (rand() < 0.2 ? 2 : 1)) }
      const items = [...lines].map(([i, qty]) => {
        sold[i] += qty
        const p = products[i]
        return { id: uid(), product_id: p.id, product_name_snapshot: p.product_name, quantity: qty, cost_price_snapshot: p.cost_price, selling_price_snapshot: p.selling_price, subtotal: p.selling_price * qty }
      })
      const subtotal = items.reduce((s, i) => s + i.subtotal, 0)
      const method = methods[Math.floor(rand() * methods.length)]
      const paid = method === 'cash' ? Math.ceil(subtotal / 10000) * 10000 + (rand() < 0.3 ? 50000 : 0) : subtotal
      const staff = d % 7 < 4 ? sari : rand() < 0.7 ? dimas : admin
      transactions.push({
        id: uid(), business_id: businessId,
        transaction_number: `TRX-${format(created, 'yyMMdd')}-${uid().slice(0, 6).toUpperCase()}`,
        staff_id: staff.id, subtotal, discount: 0, total_amount: subtotal, payment_method: method, paid_amount: paid,
        change_amount: paid - subtotal, status: 'completed', client_request_id: null, created_at: created.toISOString(), items,
      })
    }
  }

  // --- Stok & riwayat pergerakan (dihitung mundur dari stok akhir) ---
  type Ev = { at: string; product: number; delta: number; type: DMovement['movement_type']; notes: string; user: string }
  const events: Ev[] = []
  for (const t of transactions) for (const it of t.items) {
    const idx = products.findIndex((p) => p.id === it.product_id)
    events.push({ at: t.created_at, product: idx, delta: -it.quantity, type: 'sale', notes: 'Penjualan ' + t.transaction_number, user: t.staff_id })
  }
  const initial: number[] = []
  products.forEach((p, i) => {
    const final = PRODUCTS[i][5]
    let restock = 0
    // Restok berkala untuk produk laris
    for (let r = 1; r <= 3; r++) {
      if (sold[i] > 60 * r) {
        const qty = 50
        restock += qty
        events.push({ at: addMinutes(start, Math.floor((DAYS * r) / 4) * 1440 + 7 * 60).toISOString(), product: i, delta: qty, type: 'in', notes: 'Restok dari supplier', user: admin.id })
      }
    }
    initial[i] = Math.max(0, final + sold[i] - restock)
    p.stock = final
  })
  events.sort((a, b) => a.at.localeCompare(b.at))
  const running = [...initial]
  const movements: DMovement[] = products.map((p, i) => ({
    id: uid(), business_id: businessId, product_id: p.id, user_id: admin.id, movement_type: 'initial', quantity: initial[i],
    stock_before: 0, stock_after: initial[i], notes: 'Stok awal', created_at: start.toISOString(),
  }))
  for (const e of events) {
    const before = running[e.product]
    const after = Math.max(0, before + e.delta)
    running[e.product] = after
    movements.push({ id: uid(), business_id: businessId, product_id: products[e.product].id, user_id: e.user, movement_type: e.type, quantity: after - before, stock_before: before, stock_after: after, notes: e.notes, created_at: e.at })
  }
  // Sinkronkan stok akhir dengan riwayat
  products.forEach((p, i) => { p.stock = running[i] })

  // --- Pengeluaran ---
  const expenses: DExpense[] = []
  const addExp = (date: Date, name: string, category: string, amount: number, description: string | null = null) => {
    if (date > now) return
    expenses.push({ id: uid(), business_id: businessId, user_id: admin.id, expense_name: name, category, amount, description, expense_date: format(date, 'yyyy-MM-dd'), receipt_url: null, created_at: date.toISOString() })
  }
  for (let d = 0; d <= DAYS; d++) {
    const day = addMinutes(start, d * 1440)
    if (day.getDate() === 1) {
      addExp(day, 'Sewa ruko', 'Sewa tempat', 3500000)
      addExp(day, 'Gaji staff', 'Gaji', 4800000, '2 orang staff')
    }
    if (day.getDate() === 5) addExp(day, 'Tagihan listrik & air', 'Listrik dan air', 650000 + Math.round(rand() * 150000))
    if (day.getDay() === 1) addExp(day, 'Belanja biji kopi & susu', 'Pembelian bahan baku', 900000 + Math.round(rand() * 400000) * 1)
    if (day.getDay() === 4) addExp(day, 'Belanja bahan makanan', 'Pembelian bahan baku', 450000 + Math.round(rand() * 250000))
    if (d % 10 === 3) addExp(day, 'Bensin & ongkir', 'Transportasi', 80000 + Math.round(rand() * 60000))
    if (d % 14 === 6) addExp(day, 'Gelas, sedotan, tisu', 'Operasional', 250000 + Math.round(rand() * 100000))
  }

  return {
    version: 1,
    users,
    businesses: [{ id: businessId, business_name: 'Kedai Kopi Senja', business_type: 'Kafe & Minuman', description: 'Kedai kopi kekinian dengan suasana hangat.', phone: '0812-0000-1234', address: 'Jl. Melati No. 12, Bandung', logo_url: null, created_at: start.toISOString() }],
    members: [
      { id: uid(), business_id: businessId, user_id: admin.id, role: 'admin', status: 'active', joined_at: start.toISOString() },
      { id: uid(), business_id: businessId, user_id: sari.id, role: 'staff', status: 'active', joined_at: start.toISOString() },
      { id: uid(), business_id: businessId, user_id: dimas.id, role: 'staff', status: 'active', joined_at: addMinutes(start, 1440 * 10).toISOString() },
    ],
    settings: [{ business_id: businessId, currency: 'IDR', timezone: 'Asia/Jakarta', receipt_footer: 'Terima kasih sudah mampir! Sampai jumpa lagi ☕', low_stock_notification: true }],
    categories,
    products,
    transactions,
    movements,
    expenses,
    conversations: [],
    messages: [],
    resetTokens: [],
  }
}
