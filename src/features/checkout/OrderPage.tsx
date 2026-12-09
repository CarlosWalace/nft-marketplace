import { useQuery } from '@tanstack/react-query'
import { getRouteApi, Link } from '@tanstack/react-router'
import { X } from 'lucide-react'
import { orderOptions } from '@/api/shop'
import type { Nft, Order } from '@/api/types'
import { useNfts } from '@/features/cart/useNfts'
import { NETWORK_LABELS, nftTokenId } from '@/features/catalog/nft-meta'

const route = getRouteApi('/pedido/$id')

const WALLET_LABELS: Record<string, string> = {
  metamask: 'MetaMask',
  walletconnect: 'WalletConnect',
  coinbase: 'Coinbase Wallet',
}

const MONTHS = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez']

/** "2026-07-29T…" -> "29 Jul, 2026" (sem depender do idioma do navegador). */
function formatDate(iso?: string) {
  if (!iso) return '—'
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return '—'
  return `${d.getDate()} ${MONTHS[d.getMonth()]}, ${d.getFullYear()}`
}

/** 0xA91F…E82C: o hash completo fica no title e no texto para leitores de tela. */
const shortHash = (h: string) => `${h.slice(0, 6)}…${h.slice(-4)}`

function ThankYouIcon() {
  return (
    <svg
      aria-hidden="true"
      width="66"
      height="80"
      viewBox="0 0 66 80"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="text-brand"
    >
      <rect x="3" y="24" width="60" height="44" rx="3" />
      <path d="M3 28l30 20 30-20" />
      <path d="M13 24V10a3 3 0 0 1 3-3h34a3 3 0 0 1 3 3v14" />
      <path d="M24 17h18M24 24h12" />
    </svg>
  )
}

function Summary({ order }: { order: Order }) {
  const wallet = order.wallet ? (WALLET_LABELS[order.wallet] ?? order.wallet) : '—'
  const cells: Array<[string, React.ReactNode]> = [
    [
      'ID da transação',
      order.txHash ? (
        <span title={order.txHash}>
          <span aria-hidden="true">{shortHash(order.txHash)}</span>
          <code className="sr-only">{order.txHash}</code>
        </span>
      ) : (
        <span className="text-sand-dim">{order.id}</span>
      ),
    ],
    ['Data', formatDate(order.createdAt)],
    ['Total', `${order.quote.total} ETH`],
    ['Carteira', wallet],
  ]
  return (
    <dl className="grid grid-cols-2 gap-y-4 border-y border-brand/40 py-4 sm:grid-cols-4 sm:gap-y-0">
      {cells.map(([label, value], i) => (
        <div key={label} className={`px-4 text-sm sm:text-center ${i > 0 ? 'sm:border-l sm:border-brand/40' : ''}`}>
          <dt className="font-bold text-sand">{label}</dt>
          <dd className="mt-1 text-cream">{value}</dd>
        </div>
      ))}
    </dl>
  )
}

function Details({ order, nfts }: { order: Order; nfts: Record<string, Nft> }) {
  const q = order.quote
  return (
    <section aria-labelledby="detalhes" className="mt-6">
      <h2 id="detalhes" className="text-sm font-bold text-cream">
        Detalhes da transação
      </h2>
      <div
        aria-hidden="true"
        className="mt-4 grid grid-cols-[1fr_auto_auto] gap-x-6 border-b border-brand/40 pb-2 text-sm font-bold text-cream"
      >
        <span>NFTs</span>
        <span className="w-14 text-center">Edições</span>
        <span className="w-24 text-right">Subtotal</span>
      </div>
      <ul className="divide-y divide-brand/20">
        {q.items.map((item) => {
          const nft = nfts[item.nftId]
          const edition = nft?.editions.find((e) => e.id === item.editionId)
          return (
            <li key={`${item.nftId}-${item.editionId}`} className="grid grid-cols-[1fr_auto_auto] items-center gap-x-6 py-3">
              <div className="flex min-w-0 items-center gap-4">
                {nft ? (
                  <img src={nft.image} alt="" width={70} height={70} className="size-[70px] shrink-0 rounded-sm object-cover" />
                ) : (
                  <div className="size-[70px] shrink-0 animate-pulse bg-surface-2" />
                )}
                <div className="min-w-0">
                  <p className="truncate font-bold text-cream">{nft?.name ?? 'Carregando…'}</p>
                  <p className="text-sm text-sand-dim">
                    {nft ? `ID do token: #${nftTokenId(nft)}` : ''}
                    {edition ? ` · ${edition.label}` : ''}
                  </p>
                </div>
              </div>
              <span className="w-14 text-center text-sm text-sand-dim">
                <span className="sr-only">Quantidade: </span>(x {item.quantity})
              </span>
              <span className="w-24 text-right text-lg font-bold text-brand-text">{item.lineTotal} ETH</span>
            </li>
          )
        })}
      </ul>
      <dl className="mt-2 space-y-2 border-t border-brand/40 pt-4 text-sm">
        {q.discount !== '0' && q.discount !== '0.0' && Number(q.discount) > 0 && (
          <div className="flex justify-between">
            <dt className="font-bold text-cream">Desconto{q.coupon ? ` (${q.coupon})` : ''}</dt>
            <dd className="text-cream">− {q.discount} ETH</dd>
          </div>
        )}
        <div className="flex justify-between">
          <dt className="font-bold text-cream">Taxa de rede</dt>
          <dd className="text-cream">{q.networkFee} ETH</dd>
        </div>
        <div className="flex justify-between text-base">
          <dt className="font-bold text-cream">Total</dt>
          <dd className="font-bold text-brand-text">{q.total} ETH</dd>
        </div>
      </dl>
    </section>
  )
}

