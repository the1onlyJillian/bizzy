import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { Logo } from '../../components/common/ui'

export function AuthShell({ title, subtitle, children, footer }: { title: string; subtitle?: string; children: ReactNode; footer?: ReactNode }) {
  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <div className="relative hidden overflow-hidden bg-pw-900 p-12 text-white lg:flex lg:flex-col lg:justify-between">
        <Link to="/"><Logo light /></Link>
        <div className="relative z-10">
          <p className="font-display text-4xl font-semibold leading-tight">Kelola bisnis jadi lebih ringan bareng bestie-mu.</p>
          <p className="mt-4 max-w-md text-pw-200">Kasir, stok, laporan, dan saran bisnis dari Bizzy AI — semua di satu tempat.</p>
        </div>
        <p className="text-sm text-pw-300">© {new Date().getFullYear()} BIZZY</p>
        <div className="absolute -right-24 -top-24 size-96 rounded-full bg-pw-800" aria-hidden />
        <div className="absolute -bottom-32 right-10 size-72 rounded-full bg-pw-700/60" aria-hidden />
      </div>
      <div className="flex items-center justify-center px-4 py-10">
        <div className="w-full max-w-md">
          <Link to="/" className="mb-8 inline-block lg:hidden"><Logo /></Link>
          <h1 className="font-display text-2xl font-semibold">{title}</h1>
          {subtitle && <p className="mt-1 text-sm text-slate">{subtitle}</p>}
          <div className="mt-6">{children}</div>
          {footer && <div className="mt-6 text-center text-sm text-slate">{footer}</div>}
        </div>
      </div>
    </div>
  )
}
