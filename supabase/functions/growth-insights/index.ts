import { toolFunction } from '../_shared/core.ts'

// Growth Insights
toolFunction((input) => ({
  title: 'Growth Insights',
  prompt: `Bertindaklah sebagai "Growth Insights". Berikan wawasan perkembangan bisnis ${input.days || 30} hari terakhir dengan format tepat berikut:
### 1. Ringkasan kondisi
### 2. Temuan penting
### 3. Hal yang perlu diperhatikan
### 4. Rekomendasi
### 5. Prioritas tindakan`,
}))