const STATUS = {
  confirmed: { badge: 'Confirmado', title: 'Seus NFTs agora estão na sua carteira' },
  pending: { badge: 'Processando…', title: 'Estamos registrando sua transação' },
  rejected: { badge: 'Recusado', title: 'Não foi possível concluir o pedido' },
} as const

export function OrderPage() {
  const { id } = route.useParams()
  const { data: order, isPending, isError, refetch } = useQuery(orderOptions(id))
  const nfts = useNfts(order?.quote.items.map((i) => i.nftId) ?? [])

  let body: React.ReactNode
  if (isPending) {
    body = <p role="status" className="py-16 text-center text-sand">Carregando recibo…</p>
  } else if (isError || !order) {
    body = (
      <div role="alert" className="py-16 text-center">
        <p className="text-cream">Pedido não encontrado.</p>
        <button type="button" onClick={() => void refetch()} className="mt-4 text-sm text-brand-text underline">
          Tentar de novo
        </button>
      </div>
    )
  } else {
    const s = STATUS[order.status]
    const network =
      NETWORK_LABELS[(order.network ?? nfts[order.quote.items[0]?.nftId ?? '']?.network ?? 'ethereum') as keyof typeof NETWORK_LABELS] ??
      'Ethereum'
    body = (
      <div className="px-4 pb-10 pt-12 sm:px-10">
        <div className="flex flex-col items-center gap-4 text-center">
          <ThankYouIcon />
          <p role="status" className="font-bold text-sand">
            <span className="sr-only">{s.badge}: </span>
            {s.title}
          </p>
        </div>
        {order.status !== 'rejected' && (
          <div className="mt-6">
            <Summary order={order} />
          </div>
        )}
        <Details order={order} nfts={nfts} />
        <div className="mt-6 border-t border-brand/40 pt-6 text-center text-sm text-sand">
          {order.status === 'confirmed' && (
            <>
              <p>
                Transação confirmada na {network}. A propriedade foi transferida para sua carteira conectada e registrada na rede.
              </p>
              {/* O explorador é simulado (README): sem link real, só o botão do layout. */}
              <button
                type="button"
                disabled
                title="Explorador de blocos simulado"
                className="mt-6 rounded-sm bg-brand px-8 py-3 font-bold text-ink disabled:opacity-90"
              >
                Ver no Etherscan
              </button>
            </>
          )}
          {order.status === 'pending' && <p>Aguardando a confirmação da rede. Esta página atualiza sozinha.</p>}
          {order.status === 'rejected' && <p>Seu pagamento não foi cobrado. Revise o carrinho e tente novamente.</p>}
        </div>
        <p className="mt-6 text-center text-xs text-sand-dim">Pedido {order.id}</p>
        <p className="mt-2 text-center">
          <Link to="/" className="text-sm text-brand-text underline">
            Continuar explorando
          </Link>
        </p>
      </div>
    )
  }

  return (
    <div className="mx-auto w-full max-w-[1248px] px-6 py-10">
      <h1 className="sr-only">Recibo do pedido</h1>
      <article className="relative mx-auto max-w-[578px] overflow-hidden bg-surface pb-[10px]">
        <Link
          to="/"
          aria-label="Fechar recibo"
          className="absolute right-4 top-4 text-brand-text hover:text-cream focus-visible:outline-2 focus-visible:outline-cream"
        >
          <X aria-hidden="true" className="size-6" />
        </Link>
        {body}
        <div aria-hidden="true" className="absolute inset-x-0 bottom-0 h-[10px] bg-brand" />
      </article>
    </div>
  )
}
