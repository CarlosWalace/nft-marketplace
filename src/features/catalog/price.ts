import type { Nft } from '@/api/types'
import { parseEth } from '@/lib/eth'

export const isSoldOut = (nft: Nft) => nft.editions.every((e) => e.available === 0)

/** Menor preço entre as edições disponíveis (ou entre todas, se esgotado). */
export function lowestPrice(nft: Nft): string {
    const pool = nft.editions.filter((e) => e.available > 0)
    const editions = pool.length ? pool : nft.editions
    return editions.reduce((min, e) => (parseEth(e.price) < parseEth(min.price) ? e : min)).price
}