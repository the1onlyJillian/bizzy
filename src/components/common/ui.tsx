import { forwardRef, useEffect, type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from 'react'
import { AlertTriangle, ChevronLeft, ChevronRight, Inbox, Loader2, Search, X } from 'lucide-react'

const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(' ')
export { cx }

/* ---------- Button ----------
 * primary: periwinkle-700 solid — maksimal SATU per kartu (aturan palet)
 * outline: putih, border periwinkle-400, teks periwinkle-800
 * danger:  putih, border merah muda, teks bahaya — hanya untuk aksi yang tidak bisa dibatalkan
 * ghost:   tanpa border, untuk aksi ikon di tabel
 */
type Variant = 'primary' | 'outline' | 'danger' | 'ghost'
const VARIANT: Record<Variant, string> = {
  primary: 'bg-pw-700 text-white hover:bg-pw-800 shadow-sm',
  outline: 'bg-white border border-pw-400 text-pw-800 hover:bg-pw-100',
  danger: 'bg-white border border-danger-border text-danger-fg hover:bg-danger-bg',
  ghost: 'text-pw-800 hover:bg-pw-100',
}

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant
  size?: 'sm' | 'md' | 'lg'
  loading?: boolean
  icon?: ReactNode
}
export function Button({ variant = 'outline', size = 'md', loading, icon, className, children, disabled, ...rest }: ButtonProps) {
  return (
    <button
      {...rest}
      disabled={disabled || loading}
      className={cx(
        'inline-flex items-center justify-center gap-2 rounded-xl font-semibold transition active:scale-[.98] disabled:cursor-not-allowed disabled:opacity-60',
        size === 'sm' ? 'h-8 px-3 text-xs' : size === 'lg' ? 'h-12 px-6 text-base' : 'h-10 px-4 text-sm',
        VARIANT[variant],
        className,
      )}
    >
      {loading ? <Loader2 className="size-4 animate-spin" aria-hidden /> : icon}
      {children}
    </button>
  )
}

export function IconButton({ label, children, className, ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { label: string }) {
  return (
    <button {...rest} aria-label={label} title={label}
      className={cx('inline-flex size-8 items-center justify-center rounded-lg text-pw-800 transition hover:bg-pw-100 disabled:opacity-40', className)}>
      {children}
    </button>
  )
}

/* ---------- Form controls ---------- */
const inputCls = 'rounded-xl border border-line bg-white px-3.5 text-sm text-ink placeholder:text-slate/70 transition focus:border-pw-600 focus:outline-none focus:ring-2 focus:ring-pw-200 disabled:bg-mist'
// Lebar penuh secara default, kecuali pemanggil memberi kelas lebar sendiri (w-auto, w-72, …)
const width = (className?: string) => (/(^|\s)w-/.test(className ?? '') ? '' : 'w-full')

export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement> & { invalid?: boolean }>(
  ({ className, invalid, ...rest }, ref) => <input ref={ref} {...rest} aria-invalid={invalid || undefined} className={cx(inputCls, width(className), 'h-10', invalid && 'border-danger-fg', className)} />,
)
export const Textarea = forwardRef<HTMLTextAreaElement, TextareaHTMLAttributes<HTMLTextAreaElement> & { invalid?: boolean }>(
  ({ className, invalid, ...rest }, ref) => <textarea ref={ref} {...rest} aria-invalid={invalid || undefined} className={cx(inputCls, width(className), 'min-h-20 py-2.5', invalid && 'border-danger-fg', className)} />,
)
export const Select = forwardRef<HTMLSelectElement, SelectHTMLAttributes<HTMLSelectElement> & { invalid?: boolean }>(
  ({ className, invalid, children, ...rest }, ref) => (
    <select ref={ref} {...rest} aria-invalid={invalid || undefined} className={cx(inputCls, width(className), 'h-10 pr-8', invalid && 'border-danger-fg', className)}>{children}</select>
  ),
)

export function Field({ label, error, hint, children, required, htmlFor }: { label: string; error?: string; hint?: string; children: ReactNode; required?: boolean; htmlFor?: string }) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={htmlFor} className="block text-sm font-semibold text-ink">
        {label}{required && <span className="text-danger-fg"> *</span>}
      </label>
      {children}
      {error ? <p className="text-xs font-medium text-danger-fg" role="alert">{error}</p> : hint ? <p className="text-xs text-slate">{hint}</p> : null}
    </div>
  )
}

export function SearchInput({ value, onChange, placeholder = 'Cari…', className }: { value: string; onChange: (v: string) => void; placeholder?: string; className?: string }) {
  return (
    <div className={cx('relative', className)}>
      <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate" aria-hidden />
      <Input value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} className="pl-9" aria-label={placeholder} />
    </div>
  )
}

