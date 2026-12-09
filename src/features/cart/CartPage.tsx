import { useState, type FormEvent } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { Minus, Plus, Trash2 } from 'lucide-react'
import { ApiRequestError } from '@/api/client'
import { nftListOptions } from '@/api/nfts'
import { cartKey, cartOptions, quoteKey, quoteOptions, setCartItem } from '@/api/shop'
import type { CartItem, Nft } from '@/api/types'
import { NftStrip } from '@/features/catalog/NftStrip'
import { formatEth, parseEth } from '@/lib/eth'
import { scrollToCatalog } from '@/lib/scroll'
import { useNfts } from './useNfts'

const ROW_GRID = 'lg:grid lg:grid-cols-[1fr_120px_110px_110px_32px] lg:items-center lg:gap-x-4'
const stepButton =
  'grid size-5 place-items-center rounded-full bg-brand text-ink hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cream disabled:cursor-not-allowed disabled:opacity-40'

const tokenId = (nft: Nft) => nft.name.match(/#\d+/)?.[0] ?? `#${nft.id.replace('nft-', '')}`

function Breadcrumb() {
  return (
    <nav aria-label="Você está em" className="pt-8 text-sm font-bold text-cream">
      <Link to="/" className="hover:text-brand-text">
        Início
      </Link>{' '}
      /{' '}
      <Link to="/" onClick={() => setTimeout(scrollToCatalog, 150)} className="hover:text-brand-text">
        Mercado
      </Link>{' '}
      / <span aria-current="page">Carrinho</span>
    </nav>
  )
}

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
  const lineTotal = edition ? formatEth(parseEth(edition.price) * BigInt(item.quantity)) : null

  return (
    <li className={`flex flex-wrap items-center gap-3 rounded-sm bg-surface p-0 pr-4 max-lg:py-0 ${ROW_GRID}`}>
      <div className="flex min-w-0 items-center gap-4">
        {nft ? (
          <img src={nft.image} alt="" width={70} height={70} className="size-[70px] shrink-0 rounded-sm object-cover" />
        ) : (
          <div className="size-[70px] shrink-0 animate-pulse bg-surface-2" />
        )}
        <div className="min-w-0">
          <p className="font-bold text-cream">{nft ? nft.name : 'Carregando…'}</p>
          {nft && (
            <p className="text-sm text-sand-dim">
              ID do token: {tokenId(nft)} · {edition?.label}
            </p>
          )}
        </div>
      </div>

      <p className="font-bold text-brand-text">
        <span className="sr-only">Preço: </span>
        {edition ? `${edition.price} ETH` : ''}
      </p>

      <div role="group" aria-label={`Quantidade de ${name}`} className="flex items-center gap-2">
        <button
          type="button"
          aria-label={`Diminuir quantidade de ${name}`}
          disabled={busy || item.quantity <= 1}
          onClick={() => onChange(item.quantity - 1)}
          className={stepButton}
        >
          <Minus className="size-3" aria-hidden="true" />
        </button>
        <span aria-live="polite" className="w-5 text-center text-cream">
          {item.quantity}
        </span>
        <button
          type="button"
          aria-label={`Aumentar quantidade de ${name}`}
          disabled={busy || item.quantity >= max}
          onClick={() => onChange(item.quantity + 1)}
          className={stepButton}
        >
          <Plus className="size-3" aria-hidden="true" />
        </button>
      </div>

      <p className="font-bold text-brand-text">
        <span className="sr-only">Total: </span>
        {lineTotal ? `${lineTotal} ETH` : ''}
      </p>

      <button
        type="button"
        aria-label={`Remover ${name}`}
        disabled={busy}
        onClick={() => onChange(0)}
        className="grid size-8 place-items-center rounded-md text-brand-text hover:bg-surface-2 focus-visible:outline-2 focus-visible:outline-brand disabled:opacity-50"
      >
        <Trash2 className="size-5" aria-hidden="true" />
      </button>
    </li>
  )
}

