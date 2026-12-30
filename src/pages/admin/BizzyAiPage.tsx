import { useEffect, useRef, useState } from 'react'
import { useForm } from 'react-hook-form'
import { BarChart3, Boxes, Loader2, MessageCircle, PenSquare, Plus, Send, Sparkles, Trash2, TrendingUp } from 'lucide-react'
import { api } from '../../services/api'
import { useAsync } from '../../hooks/useAsync'
import { useToast } from '../../contexts/ToastContext'
import { Button, Card, ConfirmDialog, cx, EmptyState, ErrorState, Field, IconButton, Input, PageHeader, Select, Skeleton, Textarea } from '../../components/common/ui'
import { Markdown } from '../../components/ai/Markdown'
import { errorMessage, formatDateTime } from '../../utils/format'
import type { AiMessage, AiTool } from '../../types'

type Tab = 'chat' | 'sales' | 'content' | 'stock' | 'growth'
const TABS: { key: Tab; label: string; icon: typeof Sparkles; desc: string }[] = [
  { key: 'chat', label: 'Bizzy Chat', icon: MessageCircle, desc: 'Ngobrol soal bisnismu, dijawab berdasarkan data nyata.' },
  { key: 'sales', label: 'Sales Detective', icon: BarChart3, desc: 'Selidiki pola & perubahan penjualan.' },
  { key: 'content', label: 'Content Lab', icon: PenSquare, desc: 'Buat caption, slogan, dan ide konten promosi.' },
  { key: 'stock', label: 'Stock Buddy', icon: Boxes, desc: 'Prioritas restock & pergerakan stok.' },
  { key: 'growth', label: 'Growth Insights', icon: TrendingUp, desc: 'Ringkasan kondisi & prioritas tindakan.' },
]

export default function BizzyAiPage() {
  const [tab, setTab] = useState<Tab>('chat')
  return (
    <>
      <PageHeader title="Bizzy AI" description="Asisten bisnis yang membaca data aktual bisnismu. Khusus Admin." />
      <div className="mb-6 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
        {TABS.map(({ key, label, icon: Icon, desc }) => (
          <button key={key} onClick={() => setTab(key)} aria-pressed={tab === key}
            className={cx('rounded-2xl border p-3 text-left transition', tab === key ? 'border-pw-200 bg-pw-200' : 'border-line bg-white hover:border-pw-400')}>
            <Icon className={cx('mb-1.5 size-5', tab === key ? 'text-pw-900' : 'text-pw-700')} />
            <p className={cx('text-sm font-semibold', tab === key ? 'text-pw-900' : 'text-ink')}>{label}</p>
            <p className="hidden text-xs text-slate sm:block">{desc}</p>
          </button>
        ))}
      </div>
      {tab === 'chat' ? <Chat /> : <ToolPanel tab={tab} />}
    </>
  )
}

const SUGGESTIONS = ['Produk apa yang paling laris bulan ini?', 'Bagaimana kondisi keuangan bisnisku?', 'Produk mana yang perlu segera direstock?', 'Beri ide promosi untuk akhir pekan']

