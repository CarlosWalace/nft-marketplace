import { queryOptions } from '@tanstack/react-query'
import { api } from './client'
import type { Wallet } from './types'

export const NETWORK_OPTIONS = [
  ['ethereum', 'Ethereum'],
  ['polygon', 'Polygon'],
  ['solana', 'Solana'],
] as const

export const WALLET_TYPE_OPTIONS = [
  ['metamask', 'MetaMask'],
  ['walletconnect', 'WalletConnect'],
  ['coinbase', 'Coinbase Wallet'],
] as const

/** Carteira como guardada pela API: o essencial (Wallet) mais os dados do formulário. */
export interface WalletRecord extends Wallet {
  walletType: string
  displayName?: string
  profileName?: string
  linked?: string // ENS ou carteira secundária (opcional)
  referral?: string
  email?: string
  ensName?: string
}

export interface PrimaryInput {
  displayName: string
  label: string // apelido da carteira
  network: string
  profileName: string
  address: string
  linked: string
  walletType: string
  referral: string
  email: string
  ensName: string
}

export type SecondaryInput =
  | { sameAsPrimary: true }
  | { sameAsPrimary?: false; label: string; network: string; address: string; walletType: string }

export const walletsKey = ['wallets'] as const

export const walletsOptions = queryOptions({
  queryKey: walletsKey,
  queryFn: async ({ signal }) => (await api.get<WalletRecord[]>('/wallets', { signal })).data,
})

export async function savePrimaryWallet(input: PrimaryInput): Promise<WalletRecord[]> {
  return (await api.put<WalletRecord[]>('/wallets/primary', input)).data
}

export async function addSecondaryWallet(input: SecondaryInput): Promise<WalletRecord[]> {
  return (await api.post<WalletRecord[]>('/wallets/secondary', input)).data
}

export async function removeSecondaryWallet(): Promise<WalletRecord[]> {
  return (await api.delete<WalletRecord[]>('/wallets/secondary')).data
}
