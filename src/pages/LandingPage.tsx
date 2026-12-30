import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, BarChart3, Boxes, Check, Heart, ShieldCheck, ShoppingCart, Sparkles, Users, Wallet, Zap } from 'lucide-react'
import { Logo } from '../components/common/ui'
import { useAuth } from '../contexts/AuthContext'
import { homeFor } from '../routes/guards'

const FEATURES = [
  { icon: ShoppingCart, title: 'Kasir (POS) cepat', desc: 'Cari produk, masukkan ke keranjang, hitung kembalian, dan cetak struk dalam hitungan detik.' },
  { icon: Boxes, title: 'Stok otomatis', desc: 'Stok berkurang setiap ada penjualan, lengkap dengan riwayat dan peringatan stok menipis.' },
  { icon: Wallet, title: 'Catat pengeluaran', desc: 'Pantau biaya bahan baku, sewa, gaji, dan operasional dalam satu tempat.' },
  { icon: BarChart3, title: 'Laporan yang mudah dipahami', desc: 'Grafik penjualan, laba kotor, produk terlaris, dan performa staff — bisa diekspor CSV.' },
  { icon: Users, title: 'Admin & Staff', desc: 'Atur hak akses: staff fokus melayani, laporan keuangan tetap aman untuk pemilik.' },
  { icon: Sparkles, title: 'Bizzy AI', desc: 'Tanya soal bisnismu, analisis penjualan, ide konten promosi, dan saran restock berbasis data nyata.' },
]

const BENEFITS = [
  'Tanpa istilah akuntansi yang rumit',
  'Data transaksi & stok selalu sinkron',
  'Aman: setiap bisnis punya ruang data sendiri',
  'Nyaman di laptop, tablet, maupun HP',
]

