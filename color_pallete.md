## Proposal palet warna: Agentic Sales and Inventory Assistant

Dec 20, 2026 · Bluw

## Latar belakang dan tujuan

Aplikasi memakai satu warna identitas, periwinkle, dengan netral kebiruan dan empat warna status, supaya halaman admin tetap tenang walau padat informasi.

Agentic Sales and Inventory Assistant menambahkan modul agen AI di atas sistem penjualan Kharisma. Halaman Asisten Agen menampilkan tujuan pengguna, langkah agen, hasil tool, rekomendasi, alasan, dan kontrol persetujuan sekaligus. Warna harus membantu admin membedakan prioritas tanpa membuat layar ramai.

## Tujuan palet:

- Memberi identitas visual yang konsisten dengan satu warna utama.

- Membuat tombol persetujuan menjadi aksi utama yang paling menonjol.

- Membedakan delapan status draft restok dalam sekali lihat.

- Menjaga semua teks pada rasio kontras minimal 4,5:1 (WCAG 2.1 AA).

- Membuat kasir dan admin memakai bahasa visual yang sama, dengan menu Asisten Agen khusus admin.

## Konsep dan prinsip desain

Periwinkle, biru keunguan yang lembut, dipilih karena terasa teknologis namun tenang, dan cocok dengan gaya minimal berbasis satu rona dengan banyak tingkat terang.

- 1. Satu rona identitas: semua aksen memakai skala periwinkle yang sama.

- 2. Netral kebiruan: abu-abu diberi nuansa periwinkle, bukan abu murni, agar serasi dengan aksen.

- 3. Warna berarti sesuatu: hijau, kuning, merah, dan biru hanya dipakai untuk status.

- 4. Satu aksi utama per kartu: hanya tombol Setujui yang berisi periwinkle solid.

- 5. Kontras lebih dulu: teks kecil hanya memakai kombinasi yang lolos WCAG AA.


## Palet utama periwinkle

Skala 11 tingkat dari periwinkle 50 sampai 950, dengan periwinkle 700 (#5A61C4) sebagai warna utama aplikasi.

| Token periwinkle-50 | Kode #F7F8FF periwinkle-100 #EEF0FF Hover baris, area tipis | Peran Latar halaman periwinkle-200 #E4E6FF Sorotan: kolom tujuan agen, chip aktif |
| --- | --- | --- |
|   |   | periwinkle-300 #CBCEFF Periwinkle klasik: ilustrasi, ring fokus |
| periwinkle-500 #8A90E8 | periwinkle-400 #A9AEF5 Border tombol outline, ikon pasif | Ikon aktif, elemen grafik pendukung |
| periwinkle-600 #6B72D1 |   | Ikon, border, teks besar saja (kontras dengan putih 4,24:1) periwinkle-700 #5A61C4 Warna utama: tombol Setujui, link (kontras dengan |
|   |   | putih 5,33:1) periwinkle-800 #4B52B0 Hover tombol utama, teks aksen (kontras dengan putih 6,7:1) |
| periwinkle-900 #2E3380 |   | Teks di atas latar periwinkle terang, judul |
|   | periwinkle-950 #171A3A Ink: teks utama dan latar gelap |   |

## Warna netral dan status semantik

Netral memakai abu-abu kebiruan, dan status memakai pasangan teks gelap di atas latar pucat dari rona yang sama.

| Token Kode | Peran |   |
| --- | --- | --- |
| ink | #171A3A Teks utama |   |
| slate #5B6082 mist |   | Teks sekunder, label, metadata #ECEDF6 Panel, divider, latar status netral |


| Token Kode | Peran |   |
| --- | --- | --- |
| white #FFFFFF Kartu dan field | border #DCDEF0 Garis tipis kartu dan tabel |   |

| Status Teks Sukses | Latar | Dipakai untuk #1F7A4D #E3F4EA Disetujui, stok bertambah, berhasil |   |
| --- | --- | --- | --- |
| Bahaya | Peringatan #8A5A00 #FFF1D6 Menunggu persetujuan, stok menipis | #B3322F #FDE7E6 Ditolak, gagal, hutang jatuh tempo |   |
| Info |   | #2F5FA8 #E3EEFB Dikoreksi, catatan dan asumsi agen |   |

## Pemetaan status draft restok

Kedelapan status draft mendapat warna sendiri, dan status yang menunggu keputusan admin memakai kuning agar paling cepat terlihat.

