import { queryOptions } from '@tanstack/react-query'
import { api } from './client'
import type { HomeContent } from './types'

export const homeKey = ['home'] as const

/** Conteúdo editorial da página inicial (destaque, banners e artigos). */
export const homeOptions = queryOptions({
  queryKey: homeKey,
  queryFn: async ({ signal }) => {
    const { data } = await api.get<HomeContent>('/home', { signal })
    return data
  },
})
