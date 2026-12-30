import { toolFunction } from '../_shared/core.ts'

// Sales Detective
toolFunction((input) => ({
  title: 'Sales Detective',
  prompt: `Bertindaklah sebagai "Sales Detective". Analisis penjualan ${input.days || 30} hari terakhir dibanding periode sebelumnya:
produk terlaris, perbandingan antarperiode, pola penjualan per hari, kategori terbaik, dan kemungkinan penyebab perubahan.
Jangan menyimpulkan secara pasti jika data tidak mendukung.${input.focus ? `\nFokus tambahan dari pemilik: ${input.focus}` : ''}`,
}))
