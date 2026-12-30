# MASTER PROMPT VIBE CODING — BIZZY
**Tagline:** *Your Business Bestie*

Bertindaklah sebagai **Senior Full-Stack Developer, UI/UX Designer, Software Architect, Database Engineer, dan AI Integration Engineer** yang berpengalaman dalam membangun aplikasi SaaS berbasis web.

Saya ingin membangun sebuah aplikasi web bernama **BIZZY (Your Business Bestie)**, yaitu aplikasi manajemen bisnis UMKM yang membantu pemilik usaha mengelola transaksi, produk, stok, karyawan, pendapatan, pengeluaran, serta memperoleh rekomendasi bisnis melalui integrasi Artificial Intelligence (AI).

Bangun aplikasi ini dengan pendekatan modern, responsif, aman, mudah dikembangkan, dan memiliki pengalaman pengguna yang menyenangkan.

> **Penting:** Jangan hanya membuat prototype atau tampilan statis. Buat aplikasi yang benar-benar berfungsi dengan database, autentikasi, validasi, role-based access control, dan integrasi backend.

---

## 1. IDENTITAS DAN KONSEP APLIKASI

* **Nama aplikasi:** BIZZY
* **Tagline:** Your Business Bestie
* **Jenis aplikasi:** Web-based UMKM Business Management System
* **Target pengguna:**
  * Pemilik usaha mikro, kecil, dan menengah.
  * Pelaku bisnis yang membutuhkan pencatatan transaksi dan pengelolaan stok.
  * UMKM yang ingin memantau perkembangan bisnis tanpa harus menggunakan sistem akuntansi yang rumit.
* **Tujuan utama:** Membantu pelaku UMKM mengelola kegiatan operasional dan memahami kondisi bisnis melalui satu platform yang sederhana, terintegrasi, dan mudah digunakan.
* **Konsep utama:** BIZZY bukan hanya aplikasi kasir, tetapi juga menjadi asisten bisnis digital yang membantu pemilik usaha mengambil keputusan berdasarkan data bisnis yang tercatat.

### Prinsip Pengembangan
1. Mudah digunakan oleh pengguna yang tidak memiliki latar belakang teknologi.
2. Memiliki antarmuka yang sederhana dan tidak membingungkan.
3. Setiap fitur memiliki fungsi yang jelas.
4. Data transaksi dan stok harus saling terintegrasi.
5. Informasi bisnis disajikan melalui visualisasi yang mudah dipahami.
6. AI memberikan rekomendasi berdasarkan data aktual, bukan angka yang dibuat-buat.
7. Sistem memiliki keamanan data dan pembatasan akses berdasarkan role.

---

## 2. TEKNOLOGI YANG DIGUNAKAN

### Frontend
* React.js dengan Vite
* TypeScript (diutamakan)
* Tailwind CSS
* React Router untuk navigasi
* Lucide React untuk ikon
* Recharts untuk grafik dan visualisasi data
* React Hook Form untuk pengelolaan formulir
* Zod untuk validasi data
* date-fns untuk pengelolaan tanggal

### Backend dan Database (Supabase)
* Supabase Authentication untuk autentikasi pengguna
* Supabase PostgreSQL untuk database
* Supabase Row Level Security (RLS) untuk keamanan data
* Supabase Storage untuk penyimpanan gambar produk jika diperlukan
* Supabase Edge Functions untuk proses backend khusus dan integrasi AI

### AI Integration
Gunakan API AI melalui Supabase Edge Functions dengan ketentuan:
* API key tidak boleh disimpan di frontend.
* Jangan mengekspos Supabase service role key.
* AI hanya dapat diakses oleh Admin.
* AI harus menggunakan data bisnis yang sudah dihitung dan divalidasi oleh backend.
* Jangan memberikan akses langsung tanpa batas kepada AI untuk membaca atau mengubah database.
* Gunakan environment variables untuk konfigurasi yang bersifat rahasia.

---

## 3. SISTEM PENGGUNA DAN HAK AKSES