/** "Colecionadores também viram": sugestões em alta que ainda não estão no carrinho. */
function Suggestions({ exclude }: { exclude: string[] }) {
  const { data } = useQuery(nftListOptions({ tab: 'trending' }))
  const items = (data?.items ?? []).filter((n) => !exclude.includes(n.id))
  return <NftStrip title="Colecionadores também viram" items={items} />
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
      <main className="mx-auto w-full max-w-[1248px] px-6 pt-8" aria-busy="true">
        <h1 className="sr-only">Carrinho</h1>
        <div className="h-48 animate-pulse rounded-lg bg-surface" />
      </main>
    )
  }
  if (isError) {
    return (
      <main className="mx-auto w-full max-w-[1248px] px-6 pt-8">
        <h1 className="sr-only">Carrinho</h1>
        <div role="alert" className="rounded-lg bg-surface p-6 text-cream">
          <p className="mb-4">Não foi possível carregar o carrinho: {error.message}</p>
          <button
            type="button"
            onClick={() => refetch()}
            className="h-9 rounded-md bg-brand px-4 text-sm font-bold text-ink"
          >
            Tentar de novo
          </button>
        </div>
      </main>
    )
  }
  if (cart.length === 0) {
    return (
      <main className="mx-auto w-full max-w-[1248px] px-6 pb-4">
        <Breadcrumb />
        <h1 className="sr-only">Carrinho</h1>
        <div className="mt-6 rounded-lg bg-surface p-8 text-center text-cream">
          <p className="mb-4">Seu carrinho está vazio.</p>
          <Link to="/" className="text-brand-text underline">
            Explorar NFTs
          </Link>
        </div>
        <Suggestions exclude={[]} />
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
    <main className="mx-auto w-full max-w-[1248px] px-6 pb-4">
      <Breadcrumb />
      <h1 className="sr-only">Carrinho</h1>

      <div className="mt-3 grid gap-12 lg:grid-cols-[1fr_332px] lg:gap-x-[86px]">
        <section aria-label="Itens do carrinho">
          <div
            aria-hidden="true"
            className={`hidden border-b border-surface-2 pb-2 pr-4 text-base text-cream lg:grid lg:grid-cols-[1fr_120px_110px_110px_32px] lg:gap-x-4`}
          >
            <span>NFTs</span>
            <span>Preço</span>
            <span>Edições</span>
            <span>Total</span>
            <span />
          </div>
          <ul className="mt-3 space-y-3">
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
            <p role="alert" className="mt-3 text-sm text-destructive">
              {update.error.message}
            </p>
          )}
        </section>

        <aside aria-label="Resumo da carteira" className="lg:pt-0">
          <h2 className="border-b border-surface-2 pb-2 text-lg font-bold text-cream">Resumo da carteira</h2>

          <form onSubmit={applyCoupon} noValidate className="mt-6">
            <label htmlFor="coupon" className="text-sm font-bold text-cream">
              Cupom de desconto
            </label>
            <div className="mt-2 flex">
              <input
                id="coupon"
                value={couponInput}
                onChange={(e) => setCouponInput(e.target.value)}
                aria-invalid={!!couponError}
                aria-describedby={couponError ? 'coupon-error' : undefined}
                placeholder="Digite o código promocional..."
                className="h-10 min-w-0 flex-1 rounded-l-sm border border-brand bg-transparent px-3 text-xs text-cream placeholder:text-sand-dim focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cream"
              />
              <button
                type="submit"
                className="h-10 rounded-r-sm bg-brand px-5 text-base font-bold text-ink hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cream"
              >
                Aplicar
              </button>
            </div>
            {couponError && (
              <p id="coupon-error" role="alert" className="mt-2 text-sm text-destructive">
                {couponError}
              </p>
            )}
            {couponValid && (
              <p role="status" className="mt-2 text-sm text-brand-text">
                Cupom {applied} aplicado.
              </p>
            )}
          </form>

          <div aria-live="polite" className="mt-6">
            {base.isError ? (
              <div role="alert">
                <p className="mb-3 text-destructive">{base.error.message}</p>
                <p className="mb-3 text-sm text-sand">Ajuste as quantidades acima e tente de novo.</p>
                <button
                  type="button"
                  onClick={() => base.refetch()}
                  className="h-9 rounded-md border border-brand-text px-4 text-sm text-brand-text"
                >
                  Recalcular
                </button>
              </div>
            ) : quote ? (
              <>
                <dl className="grid grid-cols-[1fr_auto] gap-x-4 gap-y-3 text-cream">
                  <dt>Subtotal</dt>
                  <dd className="text-lg">{quote.subtotal} ETH</dd>
                  <dt className="text-sm">
                    Desconto{quote.coupon ? ` (${quote.coupon})` : ' do lançamento'}
                  </dt>
                  <dd className="text-right text-sm">(-) {quote.discount}</dd>
                  <dt>Taxa de rede</dt>
                  <dd className="text-lg">{quote.networkFee} ETH</dd>
                </dl>
                <p className="mt-1 text-right text-[11px] text-sand-dim">Taxa estimada</p>
                <dl className="mt-4 grid grid-cols-[1fr_auto] gap-x-4">
                  <dt className="font-bold text-cream">Total</dt>
                  <dd className="text-lg font-bold text-brand-text">{quote.total} ETH</dd>
                </dl>
                <Link
                  to="/checkout"
                  search={{ coupon: couponValid ? applied : undefined }}
                  className="mt-6 grid h-10 place-items-center rounded-sm bg-brand font-bold text-ink hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cream"
                >
                  Finalizar compra
                </Link>
              </>
            ) : (
              <p className="text-sm text-sand">Calculando…</p>
            )}
            <Link to="/" className="mt-5 block text-center text-brand-text hover:text-cream">
              Continuar explorando
            </Link>
          </div>
        </aside>
      </div>

      <Suggestions exclude={cart.map((i) => i.nftId)} />
    </main>
  )
}
