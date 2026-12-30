// Mesin analisis lokal untuk mode demo. Semua angka diambil dari data yang tercatat
// (tidak ada angka karangan). Di mode Supabase, analisis dilakukan oleh Gemini/Claude melalui Edge Functions.
import { subDays } from 'date-fns'
import type { Category, Expense, Product, Transaction } from '../../types'
import { categorySales, productSales, sumSales } from '../../utils/analytics'
import { formatRupiah as rp } from '../../utils/format'

export interface AiData { businessName: string; products: Product[]; categories: Category[]; transactions: Transaction[]; expenses: Expense[] }

const DAYS = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu']
const DEMO_NOTE = '\n\n_Mode demo: jawaban disusun oleh analisis lokal BIZZY dari data Anda. Hubungkan Supabase + key AI untuk jawaban AI penuh._'

function snapshot(d: AiData, days = 30) {
  const now = new Date()
  const from = subDays(now, days)
  const prevFrom = subDays(from, days)
  const cur = d.transactions.filter((t) => new Date(t.created_at) >= from)
  const prev = d.transactions.filter((t) => { const x = new Date(t.created_at); return x >= prevFrom && x < from })
  const s = sumSales(cur), p = sumSales(prev)
  const exp = d.expenses.filter((e) => new Date(e.expense_date) >= from).reduce((a, e) => a + e.amount, 0)
  const top = productSales(cur)
  const prevTop = new Map(productSales(prev).map((x) => [x.key, x]))
  const cats = categorySales(cur, d.products, d.categories)
  const byDow = new Array(7).fill(0)
  for (const t of cur) byDow[new Date(t.created_at).getDay()] += t.total_amount
  const active = d.products.filter((x) => x.is_active)
  const velocity = active.map((x) => {
    const sold = top.find((t) => t.key === x.id)?.qty ?? 0
    const perDay = sold / days
    return { p: x, sold, perDay, daysLeft: perDay > 0 ? Math.floor(x.stock / perDay) : Infinity }
  })
  return { days, s, p, exp, top, prevTop, cats, byDow, active, velocity }
}

const pct = (a: number, b: number) => (b === 0 ? null : ((a - b) / b) * 100)
const pctText = (v: number | null) => (v === null ? 'belum bisa dibandingkan' : `${v >= 0 ? 'naik' : 'turun'} ${Math.abs(v).toFixed(1).replace('.', ',')}%`)

export function salesDetective(d: AiData, days = 30, focus = '') {
  const x = snapshot(d, days)
  if (!x.s.count) return `### Sales Detective\nBelum ada transaksi dalam ${days} hari terakhir, jadi belum ada pola yang bisa dianalisis.` + DEMO_NOTE
  const change = pct(x.s.revenue, x.p.revenue)
  const bestDow = x.byDow.indexOf(Math.max(...x.byDow))
  const worstDow = x.byDow.indexOf(Math.min(...x.byDow))
  const movers = x.top.map((t) => ({ ...t, prev: x.prevTop.get(t.key)?.qty ?? 0 })).map((t) => ({ ...t, diff: t.qty - t.prev }))
  const up = [...movers].sort((a, b) => b.diff - a.diff).filter((m) => m.diff > 0).slice(0, 3)
  const down = [...movers].sort((a, b) => a.diff - b.diff).filter((m) => m.diff < 0).slice(0, 3)
  return [
    `### Sales Detective — ${days} hari terakhir`,
    `Total penjualan **${rp(x.s.revenue)}** dari **${x.s.count} transaksi**, ${pctText(change)} dibanding ${days} hari sebelumnya (${rp(x.p.revenue)}).`,
    focus ? `\nCatatan fokus Anda: _${focus}_ — berikut temuan yang relevan dari data.` : '',
    `### Produk terlaris`,
    ...x.top.slice(0, 5).map((t, i) => `${i + 1}. **${t.name}** — ${t.qty} terjual (${rp(t.revenue)})`),
    `### Perbandingan antarperiode`,
    up.length ? `- Naik: ${up.map((m) => `${m.name} (+${m.diff})`).join(', ')}` : '- Tidak ada produk yang penjualannya naik signifikan.',
    down.length ? `- Turun: ${down.map((m) => `${m.name} (${m.diff})`).join(', ')}` : '- Tidak ada produk yang penjualannya turun.',
    `### Pola penjualan`,
    `- Hari paling ramai: **${DAYS[bestDow]}** (${rp(x.byDow[bestDow])}); paling sepi: **${DAYS[worstDow]}** (${rp(x.byDow[worstDow])}).`,
    `- Rata-rata nilai transaksi: ${rp(x.s.avg)}.`,
    x.cats[0] ? `- Kategori terbaik: **${x.cats[0].name}** (${rp(x.cats[0].value)}, ${((x.cats[0].value / x.s.revenue) * 100).toFixed(0)}% dari penjualan).` : '',
    `### Kemungkinan penyebab`,
    change !== null && change > 5 ? '- Kenaikan kemungkinan didorong oleh produk-produk yang naik di atas; data belum cukup untuk memastikan faktor eksternal (cuaca, promo, musim).'
      : change !== null && change < -5 ? '- Penurunan kemungkinan terkait produk yang turun di atas atau stok yang sempat habis; perlu dicek dengan catatan operasional Anda.'
        : '- Penjualan relatif stabil; belum terlihat perubahan besar yang perlu dijelaskan.',
    x.velocity.some((v) => v.p.stock === 0) ? `- Ada produk yang stoknya habis (${x.velocity.filter((v) => v.p.stock === 0).map((v) => v.p.product_name).join(', ')}) — kemungkinan ikut menahan penjualan.` : '',
  ].filter(Boolean).join('\n') + DEMO_NOTE
}

