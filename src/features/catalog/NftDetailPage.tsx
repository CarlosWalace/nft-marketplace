import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { getRouteApi, Link, useNavigate, useRouterState } from '@tanstack/react-router'
import { sessionOptions } from '@/api/auth'
import { ApiRequestError } from '@/api/client'
import { nftDetailOptions } from '@/api/nfts'
import { cartKey, cartOptions, setCartItem } from '@/api/shop'
import type { Nft } from '@/api/types'
import { Button } from '@/components/ui/button'
import { FavoriteButton } from '@/features/favorites/FavoriteButton'

const route = getRouteApi('/nft/$id')

export function NftDetailPage() {
    const { id } = route.useParams()
    const { data: nft, isPending, isError, error, refetch } = useQuery(nftDetailOptions(id))

    if (isPending) {
        return (
            <main className="mx-auto max-w-4xl p-6" aria-busy="true">
                <div className="h-96 animate-pulse rounded-xl bg-white/10" />
            </main>
        )
    }

    if (isError) {
        const notFound = error instanceof ApiRequestError && error.code === 'not_found'
        return (
            <main className="mx-auto max-w-4xl p-6">
                <div role="alert" className="rounded-lg border p-6">
                    <p className="mb-3">{notFound ? 'Este NFT não existe.' : error.message}</p>
                    {!notFound && (
                        <Button className="mr-3" onClick={() => refetch()}>
                            Tentar de novo
                        </Button>
                    )}
                    <Link to="/" className="underline">
                        Voltar ao catálogo
                    </Link>
                </div>
            </main>
        )
    }

    return <NftDetail nft={nft} />
}

function NftDetail({ nft }: { nft: Nft }) {
    const queryClient = useQueryClient()
    const navigate = useNavigate()
    const href = useRouterState({ select: (s) => s.location.href })
    const { data: user } = useQuery(sessionOptions)
    const { data: cart = [] } = useQuery({ ...cartOptions, enabled: !!user })

    const firstAvailable = nft.editions.find((e) => e.available > 0) ?? nft.editions[0]
    const [editionId, setEditionId] = useState(firstAvailable.id)
    const [quantity, setQuantity] = useState(1)

    const edition = nft.editions.find((e) => e.id === editionId) ?? firstAvailable
    const soldOut = edition.available === 0
    const qty = Math.min(quantity, Math.max(edition.available, 1))
    const inCart = cart.find((i) => i.nftId === nft.id && i.editionId === edition.id)?.quantity ?? 0

    const addMutation = useMutation({
        mutationFn: () => setCartItem({ nftId: nft.id, editionId: edition.id, quantity: inCart + qty }),
        onSuccess: (items) => queryClient.setQueryData(cartKey, items),
    })

    function addToCart() {
        if (!user) {
            navigate({ to: '/login', search: { redirect: href } })
            return
        }
        addMutation.mutate()
    }

    return (
        <main className="mx-auto grid max-w-4xl gap-8 p-6 md:grid-cols-2">
            <div className="relative">
                <img src={nft.image} alt={nft.name} className="aspect-square w-full rounded-xl object-cover" />
                <div className="absolute right-3 top-3">
                    <FavoriteButton nftId={nft.id} name={nft.name} />
                </div>
            </div>

            <section>
                <Link to="/" className="text-sm underline">
                    ← Catálogo
                </Link>
                <h1 className="mt-2 text-3xl font-bold">{nft.name}</h1>
                <p className="opacity-70">
                    {nft.collection} · por {nft.creator}
                </p>
                <p className="mt-4">{nft.description}</p>

                <fieldset className="mt-6">
                    <legend className="mb-2 text-sm font-semibold">Edição</legend>
                    <div className="flex flex-col gap-2">
                        {nft.editions.map((e) => (
                            <label
                                key={e.id}
                                className={`flex items-center justify-between rounded-lg border p-3 ${e.available === 0 ? 'opacity-50' : ''}`}
                            >
                                <span className="flex items-center gap-2">
                                    <input
                                        type="radio"
                                        name="edition"
                                        value={e.id}
                                        checked={editionId === e.id}
                                        disabled={e.available === 0}
                                        onChange={() => {
                                            setEditionId(e.id)
                                            setQuantity(1)
                                        }}
                                    />
                                    {e.label}
                                </span>
                                <span className="text-sm">
                                    {e.price} ETH · {e.available === 0 ? 'Esgotada' : `${e.available} disponível(is)`}
                                </span>
                            </label>
                        ))}
                    </div>
                </fieldset>

                <div className="mt-4 flex items-center gap-3">
                    <label htmlFor="qty" className="text-sm">
                        Quantidade
                    </label>
                    <input
                        id="qty"
                        type="number"
                        min={1}
                        max={Math.max(edition.available, 1)}
                        step={1}
                        value={qty}
                        disabled={soldOut}
                        onChange={(e) => setQuantity(Math.max(1, Math.floor(Number(e.target.value)) || 1))}
                        className="h-9 w-20 rounded-md border bg-transparent px-2"
                    />
                </div>

                <Button className="mt-6 w-full" disabled={soldOut || addMutation.isPending} onClick={addToCart}>
                    {soldOut ? 'Esgotado' : addMutation.isPending ? 'Adicionando…' : 'Adicionar ao carrinho'}
                </Button>

                {addMutation.isError && (
                    <p role="alert" className="mt-3 text-sm text-red-500">
                        {addMutation.error.message}
                    </p>
                )}
                {addMutation.isSuccess && (
                    <p role="status" className="mt-3 text-sm text-green-500">
                        Adicionado ao carrinho.{' '}
                        <Link to="/carrinho" className="underline">
                            Ver carrinho
                        </Link>
                    </p>
                )}
            </section>
        </main>
    )
}