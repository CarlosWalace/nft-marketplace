import { http, HttpResponse } from 'msw'
import type { ApiError, Nft, NftQuery, Paginated } from '@/api/types'
import { getDb } from '../db'

const PAGE_SIZE = 12

/** Menor preço entre as edições (a que o catálogo exibe como "a partir de"). */
function minPrice(nft: Nft): number {
    return Math.min(...nft.editions.map((e) => Number(e.price)))
}

function notFound(message: string) {
    const body: ApiError = { code: 'not_found', message }
    return HttpResponse.json(body, { status: 404 })
}

export const nftHandlers = [
    http.get('/api/nfts', ({ request }) => {
        const params = new URL(request.url).searchParams
        const q: NftQuery = {
            search: params.get('search') ?? undefined,
            category: params.get('category') ?? undefined,
            minPrice: params.get('minPrice') ?? undefined,
            maxPrice: params.get('maxPrice') ?? undefined,
            sort: (params.get('sort') as NftQuery['sort']) ?? undefined,
            page: Math.max(1, Number(params.get('page')) || 1),
        }

        let list = [...getDb().nfts]

        if (q.search) {
            const term = q.search.toLowerCase()
            list = list.filter((n) =>
                [n.name, n.collection, n.creator].some((f) => f.toLowerCase().includes(term)),
            )
        }
        if (q.category) list = list.filter((n) => n.category === q.category)
        if (q.minPrice) list = list.filter((n) => minPrice(n) >= Number(q.minPrice))
        if (q.maxPrice) list = list.filter((n) => minPrice(n) <= Number(q.maxPrice))

        switch (q.sort) {
            case 'price_asc':
                list.sort((a, b) => minPrice(a) - minPrice(b))
                break
            case 'price_desc':
                list.sort((a, b) => minPrice(b) - minPrice(a))
                break
            case 'name':
                list.sort((a, b) => a.name.localeCompare(b.name))
                break
            case 'recent':
                list.reverse()
                break
        }

        const page = q.page ?? 1
        const start = (page - 1) * PAGE_SIZE
        const body: Paginated<Nft> = {
            items: list.slice(start, start + PAGE_SIZE),
            page,
            pageSize: PAGE_SIZE,
            total: list.length,
        }
        return HttpResponse.json(body)
    }),

    http.get('/api/nfts/:id', ({ params }) => {
        const nft = getDb().nfts.find((n) => n.id === params.id)
        return nft ? HttpResponse.json(nft) : notFound('NFT não encontrado')
    }),
]