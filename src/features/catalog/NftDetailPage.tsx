import { useRef, useState, type ReactNode } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { getRouteApi, Link, useNavigate, useRouterState } from '@tanstack/react-router'
import { Minus, Plus, Search, X } from 'lucide-react'
import { sessionOptions } from '@/api/auth'
import { ApiRequestError } from '@/api/client'
import { nftDetailOptions, nftListOptions } from '@/api/nfts'
import { cartKey, cartOptions, setCartItem } from '@/api/shop'
import type { Nft } from '@/api/types'
import { FavoriteButton } from '@/features/favorites/FavoriteButton'
import { scrollToCatalog } from '@/lib/scroll'
import { isSoldOut, lowestEdition } from './price'

const route = getRouteApi('/nft/$id')

const NETWORK_LABEL: Record<string, string> = {
  ethereum: 'Ethereum',
  polygon: 'Polygon',
  solana: 'Solana',
}

/** "Emerald Ape #042" -> "#042" (o id do token mostrado ao colecionador). */
const tokenId = (nft: Nft) => nft.name.match(/#\d+/)?.[0] ?? `#${nft.id.replace('nft-', '')}`

const circleButton =
  'grid size-8 place-items-center rounded-full bg-brand text-ink hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cream disabled:cursor-not-allowed disabled:opacity-40'

export function NftDetailPage() {
  const { id } = route.useParams()
  const { data: nft, isPending, isError, error, refetch } = useQuery(nftDetailOptions(id))

  if (isPending) {
    return (
      <main className="mx-auto w-full max-w-[1248px] px-6 pt-8" aria-busy="true">
        <div className="h-[444px] animate-pulse rounded-lg bg-surface" />
      </main>
    )
  }

  if (isError) {
    const notFound = error instanceof ApiRequestError && error.code === 'not_found'
    return (
      <main className="mx-auto w-full max-w-[1248px] px-6 pt-8">
        <div role="alert" className="rounded-lg bg-surface p-6 text-cream">
          <p className="mb-4">{notFound ? 'Este NFT não existe.' : error.message}</p>
          {!notFound && (
            <button
              type="button"
              onClick={() => refetch()}
              className="mr-4 h-9 rounded-md bg-brand px-4 text-sm font-bold text-ink"
            >
              Tentar de novo
            </button>
          )}
          <Link to="/" className="text-brand-text underline">
            Voltar ao catálogo
          </Link>
        </div>
      </main>
    )
  }

  return <NftDetail nft={nft} />
}

function ShareLink({ href, label, children }: { href: string; label: string; children: ReactNode }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={label}
      className="text-cream hover:text-brand-text focus-visible:outline-2 focus-visible:outline-brand"
    >
      <svg viewBox="0 0 24 24" className="size-4" fill="currentColor" aria-hidden="true">
        {children}
      </svg>
    </a>
  )
}

