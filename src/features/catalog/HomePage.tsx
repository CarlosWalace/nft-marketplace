import { useState } from 'react'
import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { getRouteApi } from '@tanstack/react-router'
import { ChevronDown, ChevronLeft, ChevronRight, X } from 'lucide-react'
import { homeOptions } from '@/api/home'
import { facetsOptions, nftListOptions } from '@/api/nfts'
import type { NftQuery, NftTab } from '@/api/types'
import { NftCard } from './NftCard'
import { Articles } from './home/Articles'
import { FeaturedCard } from './home/FeaturedCard'
import { FiltersSidebar } from './home/FiltersSidebar'
import { Hero } from './home/Hero'
import { MobileSearch } from './home/MobileSearch'
import { Promos } from './home/Promos'

const route = getRouteApi('/')

const TABS: ReadonlyArray<readonly [NftTab | undefined, string]> = [
  [undefined, 'Todos os NFTs'],
  ['new', 'Novos lançamentos'],
  ['trending', 'Em alta'],
]

const SORTS = [
  ['recent', 'Listados recentemente'],
  ['price_asc', 'Menor preço'],
  ['price_desc', 'Maior preço'],
  ['name', 'Nome (A–Z)'],
] as const

const PAGE_SIZE = 9

/** Páginas visíveis: sempre todas (o catálogo tem poucas), com limite de segurança. */
function pageNumbers(total: number) {
  return Array.from({ length: Math.min(total, 7) }, (_, i) => i + 1)
}

