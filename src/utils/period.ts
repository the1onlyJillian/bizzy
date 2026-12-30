import { endOfDay, endOfMonth, startOfDay, startOfMonth, subDays, subMonths } from 'date-fns'
import type { DateRange } from '../types'

export type PeriodKey = 'today' | '7d' | 'month' | 'lastMonth' | 'custom'

export const PERIOD_OPTIONS: { key: PeriodKey; label: string }[] = [
  { key: 'today', label: 'Hari ini' },
  { key: '7d', label: '7 hari terakhir' },
  { key: 'month', label: 'Bulan ini' },
  { key: 'lastMonth', label: 'Bulan sebelumnya' },
  { key: 'custom', label: 'Rentang khusus' },
]

export function rangeFor(key: PeriodKey, custom?: { from: string; to: string }): DateRange {
  const now = new Date()
  switch (key) {
    case 'today': return { from: startOfDay(now), to: endOfDay(now) }
    case '7d': return { from: startOfDay(subDays(now, 6)), to: endOfDay(now) }
    case 'month': return { from: startOfMonth(now), to: endOfDay(now) }
    case 'lastMonth': {
      const m = subMonths(now, 1)
      return { from: startOfMonth(m), to: endOfMonth(m) }
    }
    case 'custom': {
      const from = custom?.from ? startOfDay(new Date(custom.from)) : startOfDay(subDays(now, 29))
      const to = custom?.to ? endOfDay(new Date(custom.to)) : endOfDay(now)
      return from <= to ? { from, to } : { from: to, to: from }
    }
  }
}

export const inRange = (d: string | Date, r: DateRange) => {
  const t = new Date(d).getTime()
  return t >= r.from.getTime() && t <= r.to.getTime()
}
