import { useState, type FormEvent } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { ApiRequestError } from '@/api/client'
import { cartKey, cartOptions, quoteKey, quoteOptions, setCartItem } from '@/api/shop'
import type { CartItem, Nft } from '@/api/types'
import { Button, buttonVariants } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { QuoteTotals } from './QuoteSummary'
import { useNfts } from './useNfts'

function CartRow({
    item,
    nft,
    busy,
    onChange,
}: {
    item: CartItem
    nft?: Nft
    busy: boolean
    onChange: (quantity: number) => void
}) {
    const edition = nft?.editions.find((e) => e.id === item.editionId)
    const name = nft ? `${nft.name} · ${edition?.label ?? ''}` : 'Carregando…'
    const max = edition?.available ?? item.quantity

    return (
        <li className="flex flex-wrap items-center gap-3 p-3">
            {nft && <img src={nft.image} alt="" className="size-14 rounded-md object-cover" />}
            <div className="min-w-40 flex-1">
                <p className="font-medium">{name}</p>
                {edition && <p className="text-sm opacity-70">{edition.price} ETH cada</p>}
            </div>
            <div className="flex items-center gap-2">
                <Button
                    variant="outline"
                    size="sm"
                    aria-label={`Diminuir quantidade de ${name}`}
                    disabled={busy || item.quantity <= 1}
                    onClick={() => onChange(item.quantity - 1)}
                >
                    −
                </Button>
                <span aria-live="polite" className="w-6 text-center">
                    {item.quantity}
                </span>
                <Button
                    variant="outline"
                    size="sm"
                    aria-label={`Aumentar quantidade de ${name}`}
                    disabled={busy || item.quantity >= max}
                    onClick={() => onChange(item.quantity + 1)}
                >
                    +
                </Button>
            </div>
            <Button variant="ghost" size="sm" disabled={busy} onClick={() => onChange(0)}>
                Remover
            </Button>
        </li>
    )
}

export function CartPage() {
    const queryClient = useQueryClient()
    const { data: cart, isPending, isError, error, refetch } = useQuery(cartOptions)
    const nfts = useNfts((cart ?? []).map((i) => i.nftId))

    const [couponInput, setCouponInput] = useState('')
    const [applied, setApplied] = useState<string | undefined>()
    const hasItems = !!cart && cart.length > 0

    const base = useQuery({ ...quoteOptions(undefined), enabled: hasItems })
    const withCoupon = useQuery({ ...quoteOptions(applied), enabled: hasItems && !!applied })

    const update = useMutation({
        mutationFn: setCartItem,
        onSuccess: (items) => {
            queryClient.setQueryData(cartKey, items)
            queryClient.invalidateQueries({ queryKey: quoteKey })
        },
    })

    if (isPending) {
        return (
            <main className="mx-auto max-w-3xl p-6" aria-busy="true">
                <div className="h-48 animate-pulse rounded-xl bg-white/10" />
            </main>
        )
    }
    if (isError) {
        return (
            <main className="mx-auto max-w-3xl p-6">
                <div role="alert" className="rounded-lg border border-red-600 p-4">
                    <p className="mb-3">Não foi possível carregar o carrinho: {error.message}</p>
                    <Button onClick={() => refetch()}>Tentar de novo</Button>
                </div>
            </main>
        )
    }
    if (cart.length === 0) {
        return (
            <main className="mx-auto max-w-3xl p-6">
                <h1 className="mb-4 text-2xl font-bold">Carrinho</h1>
                <div className="rounded-lg border p-6 text-center">
                    <p className="mb-3">Seu carrinho está vazio.</p>
                    <Link to="/" className="underline">
                        Explorar NFTs
                    </Link>
                </div>
            </main>
        )
    }

    const couponValid = !!applied && !!withCoupon.data
    const quote = couponValid ? withCoupon.data : base.data
    const couponError =
        withCoupon.error instanceof ApiRequestError ? withCoupon.error.fields?.coupon : undefined

    function applyCoupon(event: FormEvent) {
        event.preventDefault()
        setApplied(couponInput.trim().toUpperCase() || undefined)
    }

    return (
        <main className="mx-auto max-w-3xl p-6">
            <h1 className="mb-4 text-2xl font-bold">Carrinho</h1>

            <ul className="divide-y rounded-lg border">
                {cart.map((item) => (
                    <CartRow
                        key={item.editionId}
                        item={item}
                        nft={nfts[item.nftId]}
                        busy={update.isPending}
                        onChange={(quantity) => update.mutate({ ...item, quantity })}
                    />
                ))}
            </ul>

            {update.isError && (
                <p role="alert" className="mt-3 text-sm text-red-500">
                    {update.error.message}
                </p>
            )}

            <form onSubmit={applyCoupon} noValidate className="mt-6 flex items-start gap-2">
                <div className="flex flex-col gap-1">
                    <label htmlFor="coupon" className="text-sm">
                        Cupom de desconto
                    </label>
                    <Input
                        id="coupon"
                        value={couponInput}
                        onChange={(e) => setCouponInput(e.target.value)}
                        aria-invalid={!!couponError}
                        aria-describedby={couponError ? 'coupon-error' : undefined}
                        placeholder="Ex.: WELCOME10"
                        className="w-48"
                    />
                    {couponError && (
                        <p id="coupon-error" role="alert" className="text-sm text-red-500">
                            {couponError}
                        </p>
                    )}
                    {couponValid && (
                        <p role="status" className="text-sm text-green-500">
                            Cupom {applied} aplicado.
                        </p>
                    )}
                </div>
                <Button type="submit" variant="outline" className="mt-6">
                    Aplicar
                </Button>
            </form>

            <section className="mt-6 rounded-lg border p-4" aria-live="polite">
                {base.isError ? (
                    <div role="alert">
                        <p className="mb-3 text-red-500">{base.error.message}</p>
                        <p className="mb-3 text-sm opacity-70">Ajuste as quantidades acima e tente de novo.</p>
                        <Button variant="outline" onClick={() => base.refetch()}>
                            Recalcular
                        </Button>
                    </div>
                ) : quote ? (
                    <>
                        <QuoteTotals quote={quote} />
                        <Link
                            to="/checkout"
                            search={{ coupon: couponValid ? applied : undefined }}
                            className={`${buttonVariants()} mt-4 w-full`}
                        >
                            Finalizar compra
                        </Link>
                    </>
                ) : (
                    <p className="text-sm opacity-70">Calculando…</p>
                )}
            </section>
        </main>
    )
}