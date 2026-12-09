import { useQuery } from '@tanstack/react-query'
import { getRouteApi, Link } from '@tanstack/react-router'
import { ApiRequestError } from '@/api/client'
import { orderOptions } from '@/api/shop'
import { Button } from '@/components/ui/button'
import { QuoteItems, QuoteTotals } from '@/features/cart/QuoteSummary'
import { useNfts } from '@/features/cart/useNfts'

const route = getRouteApi('/pedido/$id')

const STATUS = {
    confirmed: ['Confirmado', 'text-green-500'],
    pending: ['Processando…', 'text-amber-500'],
    rejected: ['Recusado', 'text-red-500'],
} as const

export function OrderPage() {
    const { id } = route.useParams()
    const { data: order, isPending, isError, error, refetch } = useQuery(orderOptions(id))
    const nfts = useNfts(order?.quote.items.map((i) => i.nftId) ?? [])

    if (isPending) {
        return (
            <main className="mx-auto max-w-2xl p-6" aria-busy="true">
                <div className="h-48 animate-pulse rounded-xl bg-white/10" />
            </main>
        )
    }

    if (isError) {
        const notFound = error instanceof ApiRequestError && error.code === 'not_found'
        return (
            <main className="mx-auto max-w-2xl p-6">
                <div role="alert" className="rounded-lg border p-4">
                    <p className="mb-3">{notFound ? 'Pedido não encontrado.' : error.message}</p>
                    {!notFound && (
                        <Button className="mr-3" onClick={() => refetch()}>
                            Tentar de novo
                        </Button>
                    )}
                    <Link to="/" className="underline">
                        Ir ao catálogo
                    </Link>
                </div>
            </main>
        )
    }

    const [label, color] = STATUS[order.status]

    return (
        <main className="mx-auto max-w-2xl p-6">
            <h1 className="text-2xl font-bold">Recibo do pedido</h1>
            <p className="mb-4 text-sm opacity-70">{order.id}</p>

            <p role="status" className={`mb-4 font-semibold ${color}`}>
                {label}
            </p>

            <QuoteItems quote={order.quote} nfts={nfts} />
            <div className="mt-4 rounded-lg border p-4">
                <QuoteTotals quote={order.quote} />
            </div>

            {order.txHash && (
                <p className="mt-4 break-all text-xs opacity-70">
                    Transação: <code>{order.txHash}</code>
                </p>
            )}

            <Link to="/" className="mt-6 block text-center underline">
                Continuar explorando
            </Link>
        </main>
    )
}