/* ---------- Layout ---------- */
export function Card({ children, className, title, action, subtitle }: { children: ReactNode; className?: string; title?: ReactNode; subtitle?: ReactNode; action?: ReactNode }) {
  return (
    <section className={cx('min-w-0 rounded-2xl border border-line bg-white shadow-soft', className)}>
      {(title || action) && (
        <header className="flex flex-wrap items-start justify-between gap-3 px-5 pt-5">
          <div>
            {title && <h2 className="font-display text-base font-semibold text-ink">{title}</h2>}
            {subtitle && <p className="mt-0.5 text-xs text-slate">{subtitle}</p>}
          </div>
          {action}
        </header>
      )}
      <div className="p-5">{children}</div>
    </section>
  )
}

export function PageHeader({ title, description, actions }: { title: string; description?: string; actions?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="font-display text-2xl font-semibold text-ink">{title}</h1>
        {description && <p className="mt-1 text-sm text-slate">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  )
}

/* ---------- Badge (warna status selalu disertai teks) ---------- */
export type Tone = 'neutral' | 'brand' | 'success' | 'warning' | 'danger' | 'info' | 'solid'
const TONE: Record<Tone, string> = {
  neutral: 'bg-mist text-slate',
  brand: 'bg-pw-200 text-pw-800',
  success: 'bg-success-bg text-success-fg',
  warning: 'bg-warning-bg text-warning-fg',
  danger: 'bg-danger-bg text-danger-fg',
  info: 'bg-info-bg text-info-fg',
  solid: 'bg-pw-800 text-white',
}
export function Badge({ tone = 'neutral', children }: { tone?: Tone; children: ReactNode }) {
  return <span className={cx('inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold', TONE[tone])}>{children}</span>
}

export function StockBadge({ stock, min }: { stock: number; min: number }) {
  if (stock === 0) return <Badge tone="danger">Habis</Badge>
  if (stock <= min) return <Badge tone="warning">Menipis</Badge>
  return <Badge tone="success">Aman</Badge>
}

/* ---------- States ---------- */
export function Skeleton({ className }: { className?: string }) {
  return <div className={cx('skeleton rounded-xl', className)} aria-hidden />
}

export function LoadingRows({ rows = 5 }: { rows?: number }) {
  return (
    <div className="space-y-3" aria-busy="true" aria-label="Memuat data">
      {Array.from({ length: rows }).map((_, i) => <Skeleton key={i} className="h-10" />)}
    </div>
  )
}

export function EmptyState({ title, description, action, icon }: { title: string; description?: string; action?: ReactNode; icon?: ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center px-4 py-12 text-center">
      <div className="mb-3 flex size-14 items-center justify-center rounded-2xl bg-pw-100 text-pw-700">{icon ?? <Inbox className="size-7" />}</div>
      <p className="font-display font-semibold text-ink">{title}</p>
      {description && <p className="mt-1 max-w-sm text-sm text-slate">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  )
}

export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-2xl bg-danger-bg px-4 py-8 text-center text-danger-fg" role="alert">
      <AlertTriangle className="size-7" />
      <p className="text-sm font-medium">{message}</p>
      {onRetry && <Button variant="outline" size="sm" onClick={onRetry}>Coba lagi</Button>}
    </div>
  )
}

export function Spinner({ label = 'Memuat…' }: { label?: string }) {
  return (
    <div className="flex min-h-[40vh] items-center justify-center gap-2 text-slate" role="status">
      <Loader2 className="size-5 animate-spin text-pw-700" /> <span className="text-sm">{label}</span>
    </div>
  )
}

/* ---------- Pagination ---------- */
export function Pagination({ page, pages, total, onChange }: { page: number; pages: number; total: number; onChange: (p: number) => void }) {
  if (total === 0) return null
  return (
    <div className="mt-4 flex items-center justify-between gap-3 text-sm text-slate">
      <span>{total} data • Halaman {page} dari {pages}</span>
      <div className="flex gap-1">
        <IconButton label="Halaman sebelumnya" disabled={page <= 1} onClick={() => onChange(page - 1)}><ChevronLeft className="size-4" /></IconButton>
        <IconButton label="Halaman berikutnya" disabled={page >= pages} onClick={() => onChange(page + 1)}><ChevronRight className="size-4" /></IconButton>
      </div>
    </div>
  )
}

