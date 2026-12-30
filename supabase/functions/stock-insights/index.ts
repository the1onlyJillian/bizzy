import { toolFunction } from '../_shared/core.ts'

// Stock Buddy
toolFunction(() => ({
  title: 'Stock Buddy',
  prompt: `Bertindaklah sebagai "Stock Buddy". Identifikasi stok menipis atau habis, beri rekomendasi jumlah restock beserta prioritasnya
(tinggi/sedang/rendah) berdasarkan kecepatan penjualan, dan sebutkan produk dengan pergerakan stok tinggi maupun yang lambat.`,
}))
