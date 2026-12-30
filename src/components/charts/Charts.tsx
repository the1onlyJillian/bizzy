import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Legend, Line, LineChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { compactRupiah, formatRupiah } from '../../utils/format'

// Grafik memakai skala periwinkle (satu rona identitas); slate untuk seri pembanding.
const C = { main: '#5A61C4', dark: '#2E3380', mid: '#8A90E8', light: '#CBCEFF', slate: '#5B6082', grid: '#ECEDF6' }
export const SERIES_COLORS = ['#2E3380', '#5A61C4', '#8A90E8', '#A9AEF5', '#CBCEFF', '#5B6082']

const axis = { fontSize: 11, fill: '#5B6082' }
const tooltipStyle = { borderRadius: 12, border: '1px solid #DCDEF0', fontSize: 12, boxShadow: '0 8px 24px -12px rgba(46,51,128,.25)' }

export function SalesAreaChart({ data }: { data: { label: string; penjualan: number }[] }) {
  return (
    <ResponsiveContainer width="100%" height={260}>
      <AreaChart data={data} margin={{ left: 0, right: 8, top: 8 }}>
        <defs>
          <linearGradient id="gSales" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={C.main} stopOpacity={0.35} />
            <stop offset="100%" stopColor={C.main} stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid stroke={C.grid} vertical={false} />
        <XAxis dataKey="label" tick={axis} tickLine={false} axisLine={false} minTickGap={16} />
        <YAxis tick={axis} tickLine={false} axisLine={false} tickFormatter={compactRupiah} width={64} />
        <Tooltip contentStyle={tooltipStyle} formatter={(v) => [formatRupiah(Number(v)), 'Penjualan']} />
        <Area type="monotone" dataKey="penjualan" stroke={C.main} strokeWidth={2.5} fill="url(#gSales)" />
      </AreaChart>
    </ResponsiveContainer>
  )
}

export function IncomeExpenseChart({ data }: { data: { label: string; penjualan: number; pengeluaran: number }[] }) {
  return (
    <ResponsiveContainer width="100%" height={260}>
      <LineChart data={data} margin={{ left: 0, right: 8, top: 8 }}>
        <CartesianGrid stroke={C.grid} vertical={false} />
        <XAxis dataKey="label" tick={axis} tickLine={false} axisLine={false} minTickGap={16} />
        <YAxis tick={axis} tickLine={false} axisLine={false} tickFormatter={compactRupiah} width={64} />
        <Tooltip contentStyle={tooltipStyle} formatter={(v, n) => [formatRupiah(Number(v)), n === 'penjualan' ? 'Pendapatan' : 'Pengeluaran']} />
        <Legend formatter={(v) => (v === 'penjualan' ? 'Pendapatan' : 'Pengeluaran')} wrapperStyle={{ fontSize: 12 }} />
        <Line type="monotone" dataKey="penjualan" stroke={C.main} strokeWidth={2.5} dot={false} />
        <Line type="monotone" dataKey="pengeluaran" stroke={C.slate} strokeWidth={2} strokeDasharray="5 4" dot={false} />
      </LineChart>
    </ResponsiveContainer>
  )
}

export function TopProductsChart({ data }: { data: { name: string; qty: number }[] }) {
  return (
    <ResponsiveContainer width="100%" height={Math.max(160, data.length * 38)}>
      <BarChart data={data} layout="vertical" margin={{ left: 8, right: 16 }}>
        <CartesianGrid stroke={C.grid} horizontal={false} />
        <XAxis type="number" tick={axis} tickLine={false} axisLine={false} allowDecimals={false} />
        <YAxis type="category" dataKey="name" tick={axis} tickLine={false} axisLine={false} width={130} />
        <Tooltip contentStyle={tooltipStyle} formatter={(v) => [`${v} terjual`, 'Jumlah']} cursor={{ fill: '#F7F8FF' }} />
        <Bar dataKey="qty" radius={[0, 8, 8, 0]} fill={C.main} barSize={18} />
      </BarChart>
    </ResponsiveContainer>
  )
}

export function CategoryPie({ data }: { data: { name: string; value: number }[] }) {
  const total = data.reduce((s, d) => s + d.value, 0)
  return (
    <div className="flex flex-col items-center gap-4 sm:flex-row">
      <ResponsiveContainer width="100%" height={200} className="max-w-[220px]">
        <PieChart>
          <Pie data={data} dataKey="value" nameKey="name" innerRadius={55} outerRadius={85} paddingAngle={2} stroke="#fff">
            {data.map((_, i) => <Cell key={i} fill={SERIES_COLORS[i % SERIES_COLORS.length]} />)}
          </Pie>
          <Tooltip contentStyle={tooltipStyle} formatter={(v) => formatRupiah(Number(v))} />
        </PieChart>
      </ResponsiveContainer>
      <ul className="w-full space-y-2 text-sm">
        {data.map((d, i) => (
          <li key={d.name} className="flex items-center gap-2">
            <span className="size-3 shrink-0 rounded-full" style={{ background: SERIES_COLORS[i % SERIES_COLORS.length] }} />
            <span className="flex-1 truncate">{d.name}</span>
            <span className="font-semibold">{total ? Math.round((d.value / total) * 100) : 0}%</span>
          </li>
        ))}
      </ul>
    </div>
  )
}

export function SimpleBarChart({ data, dataKey, label, money }: { data: Record<string, string | number>[]; dataKey: string; label: string; money?: boolean }) {
  return (
    <ResponsiveContainer width="100%" height={240}>
      <BarChart data={data} margin={{ left: 0, right: 8, top: 8 }}>
        <CartesianGrid stroke={C.grid} vertical={false} />
        <XAxis dataKey="label" tick={axis} tickLine={false} axisLine={false} minTickGap={12} />
        <YAxis tick={axis} tickLine={false} axisLine={false} tickFormatter={money ? compactRupiah : undefined} width={money ? 64 : 32} allowDecimals={false} />
        <Tooltip contentStyle={tooltipStyle} cursor={{ fill: '#F7F8FF' }} formatter={(v) => [money ? formatRupiah(Number(v)) : String(v), label]} />
        <Bar dataKey={dataKey} fill={C.main} radius={[8, 8, 0, 0]} maxBarSize={36} />
      </BarChart>
    </ResponsiveContainer>
  )
}