| Status Dibuat Sedang dianalisis Menunggu |   | Teks Latar | Catatan #5B6082 #ECEDF6 Netral, belum diproses #4B52B0 #E4E6FF Periwinkle, agen sedang bekerja #8A5A00 #FFF1D6 Butuh keputusan admin |
| --- | --- | --- | --- |
| persetujuan Dikoreksi |   |   | #2F5FA8 #E3EEFB Jumlah diubah admin |
| Disetujui |   |   | #1F7A4D #E3F4EA Siap dieksekusi |
| Ditolak Dieksekusi |   |   | #B3322F #FDE7E6 Stok tidak berubah #FFFFFF #4B52B0 Solid periwinkle gelap, stok sudah |
|   |   |   | bertambah |
| Gagal dieksekusi |   |   | #FFFFFF #B3322F Solid merah, perlu tindak lanjut |


## Aksesibilitas dan rasio kontras

Semua pasangan teks kecil pada palet ini mencapai minimal 4,5:1, kecuali periwinkle-600 dengan teks putih (4,24:1) yang hanya dipakai untuk ikon, border, dan teks besar.

| Pasangan Rasio kontras | Hasil |   |
| --- | --- | --- |
| ink #171A3A di atas putih 16,86:1 ink di atas periwinkle-50 15,92:1 | Lolos Lolos |   |
| ink di atas periwinkle-300 11,09:1 | Lolos |   |
| slate #5B6082 di atas periwinkle-50 5,76:1 slate di atas mist #ECEDF6 5,24:1 putih di atas periwinkle-700 5,33:1 | Lolos Lolos Lolos |   |
| putih di atas periwinkle-800 6,70:1 periwinkle-800 di atas periwinkle- 5,92:1 | Lolos Lolos |   |
| 100 |   |   |
| periwinkle-800 di atas periwinkle- 5,45:1 200 | Lolos |   |
| teks sukses di atas latar sukses 4,66:1 | Lolos |   |
| teks peringatan di atas latar 5,31:1 peringatan | Lolos |   |
| teks bahaya di atas latar bahaya 5,20:1 | Lolos |   |
| teks info di atas latar info 5,38:1 putih di atas merah #B3322F 6,15:1 | Lolos Lolos |   |
| putih di atas periwinkle-600 4,24:1 | teks | Hanya teks besar dan elemen non- |

Status tidak boleh dibedakan oleh warna saja: setiap lencana selalu memuat nama status dalam teks.


## Penerapan pada antarmuka

Halaman Asisten Agen memakai periwinkle hanya pada aksi utama dan sorotan, sedangkan sisanya netral.

| Elemen Latar halaman Kartu Pesan tujuan dari pengguna | Warna periwinkle-50 Putih dengan border #DCDEF0 Menu aktif di navigasi admin Latar periwinkle-100, teks periwinkle-800 Latar periwinkle-200, teks periwinkle-900 |
| --- | --- |
| Pesan agen Langkah agen yang berjalan Lencana Sedang dianalisis | Putih dengan border, teks ink |
| Hasil pemanggilan tool | Latar mist, font monospace, teks ink |
| Tombol Setujui Tombol Ubah jumlah | Latar periwinkle-700, teks putih, hover periwinkle- 800 Putih, border periwinkle-400, teks periwinkle-800 |
| Tombol Tolak | Putih, border merah muda, teks #B3322F |
| Ring fokus keyboard | Periwinkle-600, tebal 2 px, jarak 2 px |

Hanya satu tombol periwinkle solid yang boleh muncul pada setiap kartu rekomendasi.

## Token CSS dan aturan pemakaian

Seluruh warna didefinisikan sekali sebagai variabel CSS di layout Blade, lalu dipakai lewat nama token, bukan kode heksadesimal langsung.

```
:root {
--pw-50: #F7F8FF;
--pw-100: #EEF0FF;
--pw-200: #E4E6FF;
--pw-300: #CBCEFF;
--pw-400: #A9AEF5;
--pw-500: #8A90E8;
--pw-600: #6B72D1;
```


```
--pw-700: #5A61C4;
--pw-800: #4B52B0;
--pw-900: #2E3380;
--pw-950: #171A3A;
--ink: #171A3A;
--slate: #5B6082;
--mist: #ECEDF6;
--border: #DCDEF0;
--success-fg: #1F7A4D; --success-bg: #E3F4EA;
--warning-fg: #8A5A00; --warning-bg: #FFF1D6;
--danger-fg: #B3322F; --danger-bg: #FDE7E6;
--info-fg: #2F5FA8; --info-bg: #E3EEFB;
}
```

## Aturan pemakaian:

- Pakai periwinkle-700 untuk satu aksi utama per kartu; aksi lain memakai tombol outline.

- Pakai warna status hanya untuk status, bukan dekorasi.

- Jangan memakai periwinkle-600 atau lebih terang sebagai warna teks kecil.

- Jangan menaruh teks abu-abu murni di atas latar periwinkle; pakai slate atau ink.

- Pakai merah hanya untuk penolakan, kegagalan, dan aksi yang tidak bisa dibatalkan.

- Uji setiap halaman baru terhadap tabel kontras sebelum dirilis.