function NftDetail({ nft }: { nft: Nft }) {
  const queryClient = useQueryClient()
  const navigate = useNavigate()
  const href = useRouterState({ select: (s) => s.location.href })
  const { data: user } = useQuery(sessionOptions)
  const { data: cart = [] } = useQuery({ ...cartOptions, enabled: !!user })
  const zoom = useRef<HTMLDialogElement>(null)

  const firstAvailable = nft.editions.find((e) => e.available > 0) ?? nft.editions[0]
  const [editionId, setEditionId] = useState(firstAvailable.id)
  const [quantity, setQuantity] = useState(1)
  const [tab, setTab] = useState<'details' | 'reviews'>('details')

  const edition = nft.editions.find((e) => e.id === editionId) ?? firstAvailable
  const soldOut = edition.available === 0
  const maxQty = Math.max(edition.available, 1)
  const qty = Math.min(quantity, maxQty)
  const inCart = cart.find((i) => i.nftId === nft.id && i.editionId === edition.id)?.quantity ?? 0
  const network = NETWORK_LABEL[nft.network] ?? nft.network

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

  const pageUrl = typeof window === 'undefined' ? '' : window.location.href
  const shareText = encodeURIComponent(`${nft.name} na Kurio`)
  const shareUrl = encodeURIComponent(pageUrl)

  return (
    <main className="mx-auto w-full max-w-[1248px] px-6 pb-4">
      <nav aria-label="Você está em" className="pt-8 text-sm font-bold text-cream">
        <Link to="/" className="hover:text-brand-text">
          Início
        </Link>{' '}
        /{' '}
        <Link to="/" onClick={() => setTimeout(scrollToCatalog, 150)} className="hover:text-brand-text">
          Mercado
        </Link>
      </nav>

      <div className="mt-5 grid gap-8 lg:grid-cols-[100px_444px_1fr] lg:gap-x-7">
        <ul aria-hidden="true" className="order-2 flex gap-4 lg:order-none lg:flex-col">
          {[0, 1, 2, 3].map((i) => (
            <li key={i}>
              <img src={nft.image} alt="" className="size-[100px] rounded-lg object-cover" />
            </li>
          ))}
        </ul>

        <div className="relative self-start rounded-[20px] bg-surface p-5 max-lg:order-1">
          <img
            src={nft.image}
            alt={nft.name}
            width={404}
            height={404}
            className="aspect-square w-full rounded-[20px] object-cover"
          />
          <button
            type="button"
            aria-label="Ampliar imagem"
            onClick={() => zoom.current?.showModal()}
            className="absolute right-6 top-6 grid size-8 place-items-center rounded-full bg-ink/80 text-cream hover:bg-ink focus-visible:outline-2 focus-visible:outline-cream"
          >
            <Search className="size-5" aria-hidden="true" />
          </button>
          <dialog
            ref={zoom}
            aria-label={`${nft.name} ampliado`}
            className="m-auto max-h-[90vh] max-w-[min(90vw,720px)] rounded-lg bg-surface p-4 backdrop:bg-black/80"
          >
            <form method="dialog" className="mb-2 flex justify-end">
              <button
                type="submit"
                aria-label="Fechar imagem"
                className="grid size-8 place-items-center rounded-full bg-brand text-ink focus-visible:outline-2 focus-visible:outline-cream"
              >
                <X className="size-4" aria-hidden="true" />
              </button>
            </form>
            <img src={nft.image} alt={nft.name} className="max-h-[75vh] rounded-lg object-contain" />
          </dialog>
        </div>

        <section aria-labelledby="nft-titulo" className="max-lg:order-1">
          <div className="border-b border-surface-2 pb-3">
            <h1 id="nft-titulo" className="text-[28px] font-bold leading-tight text-cream">
              {nft.name}
            </h1>
            <p className="mt-1 flex items-baseline gap-3">
              <span className="text-2xl font-bold text-brand-text">
                {soldOut ? lowestEdition(nft).price : edition.price} ETH
              </span>
              {!soldOut && edition.originalPrice && (
                <span className="text-sm text-sand-old line-through">{edition.originalPrice} ETH</span>
              )}
            </p>
          </div>

          <h2 className="mt-4 text-sm font-bold text-cream">Sobre este NFT:</h2>
          <p className="mt-2 text-sm leading-6 text-sand">
            {nft.description} Colecionável digital finalizado à mão, verificado na {network}, com arte
            desbloqueável e acesso para colecionadores.
          </p>

          <fieldset className="mt-3">
            <legend className="text-sm font-bold text-cream">Edição:</legend>
            <div className="mt-2 flex flex-wrap gap-2">
              {nft.editions.map((e) => (
                <label
                  key={e.id}
                  className={`cursor-pointer rounded-full border px-3 py-1 text-xs has-[:checked]:border-brand-text has-[:checked]:text-brand-text has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-brand ${e.available === 0 ? 'cursor-not-allowed border-surface-2 text-sand-dim line-through' : 'border-surface-2 text-sand hover:border-brand-text'}`}
                >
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
                    className="sr-only"
                  />
                  {e.label}
                </label>
              ))}
            </div>
            <p className="mt-2 text-xs text-sand-dim">
              {edition.label}: {edition.price} ETH · {soldOut ? 'Esgotada' : `${edition.available} disponível(is)`}
            </p>
          </fieldset>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
            <div role="group" aria-label="Quantidade" className="flex items-center gap-3">
              <button
                type="button"
                aria-label="Diminuir quantidade"
                disabled={soldOut || qty <= 1}
                onClick={() => setQuantity(qty - 1)}
                className={circleButton}
              >
                <Minus className="size-4" aria-hidden="true" />
              </button>
              <input
                type="text"
                readOnly
                inputMode="numeric"
                aria-label="Quantidade selecionada"
                value={qty}
                className="w-8 bg-transparent text-center text-base text-cream"
              />
              <button
                type="button"
                aria-label="Aumentar quantidade"
                disabled={soldOut || qty >= maxQty}
                onClick={() => setQuantity(qty + 1)}
                className={circleButton}
              >
                <Plus className="size-4" aria-hidden="true" />
              </button>
            </div>

            <div className="flex items-start gap-2">
              <button
                type="button"
                disabled={soldOut || addMutation.isPending}
                onClick={addToCart}
                className="h-10 min-w-[130px] rounded-md bg-brand px-4 text-sm font-bold text-ink hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cream disabled:cursor-not-allowed disabled:opacity-50"
              >
                {soldOut ? 'Esgotado' : addMutation.isPending ? 'Adicionando…' : 'COMPRAR'}
                {!soldOut && !addMutation.isPending && (
                  <span className="sr-only"> (Adicionar ao carrinho)</span>
                )}
              </button>
              <FavoriteButton nftId={nft.id} name={nft.name} variant="labeled" />
            </div>
          </div>

          {addMutation.isError && (
            <p role="alert" className="mt-3 text-sm text-destructive">
              {addMutation.error.message}
            </p>
          )}
          {addMutation.isSuccess && (
            <p role="status" className="mt-3 text-sm text-brand-text">
              Adicionado ao carrinho.{' '}
              <Link to="/carrinho" className="underline">
                Ver carrinho
              </Link>
            </p>
          )}

          <dl className="mt-4 space-y-2 text-sm text-sand">
            <div>
              <dt className="inline">ID do token: </dt>
              <dd className="inline">{tokenId(nft)}</dd>
            </div>
            <div>
              <dt className="inline">Coleção: </dt>
              <dd className="inline">{nft.collection}</dd>
            </div>
            <div>
              <dt className="inline">Criador: </dt>
              <dd className="inline">{nft.creator}</dd>
            </div>
            <div>
              <dt className="inline">Rede: </dt>
              <dd className="inline">{network}</dd>
            </div>
          </dl>

          <p className="mt-3 flex items-center gap-3 text-sm font-bold text-cream">
            Compartilhar este NFT:
            <ShareLink
              label="Compartilhar no LinkedIn"
              href={`https://www.linkedin.com/sharing/share-offsite/?url=${shareUrl}`}
            >
              <path d="M4.98 3.5a2.5 2.5 0 11-.02 5 2.5 2.5 0 01.02-5zM3 9.75h4V21H3V9.75zm6.5 0h3.8v1.54h.06c.53-1 1.82-2.04 3.75-2.04 4 0 4.74 2.63 4.74 6.05V21h-4v-4.9c0-1.17-.02-2.67-1.63-2.67-1.63 0-1.88 1.27-1.88 2.59V21h-4V9.75z" />
            </ShareLink>
            <ShareLink label="Compartilhar por e-mail" href={`mailto:?subject=${shareText}&body=${shareUrl}`}>
              <path d="M3 5h18a1 1 0 011 1v12a1 1 0 01-1 1H3a1 1 0 01-1-1V6a1 1 0 011-1zm1.5 2v.5l7.5 5 7.5-5V7h-15zm15 3.4l-7.5 5-7.5-5V17h15v-6.6z" />
            </ShareLink>
            <ShareLink
              label="Compartilhar no X"
              href={`https://twitter.com/intent/tweet?text=${shareText}&url=${shareUrl}`}
            >
              <path d="M18.9 2H22l-7.4 8.4L23 22h-6.8l-5.3-6.9L4.8 22H1.7l7.9-9L1.3 2h7l4.8 6.3L18.9 2zm-1.2 18h1.7L6.7 3.9H4.9L17.7 20z" />
            </ShareLink>
          </p>
        </section>
      </div>

      <section aria-label="Informações do NFT" className="mt-24">
        <div role="tablist" aria-label="Informações" className="flex gap-8 border-b border-brand/40">
          {(
            [
              ['details', 'Detalhes do NFT'],
              ['reviews', 'Avaliações de colecionadores'],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              role="tab"
              id={`tab-${key}`}
              aria-selected={tab === key}
              aria-controls={`painel-${key}`}
              onClick={() => setTab(key)}
              className={`-mb-px border-b-2 pb-2 text-base focus-visible:outline-2 focus-visible:outline-brand ${tab === key ? 'border-brand-text font-bold text-brand-text' : 'border-transparent text-cream hover:text-brand-text'}`}
            >
              {label}
            </button>
          ))}
        </div>

        {tab === 'details' ? (
          <div id="painel-details" role="tabpanel" aria-labelledby="tab-details" className="mt-4 text-sm leading-6 text-sand">
            <p>
              {nft.name} é uma obra digital da coleção {nft.collection}. Cada atributo fica armazenado
              nos metadados do token e verificado na {network}. A obra explora identidade, movimento e
              luz em um mundo digital sem fronteiras.
            </p>
            <p className="mt-6">
              A propriedade inclui a arte em alta resolução, lançamentos exclusivos para colecionadores
              e um registro permanente de procedência registrada na rede. {nft.creator} recebe 5% de
              direitos autorais nas vendas secundárias, apoiando novos trabalhos e lançamentos da
              comunidade.
            </p>
            <h3 className="mt-6 font-bold text-cream">Rede:</h3>
            <p>Cunhado na {network} com procedência imutável e metadados armazenados no IPFS.</p>
            <h3 className="mt-4 font-bold text-cream">Direitos autorais:</h3>
            <p>Direitos autorais do criador: 5% nas vendas secundárias, pagos automaticamente pelos mercados compatíveis.</p>
            <h3 className="mt-4 font-bold text-cream">Contrato:</h3>
            <p>0x7A42...19E8 · Contrato inteligente ERC-721 (simulado nesta demonstração).</p>
          </div>
        ) : (
          <div id="painel-reviews" role="tabpanel" aria-labelledby="tab-reviews" className="mt-4 text-sm text-sand">
            <p>Ainda não há avaliações para este NFT.</p>
          </div>
        )}
      </section>

      <RelatedNfts current={nft} />
    </main>
  )
}

