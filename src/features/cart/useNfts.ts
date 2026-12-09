import { useQueries } from '@tanstack/react-query'
import { nftDetailOptions } from '@/api/nfts'
import type { Nft } from '@/api/types'

/** Carrega os NFTs citados (carrinho, recibo) e devolve um mapa id -> NFT. */
export function useNfts(ids: string[]): Record<string, Nft> {
    const unique = [...new Set(ids)]
    const results = useQueries({ queries: unique.map((id) => nftDetailOptions(id)) })
    const map: Record<string, Nft> = {}
    for (const result of results) {
        if (result.data) map[result.data.id] = result.data
    }
    return map
}