function Chat() {
  const toast = useToast()
  const convs = useAsync(() => api.listConversations())
  const [active, setActive] = useState<string | null>(null)
  const [messages, setMessages] = useState<AiMessage[]>([])
  const [loadingMsgs, setLoadingMsgs] = useState(false)
  const [input, setInput] = useState('')
  const [sending, setSending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [deleting, setDeleting] = useState<string | null>(null)
  const endRef = useRef<HTMLDivElement>(null)

  useEffect(() => { endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' }) }, [messages, sending])

  const open = async (id: string) => {
    setActive(id); setError(null); setLoadingMsgs(true)
    try { setMessages(await api.getMessages(id)) } catch (e) { setError(errorMessage(e)) } finally { setLoadingMsgs(false) }
  }
  const newChat = () => { setActive(null); setMessages([]); setError(null); setInput('') }

  const send = async (text = input) => {
    const msg = text.trim()
    if (!msg || sending) return
    setError(null); setSending(true); setInput('')
    const temp: AiMessage = { id: 'tmp-' + Date.now(), role: 'user', content: msg, created_at: new Date().toISOString() }
    setMessages((m) => [...m, temp])
    try {
      const res = await api.sendChat(msg, active)
      setMessages((m) => [...m, { id: 'a-' + Date.now(), role: 'assistant', content: res.reply, created_at: new Date().toISOString() }])
      if (!active) setActive(res.conversationId)
      convs.reload()
    } catch (e) {
      setError(errorMessage(e))
      setMessages((m) => m.filter((x) => x.id !== temp.id))
      setInput(msg)
    } finally { setSending(false) }
  }

  const doDelete = async () => {
    if (!deleting) return
    try {
      await api.deleteConversation(deleting)
      if (deleting === active) newChat()
      toast.success('Percakapan dihapus.')
      convs.reload()
    } catch (e) { toast.error(errorMessage(e)) } finally { setDeleting(null) }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[260px_minmax(0,1fr)]">
      <Card title="Riwayat" action={<Button size="sm" variant="outline" icon={<Plus className="size-4" />} onClick={newChat}>Baru</Button>} className="lg:max-h-[70vh] lg:overflow-y-auto">
        {convs.loading ? <div className="space-y-2">{[1, 2, 3].map((i) => <Skeleton key={i} className="h-12" />)}</div>
          : convs.error ? <ErrorState message={convs.error} onRetry={convs.reload} />
            : !convs.data?.length ? <p className="text-sm text-slate">Belum ada percakapan.</p> : (
              <ul className="space-y-1">
                {convs.data.map((c) => (
                  <li key={c.id} className={cx('group flex items-center gap-1 rounded-xl', active === c.id ? 'bg-pw-100' : 'hover:bg-pw-50')}>
                    <button onClick={() => open(c.id)} className="min-w-0 flex-1 px-3 py-2 text-left">
                      <p className={cx('truncate text-sm font-semibold', active === c.id ? 'text-pw-800' : 'text-ink')}>{c.title}</p>
                      <p className="text-xs text-slate">{formatDateTime(c.updated_at)}</p>
                    </button>
                    <IconButton label="Hapus percakapan" onClick={() => setDeleting(c.id)}><Trash2 className="size-4" /></IconButton>
                  </li>
                ))}
              </ul>
            )}
      </Card>
      <section className="flex min-h-[60vh] flex-col rounded-2xl border border-line bg-white shadow-soft">
        <div className="flex-1 space-y-4 overflow-y-auto p-5 lg:max-h-[60vh]">
          {loadingMsgs ? <div className="space-y-3"><Skeleton className="h-16 w-2/3" /><Skeleton className="ml-auto h-10 w-1/2" /></div>
            : messages.length === 0 ? (
              <EmptyState icon={<Sparkles className="size-7" />} title="Hai! Aku Bizzy, bestie bisnismu ✨" description="Tanyakan apa saja tentang penjualan, stok, atau keuangan. Aku menjawab berdasarkan data yang tercatat."
                action={<div className="flex flex-wrap justify-center gap-2">{SUGGESTIONS.map((s) => <Button key={s} size="sm" variant="outline" onClick={() => send(s)}>{s}</Button>)}</div>} />
            ) : messages.map((m) => (
              <div key={m.id} className={cx('flex', m.role === 'user' ? 'justify-end' : 'justify-start')}>
                <div className={cx('max-w-[85%] rounded-2xl px-4 py-3', m.role === 'user' ? 'bg-pw-200 text-pw-900' : 'border border-line bg-white')}>
                  {m.role === 'user' ? <p className="whitespace-pre-wrap text-sm">{m.content}</p> : <Markdown text={m.content} />}
                </div>
              </div>
            ))}
          {sending && <div className="flex items-center gap-2 text-sm text-slate"><Loader2 className="size-4 animate-spin text-pw-700" /> Bizzy sedang menganalisis data…</div>}
          <div ref={endRef} />
        </div>
        {error && <p className="mx-5 mb-2 rounded-xl bg-danger-bg px-3 py-2 text-sm text-danger-fg" role="alert">{error}</p>}
        <form onSubmit={(e) => { e.preventDefault(); send() }} className="flex gap-2 border-t border-line p-4">
          <Textarea value={input} onChange={(e) => setInput(e.target.value)} rows={1} maxLength={2000} placeholder="Tulis pertanyaanmu…" className="min-h-10 resize-none"
            onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send() } }} aria-label="Pesan untuk Bizzy" />
          <Button type="submit" variant="primary" loading={sending} disabled={!input.trim()} icon={<Send className="size-4" />}>Kirim</Button>
        </form>
      </section>
      <ConfirmDialog open={!!deleting} onClose={() => setDeleting(null)} onConfirm={doDelete} destructive title="Hapus percakapan?" confirmLabel="Hapus" message="Percakapan ini akan dihapus permanen." />
    </div>
  )
}

