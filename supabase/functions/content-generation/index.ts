import { HttpError, toolFunction } from '../_shared/core.ts'

const STYLES = ['Friendly', 'Profesional', 'Cute & playful', 'Persuasif', 'Minimalis']

// Content Lab
toolFunction((input) => {
  if (!input.product?.trim()) throw new HttpError(400, 'Nama produk wajib diisi.')
  if (input.style && !STYLES.includes(input.style)) throw new HttpError(400, 'Gaya bahasa tidak valid.')
  return {
    title: `Content Lab: ${input.product}`,
    prompt: `Bertindaklah sebagai "Content Lab". Buat konten promosi untuk:
- Produk: ${input.product}
- Target pelanggan: ${input.audience || 'umum'}
- Platform: ${input.platform || 'Instagram'}
- Jenis konten: ${input.contentType || 'Caption'}
- Gaya bahasa: ${input.style || 'Friendly'}
Sertakan: 2 variasi caption, 3 ide konten, 1 slogan, 1 ide campaign singkat, dan 8 hashtag relevan.
Boleh gunakan data penjualan produk ini (jika ada) sebagai bahan cerita, tanpa mengarang angka.`,
  }
})
