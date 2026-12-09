import { queryOptions } from '@tanstack/react-query'
import { api } from './client'
import type { Facets, Nft, NftQuery, Paginated } from './types'

/** Remove parâmetros vazios para a chave de cache e a URL ficarem estáveis. */
function cleanParams(query: NftQuery): NftQuery {
  return Object.fromEntries(
    Object.entries(query).filter(([, v]) => v !== undefined && v !== ''),
  )
}

export const nftKeys = {
  all: ['nfts'] as const,
  list: (query: NftQuery) => ['nfts', 'list', cleanParams(query)] as const,
  detail: (id: string) => ['nfts', 'detail', id] as const,
  facets: ['nfts', 'facets'] as const,
}

export const nftListOptions = (query: NftQuery) =>
  queryOptions({
    queryKey: nftKeys.list(query),
    // `signal` permite ao Query cancelar a requisição quando os filtros mudam
    queryFn: async ({ signal }) => {
      const { data } = await api.get<Paginated<Nft>>('/nfts', {
        params: cleanParams(query),
        signal,
      })
      return data
    },
  })

export const nftDetailOptions = (id: string) =>
  queryOptions({
    queryKey: nftKeys.detail(id),
    queryFn: async ({ signal }) => {
      const { data } = await api.get<Nft>(`/nfts/${id}`, { signal })
      return data
    },
  })

/** Categorias, redes e limites de preço (com contagens) para a barra lateral. */
export const facetsOptions = queryOptions({
  queryKey: nftKeys.facets,
  queryFn: async ({ signal }) => {
    const { data } = await api.get<Facets>('/facets', { signal })
    return data
  },
})