BIZZY merupakan aplikasi multi-user dengan dua role utama: **Admin** dan **Staff**. Setiap bisnis memiliki ruang data sendiri. Pengguna hanya dapat mengakses data bisnis tempat mereka terdaftar.

### A. ADMIN
Admin adalah pemilik usaha atau pengguna yang memiliki kewenangan mengelola keseluruhan operasional bisnis.

**Hak akses Admin:**
1. Dashboard bisnis.
2. Manajemen produk.
3. Manajemen kategori produk.
4. Manajemen stok.
5. Manajemen transaksi.
6. Manajemen pengeluaran.
7. Manajemen karyawan atau Staff.
8. Laporan penjualan.
9. Laporan pendapatan dan pengeluaran.
10. Analisis perkembangan bisnis.
11. Integrasi AI BIZZY.
12. Pengaturan profil dan informasi bisnis.

*Admin dapat melihat seluruh transaksi yang terjadi di bisnisnya, termasuk transaksi yang dibuat oleh Staff.*

### B. STAFF
Staff adalah karyawan yang bertugas menjalankan kegiatan operasional, terutama melayani transaksi pelanggan.

**Hak akses Staff:**
1. Dashboard Staff.
2. Halaman kasir atau POS.
3. Melihat daftar produk.
4. Melihat informasi stok produk.
5. Membuat transaksi penjualan.
6. Melihat riwayat transaksi yang dibuatnya sendiri.
7. Mengakses profil pribadi.

**Staff tidak diperbolehkan:**
* Melihat laporan keuangan keseluruhan.
* Melihat laporan pendapatan dan pengeluaran.
* Mengelola akun Staff lain.
* Mengelola pengaturan bisnis.
* Menghapus data produk.
* Mengakses fitur AI BIZZY.
* Mengakses fitur khusus Admin.

> Pastikan pembatasan akses diterapkan melalui **Supabase RLS** dan validasi backend, bukan hanya menyembunyikan tombol atau menu pada frontend.

### C. SISTEM REGISTRASI DAN LOGIN
1. Pengguna dapat membuat akun.
2. Registrasi pertama membuat profil bisnis dan menjadikan pengguna sebagai Admin bisnis tersebut.
3. Admin dapat menambahkan atau mengundang Staff.
4. Staff mendapatkan akun untuk login.
5. Role pengguna ditentukan berdasarkan data keanggotaan bisnis.
6. Setelah login, sistem mengarahkan pengguna ke dashboard sesuai role.
7. Pengguna dapat logout.
8. Sediakan fitur lupa password dan reset password.
9. Sediakan validasi email dan password.
10. Tampilkan pesan kesalahan yang mudah dipahami.

*Jangan menyediakan pilihan role bebas pada halaman registrasi publik yang memungkinkan seseorang mendaftarkan dirinya sebagai Staff tanpa undangan atau otorisasi Admin.*

---

## 4. STRUKTUR HALAMAN APLIKASI

Buat dua layout utama: **Admin Layout** dan **Staff Layout**.

### A. Halaman Umum (Sebelum Login)
* Landing Page
* Login
* Register
* Forgot Password
* Reset Password

**Konten Landing Page:**
* Hero section dengan tagline *"Your Business Bestie"*.
* Penjelasan singkat mengenai BIZZY.
* Fitur unggulan & keunggulan penggunaan BIZZY.
* Preview dashboard.
* Call to Action untuk mulai menggunakan aplikasi.
* Footer.

### B. Admin Dashboard
* **Statistik utama:** Total penjualan hari ini, total transaksi hari ini, total produk, jumlah produk dengan stok menipis, total pengeluaran, estimasi laba kotor.
* **Visualisasi data:** Grafik penjualan harian/mingguan/bulanan, grafik pendapatan & pengeluaran, produk paling laris, distribusi penjualan berdasarkan kategori.
* **Informasi tambahan:** Transaksi terbaru, peringatan stok menipis, ringkasan aktivitas bisnis, rekomendasi singkat dari BIZZY.
* **Filter periode:** Hari ini, 7 hari terakhir, bulan ini, bulan sebelumnya, rentang tanggal khusus.
* *Semua statistik harus diambil dari database berdasarkan bisnis yang sedang aktif.*

