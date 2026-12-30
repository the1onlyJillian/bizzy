// Penyimpanan mode demo: seluruh "database" disimpan di localStorage browser.
// Hanya untuk mencoba aplikasi tanpa Supabase — bukan untuk data produksi.
import type { AiMessage, Business, BusinessSettings, Category, MemberStatus, MovementType, PaymentMethod, Product, Role } from '../../types'

export interface DUser { id: string; email: string; full_name: string; avatar_url: string | null; password_hash: string; salt: string }
export interface DMember { id: string; business_id: string; user_id: string; role: Role; status: MemberStatus; joined_at: string }
export interface DItem { id: string; product_id: string | null; product_name_snapshot: string; quantity: number; cost_price_snapshot: number; selling_price_snapshot: number; subtotal: number }
export interface DTransaction {
  id: string; business_id: string; transaction_number: string; staff_id: string; subtotal: number; discount: number; total_amount: number
  payment_method: PaymentMethod; paid_amount: number; change_amount: number; status: 'completed' | 'void'; client_request_id: string | null
  created_at: string; items: DItem[]
}
export interface DMovement { id: string; business_id: string; product_id: string; user_id: string | null; movement_type: MovementType; quantity: number; stock_before: number; stock_after: number; notes: string | null; created_at: string }
export interface DExpense { id: string; business_id: string; user_id: string; expense_name: string; category: string; amount: number; description: string | null; expense_date: string; receipt_url: string | null; created_at: string }
export interface DConversation { id: string; business_id: string; user_id: string; title: string; created_at: string; updated_at: string }

export interface DemoDB {
  version: number
  users: DUser[]
  businesses: Business[]
  members: DMember[]
  settings: BusinessSettings[]
  categories: (Category & { business_id: string })[]
  products: (Product & { business_id: string })[]
  transactions: DTransaction[]
  movements: DMovement[]
  expenses: DExpense[]
  conversations: DConversation[]
  messages: (AiMessage & { conversation_id: string })[]
  resetTokens: { token: string; user_id: string; expires: number }[]
}

const KEY = 'bizzy-demo-db-v1'
export const SESSION_KEY = 'bizzy-demo-session'

let memory: DemoDB | null = null

export function loadDb(): DemoDB | null {
  if (memory) return memory
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) memory = JSON.parse(raw)
  } catch { /* storage tidak tersedia */ }
  return memory
}

export function saveDb(db: DemoDB) {
  memory = db
  try {
    localStorage.setItem(KEY, JSON.stringify(db))
  } catch {
    throw new Error('Penyimpanan browser penuh. Hapus beberapa gambar produk atau reset data demo.')
  }
}

export function resetDb() {
  memory = null
  try { localStorage.removeItem(KEY); localStorage.removeItem(SESSION_KEY) } catch { /* abaikan */ }
}

export const uid = () => crypto.randomUUID()

export async function hashPassword(password: string, salt: string) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(salt + ':' + password))
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('')
}