/** "Mais desta coleção": outros NFTs da mesma coleção, vindos da API de catálogo. */
function RelatedNfts({ current }: { current: Nft }) {
  const { data } = useQuery(nftListOptions({ search: current.collection }))
  const related = (data?.items ?? [])
    .filter((n) => n.id !== current.id && n.collection === current.collection)
    .slice(0, 5)

  if (related.length === 0) return null

  return (
    <section aria-labelledby="relacionados-titulo" className="mt-24">
      <h2 id="relacionados-titulo" className="border-b border-brand/40 pb-2 text-lg font-bold text-brand-text">
        Mais desta coleção
      </h2>
      <ul className="mt-8 grid grid-cols-2 gap-6 sm:grid-cols-3 lg:grid-cols-5">
        {related.map((n) => {
          const soldOut = isSoldOut(n)
          return (
            <li key={n.id}>
              <Link
                to="/nft/$id"
                params={{ id: n.id }}
                className="group block focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
              >
                <div className="rounded-sm bg-surface p-4">
                  <img
                    src={n.image}
                    alt={n.name}
                    width={190}
                    height={190}
                    loading="lazy"
                    className={`aspect-square w-full rounded-lg object-cover ${soldOut ? 'opacity-50' : ''}`}
                  />
                </div>
                <p className="mt-2 text-sm text-cream">{n.name}</p>
                <p className="text-sm font-bold text-brand-text">
                  {soldOut ? 'Esgotado' : `${lowestEdition(n).price} ETH`}
                </p>
              </Link>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
