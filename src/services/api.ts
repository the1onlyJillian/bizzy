import type {
  AiConversation, AiMessage, AiTool, Business, BusinessSettings, Category, Expense, ExpenseInput, Member,
  PaymentMethod, Product, ProductInput, Profile, Session, StockMovement, Transaction,
} from '../types'
import { isSupabaseConfigured } from '../lib/supabase'
import { localApi } from './demo/localApi'
import { supabaseApi } from './supabaseApi'

export interface SignUpInput { fullName: string; email: string; password: string; businessName: string; businessType?: string }
export interface SaleInput {
  items: { productId: string; quantity: number }[]
  paymentMethod: PaymentMethod
  paidAmount: number
  discount: number
  clientRequestId: string
}
export interface TxQuery { from?: Date; to?: Date; staffId?: string; mine?: boolean; limit?: number }
export interface StockAdjustInput { productId: string; type: 'in' | 'out' | 'adjustment'; quantity: number; notes: string }
export interface StaffInput { fullName: string; email: string; password?: string }

/**
 * Kontrak lapisan data BIZZY. Dua implementasi:
 * - supabaseApi: produksi (Supabase Auth, PostgreSQL + RLS, RPC, Edge Functions)
 * - localApi: mode demo di browser (localStorage) yang meniru aturan RLS yang sama
 */
export interface Api {
  mode: 'supabase' | 'demo'
  // Auth
  getSession(): Promise<Session | null>
  signIn(email: string, password: string): Promise<Session>
  signUp(input: SignUpInput): Promise<{ session: Session | null; needsEmailConfirmation: boolean }>
  signOut(): Promise<void>
  requestPasswordReset(email: string): Promise<{ demoResetLink?: string }>
  resetPassword(newPassword: string, token?: string): Promise<void>
  onAuthStateChange(cb: (event: string) => void): () => void
  // Bisnis & profil
  updateBusiness(patch: Partial<Omit<Business, 'id' | 'created_at'>>): Promise<Business>
  getSettings(): Promise<BusinessSettings>
  updateSettings(patch: Partial<Omit<BusinessSettings, 'business_id'>>): Promise<BusinessSettings>
  updateProfile(patch: Partial<Pick<Profile, 'full_name' | 'avatar_url'>>): Promise<Profile>
  changePassword(newPassword: string): Promise<void>
  // Kategori
  listCategories(): Promise<Category[]>
  createCategory(input: { category_name: string; description: string | null }): Promise<Category>
  updateCategory(id: string, input: { category_name: string; description: string | null }): Promise<Category>
  deleteCategory(id: string): Promise<void>
  // Produk
  listProducts(opts?: { includeInactive?: boolean }): Promise<Product[]>
  createProduct(input: ProductInput): Promise<Product>
  updateProduct(id: string, input: Omit<ProductInput, 'stock'>): Promise<Product>
  setProductActive(id: string, active: boolean): Promise<void>
  uploadProductImage(file: File): Promise<string>
  // Stok
  adjustStock(input: StockAdjustInput): Promise<number>
  listStockMovements(opts?: { productId?: string }): Promise<StockMovement[]>
  // Transaksi
  createSale(input: SaleInput): Promise<Transaction>
  listTransactions(q?: TxQuery): Promise<Transaction[]>
  // Pengeluaran
  listExpenses(q?: { from?: Date; to?: Date }): Promise<Expense[]>
  createExpense(input: ExpenseInput): Promise<Expense>
  updateExpense(id: string, input: ExpenseInput): Promise<Expense>
  deleteExpense(id: string): Promise<void>
  // Staff
  listMembers(): Promise<Member[]>
  inviteStaff(input: StaffInput): Promise<void>
  setMemberStatus(memberId: string, status: 'active' | 'inactive'): Promise<void>
  // AI (admin)
  listConversations(): Promise<AiConversation[]>
  getMessages(conversationId: string): Promise<AiMessage[]>
  deleteConversation(conversationId: string): Promise<void>
  sendChat(message: string, conversationId: string | null): Promise<{ reply: string; conversationId: string }>
  runAiTool(tool: AiTool, input: Record<string, string>): Promise<{ reply: string; conversationId: string }>
}

export const api: Api = isSupabaseConfigured ? supabaseApi : localApi