### C. Staff Dashboard
Dibuat lebih sederhana dan berorientasi pada aktivitas kasir:
* Sapaan kepada Staff.
* Tombol menuju halaman kasir.
* Jumlah transaksi yang dibuat hari ini.
* Total penjualan yang ditangani hari ini.
* Riwayat transaksi terbaru milik Staff tersebut.
* Informasi singkat mengenai produk atau stok.
* *Jangan menampilkan informasi keuangan keseluruhan bisnis.*

---

## 5. MODUL DAN FITUR UTAMA

### A. Point of Sale (POS) / Sistem Kasir
* **Fitur:** Daftar produk, pencarian, filter kategori, tampilkan gambar/nama/harga/stok, tambah ke keranjang, ubah jumlah, hapus dari keranjang, hitung subtotal & total, pilih metode pembayaran, input nominal bayar, hitung kembalian, simpan transaksi, tampilkan & cetak struk.
* **Metode pembayaran awal:** Tunai, Transfer bank, QRIS, E-wallet, Lainnya.
* **Ketentuan transaksi:**
  * Tidak boleh disimpan jika keranjang kosong.
  * Jumlah pembelian tidak boleh melebihi stok tersedia.
  * Validasi nominal pembayaran (tunai wajib mencukupi total).
  * Stok otomatis berkurang setelah transaksi berhasil.
  * Nomor transaksi unik, simpan identitas Staff, waktu transaksi, serta snapshot detail & harga produk saat transaksi.
  * Cegah transaksi ganda (double click).
  * Gunakan **database transaction / PostgreSQL RPC** agar transaksi dan pengurangan stok berlangsung secara atomik.
* **Isi struk:** Nama bisnis, nomor transaksi, tanggal & waktu, nama Staff, daftar produk, jumlah, harga satuan, total, metode pembayaran, nominal bayar, kembalian.

### B. Manajemen Produk (Admin)
* Tambah, edit, nonaktifkan/arsipkan, lihat detail, cari, filter kategori, atur harga jual, atur harga modal/HPP, atur stok, unggah gambar produk.
* **Data produk:** Nama, SKU/kode (unik per bisnis), kategori, deskripsi, harga modal, harga jual, stok, stok minimum, satuan, gambar, status, tanggal dibuat.
* **Validasi:** Harga & stok tidak boleh negatif. Produk yang pernah digunakan dalam transaksi sebaiknya dinonaktifkan/diarsipkan daripada dihapus permanen.

### C. Manajemen Kategori (Admin)
* Tambah, edit, hapus kategori yang tidak digunakan, lihat daftar produk per kategori.
* **Data kategori:** Nama kategori, deskripsi, tanggal dibuat.

### D. Manajemen Stok (Admin)
* Lihat stok seluruh produk, tambah stok, kurangi stok (penyesuaian), lihat riwayat perubahan stok, peringatan stok menipis, tampilkan stok habis.
* **Catatan setiap perubahan:** Produk, jenis perubahan, jumlah, stok sebelum & sesudah, alasan, pengguna, waktu perubahan.

### E. Manajemen Pengeluaran (Admin)
* **Contoh kategori:** Pembelian bahan baku, Operasional, Transportasi, Listrik dan air, Gaji, Sewa tempat, Lainnya.
* **Data:** Nama pengeluaran, kategori, nominal, tanggal, deskripsi, bukti pembayaran (opsional), pengguna yang mencatat.
* Tambah, edit, hapus sesuai kewenangan, lihat riwayat, filter berdasarkan tanggal & kategori.

### F. Manajemen Staff (Admin)
* Tambah/undang Staff melalui email, lihat daftar, ubah status/nonaktifkan, lihat info & riwayat transaksi berdasarkan Staff.
* **Data:** Nama, email, role, status akun, tanggal bergabung.
* *Staff tidak boleh mengubah role atau memberikan akses kepada dirinya sendiri.*

