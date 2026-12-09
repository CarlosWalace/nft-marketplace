import { useEffect, useState, type InputHTMLAttributes } from 'react'
import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { getRouteApi } from '@tanstack/react-router'
import { nftListOptions } from '@/api/nfts'
import type { NftQuery } from '@/api/types'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { NftCard } from './NftCard'

const route = getRouteApi('/')

const CATEGORIES = [
    ['art', 'Arte'],
    ['music', 'Música'],
    ['gaming', 'Games'],
    ['photography', 'Fotografia'],
    ['collectibles', 'Colecionáveis'],
    ['sports', 'Esportes'],
] as const

const SORTS = [
    ['recent', 'Mais recentes'],
    ['price_asc', 'Menor preço'],
    ['price_desc', 'Maior preço'],
    ['name', 'Nome (A–Z)'],
] as const

const selectClass = 'h-9 rounded-md border bg-transparent px-2 text-sm'

/** Input que só confirma o valor 300ms depois de parar de digitar. */
function DebouncedInput({
    value,
    onCommit,
    ...props
}: { value: string; onCommit: (value: string) => void } & Omit<
    InputHTMLAttributes<HTMLInputElement>,
    'value' | 'onChange'
>) {
    const [text, setText] = useState(value)
    const [lastValue, setLastValue] = useState(value)

    // Acompanha mudanças vindas da URL (limpar filtros, voltar/avançar do navegador)
    if (value !== lastValue) {
        setLastValue(value)
        setText(value)
    }

    useEffect(() => {
        if (text === value) return
        const timer = setTimeout(() => onCommit(text), 300)
        return () => clearTimeout(timer)
    }, [text]) // eslint-disable-line react-hooks/exhaustive-deps

    return <Input {...props} value={text} onChange={(e) => setText(e.target.value)} />
}

export function HomePage() {
    const search = route.useSearch()
    const navigate = route.useNavigate()
    const { data, isPending, isError, error, refetch, isFetching, isPlaceholderData } = useQuery({
        ...nftListOptions(search),
        placeholderData: keepPreviousData, // mantém a lista anterior enquanto carrega a nova
    })

    const hasFilters = !!(search.search || search.category || search.minPrice || search.maxPrice)

    function update(patch: Partial<NftQuery>) {
        navigate({ search: (prev) => ({ ...prev, ...patch, page: undefined }) })
    }
    function goToPage(page: number) {
        navigate({ search: (prev) => ({ ...prev, page: page > 1 ? page : undefined }) })
    }

    const totalPages = data ? Math.max(1, Math.ceil(data.total / data.pageSize)) : 1
    const page = search.page ?? 1

    return (
        <main className="mx-auto max-w-6xl p-6">
            <h1 className="mb-4 text-2xl font-bold">Explorar NFTs</h1>

            <form
                role="search"
                onSubmit={(e) => e.preventDefault()}
                className="mb-6 flex flex-wrap items-end gap-3"
            >
                <label className="flex flex-col gap-1 text-sm">
                    Buscar
                    <DebouncedInput
                        type="search"
                        placeholder="Nome, coleção ou criador"
                        value={search.search ?? ''}
                        onCommit={(v) => update({ search: v || undefined })}
                        className="w-64"
                    />
                </label>

                <label className="flex flex-col gap-1 text-sm">
                    Categoria
                    <select
                        className={selectClass}
                        value={search.category ?? ''}
                        onChange={(e) => update({ category: e.target.value || undefined })}
                    >
                        <option value="">Todas</option>
                        {CATEGORIES.map(([value, label]) => (
                            <option key={value} value={value}>
                                {label}
                            </option>
                        ))}
                    </select>
                </label>

                <label className="flex flex-col gap-1 text-sm">
                    Preço mín. (ETH)
                    <DebouncedInput
                        type="number"
                        min="0"
                        step="0.01"
                        inputMode="decimal"
                        value={search.minPrice ?? ''}
                        onCommit={(v) => update({ minPrice: v || undefined })}
                        className="w-28"
                    />
                </label>

                <label className="flex flex-col gap-1 text-sm">
                    Preço máx. (ETH)
                    <DebouncedInput
                        type="number"
                        min="0"
                        step="0.01"
                        inputMode="decimal"
                        value={search.maxPrice ?? ''}
                        onCommit={(v) => update({ maxPrice: v || undefined })}
                        className="w-28"
                    />
                </label>

                <label className="flex flex-col gap-1 text-sm">
                    Ordenar
                    <select
                        className={selectClass}
                        value={search.sort ?? 'recent'}
                        onChange={(e) => update({ sort: e.target.value as NftQuery['sort'] })}
                    >
                        {SORTS.map(([value, label]) => (
                            <option key={value} value={value}>
                                {label}
                            </option>
                        ))}
                    </select>
                </label>

                {hasFilters && (
                    <Button type="button" variant="outline" onClick={() => navigate({ search: {} })}>
                        Limpar filtros
                    </Button>
                )}
            </form>

            {isPending && (
                <ul className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4" aria-busy="true">
                    {Array.from({ length: 8 }, (_, i) => (
                        <li key={i} className="aspect-[3/4] animate-pulse rounded-xl bg-white/10" />
                    ))}
                </ul>
            )}

            {isError && (
                <div role="alert" className="rounded-lg border border-red-600 p-4">
                    <p className="mb-3">Não foi possível carregar os NFTs: {error.message}</p>
                    <Button onClick={() => refetch()}>Tentar de novo</Button>
                </div>
            )}

            {data && (
                <>
                    <p aria-live="polite" className="mb-3 text-sm opacity-70">
                        {data.total} resultado(s){isFetching && isPlaceholderData ? ' · atualizando…' : ''}
                    </p>

                    {data.items.length === 0 ? (
                        <div className="rounded-lg border p-6 text-center">
                            <p className="mb-3">Nenhum NFT encontrado com esses filtros.</p>
                            <Button variant="outline" onClick={() => navigate({ search: {} })}>
                                Limpar filtros
                            </Button>
                        </div>
                    ) : (
                        <ul className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
                            {data.items.map((nft) => (
                                <NftCard key={nft.id} nft={nft} />
                            ))}
                        </ul>
                    )}

                    {totalPages > 1 && (
                        <nav aria-label="Paginação" className="mt-6 flex items-center justify-center gap-4">
                            <Button variant="outline" disabled={page <= 1} onClick={() => goToPage(page - 1)}>
                                Anterior
                            </Button>
                            <span className="text-sm">
                                Página {page} de {totalPages}
                            </span>
                            <Button
                                variant="outline"
                                disabled={page >= totalPages}
                                onClick={() => goToPage(page + 1)}
                            >
                                Próxima
                            </Button>
                        </nav>
                    )}
                </>
            )}
        </main>
    )
}