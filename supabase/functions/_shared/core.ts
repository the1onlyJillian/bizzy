// Shared helpers untuk Edge Functions BIZZY (Deno).
// - Verifikasi JWT pengguna & role Admin
// - Bangun snapshot data bisnis yang sudah dihitung backend (dengan RLS pengguna)
// - Panggil Claude API (API key hanya ada di environment Edge Function)
import { createClient, type SupabaseClient } from 'npm:@supabase/supabase-js@2'
import Anthropic from 'npm:@anthropic-ai/sdk'

export const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

export function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } })
}

export class HttpError extends Error {
  constructor(public status: number, message: string) { super(message) }
}

export interface AdminContext {
  supabase: SupabaseClient
  userId: string
  businessId: string
  businessName: string
}

/** Langkah 3–4 alur AI: verifikasi autentikasi, role admin, dan business_id milik pengguna. */
export async function requireAdmin(req: Request): Promise<AdminContext> {
  const auth = req.headers.get('Authorization')
  if (!auth) throw new HttpError(401, 'Silakan login terlebih dahulu.')
  // Client memakai anon key + JWT pengguna, sehingga seluruh query tunduk pada RLS.
  const supabase = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_ANON_KEY')!, {
    global: { headers: { Authorization: auth } },
  })
  const { data: { user }, error } = await supabase.auth.getUser()
  if (error || !user) throw new HttpError(401, 'Sesi tidak valid. Silakan login ulang.')
  const { data: member } = await supabase
    .from('business_members')
    .select('business_id, role, status, businesses(business_name)')
    .eq('user_id', user.id).eq('status', 'active').maybeSingle()
  if (!member || member.role !== 'admin') throw new HttpError(403, 'Fitur Bizzy AI hanya untuk Admin.')
  // deno-lint-ignore no-explicit-any
  const businessName = (member as any).businesses?.business_name ?? 'Bisnis'
  return { supabase, userId: user.id, businessId: member.business_id, businessName }
}

/** Batas penggunaan sederhana: maksimal N pesan AI per admin per hari. */
export async function enforceDailyLimit(ctx: AdminContext, limit = Number(Deno.env.get('BIZZY_AI_DAILY_LIMIT') ?? 60)) {
  const since = new Date(Date.now() - 24 * 3600 * 1000).toISOString()
  const { data: convs } = await ctx.supabase.from('ai_conversations').select('id').eq('user_id', ctx.userId)
  const ids = (convs ?? []).map((c: { id: string }) => c.id)
  if (!ids.length) return
  const { count } = await ctx.supabase.from('ai_messages').select('id', { count: 'exact', head: true })
    .in('conversation_id', ids).eq('role', 'user').gte('created_at', since)
  if ((count ?? 0) >= limit) throw new HttpError(429, `Batas ${limit} pertanyaan AI per 24 jam sudah tercapai. Coba lagi nanti ya.`)
}

const rp = (n: number) => 'Rp' + Math.round(n).toLocaleString('id-ID')