export function stockBuddy(d: AiData) {
  const x = snapshot(d, 30)
  const low = x.velocity.filter((v) => v.p.stock <= v.p.minimum_stock).sort((a, b) => a.daysLeft - b.daysLeft)
  const fast = [...x.velocity].sort((a, b) => b.perDay - a.perDay).slice(0, 4)
  const slow = x.velocity.filter((v) => v.sold <= 2 && v.p.stock > 0)
  const priority = (v: (typeof x.velocity)[number]) => (v.p.stock === 0 || v.daysLeft <= 3 ? 'Tinggi' : v.daysLeft <= 7 ? 'Sedang' : 'Rendah')
  const suggest = (v: (typeof x.velocity)[number]) => Math.max(v.p.minimum_stock * 2 - v.p.stock, Math.ceil(v.perDay * 14) - v.p.stock, 0)
  return [
    '### Stock Buddy',
    low.length ? `Ada **${low.length} produk** yang stoknya menipis atau habis.` : 'Semua stok masih di atas batas minimum. 🎉',
    low.length ? '### Rekomendasi restock' : '',
    ...low.map((v) => `- **${v.p.product_name}** — stok ${v.p.stock} ${v.p.unit} (min. ${v.p.minimum_stock}), terjual ±${v.perDay.toFixed(1).replace('.', ',')}/hari. Saran restock **${suggest(v)} ${v.p.unit}**, prioritas **${priority(v)}**.`),
    '### Pergerakan stok tinggi',
    ...fast.map((v) => `- ${v.p.product_name}: ${v.sold} terjual dalam 30 hari${Number.isFinite(v.daysLeft) ? `, perkiraan habis dalam ${v.daysLeft} hari` : ''}.`),
    slow.length ? '### Pergerakan lambat' : '',
    slow.length ? `- ${slow.map((v) => v.p.product_name).join(', ')} — pertimbangkan promo bundling atau kurangi pembelian.` : '',
  ].filter(Boolean).join('\n') + DEMO_NOTE
}

export function growthInsights(d: AiData, days = 30) {
  const x = snapshot(d, days)
  const change = pct(x.s.revenue, x.p.revenue)
  const op = x.s.grossProfit - x.exp
  const margin = x.s.revenue ? (x.s.grossProfit / x.s.revenue) * 100 : 0
  const low = x.velocity.filter((v) => v.p.stock <= v.p.minimum_stock)
  const bestDow = x.byDow.indexOf(Math.max(...x.byDow))
  const worstDow = x.byDow.indexOf(Math.min(...x.byDow))
  return [
    `### 1. Ringkasan kondisi`,
    `Dalam ${days} hari terakhir ${d.businessName} mencatat penjualan **${rp(x.s.revenue)}** (${pctText(change)}), laba kotor **${rp(x.s.grossProfit)}** (margin ${margin.toFixed(0)}%), dan pengeluaran tercatat ${rp(x.exp)}. Hasil operasional sederhana: **${rp(op)}** (bukan laba bersih akuntansi).`,
    `### 2. Temuan penting`,
    x.top[0] ? `- **${x.top[0].name}** menjadi penggerak utama dengan ${x.top[0].qty} penjualan.` : '- Belum ada produk dengan penjualan menonjol.',
    x.cats[0] ? `- Kategori ${x.cats[0].name} menyumbang porsi terbesar penjualan.` : '',
    `- ${DAYS[bestDow]} adalah hari terkuat, ${DAYS[worstDow]} paling lemah.`,
    `### 3. Hal yang perlu diperhatikan`,
    low.length ? `- ${low.length} produk di bawah stok minimum: ${low.map((v) => v.p.product_name).join(', ')}.` : '- Stok aman.',
    op < 0 ? '- Pengeluaran melebihi laba kotor pada periode ini — tinjau pos pengeluaran terbesar.' : '- Pengeluaran masih tertutup oleh laba kotor.',
    margin < 50 ? '- Margin kotor di bawah 50%; cek kembali harga modal atau harga jual.' : '',
    `### 4. Rekomendasi`,
    `- Buat promo khusus hari ${DAYS[worstDow]} untuk meratakan penjualan.`,
    x.top[0] && x.top[1] ? `- Coba paket bundling ${x.top[0].name} + ${x.top[x.top.length - 1].name} untuk mengangkat produk yang kurang laku.` : '',
    '- Jaga ketersediaan produk terlaris agar tidak kehilangan penjualan.',
    `### 5. Prioritas tindakan`,
    low.length ? `1. Restock ${low.slice(0, 3).map((v) => v.p.product_name).join(', ')} minggu ini.` : '1. Pertahankan level stok saat ini.',
    `2. Jalankan promo hari ${DAYS[worstDow]} selama 2 minggu dan pantau hasilnya di menu Laporan.`,
    '3. Catat semua pengeluaran agar analisis berikutnya makin akurat.',
  ].filter(Boolean).join('\n') + DEMO_NOTE
}