### G. Laporan Bisnis (Admin)
1. **Laporan Penjualan:** Total penjualan, jumlah transaksi, rata-rata nilai transaksi, daftar transaksi, produk terjual, penjualan per periode.
2. **Laporan Pendapatan & Pengeluaran:**
   * Pendapatan penjualan = total penjualan yang valid.
   * HPP = jumlah biaya modal produk terjual berdasarkan snapshot HPP transaksi.
   * Laba kotor = pendapatan penjualan − HPP.
   * Hasil operasional sederhana = laba kotor − pengeluaran tercatat.
   * *Jangan menyebut hasil tersebut sebagai laba bersih akuntansi.*
3. **Laporan Produk:** Produk terlaris, kurang diminati, stok menipis, stok habis.
4. **Laporan Staff:** Jumlah transaksi, total penjualan, dan riwayat transaksi per Staff.
* Sediakan filter periode, pencarian, pengurutan, tabel, grafik, dan ekspor CSV jika memungkinkan.

---

## 6. FITUR AI — BIZZY AI ASSISTANT (Admin Only)

Buat halaman khusus **Bizzy AI** yang berisi fitur berikut:

* **A. Bizzy Chat:** Asisten percakapan berbasis data aktual (tidak terlalu teknis, saran aplikatif). Simpan riwayat percakapan berdasarkan akun dan bisnis.
* **B. Sales Detective:** Analisis produk terlaris, perbandingan antarperiode, pola penjualan, kategori terbaik, dan kemungkinan penyebab perubahan (jangan menyimpulkan pasti jika data tidak mendukung).
* **C. Content Lab:** Generator konten promosi (caption Instagram/TikTok, ide konten, slogan, campaign, hashtag) berdasarkan input produk, target pelanggan, platform, jenis konten, dan gaya bahasa (*Friendly, Profesional, Cute & playful, Persuasif, Minimalis*).
* **D. Stock Buddy:** Identifikasi stok menipis, rekomendasi & prioritas restock, serta produk dengan pergerakan stok tinggi.
* **E. Growth Insights:** Wawasan perkembangan bisnis dengan format:
  1. Ringkasan kondisi
  2. Temuan penting
  3. Hal yang perlu diperhatikan
  4. Rekomendasi
  5. Prioritas tindakan

### Alur Integrasi AI
1. Admin mengajukan pertanyaan.
2. Frontend mengirim permintaan ke Supabase Edge Function.
3. Backend memverifikasi autentikasi & role Admin.
4. Backend memeriksa `business_id` pengguna.
5. Backend mengambil/menghitung data valid dari database.
6. Data terkirim ke AI API.
7. AI memproses informasi dan menghasilkan jawaban.
8. Hasil dikirim kembali ke frontend.
9. Percakapan disimpan ke database.

*Tambahkan: loading state, error handling, riwayat percakapan, tombol percakapan baru, tampilan jawaban rapi, dan batas penggunaan jika diperlukan.*

---

## 7. DATABASE DAN STRUKTUR DATA SUPABASE

Gunakan PostgreSQL pada Supabase dengan UUID Primary Key, Foreign Key (`ON DELETE`/`ON UPDATE`), `created_at`/`updated_at` + trigger, index untuk pencarian/filter, constraint validasi, dan `business_id` di setiap data bisnis.

1. `businesses` (`id`, `business_name`, `business_type`, `description`, `phone`, `address`, `logo_url`, `created_at`, `updated_at`)
2. `profiles` (`id` -> `auth.users`, `full_name`, `email`, `avatar_url`, `created_at`, `updated_at`)
3. `business_members` (`id`, `business_id`, `user_id`, `role` [`admin`/`staff`], `status`, `joined_at`)
4. `categories` (`id`, `business_id`, `category_name`, `description`, `created_at`, `updated_at`)
5. `products` (`id`, `business_id`, `category_id`, `product_name`, `sku`, `description`, `cost_price`, `selling_price`, `stock`, `minimum_stock`, `unit`, `image_url`, `is_active`, `created_at`, `updated_at`)
6. `transactions` (`id`, `business_id`, `transaction_number`, `staff_id`, `subtotal`, `discount`, `total_amount`, `payment_method`, `paid_amount`, `change_amount`, `status`, `created_at`)
7. `transaction_items` (`id`, `transaction_id`, `product_id`, `product_name_snapshot`, `quantity`, `cost_price_snapshot`, `selling_price_snapshot`, `subtotal`)
8. `stock_movements` (`id`, `business_id`, `product_id`, `user_id`, `movement_type`, `quantity`, `stock_before`, `stock_after`, `notes`, `created_at`)
9. `expenses` (`id`, `business_id`, `user_id`, `expense_name`, `category`, `amount`, `description`, `expense_date`, `receipt_url`, `created_at`, `updated_at`)
10. `ai_conversations` (`id`, `business_id`, `user_id`, `title`, `created_at`, `updated_at`)
11. `ai_messages` (`id`, `conversation_id`, `role`, `content`, `created_at`)
12. `business_settings` (`id`, `business_id`, `currency`, `timezone`, `receipt_footer`, `low_stock_notification`, `created_at`, `updated_at`)

