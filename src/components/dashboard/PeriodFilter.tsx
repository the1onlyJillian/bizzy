import { useMemo, useState } from 'react'
import { format } from 'date-fns'
import { Input, Select } from '../common/ui'
import { PERIOD_OPTIONS, rangeFor, type PeriodKey } from '../../utils/period'
import type { DateRange } from '../../types'

export function usePeriod(initial: PeriodKey = '7d') {
  const [key, setKey] = useState<PeriodKey>(initial)
  const [custom, setCustom] = useState({ from: format(new Date(Date.now() - 29 * 86400000), 'yyyy-MM-dd'), to: format(new Date(), 'yyyy-MM-dd') })
  // Kunci tanggal hari ini agar rentang stabil selama render
  const range: DateRange = useMemo(() => rangeFor(key, custom), [key, custom])
  return { key, setKey, custom, setCustom, range }
}

export function PeriodFilter({ period }: { period: ReturnType<typeof usePeriod> }) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <Select value={period.key} onChange={(e) => period.setKey(e.target.value as PeriodKey)} className="w-auto min-w-44" aria-label="Filter periode">
        {PERIOD_OPTIONS.map((o) => <option key={o.key} value={o.key}>{o.label}</option>)}
      </Select>
      {period.key === 'custom' && (
        <>
          <Input type="date" value={period.custom.from} max={period.custom.to} onChange={(e) => period.setCustom({ ...period.custom, from: e.target.value })} className="w-auto" aria-label="Tanggal mulai" />
          <span className="text-sm text-slate">s.d.</span>
          <Input type="date" value={period.custom.to} min={period.custom.from} onChange={(e) => period.setCustom({ ...period.custom, to: e.target.value })} className="w-auto" aria-label="Tanggal akhir" />
        </>
      )}
    </div>
  )
}
