import { queryOptions } from '@tanstack/react-query'
import { api } from './client'
import type { CartItem, Order, Quote } from './types'

export const favoritesKey = ['favorites'] as const
export const favoritesOptions = queryOptions({
  queryKey: favoritesKey,
  queryFn: async ({ signal }) => (await api.get<string[]>('/favorites', { signal })).data,
})

export async function setFavorite(nftId: string, favorite: boolean): Promise<string[]> {
  const { data } = favorite
    ? await api.put<string[]>(`/favorites/${nftId}`)
    : await api.delete<string[]>(`/favorites/${nftId}`)
  return data
}

export const cartKey = ['cart'] as const
export const cartOptions = queryOptions({
  queryKey: cartKey,
  queryFn: async ({ signal }) => (await api.get<CartItem[]>('/cart', { signal })).data,
})

export async function setCartItem(item: CartItem): Promise<CartItem[]> {
  const { data } = await api.put<CartItem[]>('/cart/items', item)
  return data
}

export const quoteKey = ['quote'] as const
export const quoteOptions = (coupon?: string) =>
  queryOptions({
    queryKey: [...quoteKey, coupon ?? ''],
    queryFn: async ({ signal }) =>
      (await api.post<Quote>('/cart/quote', { coupon }, { signal })).data,
    staleTime: 0,
    retry: false,
  })

export const orderOptions = (id: string) =>
  queryOptions({
    queryKey: ['orders', id],
    queryFn: async ({ signal }) => (await api.get<Order>(`/orders/${id}`, { signal })).data,
    refetchInterval: (query) => (query.state.data?.status === 'pending' ? 1000 : false),
  })

export async function createOrder(input: {
  coupon?: string
  wallet?: string
  network?: string
  idempotencyKey: string
}): Promise<Order> {
  const { data } = await api.post<Order>(
    '/orders',
    { coupon: input.coupon, wallet: input.wallet, network: input.network },
    { headers: { 'Idempotency-Key': input.idempotencyKey }, timeout: 15000 },
  )
  return data
}