/* ---------- Modal ---------- */
export function Modal({ open, onClose, title, children, footer, size = 'md' }: { open: boolean; onClose: () => void; title: string; children: ReactNode; footer?: ReactNode; size?: 'sm' | 'md' | 'lg' }) {
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => { window.removeEventListener('keydown', onKey); document.body.style.overflow = prev }
  }, [open, onClose])
  if (!open) return null
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-pw-950/40 p-0 sm:items-center sm:p-4" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose() }}>
      <div role="dialog" aria-modal="true" aria-label={title}
        className={cx('animate-pop flex max-h-[92vh] w-full flex-col rounded-t-3xl bg-white shadow-soft sm:rounded-3xl', size === 'sm' ? 'sm:max-w-md' : size === 'lg' ? 'sm:max-w-3xl' : 'sm:max-w-xl')}>
        <div className="flex items-center justify-between border-b border-line px-5 py-4">
          <h2 className="font-display text-lg font-semibold">{title}</h2>
          <IconButton label="Tutup" onClick={onClose}><X className="size-5" /></IconButton>
        </div>
        <div className="flex-1 overflow-y-auto px-5 py-4">{children}</div>
        {footer && <div className="flex flex-wrap justify-end gap-2 border-t border-line px-5 py-4">{footer}</div>}
      </div>
    </div>
  )
}

export function ConfirmDialog({ open, title, message, confirmLabel = 'Ya, lanjutkan', destructive, loading, onConfirm, onClose }: {
  open: boolean; title: string; message: ReactNode; confirmLabel?: string; destructive?: boolean; loading?: boolean; onConfirm: () => void; onClose: () => void
}) {
  return (
    <Modal open={open} onClose={onClose} title={title} size="sm"
      footer={<>
        <Button variant="outline" onClick={onClose} disabled={loading}>Batal</Button>
        <Button variant={destructive ? 'danger' : 'primary'} onClick={onConfirm} loading={loading}>{confirmLabel}</Button>
      </>}>
      <div className="text-sm text-slate">{message}</div>
    </Modal>
  )
}

/* ---------- Stat ---------- */
export function StatCard({ label, value, icon, hint, tone }: { label: string; value: ReactNode; icon: ReactNode; hint?: ReactNode; tone?: 'warning' | 'danger' }) {
  return (
    <div className="rounded-2xl border border-line bg-white p-4 shadow-soft transition hover:-translate-y-0.5">
      <div className="flex items-center justify-between">
        <p className="text-xs font-semibold uppercase tracking-wide text-slate">{label}</p>
        <span className={cx('flex size-9 items-center justify-center rounded-xl',
          tone === 'warning' ? 'bg-warning-bg text-warning-fg' : tone === 'danger' ? 'bg-danger-bg text-danger-fg' : 'bg-pw-100 text-pw-700')}>{icon}</span>
      </div>
      <p className="mt-2 font-display text-xl font-semibold text-ink sm:text-2xl">{value}</p>
      {hint && <p className="mt-1 text-xs text-slate">{hint}</p>}
    </div>
  )
}

/* ---------- Table helpers ---------- */
export function Table({ children }: { children: ReactNode }) {
  return <div className="-mx-5 overflow-x-auto"><table className="w-full min-w-[640px] text-left text-sm">{children}</table></div>
}
export const Th = ({ children, className }: { children?: ReactNode; className?: string }) =>
  <th className={cx('border-b border-line bg-pw-50 px-5 py-2.5 text-xs font-semibold uppercase tracking-wide text-slate', className)}>{children}</th>
export const Td = ({ children, className, colSpan }: { children?: ReactNode; className?: string; colSpan?: number }) =>
  <td colSpan={colSpan} className={cx('border-b border-line px-5 py-3 align-middle', className)}>{children}</td>

export function Logo({ size = 'md', light }: { size?: 'sm' | 'md'; light?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2">
      <span className={cx('flex items-center justify-center rounded-xl bg-pw-700 font-display font-bold text-white', size === 'sm' ? 'size-8 text-base' : 'size-10 text-lg')}>B</span>
      <span className="leading-tight">
        <span className={cx('block font-display font-bold tracking-tight', size === 'sm' ? 'text-lg' : 'text-xl', light ? 'text-white' : 'text-pw-900')}>BIZZY</span>
        {size === 'md' && <span className={cx('block text-[11px] font-medium', light ? 'text-pw-200' : 'text-slate')}>Your Business Bestie</span>}
      </span>
    </span>
  )
}

export function ProductThumb({ name, url, className }: { name: string; url: string | null; className?: string }) {
  return url
    ? <img src={url} alt={name} className={cx('size-10 rounded-xl object-cover', className)} />
    : <span className={cx('flex size-10 items-center justify-center rounded-xl bg-pw-100 font-display font-semibold text-pw-800', className)} aria-hidden>{name.slice(0, 1).toUpperCase()}</span>
}
