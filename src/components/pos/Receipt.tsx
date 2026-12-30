import type { Transaction } from '../../types'
import { formatDateTime, formatRupiah, PAYMENT_LABEL } from '../../utils/format'

export function Receipt({ tx, businessName, address, footer }: { tx: Transaction; businessName: string; address?: string | null; footer?: string | null }) {
  return (
    <div className="mx-auto max-w-xs rounded-2xl border border-dashed border-pw-400 bg-white p-5 font-mono text-xs text-ink">
      <p className={`text-center font-sans text-base font-bold ${address?.trim() ? '' : 'mb-3'}`}>{businessName}</p>
      {address?.trim() && <p className="mb-3 whitespace-pre-line break-words text-center text-slate">{address.trim()}</p>}
      <div className="space-y-0.5 border-b border-dashed border-line pb-2">
        <Row l="No." r={tx.transaction_number} />
        <Row l="Tanggal" r={formatDateTime(tx.created_at)} />
        <Row l="Kasir" r={tx.staff_name} />
      </div>
      <div className="space-y-1.5 border-b border-dashed border-line py-2">
        {tx.items.map((i) => (
          <div key={i.id}>
            <p>{i.product_name_snapshot}</p>
            <Row l={`${i.quantity} x ${formatRupiah(i.selling_price_snapshot)}`} r={formatRupiah(i.subtotal)} />
          </div>
        ))}
      </div>
      <div className="space-y-0.5 pt-2">
        <Row l="Subtotal" r={formatRupiah(tx.subtotal)} />
        {tx.discount > 0 && <Row l="Diskon" r={'-' + formatRupiah(tx.discount)} />}
        <Row l="TOTAL" r={formatRupiah(tx.total_amount)} bold />
        <Row l="Metode" r={PAYMENT_LABEL[tx.payment_method]} />
        <Row l="Bayar" r={formatRupiah(tx.paid_amount)} />
        <Row l="Kembalian" r={formatRupiah(tx.change_amount)} />
      </div>
      {footer && <p className="mt-3 text-center text-slate">{footer}</p>}
    </div>
  )
}

function Row({ l, r, bold }: { l: string; r: string; bold?: boolean }) {
  return <div className={`flex justify-between gap-2 ${bold ? 'text-sm font-bold' : ''}`}><span>{l}</span><span className="text-right">{r}</span></div>
}

/** Cetak struk di jendela terpisah dengan ukuran kertas thermal 58/80mm. */
export function printReceipt(tx: Transaction, businessName: string, address?: string | null, footer?: string | null) {
  const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!)
  const row = (l: string, r: string, b = false) => `<div class="row${b ? ' b' : ''}"><span>${esc(l)}</span><span>${esc(r)}</span></div>`
  const html = `<!doctype html><html><head><meta charset="utf-8"><title>${esc(tx.transaction_number)}</title>
<style>body{font-family:ui-monospace,monospace;font-size:12px;width:280px;margin:0 auto;padding:12px;color:#171A3A}
h1{font-size:15px;text-align:center;margin:0}.c{text-align:center;color:#5B6082}.addr{white-space:pre-line;overflow-wrap:anywhere;margin:4px 0 12px}.row{display:flex;justify-content:space-between;gap:8px}
.b{font-weight:700;font-size:13px}hr{border:0;border-top:1px dashed #A9AEF5;margin:8px 0}@page{margin:4mm}</style></head><body>
<h1>${esc(businessName)}</h1>${address?.trim() ? `<p class="c addr">${esc(address.trim())}</p>` : '<br>'}
${row('No.', tx.transaction_number)}${row('Tanggal', formatDateTime(tx.created_at))}${row('Kasir', tx.staff_name)}<hr>
${tx.items.map((i) => `<div>${esc(i.product_name_snapshot)}</div>${row(`${i.quantity} x ${formatRupiah(i.selling_price_snapshot)}`, formatRupiah(i.subtotal))}`).join('')}<hr>
${row('Subtotal', formatRupiah(tx.subtotal))}${tx.discount > 0 ? row('Diskon', '-' + formatRupiah(tx.discount)) : ''}${row('TOTAL', formatRupiah(tx.total_amount), true)}
${row('Metode', PAYMENT_LABEL[tx.payment_method])}${row('Bayar', formatRupiah(tx.paid_amount))}${row('Kembalian', formatRupiah(tx.change_amount))}
${footer ? `<hr><p class="c">${esc(footer)}</p>` : ''}<script>window.onload=()=>{window.print();setTimeout(()=>window.close(),300)}</script></body></html>`
  const w = window.open('', '_blank', 'width=360,height=640')
  if (!w) throw new Error('Popup diblokir browser. Izinkan popup untuk mencetak struk.')
  w.document.write(html)
  w.document.close()
}