---

## 8. KEAMANAN DAN ROLE-BASED ACCESS CONTROL

* Terapkan **Supabase RLS** pada semua tabel data bisnis.
* **Admin:** Akses penuh pada data bisnisnya sendiri termasuk fitur AI.
* **Staff:** Hanya melihat data bisnisnya, melihat produk & stok, membuat transaksi, dan melihat riwayat transaksi miliknya sendiri. Dilarang mengakses pengeluaran, laporan, manajemen Staff, dan AI.
* Pastikan pengguna tidak bisa memanipulasi `business_id`, menaikkan role sendiri, atau membaca data bisnis lain.
* Jangan menyimpan API key atau service role key di frontend.
* Validasi semua input dan tangani error tanpa membocorkan informasi sensitif.

---

## 9. DESAIN UI/UX DAN IDENTITAS VISUAL

Konsep: **Cute Modern Business Dashboard** (modern, cute, playful, tetapi tetap profesional).

* **Palet Warna:**
  * Soft lavender: `#B9A7E8`
  * Deep purple: `#7964B5`
  * Soft pink: `#F4C9D8`
  * Butter yellow: `#F6E7A8`
  * Off-white: `#FAF9F6`
  * Dark text: `#35313D`
  * Soft gray: `#EAE8EF`
* **Tipografi:** Plus Jakarta Sans & Poppins.
* **Elemen:** Rounded corners, soft shadows, card-based layout, sidebar navigation, minimalist icons, micro-interactions, empty states, loading skeleton, toast notifications.
* **Layout Admin Sidebar:** Overview, Products, Categories, Inventory, Transactions, Expenses, Staff, Reports, Bizzy AI, Settings.
* **Layout Staff Sidebar:** Dashboard, Cashier, Products, My Transactions, My Profile.
* **Responsiveness:** Nyaman di desktop, laptop, tablet, dan smartphone (drawer pada layar kecil; POS diutamakan nyaman di desktop & tablet).

---

## 10. PENGALAMAN PENGGUNA DAN INTERAKSI

* Wajib ada: Loading state, empty state, error state, success notification, form validation, confirmation dialog, feedback simpan, dan pagination.
* Bahasa utama antarmuka: **Bahasa Indonesia**.
* Format mata uang: **Rupiah (IDR)**, contoh: `Rp150.000`.
* Zona waktu default: `Asia/Jakarta` (dapat disesuaikan).
* Tidak boleh ada tombol dekoratif — semua tombol, filter, dan formulir harus berfungsi.

---

## 11. STRUKTUR FOLDER PROJECT

```text
src/
├── assets/
├── components/
│   ├── common/
│   ├── layout/
│   ├── dashboard/
│   ├── forms/
│   ├── charts/
│   ├── pos/
│   └── ai/
├── pages/
│   ├── auth/
│   ├── admin/
│   ├── staff/
│   └── shared/
├── layouts/
├── hooks/
├── contexts/
├── services/
├── lib/
├── utils/
├── types/
├── routes/
├── App.tsx
└── main.tsx

supabase/
├── migrations/
└── functions/
    ├── bizzy-chat/
    ├── sales-analysis/
    ├── content-generation/
    ├── stock-insights/
    └── growth-insights/