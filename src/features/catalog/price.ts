import type { Nft } from '@/api/types'
import { parseEth } from '@/lib/eth'

export const isSoldOut = (nft: Nft) => nft.editions.every((e) => e.available === 0)

/** Edição mais barata entre as disponíveis (ou entre todas, se esgotado). */
export function lowestEdition(nft: Nft) {
  const pool = nft.editions.filter((e) => e.available > 0)
  const editions = pool.length ? pool : nft.editions
  return editions.reduce((min, e) => (parseEth(e.price) < parseEth(min.price) ? e : min))
}

/** Menor preço entre as edições disponíveis. */
export const lowestPrice = (nft: Nft): string => lowestEdition(nft).price

/** "0.40" -> "0,40" (formato brasileiro, para os rótulos do Figma). */
export const brl = (eth: string) => eth.replace('.', ',')