export default function LandingPage() {
  const { session } = useAuth()
  const cta = session ? homeFor(session.role) : '/register'

  return (
    <div className="min-h-screen bg-pw-50">
      <header className="sticky top-0 z-30 border-b border-line bg-white/85 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
          <Logo />
          <nav className="flex items-center gap-2">
            <a href="#fitur" className="hidden rounded-xl px-3 py-2 text-sm font-semibold text-slate hover:text-ink sm:block">Fitur</a>
            <a href="#keunggulan" className="hidden rounded-xl px-3 py-2 text-sm font-semibold text-slate hover:text-ink sm:block">Keunggulan</a>
            {session ? (
              <Link to={cta} className="rounded-xl bg-pw-700 px-4 py-2 text-sm font-semibold text-white hover:bg-pw-800">Buka Dashboard</Link>
            ) : (
              <>
                <Link to="/login" className="rounded-xl border border-pw-400 bg-white px-4 py-2 text-sm font-semibold text-pw-800 hover:bg-pw-100">Masuk</Link>
                <Link to="/register" className="hidden rounded-xl bg-pw-700 px-4 py-2 text-sm font-semibold text-white hover:bg-pw-800 sm:block">Daftar gratis</Link>
              </>
            )}
          </nav>
        </div>
      </header>

      {/* Hero */}
      <section className="mx-auto grid max-w-6xl items-center gap-12 px-4 py-16 lg:grid-cols-2 lg:py-24">
        <div>
          <span className="inline-flex items-center gap-2 rounded-full bg-pw-200 px-3 py-1 text-xs font-semibold text-pw-900">
            <Heart className="size-3.5" /> Your Business Bestie
          </span>
          <h1 className="mt-5 font-display text-4xl font-bold leading-tight text-pw-950 sm:text-5xl">
            Urus bisnis UMKM jadi <span className="text-pw-700">lebih ringan</span> & menyenangkan.
          </h1>
          <p className="mt-5 max-w-lg text-lg text-slate">
            BIZZY membantu kamu mencatat transaksi, mengelola stok, memantau pendapatan & pengeluaran, sampai mendapat saran bisnis dari AI — tanpa ribet.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link to={cta} className="inline-flex items-center gap-2 rounded-xl bg-pw-700 px-6 py-3 font-semibold text-white shadow-soft hover:bg-pw-800">
              Mulai sekarang <ArrowRight className="size-4" />
            </Link>
            <Link to="/login" className="inline-flex items-center gap-2 rounded-xl border border-pw-400 bg-white px-6 py-3 font-semibold text-pw-800 hover:bg-pw-100">
              Saya sudah punya akun
            </Link>
          </div>
        </div>
        <DashboardPreview />
      </section>

      {/* Tentang */}
      <section className="mx-auto max-w-4xl px-4 pb-8 text-center">
        <h2 className="font-display text-2xl font-semibold text-ink sm:text-3xl">Bukan sekadar aplikasi kasir</h2>
        <p className="mt-3 text-slate">
          BIZZY adalah asisten bisnis digital. Setiap penjualan, perubahan stok, dan pengeluaran tercatat rapi, lalu diolah menjadi informasi yang membantu kamu mengambil keputusan.
        </p>
      </section>

      {/* Fitur */}
      <section id="fitur" className="mx-auto max-w-6xl scroll-mt-20 px-4 py-16">
        <h2 className="text-center font-display text-3xl font-semibold">Fitur unggulan</h2>
        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map(({ icon: Icon, title, desc }) => (
            <div key={title} className="rounded-2xl border border-line bg-white p-6 shadow-soft transition hover:-translate-y-1">
              <span className="flex size-11 items-center justify-center rounded-xl bg-pw-100 text-pw-700"><Icon className="size-5" /></span>
              <h3 className="mt-4 font-display font-semibold">{title}</h3>
              <p className="mt-1.5 text-sm text-slate">{desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Keunggulan */}
      <section id="keunggulan" className="mx-auto max-w-6xl scroll-mt-20 px-4 py-12">
        <div className="grid items-center gap-10 rounded-3xl border border-line bg-white p-8 shadow-soft lg:grid-cols-2 lg:p-12">
          <div>
            <h2 className="font-display text-3xl font-semibold">Kenapa pakai BIZZY?</h2>
            <ul className="mt-6 space-y-3">
              {BENEFITS.map((b) => (
                <li key={b} className="flex items-start gap-3">
                  <span className="mt-0.5 flex size-6 items-center justify-center rounded-full bg-pw-200 text-pw-800"><Check className="size-4" /></span>
                  <span className="text-ink">{b}</span>
                </li>
              ))}
            </ul>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Mini icon={<Zap className="size-5" />} title="Cepat dipakai" desc="Daftar, tambah produk, langsung jualan." />
            <Mini icon={<ShieldCheck className="size-5" />} title="Data aman" desc="Hak akses berbasis role di level database." />
            <Mini icon={<Sparkles className="size-5" />} title="Saran cerdas" desc="AI membaca data aktual bisnismu." />
            <Mini icon={<BarChart3 className="size-5" />} title="Paham kondisi" desc="Laba kotor & tren dalam satu layar." />
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="mx-auto max-w-6xl px-4 py-16">
        <div className="rounded-3xl bg-pw-900 px-8 py-12 text-center text-white">
          <h2 className="font-display text-3xl font-semibold">Siap punya bestie untuk bisnismu?</h2>
          <p className="mx-auto mt-3 max-w-xl text-pw-200">Daftarkan bisnismu dalam satu menit dan mulai catat penjualan pertamamu hari ini.</p>
          <Link to={cta} className="mt-8 inline-flex items-center gap-2 rounded-xl bg-white px-6 py-3 font-semibold text-pw-900 hover:bg-pw-100">
            Mulai gratis <ArrowRight className="size-4" />
          </Link>
        </div>
      </section>

      <footer className="border-t border-line bg-white">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 py-8 sm:flex-row">
          <Logo size="sm" />
          <p className="text-sm text-slate">© {new Date().getFullYear()} BIZZY — Your Business Bestie. Dibuat untuk UMKM Indonesia.</p>
        </div>
      </footer>
    </div>
  )
}

function Mini({ icon, title, desc }: { icon: ReactNode; title: string; desc: string }) {
  return (
    <div className="rounded-2xl bg-pw-50 p-5">
      <span className="text-pw-700">{icon}</span>
      <p className="mt-2 font-semibold">{title}</p>
      <p className="text-sm text-slate">{desc}</p>
    </div>
  )
}

/** Preview dashboard (ilustrasi tampilan, bukan data). */
function DashboardPreview() {
  const bars = [40, 55, 48, 70, 62, 85, 78]
  return (
    <div className="relative" aria-label="Pratinjau tampilan dashboard BIZZY">
      <div className="absolute -inset-4 -z-10 rounded-[2rem] bg-pw-200/60 blur-2xl" aria-hidden />
      <div className="rounded-3xl border border-line bg-white p-5 shadow-soft">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <p className="text-xs text-slate">Overview</p>
            <p className="font-display font-semibold">Dashboard Bisnis</p>
          </div>
          <span className="rounded-full bg-pw-100 px-3 py-1 text-xs font-semibold text-pw-800">7 hari terakhir</span>
        </div>
        <div className="grid grid-cols-3 gap-3">
          {[['Penjualan', 'Rp4,8jt'], ['Transaksi', '312'], ['Laba kotor', 'Rp2,9jt']].map(([l, v]) => (
            <div key={l} className="rounded-2xl bg-pw-50 p-3">
              <p className="text-[11px] text-slate">{l}</p>
              <p className="font-display text-sm font-semibold sm:text-base">{v}</p>
            </div>
          ))}
        </div>
        <div className="mt-4 flex h-36 items-end gap-2 rounded-2xl bg-pw-50 p-4">
          {bars.map((h, i) => <div key={i} className="flex-1 rounded-t-lg bg-pw-500" style={{ height: `${h}%` }} />)}
        </div>
        <div className="mt-4 flex items-start gap-3 rounded-2xl bg-pw-100 p-3">
          <Sparkles className="mt-0.5 size-4 shrink-0 text-pw-700" />
          <p className="text-xs text-pw-900">“Penjualan Sabtu paling tinggi. Coba siapkan stok ekstra untuk produk terlaris di akhir pekan!”</p>
        </div>
      </div>
    </div>
  )
}
