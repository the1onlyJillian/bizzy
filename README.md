# BIZZY — Your Business Bestie

Aplikasi manajemen bisnis UMKM: kasir (POS), produk & kategori, inventaris, transaksi, pengeluaran, staff, laporan, dan **Bizzy AI**.
Dibangun sesuai `prompt.md`, dengan palet warna dari `color_pallete.md` (satu rona periwinkle + netral kebiruan + 4 warna status, token di `src/index.css`).

**Stack:** React + Vite + TypeScript, Tailwind CSS v4, React Router, Lucide, Recharts, React Hook Form + Zod, date-fns, Supabase (Auth, PostgreSQL + RLS, Storage, Edge Functions), Gemini API (atau Claude API).

## Menjalankan

```bash
npm install
npm run dev
```

### Dua mode data

| Mode | Kapan aktif | Keterangan |
|---|---|---|
| **Demo** | `.env` tidak berisi `VITE_SUPABASE_URL` | Data contoh disimpan di `localStorage` browser. Aturan akses (Admin/Staff) ditiru di `src/services/demo/localApi.ts`. Bizzy AI memakai analisis lokal berbasis data (tanpa LLM). Akun demo ada di `src/services/demo/seed.ts` dan tombol "Coba akun demo" di halaman login. |
| **Supabase** | `.env` berisi URL & anon key | Database, autentikasi, RLS, RPC atomik, dan AI lewat Edge Functions. |

## Setup Supabase

1. Buat project Supabase, salin `.env.example` ke `.env`, isi `VITE_SUPABASE_URL` dan `VITE_SUPABASE_ANON_KEY`.
2. Jalankan migrasi: `supabase db push` (file: `supabase/migrations/20261220144433_init.sql`).
3. Set secret Edge Functions dan deploy:
   ```bash
   supabase secrets set GEMINI_API_KEY=...           # atau ANTHROPIC_API_KEY; opsional: BIZZY_GEMINI_MODEL, BIZZY_AI_MODEL, BIZZY_AI_DAILY_LIMIT
   supabase functions deploy bizzy-chat sales-analysis content-generation stock-insights growth-insights invite-staff
   ```
4. Di Auth settings, tambahkan `http://localhost:5173/reset-password` dan `/login` ke Redirect URLs.

## Keamanan

- **RLS** di semua tabel bisnis (`is_member()` / `is_admin()`); staff hanya membaca transaksi miliknya, tidak bisa membaca pengeluaran, pergerakan stok, AI, atau anggota lain.
- Penjualan lewat RPC `create_sale` (atomik, kunci baris produk, cek stok, idempotency key untuk mencegah transaksi ganda).
- Stok hanya bisa diubah lewat RPC `adjust_stock` / penjualan (trigger menolak UPDATE stok langsung), setiap perubahan tercatat di `stock_movements`.
- Registrasi publik selalu membuat bisnis baru dengan pendaftar sebagai Admin (`register_business`). Staff hanya dibuat Admin melalui Edge Function `invite-staff`. Admin tidak bisa menaikkan role anggota (`with check role = 'staff'`).
- API key AI dan service role key hanya ada di environment Edge Functions. AI hanya menerima ringkasan data yang dihitung backend (dengan JWT & RLS pengguna), bukan akses database bebas; ada batas harian per admin.

## Struktur

```
src/
  components/{common,layout,dashboard,forms,charts,pos,ai}
  pages/{auth,admin,staff,shared}
  layouts/  contexts/  hooks/  services/(api, supabaseApi, demo/)  lib/  utils/  types/  routes/
supabase/
  migrations/
  functions/{_shared,bizzy-chat,sales-analysis,content-generation,stock-insights,growth-insights,invite-staff}
```
