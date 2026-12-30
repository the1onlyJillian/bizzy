import { differenceInCalendarDays, eachDayOfInterval, eachMonthOfInterval, eachWeekOfInterval, format } from 'date-fns'
import { id as localeId } from 'date-fns/locale'
import type { Category, DateRange, Expense, Product, Transaction } from '../types'

export interface ProductSales { key: string; name: string; qty: number; revenue: number; cogs: number }

export function sumSales(txs: Transaction[]) {
  const valid = txs.filter((t) => t.status === 'completed')
  const revenue = valid.reduce((s, t) => s + t.total_amount, 0)
  const cogs = valid.reduce((s, t) => s + t.items.reduce((a, i) => a + i.cost_price_snapshot * i.quantity, 0), 0)
  const itemsSold = valid.reduce((s, t) => s + t.items.reduce((a, i) => a + i.quantity, 0), 0)
  return { revenue, cogs, grossProfit: revenue - cogs, count: valid.length, avg: valid.length ? revenue / valid.length : 0, itemsSold }
}

export function productSales(txs: Transaction[]): ProductSales[] {
  const map = new Map<string, ProductSales>()
  for (const t of txs) {
    if (t.status !== 'completed') continue
    for (const i of t.items) {
      const key = i.product_id ?? i.product_name_snapshot
      const p = map.get(key) ?? { key, name: i.product_name_snapshot, qty: 0, revenue: 0, cogs: 0 }
      p.qty += i.quantity
      p.revenue += i.subtotal
      p.cogs += i.cost_price_snapshot * i.quantity
      map.set(key, p)
    }
  }
  return [...map.values()].sort((a, b) => b.qty - a.qty)
}

export function categorySales(txs: Transaction[], products: Product[], categories: Category[]) {
  const prodCat = new Map(products.map((p) => [p.id, p.category_id]))
  const catName = new Map(categories.map((c) => [c.id, c.category_name]))
  const map = new Map<string, number>()
  for (const t of txs) {
    if (t.status !== 'completed') continue
    for (const i of t.items) {
      const cid = i.product_id ? prodCat.get(i.product_id) : null
      const name = (cid && catName.get(cid)) || 'Tanpa kategori'
      map.set(name, (map.get(name) ?? 0) + i.subtotal)
    }
  }
  return [...map.entries()].map(([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value)
}

export type Granularity = 'day' | 'week' | 'month'

export function autoGranularity(r: DateRange): Granularity {
  const days = differenceInCalendarDays(r.to, r.from) + 1
  return days <= 31 ? 'day' : days <= 120 ? 'week' : 'month'
}

/** Seri waktu pendapatan & pengeluaran untuk grafik. */
export function timeSeries(txs: Transaction[], expenses: Expense[], r: DateRange, g: Granularity = autoGranularity(r)) {
  const buckets =
    g === 'day' ? eachDayOfInterval({ start: r.from, end: r.to })
      : g === 'week' ? eachWeekOfInterval({ start: r.from, end: r.to }, { weekStartsOn: 1 })
        : eachMonthOfInterval({ start: r.from, end: r.to })
  const keyOf = (d: Date) => {
    if (g === 'day') return format(d, 'yyyy-MM-dd')
    if (g === 'month') return format(d, 'yyyy-MM')
    // minggu: cari bucket terakhir <= d
    let k = buckets[0]
    for (const b of buckets) if (b <= d) k = b
    return format(k, 'yyyy-MM-dd')
  }
  const rows = new Map(buckets.map((b) => [
    g === 'month' ? format(b, 'yyyy-MM') : format(b, 'yyyy-MM-dd'),
    {
      label: g === 'month' ? format(b, 'MMM yy', { locale: localeId }) : g === 'week' ? 'Mg ' + format(b, 'd MMM', { locale: localeId }) : format(b, 'd MMM', { locale: localeId }),
      penjualan: 0, pengeluaran: 0, transaksi: 0,
    },
  ]))
  for (const t of txs) {
    if (t.status !== 'completed') continue
    const row = rows.get(keyOf(new Date(t.created_at)))
    if (row) { row.penjualan += t.total_amount; row.transaksi++ }
  }
  for (const e of expenses) {
    const row = rows.get(keyOf(new Date(e.expense_date + 'T12:00:00')))
    if (row) row.pengeluaran += e.amount
  }
  return [...rows.values()]
}

export const lowStock = (products: Product[]) => products.filter((p) => p.is_active && p.stock <= p.minimum_stock)
export const outOfStock = (products: Product[]) => products.filter((p) => p.is_active && p.stock === 0)
