import { http, HttpResponse, type DefaultBodyType, type PathParams } from 'msw'
import type { PrimaryInput, SecondaryInput, WalletRecord } from '@/api/wallets'
import type { ApiError } from '@/api/types'
import { getDb, saveDb } from '../db'
import { getSessionUser, unauthorized } from '../session'

const NETWORKS = ['ethereum', 'polygon', 'solana']
const TYPES = ['metamask', 'walletconnect', 'coinbase']

function failure(fields: Record<string, string>) {
  const error: ApiError = { code: 'validation', message: 'Dados inválidos.', fields }
  return HttpResponse.json(error, { status: 422 })
}

const listOf = (userId: string) => (getDb().wallets[userId] ?? []) as WalletRecord[]

function store(userId: string, list: WalletRecord[]) {
  getDb().wallets[userId] = list
  saveDb()
  return HttpResponse.json(list)
}

export const walletHandlers = [
  http.get<PathParams, DefaultBodyType, DefaultBodyType>('/api/wallets', ({ request }) => {
    const user = getSessionUser(request)
    return user ? HttpResponse.json(listOf(user.id)) : unauthorized()
  }),

  http.put<PathParams, Partial<PrimaryInput>, DefaultBodyType>('/api/wallets/primary', async ({ request }) => {
    const user = getSessionUser(request)
    if (!user) return unauthorized()
    const b = await request.json()
    const v = {
      displayName: b.displayName?.trim() ?? '',
      label: b.label?.trim() ?? '',
      network: b.network ?? '',
      profileName: b.profileName?.trim() ?? '',
      address: b.address?.trim() ?? '',
      linked: b.linked?.trim() ?? '',
      walletType: b.walletType ?? '',
      referral: b.referral?.trim() ?? '',
      email: b.email?.trim().toLowerCase() ?? '',
      ensName: b.ensName?.trim().toLowerCase() ?? '',
    }

    const fields: Record<string, string> = {}
    if (!v.displayName) fields.displayName = 'Informe o nome de exibição.'
    if (!v.label) fields.label = 'Informe o apelido da carteira.'
    if (!NETWORKS.includes(v.network)) fields.network = 'Selecione uma rede.'
    if (!v.profileName) fields.profileName = 'Informe o nome do perfil.'
    if (!v.address) fields.address = 'Informe o endereço da carteira.'
    if (!TYPES.includes(v.walletType)) fields.walletType = 'Selecione uma carteira.'
    if (!v.referral) fields.referral = 'Informe o código de indicação.'
    if (!/^\S+@\S+\.\S+$/.test(v.email)) fields.email = 'E-mail inválido.'
    if (!v.ensName) fields.ensName = 'Informe seu nome ENS.'
    if (Object.keys(fields).length) return failure(fields)

    const list = listOf(user.id)
    const secondary = list.find((w) => !w.primary)
    if (secondary && secondary.address === v.address) {
      return failure({ address: 'Este endereço já está na carteira secundária.' })
    }
    const previous = list.find((w) => w.primary)
    const primary: WalletRecord = { id: previous?.id ?? `wallet-${crypto.randomUUID().slice(0, 8)}`, primary: true, ...v }
    return store(user.id, [primary, ...list.filter((w) => !w.primary)])
  }),

  http.post<PathParams, SecondaryInput, DefaultBodyType>('/api/wallets/secondary', async ({ request }) => {
    const user = getSessionUser(request)
    if (!user) return unauthorized()
    const b = await request.json()
    const list = listOf(user.id)
    const primary = list.find((w) => w.primary)
    if (list.some((w) => !w.primary)) return failure({ general: 'Você já tem uma carteira secundária. Remova-a antes de adicionar outra.' })

    let secondary: WalletRecord
    if (b.sameAsPrimary) {
      if (!primary) return failure({ general: 'Salve a carteira principal antes de duplicá-la.' })
      secondary = { ...primary, id: `wallet-${crypto.randomUUID().slice(0, 8)}`, primary: false }
    } else {
      const fields: Record<string, string> = {}
      const label = b.label?.trim() ?? ''
      const address = b.address?.trim() ?? ''
      if (!label) fields.label = 'Informe o apelido da carteira.'
      if (!NETWORKS.includes(b.network)) fields.network = 'Selecione uma rede.'
      if (!address) fields.address = 'Informe o endereço da carteira.'
      else if (primary && primary.address === address) fields.address = 'Este endereço já é o da carteira principal.'
      if (!TYPES.includes(b.walletType)) fields.walletType = 'Selecione uma carteira.'
      if (Object.keys(fields).length) return failure(fields)
      secondary = { id: `wallet-${crypto.randomUUID().slice(0, 8)}`, primary: false, label, address, network: b.network, walletType: b.walletType }
    }
    return store(user.id, [...list, secondary])
  }),

  http.delete<PathParams, DefaultBodyType, DefaultBodyType>('/api/wallets/secondary', ({ request }) => {
    const user = getSessionUser(request)
    if (!user) return unauthorized()
    return store(user.id, listOf(user.id).filter((w) => w.primary))
  }),
]