const TOOL_MAP: Record<Exclude<Tab, 'chat'>, AiTool> = { sales: 'sales-analysis', content: 'content-generation', stock: 'stock-insights', growth: 'growth-insights' }
const STYLES = ['Friendly', 'Profesional', 'Cute & playful', 'Persuasif', 'Minimalis']

function ToolPanel({ tab }: { tab: Exclude<Tab, 'chat'> }) {
  const [reply, setReply] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const products = useAsync(() => (tab === 'content' ? api.listProducts() : Promise.resolve([])), [tab])
  const { register, handleSubmit, formState: { isSubmitting, errors } } = useForm<Record<string, string>>({
    defaultValues: { days: '30', focus: '', product: '', audience: '', platform: 'Instagram', contentType: 'Caption', style: 'Friendly' },
  })
  useEffect(() => { setReply(null); setError(null) }, [tab])

  const run = async (input: Record<string, string>) => {
    setError(null)
    try { setReply((await api.runAiTool(TOOL_MAP[tab], input)).reply) } catch (e) { setError(errorMessage(e)) }
  }
  const meta = TABS.find((t) => t.key === tab)!
  return (
    <div className="grid gap-6 lg:grid-cols-[340px_minmax(0,1fr)]">
      <Card title={meta.label} subtitle={meta.desc}>
        <form onSubmit={handleSubmit(run)} className="space-y-4" noValidate>
          {(tab === 'sales' || tab === 'growth') && (
            <Field label="Periode analisis" htmlFor="days">
              <Select id="days" {...register('days')}><option value="7">7 hari terakhir</option><option value="30">30 hari terakhir</option><option value="60">60 hari terakhir</option></Select>
            </Field>
          )}
          {tab === 'sales' && <Field label="Fokus pertanyaan (opsional)" htmlFor="focus"><Textarea id="focus" rows={2} maxLength={300} placeholder="Contoh: kenapa penjualan minggu ini turun?" {...register('focus')} /></Field>}
          {tab === 'content' && (
            <>
              <Field label="Produk" required error={errors.product?.message} htmlFor="product">
                <Input id="product" list="ai-products" invalid={!!errors.product} {...register('product', { required: 'Nama produk wajib diisi', maxLength: { value: 120, message: 'Terlalu panjang' } })} />
                <datalist id="ai-products">{products.data?.map((p) => <option key={p.id} value={p.product_name} />)}</datalist>
              </Field>
              <Field label="Target pelanggan" htmlFor="aud"><Input id="aud" placeholder="Contoh: mahasiswa, pekerja kantoran" maxLength={120} {...register('audience')} /></Field>
              <div className="grid grid-cols-2 gap-3">
                <Field label="Platform" htmlFor="plat"><Select id="plat" {...register('platform')}>{['Instagram', 'TikTok', 'WhatsApp', 'Facebook'].map((p) => <option key={p}>{p}</option>)}</Select></Field>
                <Field label="Jenis konten" htmlFor="ct"><Select id="ct" {...register('contentType')}>{['Caption', 'Ide konten', 'Slogan', 'Campaign', 'Hashtag'].map((p) => <option key={p}>{p}</option>)}</Select></Field>
              </div>
              <Field label="Gaya bahasa" htmlFor="style"><Select id="style" {...register('style')}>{STYLES.map((s) => <option key={s}>{s}</option>)}</Select></Field>
            </>
          )}
          {tab === 'stock' && <p className="text-sm text-slate">Bizzy akan memeriksa stok semua produk aktif dan kecepatan penjualannya 30 hari terakhir.</p>}
          <Button type="submit" variant="primary" className="w-full" loading={isSubmitting} icon={<Sparkles className="size-4" />}>{reply ? 'Analisis ulang' : 'Mulai analisis'}</Button>
        </form>
      </Card>
      <Card title="Hasil">
        {isSubmitting ? <div className="space-y-3"><Skeleton className="h-6 w-1/2" /><Skeleton className="h-4" /><Skeleton className="h-4 w-5/6" /><Skeleton className="h-4 w-4/6" /></div>
          : error ? <ErrorState message={error} onRetry={handleSubmit(run)} />
            : reply ? <Markdown text={reply} />
              : <EmptyState icon={<meta.icon className="size-7" />} title="Belum ada hasil" description="Isi formulir lalu klik Mulai analisis. Hasil juga tersimpan di riwayat Bizzy Chat." />}
      </Card>
    </div>
  )
}
