export type Role = 'admin' | 'staff'
export type MemberStatus = 'active' | 'inactive' | 'invited'
export type PaymentMethod = 'cash' | 'transfer' | 'qris' | 'ewallet' | 'other'
export type MovementType = 'in' | 'out' | 'adjustment' | 'sale' | 'initial'

export interface Business {
  id: string
  business_name: string
  business_type: string | null
  description: string | null
  phone: string | null
  address: string | null
  logo_url: string | null
  created_at: string
}

export interface BusinessSettings {
  business_id: string
  currency: string
  timezone: string
  receipt_footer: string | null
  low_stock_notification: boolean
}

export interface Profile {
  id: string
  full_name: string
  email: string
  avatar_url: string | null
}

export interface Session {
  user: Profile
  business: Business
  role: Role
  memberId: string
}

export interface Member {
  id: string
  user_id: string
  full_name: string
  email: string
  role: Role
  status: MemberStatus
  joined_at: string
}

export interface Category {
  id: string
  category_name: string
  description: string | null
  created_at: string
}

export interface Product {
  id: string
  category_id: string | null
  product_name: string
  sku: string
  description: string | null
  cost_price: number
  selling_price: number
  stock: number
  minimum_stock: number
  unit: string
  image_url: string | null
  is_active: boolean
  created_at: string
}

export type ProductInput = Omit<Product, 'id' | 'created_at' | 'is_active'>

export interface TransactionItem {
  id: string
  product_id: string | null
  product_name_snapshot: string
  quantity: number
  cost_price_snapshot: number
  selling_price_snapshot: number
  subtotal: number
}

export interface Transaction {
  id: string
  transaction_number: string
  staff_id: string
  staff_name: string
  subtotal: number
  discount: number
  total_amount: number
  payment_method: PaymentMethod
  paid_amount: number
  change_amount: number
  status: 'completed' | 'void'
  created_at: string
  items: TransactionItem[]
}

export interface StockMovement {
  id: string
  product_id: string
  product_name: string
  user_name: string
  movement_type: MovementType
  quantity: number
  stock_before: number
  stock_after: number
  notes: string | null
  created_at: string
}

export interface Expense {
  id: string
  expense_name: string
  category: string
  amount: number
  description: string | null
  expense_date: string
  receipt_url: string | null
  user_name: string
  created_at: string
}

export type ExpenseInput = Pick<Expense, 'expense_name' | 'category' | 'amount' | 'description' | 'expense_date' | 'receipt_url'>

export interface AiConversation {
  id: string
  title: string
  updated_at: string
}

export interface AiMessage {
  id: string
  role: 'user' | 'assistant'
  content: string
  created_at: string
}

export type AiTool = 'sales-analysis' | 'content-generation' | 'stock-insights' | 'growth-insights'

export interface DateRange {
  from: Date
  to: Date
}
