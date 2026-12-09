import type { NetworkId, Nft } from '@/api/types'

export const NETWORK_LABELS: Record<NetworkId, string> = {
  ethereum: 'Ethereum',
  polygon: 'Polygon',
  solana: 'Solana',
}

/** Atributos de cada personagem (a imagem identifica o personagem). */
const ATTRIBUTES: Array<[string, string]> = [
  ['emerald-ape', 'Óculos, Esmeralda, Raro'],
  ['sage-nomad', 'Chapéu, Moletom roxo, Raro'],
  ['neon-vessel', 'Jaqueta clara, Gola alta, Raro'],
  ['golden-beat', 'Fones, Dourado, Raro'],
]

export const nftAttributes = (nft: Nft) =>
  ATTRIBUTES.find(([key]) => nft.image.includes(key))?.[1] ?? 'Raro'

/** "Emerald Ape #042" -> "042" */
export const nftTokenId = (nft: Nft) => nft.name.match(/#(\d+)/)?.[1] ?? nft.id
