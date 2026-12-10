import type { Profile } from '@/api/profile'
import type { CartItem, Nft, Order, User, Wallet } from '@/api/types'
import { seedNfts, seedUsers } from './fixtures'

export interface StoredUser extends User {
  passwordHash: string // nunca a senha em claro
}

export interface StoredOrder extends Order {
  userId: string
  idempotencyKey: string
  fingerprint: string // conteúdo do pedido, para detectar chave reutilizada com conteúdo diferente
}

export interface DbState {
  nfts: Nft[]
  users: StoredUser[]
  sessions: Record<string, { userId: string; expiresAt: number }> // token -> sessão
  favorites: Record<string, string[]> // userId -> ids de NFTs
  carts: Record<string, CartItem[]> // dono do carrinho -> itens
  wallets: Record<string, Wallet[]> // userId -> carteiras
  orders: StoredOrder[]
  profiles?: Record<string, Profile> // userId -> perfil do colecionador (ausente em bancos antigos)
}

const STORAGE_KEY = 'nft-mock-db-v2'

export async function hashPassword(password: string): Promise<string> {
  const data = new TextEncoder().encode(password)
  const digest = await crypto.subtle.digest('SHA-256', data)
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('')
}

async function createSeed(): Promise<DbState> {
  const users = await Promise.all(
    seedUsers.map(async ({ password, ...user }) => ({
      ...user,
      passwordHash: await hashPassword(password),
    })),
  )
  return {
    nfts: structuredClone(seedNfts),
    users,
    sessions: {},
    favorites: {},
    carts: {},
    wallets: {},
    orders: [],
  }
}

let state: DbState | null = null

/** Chamar uma vez, antes de iniciar o MSW. */
export async function initDb(): Promise<void> {
  const raw = localStorage.getItem(STORAGE_KEY)
  if (raw) {
    try {
      state = JSON.parse(raw) as DbState
      return
    } catch {
      // armazenamento corrompido: cai no seed
    }
  }
  state = await createSeed()
  saveDb()
}

export function getDb(): DbState {
  if (!state) throw new Error('Mock DB não inicializado: chame initDb() antes.')
  return state
}

export function saveDb(): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
}

/** Volta integralmente ao cenário conhecido. */
export async function resetDb(): Promise<void> {
  state = await createSeed()
  saveDb()
}
