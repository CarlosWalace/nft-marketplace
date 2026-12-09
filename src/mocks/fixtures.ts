import type { NetworkId, Nft } from '@/api/types'

/** [id, rótulo]. Os rótulos viajam para a interface pela API (/api/facets). */
export const CATEGORIES = [
  ['digital-art', 'Arte digital'],
  ['photography', 'Fotografia'],
  ['music', 'Música'],
  ['art-3d', 'Arte 3D'],
  ['collectibles', 'Colecionáveis'],
  ['generative', 'Generativa'],
  ['games', 'Jogos'],
  ['subscriptions', 'Assinaturas'],
  ['utility', 'Utilidade'],
] as const

export const NETWORKS: ReadonlyArray<readonly [NetworkId, string]> = [
  ['ethereum', 'Ethereum'],
  ['polygon', 'Polygon'],
  ['solana', 'Solana'],
]

const COLLECTIONS = ['Neon Dreams', 'Pixel Realm', 'Echo Waves', 'Solar Frames', 'Iron Legends', 'Aqua Glyphs']
const CREATORS = ['Ana Lima', 'Bruno Costa', 'Carla Souza', 'Diego Rocha']

/** Os quatro personagens do Figma; cada um tem uma família de nomes. */
const CHARACTERS = [
  { noun: 'Ape', image: 'emerald-ape', adjectives: ['Emerald', 'Cosmic', 'Crimson'] },
  { noun: 'Nomad', image: 'sage-nomad', adjectives: ['Sage', 'Violet', 'Azure'] },
  { noun: 'Vessel', image: 'neon-vessel', adjectives: ['Neon', 'Ivory', 'Cobalt'] },
  { noun: 'Beat', image: 'golden-beat', adjectives: ['Golden', 'Amber', 'Solar'] },
] as const

/** Preço da edição Standard (a Rare custa o dobro). O NFT 2 custa 0.40, usado nos testes. */
const PRICES = [1.19, 0.4, 1.99, 1.29, 1.39, 1.79, 0.99, 0.39, 0.89, 1.49, 0.59, 2.49]

/**
 * Geração determinística: sem Math.random, para que testes e demo
 * sempre vejam exatamente os mesmos NFTs.
 */
function buildNft(i: number): Nft {
  const character = CHARACTERS[i % CHARACTERS.length]
  const adjective = character.adjectives[Math.floor(i / CHARACTERS.length) % 3]
  const base = PRICES[i % PRICES.length]
  const soldOut = i % 11 === 0 // alguns NFTs esgotados, para testar o cenário
  const discounted = i % 5 === 2 // alguns com preço anterior (promoção)
  const number = String(((i + 1) * 97) % 1000).padStart(3, '0')
  const collection = COLLECTIONS[i % COLLECTIONS.length]

  return {
    id: `nft-${i + 1}`,
    name: `${adjective} ${character.noun} #${number}`,
    collection,
    creator: CREATORS[i % CREATORS.length],
    category: CATEGORIES[i % CATEGORIES.length][0],
    network: NETWORKS[Math.floor(i / 3) % NETWORKS.length][0],
    description: `Peça digital exclusiva da coleção ${collection}.`,
    image: `/nfts/${character.image}.webp`,
    editions: [
      {
        id: `${i + 1}-standard`,
        label: 'Standard',
        price: base.toFixed(2),
        originalPrice: discounted ? (base * 1.15).toFixed(2) : undefined,
        available: soldOut ? 0 : 3 + (i % 5),
      },
      {
        id: `${i + 1}-rare`,
        label: 'Rare',
        price: (base * 2).toFixed(2),
        available: i % 4 === 0 ? 0 : 1 + (i % 3),
      },
    ],
    version: 1,
    listedAt: i,
    trending: i % 3 === 0,
  }
}

export const seedNfts: Nft[] = Array.from({ length: 36 }, (_, i) => buildNft(i))

/**
 * Usuários fictícios. A senha só existe aqui para o seed:
 * o db.ts guarda apenas o hash, nunca a senha em claro.
 */
export const seedUsers = [
  { id: 'user-1', name: 'Alice Demo', email: 'alice@demo.test', password: 'Senha@123' },
  { id: 'user-2', name: 'Bruno Demo', email: 'bruno@demo.test', password: 'Senha@456' },
]