export function contentLab(d: AiData, input: Record<string, string>) {
  const product = input.product || 'produk andalan kami'
  const style = input.style || 'Friendly'
  const platform = input.platform || 'Instagram'
  const audience = input.audience || 'pelanggan setia'
  const sales = productSales(d.transactions.filter((t) => new Date(t.created_at) >= subDays(new Date(), 30)))
  const hit = sales.find((s) => s.name.toLowerCase() === product.toLowerCase())
  const tone: Record<string, [string, string, string]> = {
    'Friendly': ['Hai, kamu! 👋', 'Yuk mampir dan rasakan sendiri!', 'Teman ngobrol terbaikmu hari ini'],
    'Profesional': ['Menghadirkan kualitas terbaik.', 'Kunjungi kami dan nikmati pelayanan terbaik.', 'Kualitas yang konsisten, setiap hari'],
    'Cute & playful': ['Halo bestie~ 🫶✨', 'Cuss gas sebelum kehabisan yaa! 🏃‍♀️💨', 'Kecil-kecil bikin hepi!'],
    'Persuasif': ['Jangan lewatkan yang satu ini!', 'Pesan sekarang — stok terbatas!', 'Sekali coba, pasti balik lagi'],
    'Minimalis': ['Sederhana. Nikmat.', 'Datang. Coba. Ulangi.', 'Less is more'],
  }
  const [open, cta, slogan] = tone[style] ?? tone.Friendly
  const tag = product.replace(/[^a-zA-Z0-9]/g, '')
  const biz = d.businessName.replace(/[^a-zA-Z0-9]/g, '')
  return [
    `### Content Lab — ${product} (${platform}, gaya ${style})`,
    '### Caption 1',
    `${open} ${product} favorit ${audience} sudah siap menemani harimu di ${d.businessName}. ${hit ? `Sudah ${hit.qty} kali dipesan bulan ini lho!` : ''} ${cta}`,
    '### Caption 2',
    `Butuh mood booster? ${product} jawabannya. Dibuat dengan bahan pilihan, pas buat ${audience}. ${cta}`,
    '### Ide konten',
    `1. Video behind-the-scene proses pembuatan ${product} (15 detik, cocok untuk ${platform}).`,
    `2. Testimoni singkat pelanggan sambil menikmati ${product}.`,
    `3. Polling "Tim ${product} atau tim menu lain?" untuk menaikkan interaksi.`,
    '### Slogan',
    `"${product}: ${slogan}."`,
    '### Ide campaign',
    `"Seminggu Bareng ${product}" — beli 5 kali dalam seminggu, gratis 1. Promosikan setiap hari dengan konten berbeda.`,
    '### Hashtag',
    `#${tag} #${biz} #UMKMIndonesia #KulinerLokal #JajanLokal #${platform.replace(/\s/g, '')}Kuliner #RekomendasiKuliner #SupportLocal`,
  ].join('\n') + DEMO_NOTE
}

export function chatReply(d: AiData, message: string) {
  const m = message.toLowerCase()
  const x = snapshot(d, 30)
  if (/stok|restock|restok|habis|persediaan/.test(m)) return stockBuddy(d)
  if (/konten|caption|promo|hashtag|slogan|iklan|marketing/.test(m)) {
    return contentLab(d, { product: x.top[0]?.name ?? 'produk andalan', style: 'Friendly', platform: 'Instagram' })
  }
  if (/laris|terlaris|produk|kategori|penjualan|omzet|omset|turun|naik/.test(m)) return salesDetective(d, 30)
  if (/untung|laba|rugi|pengeluaran|biaya|keuangan|margin/.test(m)) {
    return [
      '### Kondisi keuangan 30 hari terakhir',
      `- Pendapatan penjualan: **${rp(x.s.revenue)}**`,
      `- HPP (modal produk terjual): ${rp(x.s.cogs)}`,
      `- Laba kotor: **${rp(x.s.grossProfit)}**`,
      `- Pengeluaran tercatat: ${rp(x.exp)}`,
      `- Hasil operasional sederhana: **${rp(x.s.grossProfit - x.exp)}** _(bukan laba bersih akuntansi)_`,
      '',
      x.s.grossProfit - x.exp >= 0 ? 'Bisnis Anda masih menutup pengeluaran dari laba kotor. Pertahankan! 💪' : 'Pengeluaran melebihi laba kotor. Coba tinjau pos pengeluaran terbesar di menu Pengeluaran.',
    ].join('\n') + DEMO_NOTE
  }
  return growthInsights(d, 30)
}
