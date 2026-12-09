import { http, HttpResponse, type DefaultBodyType, type PathParams } from 'msw'
import type { ApiError, FacetOption, Facets, Nft, NftQuery, Paginated } from '@/api/types'
import { formatEth, parseEth } from '@/lib/eth'
import { getDb } from '../db'
import { CATEGORIES, NETWORKS } from '../fixtures'

const PAGE_SIZE = 9
const NEW_FROM = 24 // "Novos lançamentos": os 12 NFTs listados por último
const SORTS: ReadonlyArray<NonNullable<NftQuery['sort']>> = ['price_asc', 'price_desc', 'name', 'recent']

/** Menor preço entre as edições (o que o catálogo usa para filtrar e ordenar). */
function lowest(nft: Nft): bigint {
  return nft.editions.map((e) => parseEth(e.price)).reduce((a, b) => (a < b ? a : b))
}

const compare = (a: bigint, b: bigint) => (a < b ? -1 : a > b ? 1 : 0)

/** Aceita só decimais simples ("0.5"); qualquer outra coisa é ignorada. */
function parsePrice(value: string | null): bigint | null {
  return value && /^\d+(\.\d+)?$/.test(value) ? parseEth(value) : null
}

function notFound(message: string) {
  const body: ApiError = { code: 'not_found', message }
  return HttpResponse.json(body, { status: 404 })
}

export const nftHandlers = [
  http.get<PathParams, DefaultBodyType, DefaultBodyType>('/api/nfts', ({ request }) => {
    const params = new URL(request.url).searchParams
    const search = params.get('search')?.trim().toLowerCase()
    const category = params.get('category')
    const network = params.get('network')
    const tab = params.get('tab')
    const min = parsePrice(params.get('minPrice'))
    const max = parsePrice(params.get('maxPrice'))
    const sortParam = params.get('sort') as NftQuery['sort']
    const sort = SORTS.includes(sortParam as never) ? sortParam : 'recent'
    const page = Math.max(1, Math.floor(Number(params.get('page'))) || 1)

    let list = [...getDb().nfts]

    if (search) {
      list = list.filter((n) =>
        [n.name, n.collection, n.creator].some((f) => f.toLowerCase().includes(search)),
      )
    }
    if (category) list = list.filter((n) => n.category === category)
    if (network) list = list.filter((n) => n.network === network)
    if (tab === 'new') list = list.filter((n) => n.listedAt >= NEW_FROM)
    if (tab === 'trending') list = list.filter((n) => n.trending)
    if (min !== null) list = list.filter((n) => lowest(n) >= min)
    if (max !== null) list = list.filter((n) => lowest(n) <= max)

    switch (sort) {
      case 'price_asc':
        list.sort((a, b) => compare(lowest(a), lowest(b)))
        break
      case 'price_desc':
        list.sort((a, b) => compare(lowest(b), lowest(a)))
        break
      case 'name':
        list.sort((a, b) => a.name.localeCompare(b.name))
        break
      default:
        list.sort((a, b) => b.listedAt - a.listedAt)
    }

    const start = (page - 1) * PAGE_SIZE
    const body: Paginated<Nft> = {
      items: list.slice(start, start + PAGE_SIZE),
      page,
      pageSize: PAGE_SIZE,
      total: list.length,
    }
    return HttpResponse.json(body)
  }),

  /** Opções de filtro com contagens e os limites do controle de preço. */
  http.get<PathParams, DefaultBodyType, DefaultBodyType>('/api/facets', () => {
    const nfts = getDb().nfts
    const options = (list: ReadonlyArray<readonly [string, string]>, pick: (n: Nft) => string): FacetOption[] =>
      list.map(([id, label]) => ({ id, label, count: nfts.filter((n) => pick(n) === id).length }))

    const prices = nfts.map(lowest)
    const body: Facets = {
      categories: options(CATEGORIES, (n) => n.category),
      networks: options(NETWORKS, (n) => n.network),
      price: {
        min: formatEth(prices.reduce((a, b) => (a < b ? a : b))),
        max: formatEth(prices.reduce((a, b) => (a > b ? a : b))),
      },
    }
    return HttpResponse.json(body)
  }),

  http.get<PathParams, DefaultBodyType, DefaultBodyType>('/api/nfts/:id', ({ params }) => {
    const nft = getDb().nfts.find((n) => n.id === params.id)
    return nft ? HttpResponse.json(nft) : notFound('NFT não encontrado')
  }),
]
