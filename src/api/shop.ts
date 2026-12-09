import { queryOptions } from '@tanstack/react-query'
import { api } from './client'
import type { CartItem } from './types'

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