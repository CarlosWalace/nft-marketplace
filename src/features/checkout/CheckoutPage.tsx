import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { getRouteApi, Link, useNavigate } from '@tanstack/react-router'
import { ApiRequestError } from '@/api/client'
import { nftKeys } from '@/api/nfts'
import { cartKey, createOrder, orderOptions, quoteKey, quoteOptions } from '@/api/shop'
import { Button } from '@/components/ui/button'
import { QuoteItems, QuoteTotals } from '@/features/cart/QuoteSummary'
import { useNfts } from '@/features/cart/useNfts'

const route = getRouteApi('/checkout')

export function CheckoutPage() {
    const { coupon } = route.useSearch()
    const navigate = useNavigate()
    const queryClient = useQueryClient()

    const { data: quote, isPending, isError, error, refetch } = useQuery(quoteOptions(coupon))
    const nfts = useNfts(quote?.items.map((i) => i.nftId) ?? [])

    // Uma chave por tentativa de compra: repetir a MESMA chave nunca cobra duas vezes
    const [idempotencyKey, setIdempotencyKey] = useState(() => crypto.randomUUID())
    const [rejected, setRejected] = useState(false)

    const mutation = useMutation({
        mutationFn: () => createOrder({ coupon, idempotencyKey }),
        onSuccess: (order) => {
            if (order.status === 'rejected') {
                setRejected(true)
                setIdempotencyKey(crypto.randomUUID())
                queryClient.invalidateQueries({ queryKey: quoteKey })
                return
            }
            queryClient.setQueryData(orderOptions(order.id).queryKey, order)
            navigate({ to: '/pedido/$id', params: { id: order.id } })
            queryClient.setQueryData(cartKey, [])
            queryClient.removeQueries({ queryKey: quoteKey })
            queryClient.invalidateQueries({ queryKey: nftKeys.all })
        },
        onError: (err) => {
            setRejected(false)
            // Falha de conexão: mantém a chave (retry seguro). Erro definitivo: nova chave.
            if (!(err instanceof ApiRequestError) || err.code !== 'transient') {
                setIdempotencyKey(crypto.randomUUID())
            }
            queryClient.invalidateQueries({ queryKey: quoteKey })
        },
    })

    if (isPending) {
        return (
            <main className="mx-auto max-w-2xl p-6" aria-busy="true">
                <div className="h-48 animate-pulse rounded-xl bg-white/10" />
            </main>
        )
    }

    if (isError) {
        return (
            <main className="mx-auto max-w-2xl p-6">
                <div role="alert" className="rounded-lg border border-red-600 p-4">
                    <p className="mb-3">{error.message}</p>
                    <Button className="mr-3" onClick={() => refetch()}>
                        Tentar de novo
                    </Button>
                    <Link to="/carrinho" className="underline">
                        Voltar ao carrinho
                    </Link>
                </div>
            </main>
        )
    }

    const transient = mutation.error instanceof ApiRequestError && mutation.error.code === 'transient'

    return (
        <main className="mx-auto max-w-2xl p-6">
            <h1 className="mb-4 text-2xl font-bold">Confirmar compra</h1>

            <QuoteItems quote={quote} nfts={nfts} />
            <div className="mt-4 rounded-lg border p-4">
                <QuoteTotals quote={quote} />
            </div>

            {rejected && (
                <p role="alert" className="mt-4 text-sm text-red-500">
                    O pedido foi recusado porque o estoque mudou. Revise o carrinho e tente de novo.
                </p>
            )}
            {mutation.isError && (
                <p role="alert" className="mt-4 text-sm text-red-500">
                    {mutation.error.message}
                    {transient && ' Você pode tentar de novo com segurança: não haverá cobrança duplicada.'}
                </p>
            )}

            <Button className="mt-6 w-full" disabled={mutation.isPending} onClick={() => mutation.mutate()}>
                {mutation.isPending
                    ? 'Processando pagamento…'
                    : mutation.isError && transient
                        ? 'Tentar de novo'
                        : 'Confirmar compra'}
            </Button>
            <Link to="/carrinho" className="mt-3 block text-center text-sm underline">
                Voltar ao carrinho
            </Link>
        </main>
    )
}