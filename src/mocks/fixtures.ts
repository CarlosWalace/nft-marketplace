import type { Nft } from '@/api/types'

const CATEGORIES = ['art', 'music', 'gaming', 'photography', 'collectibles', 'sports']
const COLLECTIONS = ['Neon Dreams', 'Pixel Realm', 'Echo Waves', 'Solar Frames', 'Iron Legends', 'Aqua Glyphs']
const CREATORS = ['Ana Lima', 'Bruno Costa', 'Carla Souza', 'Diego Rocha']
const WORDS = ['Aurora', 'Vortex', 'Mirage', 'Cipher', 'Nova', 'Echo', 'Prism', 'Orbit', 'Zenith']

/**
 * Geração determinística: sem Math.random, para que testes e demo
 * sempre vejam exatamente os mesmos NFTs.
 */
function buildNft(i: number): Nft {
    const basePrice = 0.05 + (i % 12) * 0.35 // 0.05 a 3.90
    const soldOut = i % 9 === 0 // alguns NFTs esgotados, para testar o cenário
    return {
        id: `nft-${i + 1}`,
        name: `${WORDS[i % WORDS.length]} #${100 + i}`,
        collection: COLLECTIONS[i % COLLECTIONS.length],
        creator: CREATORS[i % CREATORS.length],
        category: CATEGORIES[i % CATEGORIES.length],
        description: `Peça digital exclusiva da coleção ${COLLECTIONS[i % COLLECTIONS.length]}.`,
        image: `/nfts/placeholder-${(i % 6) + 1}.svg`, // trocamos pelos assets do Figma depois
        editions: [
            {
                id: `${i + 1}-standard`,
                label: 'Standard',
                price: basePrice.toFixed(2),
                available: soldOut ? 0 : 3 + (i % 5),
            },
            {
                id: `${i + 1}-rare`,
                label: 'Rare',
                price: (basePrice * 2).toFixed(2),
                available: i % 4 === 0 ? 0 : 1 + (i % 3),
            },
        ],
        version: 1,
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