import { askAI, buildSnapshot, enforceDailyLimit, HttpError, json, requireAdmin, saveExchange, serve } from '../_shared/core.ts'

// Bizzy Chat: percakapan multi-turn berbasis data bisnis aktual.
serve(async (req) => {
  const ctx = await requireAdmin(req)
  const body = await req.json().catch(() => ({}))
  const message = String(body.message ?? '').trim()
  const conversationId: string | null = body.conversationId ?? null
  if (!message) throw new HttpError(400, 'Pertanyaan tidak boleh kosong.')
  if (message.length > 2000) throw new HttpError(400, 'Pertanyaan terlalu panjang (maks. 2000 karakter).')
  await enforceDailyLimit(ctx)

  let history: { role: 'user' | 'assistant'; content: string }[] = []
  if (conversationId) {
    // RLS memastikan hanya percakapan milik admin ini yang terbaca
    const { data, error } = await ctx.supabase.from('ai_messages').select('role, content')
      .eq('conversation_id', conversationId).order('created_at', { ascending: false }).limit(30)
    if (error) throw new HttpError(404, 'Percakapan tidak ditemukan.')
    // 30 pesan terbaru, dikembalikan ke urutan kronologis
    history = (data as typeof history).reverse()
  }
  history.push({ role: 'user', content: message })

  const snapshot = await buildSnapshot(ctx, 30)
  const reply = await askAI(snapshot, history)
  const id = await saveExchange(ctx, conversationId, message, message, reply)
  return json({ reply, conversationId: id })
})