export function HomePage() {
  const search = route.useSearch()
  const navigate = route.useNavigate()
  const [filtersOpen, setFiltersOpen] = useState(false)
  const home = useQuery(homeOptions)
  const facets = useQuery(facetsOptions)
  const { data, isPending, isError, error, refetch, isFetching } = useQuery({
    ...nftListOptions(search),
    placeholderData: keepPreviousData, // mantém a lista anterior enquanto carrega a nova
  })

  const hasFilters = !!(
    search.search ||
    search.category ||
    search.network ||
    search.tab ||
    search.minPrice ||
    search.maxPrice
  )

  /** Qualquer mudança de filtro volta para a página 1. */
  function update(patch: Partial<NftQuery>) {
    navigate({ search: (prev) => ({ ...prev, ...patch, page: undefined }), resetScroll: false })
  }
  function goToPage(page: number) {
    navigate({ search: (prev) => ({ ...prev, page: page > 1 ? page : undefined }), resetScroll: false })
    document.getElementById('catalogo')?.scrollIntoView({ block: 'start' })
  }

  const totalPages = data ? Math.max(1, Math.ceil(data.total / data.pageSize || PAGE_SIZE)) : 1
  const page = search.page ?? 1
  const activeTab = search.tab

  return (
    <main className="mx-auto w-full max-w-[1248px] px-6 pb-4">
      <h1 className="sr-only">Kurio, mercado de NFTs</h1>
      <MobileSearch
        key={search.search ?? ''}
        initial={search.search}
        filtersOpen={filtersOpen}
        onSearch={(term) => update({ search: term })}
        onToggleFilters={() => setFiltersOpen((o) => !o)}
      />
      {home.data && <Hero slides={home.data.hero} />}

      <div id="catalogo" className="mt-24 grid scroll-mt-6 gap-12 max-md:mt-8 max-md:gap-6 lg:grid-cols-[310px_1fr]">
        <aside id="filtros-catalogo" aria-label="Filtros" className={`space-y-6 ${filtersOpen ? '' : 'max-md:hidden'}`}>
          <FiltersSidebar
            facets={facets.data}
            category={search.category}
            network={search.network}
            minPrice={search.minPrice}
            maxPrice={search.maxPrice}
            onCategory={(category) => update({ category })}
            onNetwork={(network) => update({ network })}
            onPrice={(minPrice, maxPrice) => update({ minPrice, maxPrice })}
          />
          {home.data && <FeaturedCard initial={home.data.featured} image={home.data.featuredImage} />}
        </aside>

        <section aria-label="Catálogo" aria-busy={isFetching}>
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div role="group" aria-label="Seções do catálogo" className="flex gap-6 max-md:-mx-1 max-md:gap-4 max-md:overflow-x-auto max-md:px-1 md:flex-wrap">
              {TABS.map(([tab, label]) => (
                <button
                  key={label}
                  type="button"
                  aria-pressed={activeTab === tab}
                  onClick={() => update({ tab })}
                  className={`shrink-0 whitespace-nowrap border-b-2 py-2 text-[15px] max-md:text-[13px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand ${activeTab === tab ? 'border-brand-text text-brand-text' : 'border-transparent text-sand hover:text-cream'}`}
                >
                  {label}
                </button>
              ))}
            </div>
            <label className="relative flex items-center gap-2 text-[15px] text-sand max-md:hidden">
              Ordenar por:
              <select
                value={search.sort ?? 'recent'}
                onChange={(e) => update({ sort: e.target.value as NftQuery['sort'] })}
                className="h-9 cursor-pointer appearance-none rounded-md bg-transparent pr-7 text-[15px] text-brand-text focus-visible:outline-2 focus-visible:outline-brand"
              >
                {SORTS.map(([value, label]) => (
                  <option key={value} value={value} className="bg-surface text-cream">
                    {label}
                  </option>
                ))}
              </select>
              <ChevronDown className="pointer-events-none absolute right-1 size-4 text-brand-text" aria-hidden="true" />
            </label>
          </div>

          {search.search && (
            <p className="mt-4 flex items-center gap-2 text-sm text-sand">
              Busca:
              <button
                type="button"
                onClick={() => update({ search: undefined })}
                aria-label={`Remover busca ${search.search}`}
                className="inline-flex items-center gap-1 rounded-full bg-surface-2 px-3 py-1 text-brand-text focus-visible:outline-2 focus-visible:outline-brand"
              >
                {search.search}
                <X className="size-3" aria-hidden="true" />
              </button>
            </p>
          )}

          <p role="status" className="sr-only">
            {data ? `${data.total} ${data.total === 1 ? 'resultado' : 'resultados'}` : 'Carregando'}
          </p>

          {isError && !data ? (
            <div role="alert" className="mt-6 rounded-lg bg-surface p-6 text-cream">
              <p>Não foi possível carregar os NFTs. {error instanceof Error ? error.message : ''}</p>
              <button
                type="button"
                onClick={() => refetch()}
                className="mt-4 h-9 rounded-md bg-brand px-4 text-sm font-bold text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cream"
              >
                Tentar de novo
              </button>
            </div>
          ) : isPending ? (
            <ul aria-hidden="true" className="mt-6 grid grid-cols-2 gap-8 lg:grid-cols-3">
              {Array.from({ length: PAGE_SIZE }, (_, i) => (
                <li key={i} className="h-[360px] animate-pulse rounded-lg bg-surface" />
              ))}
            </ul>
          ) : data.items.length === 0 ? (
            <div className="mt-6 rounded-lg bg-surface p-6 text-cream">
              <p>Nenhum NFT encontrado com esses filtros.</p>
              {hasFilters && (
                <button
                  type="button"
                  onClick={() =>
                    navigate({ search: {}, resetScroll: false })
                  }
                  className="mt-4 h-9 rounded-md bg-brand px-4 text-sm font-bold text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cream"
                >
                  Limpar filtros
                </button>
              )}
            </div>
          ) : (
            <ul className={`mt-6 grid grid-cols-2 gap-8 max-md:items-start max-md:gap-x-4 max-md:gap-y-4 max-md:[&>li:nth-child(even)]:mt-8 lg:grid-cols-3 ${isFetching ? 'opacity-70' : ''}`}>
              {data.items.map((nft) => (
                <NftCard key={nft.id} nft={nft} />
              ))}
            </ul>
          )}

          {data && totalPages > 1 && (
            <nav aria-label="Paginação" className="mt-10 flex items-center justify-end gap-2">
              <p className="sr-only">
                Página {page} de {totalPages}
              </p>
              {page > 1 && (
                <button
                  type="button"
                  aria-label="Página anterior"
                  onClick={() => goToPage(page - 1)}
                  className="grid size-10 place-items-center rounded-md bg-surface text-brand-text focus-visible:outline-2 focus-visible:outline-brand"
                >
                  <ChevronLeft className="size-4" aria-hidden="true" />
                </button>
              )}
              {pageNumbers(totalPages).map((n) => (
                <button
                  key={n}
                  type="button"
                  aria-label={`Ir para a página ${n}`}
                  aria-current={n === page ? 'page' : undefined}
                  onClick={() => goToPage(n)}
                  className={`size-10 rounded-md text-[15px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand ${n === page ? 'bg-brand-text font-bold text-ink' : 'bg-surface text-brand-text hover:bg-surface-2'}`}
                >
                  {n}
                </button>
              ))}
              {page < totalPages && (
                <button
                  type="button"
                  aria-label="Próxima página"
                  onClick={() => goToPage(page + 1)}
                  className="grid size-10 place-items-center rounded-md bg-surface text-brand-text focus-visible:outline-2 focus-visible:outline-brand"
                >
                  <ChevronRight className="size-4" aria-hidden="true" />
                </button>
              )}
            </nav>
          )}
        </section>
      </div>

      {home.data && (
        <div className="mt-24 space-y-24">
          <Promos promos={home.data.promos} />
          <Articles articles={home.data.articles} />
        </div>
      )}
    </main>
  )
}