/** Langkah 5: ambil & hitung data valid dari database (hanya agregat, bukan akses DB bebas untuk AI). */
export async function buildSnapshot(ctx: AdminContext, days = 30) {
  const now = new Date()
  const from = new Date(now.getTime() - days * 86400000)
  const prevFrom = new Date(from.getTime() - days * 86400000)
  const [{ data: products }, { data: categories }, { data: txs }, { data: expenses }] = await Promise.all([
    ctx.supabase.from('products').select('id, product_name, category_id, cost_price, selling_price, stock, minimum_stock, unit, is_active').eq('business_id', ctx.businessId),
    ctx.supabase.from('categories').select('id, category_name').eq('business_id', ctx.businessId),
    ctx.supabase.from('transactions').select('id, total_amount, created_at, status, transaction_items(product_id, product_name_snapshot, quantity, cost_price_snapshot, subtotal)')
      .eq('business_id', ctx.businessId).eq('status', 'completed').gte('created_at', prevFrom.toISOString()),
    ctx.supabase.from('expenses').select('category, amount, expense_date').eq('business_id', ctx.businessId).gte('expense_date', from.toISOString().slice(0, 10)),
  ])
  const catName = new Map((categories ?? []).map((c: { id: string; category_name: string }) => [c.id, c.category_name]))
  const prodCat = new Map((products ?? []).map((p: { id: string; category_id: string | null }) => [p.id, catName.get(p.category_id ?? '') ?? 'Tanpa kategori']))

  type Agg = { revenue: number; cogs: number; count: number; byProduct: Map<string, { name: string; qty: number; revenue: number }>; byCategory: Map<string, number>; byWeekday: number[] }
  const mk = (): Agg => ({ revenue: 0, cogs: 0, count: 0, byProduct: new Map(), byCategory: new Map(), byWeekday: [0, 0, 0, 0, 0, 0, 0] })
  const cur = mk(), prev = mk()
  // Dua minggu terakhir vs dua minggu sebelumnya, untuk pertanyaan jangka pendek
  const w2 = { revenue: 0, count: 0 }, w4 = { revenue: 0, count: 0 }
  // deno-lint-ignore no-explicit-any
  for (const t of (txs ?? []) as any[]) {
    const d = new Date(t.created_at)
    const a = d >= from ? cur : prev
    a.revenue += Number(t.total_amount); a.count++
    const ageDays = (now.getTime() - d.getTime()) / 86400000
    const w = ageDays <= 14 ? w2 : ageDays <= 28 ? w4 : null
    if (w) { w.revenue += Number(t.total_amount); w.count++ }
    a.byWeekday[new Date(d.getTime() + 7 * 3600000).getUTCDay()] += Number(t.total_amount) // hari menurut WIB
    for (const it of t.transaction_items ?? []) {
      a.cogs += Number(it.cost_price_snapshot) * it.quantity
      const key = it.product_id ?? it.product_name_snapshot
      const p = a.byProduct.get(key) ?? { name: it.product_name_snapshot, qty: 0, revenue: 0 }
      p.qty += it.quantity; p.revenue += Number(it.subtotal); a.byProduct.set(key, p)
      const c = prodCat.get(it.product_id) ?? 'Lainnya'
      a.byCategory.set(c, (a.byCategory.get(c) ?? 0) + Number(it.subtotal))
    }
  }
  const expenseTotal = (expenses ?? []).reduce((s: number, e: { amount: number }) => s + Number(e.amount), 0)
  const expenseByCat = new Map<string, number>()
  for (const e of expenses ?? []) expenseByCat.set(e.category, (expenseByCat.get(e.category) ?? 0) + Number(e.amount))
  const top = [...cur.byProduct.entries()].sort((a, b) => b[1].qty - a[1].qty)
  const days7 = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu']
  // deno-lint-ignore no-explicit-any
  const active = ((products ?? []) as any[]).filter((p) => p.is_active)
  const lowStock = active.filter((p) => p.stock <= p.minimum_stock)
  const velocity = active.map((p) => {
    const sold = cur.byProduct.get(p.id)?.qty ?? 0
    const perDay = sold / days
    return { name: p.product_name, stock: p.stock, min: p.minimum_stock, unit: p.unit, sold30: sold, daysLeft: perDay > 0 ? Math.floor(p.stock / perDay) : null }
  }).sort((a, b) => b.sold30 - a.sold30)

  const lines = [
    `Bisnis: ${ctx.businessName}`,
    `Periode analisis: ${days} hari terakhir (dibandingkan ${days} hari sebelumnya).`,
    `Pendapatan penjualan: ${rp(cur.revenue)} dari ${cur.count} transaksi (periode sebelumnya: ${rp(prev.revenue)} dari ${prev.count} transaksi).`,
    `Pendapatan 14 hari terakhir: ${rp(w2.revenue)} dari ${w2.count} transaksi (14 hari sebelumnya: ${rp(w4.revenue)} dari ${w4.count} transaksi).`,
    `Tren unit terjual per produk (${days} hari sebelumnya → ${days} hari terakhir): ${active.map((p) => `${p.product_name} ${prev.byProduct.get(p.id)?.qty ?? 0} → ${cur.byProduct.get(p.id)?.qty ?? 0}`).join('; ') || '-'}.`,
    `Rata-rata nilai transaksi: ${rp(cur.count ? cur.revenue / cur.count : 0)}.`,
    `HPP: ${rp(cur.cogs)}. Laba kotor: ${rp(cur.revenue - cur.cogs)}.`,
    `Pengeluaran tercatat: ${rp(expenseTotal)} (${[...expenseByCat].map(([k, v]) => `${k} ${rp(v)}`).join(', ') || 'belum ada'}).`,
    `Hasil operasional sederhana (bukan laba bersih akuntansi): ${rp(cur.revenue - cur.cogs - expenseTotal)}.`,
    `Produk terlaris: ${top.slice(0, 5).map(([, p]) => `${p.name} (${p.qty} terjual, ${rp(p.revenue)})`).join('; ') || 'belum ada penjualan'}.`,
    `Produk kurang diminati: ${velocity.filter((v) => v.sold30 <= 1).map((v) => v.name).slice(0, 5).join(', ') || 'tidak ada'}.`,
    `Penjualan per kategori: ${[...cur.byCategory].sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${rp(v)}`).join(', ') || '-'}.`,
    `Penjualan per hari dalam minggu: ${cur.byWeekday.map((v, i) => `${days7[i]} ${rp(v)}`).join(', ')}.`,
    `Stok menipis/habis: ${lowStock.map((p) => `${p.product_name} (stok ${p.stock}, minimum ${p.minimum_stock})`).join('; ') || 'tidak ada'}.`,
    `Pergerakan stok: ${velocity.slice(0, 8).map((v) => `${v.name}: stok ${v.stock} ${v.unit}, terjual ${v.sold30}/${days} hari, perkiraan habis ${v.daysLeft ?? '-'} hari`).join('; ')}.`,
    `Jumlah produk aktif: ${active.length}.`,
  ]
  return lines.join('\n')
}

const SYSTEM = `Kamu adalah Bizzy, "Your Business Bestie" — asisten bisnis untuk pemilik UMKM di Indonesia.
Gaya bicara: hangat, ramah, tidak terlalu teknis, Bahasa Indonesia sehari-hari yang sopan. Berikan saran yang aplikatif.
Aturan penting:
- Gunakan HANYA angka dari blok DATA BISNIS. Jangan mengarang angka. Jika data tidak cukup, katakan terus terang.
- Jangan menyimpulkan penyebab secara pasti jika data tidak mendukung; gunakan kata "kemungkinan".
- Hasil operasional sederhana bukan laba bersih akuntansi; jangan menyebutnya laba bersih.
- Format mata uang Rupiah, contoh Rp150.000.
- Tulis dalam Markdown sederhana: judul pakai "###", poin pakai "-", tebal pakai **.`

type ChatMessage = { role: 'user' | 'assistant'; content: string }

/** Langkah 6–7: kirim data ke penyedia AI. Gemini dipakai jika GEMINI_API_KEY terpasang, selain itu Claude. */
export async function askAI(snapshot: string, history: ChatMessage[]) {
  const system = `${SYSTEM}\n\n=== DATA BISNIS (dihitung oleh sistem BIZZY) ===\n${snapshot}`
  const geminiKey = Deno.env.get('GEMINI_API_KEY')?.trim()
  const claudeKey = Deno.env.get('ANTHROPIC_API_KEY')?.trim()
  if (geminiKey) return await askGemini(geminiKey, system, history)
  if (claudeKey) return await askClaude(claudeKey, system, history)
  throw new HttpError(503, 'Key AI belum terpasang di server. Tambahkan GEMINI_API_KEY di Supabase → Edge Functions → Secrets.')
}

async function askGemini(apiKey: string, system: string, history: ChatMessage[]) {
  // Jika satu model penuh atau kuotanya habis, coba model berikutnya
  const models = [...new Set([Deno.env.get('BIZZY_GEMINI_MODEL') ?? 'gemini-3.5-flash-lite', 'gemini-3-flash-preview', 'gemini-3.1-flash-lite', 'gemini-flash-lite-latest'])]
  const body = JSON.stringify({
    systemInstruction: { parts: [{ text: system }] },
    contents: history.map((m) => ({ role: m.role === 'assistant' ? 'model' : 'user', parts: [{ text: m.content }] })),
    generationConfig: { maxOutputTokens: 16000 },
  })
  let res: Response | null = null
  let lastStatus = 0
  for (const model of models) {
    try {
      const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
        body,
        signal: AbortSignal.timeout(25000),
      })
      if (r.ok) { res = r; break }
      lastStatus = r.status
      console.error('Gemini', model, r.status, (await r.text()).slice(0, 300))
      if (r.status === 401 || r.status === 403) throw new HttpError(503, 'Key AI ditolak oleh Google. Periksa GEMINI_API_KEY di Secrets.')
    } catch (e) {
      if (e instanceof HttpError) throw e
      console.error('Gemini', model, (e as Error).name)
    }
  }
  if (!res) {
    if (lastStatus === 429) throw new HttpError(429, 'Kuota AI sedang habis. Coba lagi beberapa saat lagi ya.')
    throw new HttpError(502, 'Layanan AI sedang sibuk. Coba lagi sebentar lagi.')
  }
  const data = await res.json()
  if (data.promptFeedback?.blockReason) throw new HttpError(422, 'Bizzy tidak dapat menjawab permintaan ini. Coba ubah pertanyaannya ya.')
  const text = (data.candidates?.[0]?.content?.parts ?? [])
    .filter((p: { text?: string; thought?: boolean }) => p.text && !p.thought).map((p: { text: string }) => p.text).join('').trim()
  if (!text) throw new HttpError(502, 'Bizzy belum bisa memberikan jawaban. Coba lagi sebentar lagi.')
  return text as string
}

async function askClaude(apiKey: string, system: string, history: ChatMessage[]) {
  const client = new Anthropic({ apiKey })
  const response = await client.beta.messages.create({
    model: Deno.env.get('BIZZY_AI_MODEL') ?? 'claude-opus-5-5',
    max_tokens: 16000,
    betas: ['server-side-fallback-2026-07-01'],
    fallbacks: 'default',
    output_config: { effort: 'low' },
    system,
    messages: history,
  // deno-lint-ignore no-explicit-any
  } as any)
  if (response.stop_reason === 'refusal') throw new HttpError(422, 'Bizzy tidak dapat menjawab permintaan ini. Coba ubah pertanyaannya ya.')
  // deno-lint-ignore no-explicit-any
  const text = (response.content as any[]).filter((b) => b.type === 'text').map((b) => b.text).join('\n').trim()
  if (!text) throw new HttpError(502, 'Bizzy belum bisa memberikan jawaban. Coba lagi sebentar lagi.')
  return text
}

/** Langkah 9: simpan percakapan. */
export async function saveExchange(ctx: AdminContext, conversationId: string | null, title: string, userText: string, reply: string) {
  let id = conversationId
  if (!id) {
    const { data, error } = await ctx.supabase.from('ai_conversations')
      .insert({ business_id: ctx.businessId, user_id: ctx.userId, title: title.slice(0, 80) }).select('id').single()
    if (error) throw new HttpError(500, 'Gagal menyimpan percakapan.')
    id = data.id
  } else {
    const { error } = await ctx.supabase.from('ai_conversations').update({ updated_at: new Date().toISOString() }).eq('id', id)
    if (error) throw new HttpError(404, 'Percakapan tidak ditemukan.')
  }
  const { error } = await ctx.supabase.from('ai_messages').insert([
    { conversation_id: id, role: 'user', content: userText },
    { conversation_id: id, role: 'assistant', content: reply },
  ])
  if (error) throw new HttpError(500, 'Gagal menyimpan pesan.')
  return id!
}

export function serve(handler: (req: Request) => Promise<Response>) {
  Deno.serve(async (req) => {
    if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })
    try {
      return await handler(req)
    } catch (e) {
      if (e instanceof HttpError) return json({ error: e.message }, e.status)
      console.error(e)
      return json({ error: 'Terjadi kesalahan pada server. Coba lagi nanti.' }, 500)
    }
  })
}

/** Handler generik untuk tool AI satu kali (sales-analysis, content-generation, dll). */
export function toolFunction(buildPrompt: (input: Record<string, string>) => { title: string; prompt: string }) {
  serve(async (req) => {
    const ctx = await requireAdmin(req)
    await enforceDailyLimit(ctx)
    const input = (await req.json().catch(() => ({}))) as Record<string, string>
    for (const [k, v] of Object.entries(input)) if (typeof v === 'string' && v.length > 2000) throw new HttpError(400, `Input ${k} terlalu panjang.`)
    const { title, prompt } = buildPrompt(input)
    const snapshot = await buildSnapshot(ctx, Number(input.days) || 30)
    const reply = await askAI(snapshot, [{ role: 'user', content: prompt }])
    const conversationId = await saveExchange(ctx, null, title, prompt, reply)
    return json({ reply, conversationId })
  })
}
