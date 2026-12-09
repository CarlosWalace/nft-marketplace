import type { Nft, Quote } from '@/api/types'

export function QuoteItems({ quote, nfts }: { quote: Quote; nfts: Record<string, Nft> }) {
    return (
        <ul className="divide-y rounded-lg border">
            {quote.items.map((item) => {
                const nft = nfts[item.nftId]
                const edition = nft?.editions.find((e) => e.id === item.editionId)
                return (
                    <li key={item.editionId} className="flex items-center justify-between gap-3 p-3 text-sm">
                        <span>
                            {nft ? nft.name : 'Carregando…'}
                            {edition ? ` · ${edition.label}` : ''} × {item.quantity}
                        </span>
                        <span>{item.lineTotal} ETH</span>
                    </li>
                )
            })}
        </ul>
    )
}

export function QuoteTotals({ quote }: { quote: Quote }) {
    return (
        <dl className="grid grid-cols-[1fr_auto] gap-x-4 gap-y-1 text-sm">
            <dt>Subtotal</dt>
            <dd>{quote.subtotal} ETH</dd>
            {quote.coupon && (
                <>
                    <dt>Desconto ({quote.coupon})</dt>
                    <dd>−{quote.discount} ETH</dd>
                </>
            )}
            <dt>Taxa de rede</dt>
            <dd>{quote.networkFee} ETH</dd>
            <dt className="font-semibold">Total</dt>
            <dd className="font-semibold">{quote.total} ETH</dd>
        </dl>
    )
}