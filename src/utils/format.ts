import { format } from 'date-fns'
import { id as localeId } from 'date-fns/locale'
import type { PaymentMethod } from '../types'

export const formatRupiah = (n: number) => 'Rp' + Math.round(n || 0).toLocaleString('id-ID')

export const formatNumber = (n: number) => (n || 0).toLocaleString('id-ID')

export const formatDate = (d: string | Date, pattern = 'd MMM yyyy') => format(new Date(d), pattern, { locale: localeId })

export const formatDateTime = (d: string | Date) => format(new Date(d), 'd MMM yyyy, HH:mm', { locale: localeId })

export const PAYMENT_LABEL: Record<PaymentMethod, string> = {
  cash: 'Tunai',
  transfer: 'Transfer bank',
  qris: 'QRIS',
  ewallet: 'E-wallet',
  other: 'Lainnya',
}

export const EXPENSE_CATEGORIES = [
  'Pembelian bahan baku',
  'Operasional',
  'Transportasi',
  'Listrik dan air',
  'Gaji',
  'Sewa tempat',
  'Lainnya',
]

export function compactRupiah(n: number) {
  if (Math.abs(n) >= 1_000_000_000) return 'Rp' + (n / 1_000_000_000).toFixed(1).replace('.', ',') + 'M'
  if (Math.abs(n) >= 1_000_000) return 'Rp' + (n / 1_000_000).toFixed(1).replace('.', ',') + 'jt'
  if (Math.abs(n) >= 1_000) return 'Rp' + Math.round(n / 1_000) + 'rb'
  return formatRupiah(n)
}

/** Pesan error yang aman & mudah dipahami. */
export function errorMessage(e: unknown): string {
  if (e instanceof Error && e.message) return e.message
  if (typeof e === 'object' && e && 'message' in e) return String((e as { message: unknown }).message)
  return 'Terjadi kesalahan. Coba lagi ya.'
}

export function downloadCsv(filename: string, rows: (string | number)[][]) {
  const csv = rows
    .map((r) => r.map((c) => {
      const s = String(c ?? '')
      return /[",\n;]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
    }).join(','))
    .join('\n')
  const blob = new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}
