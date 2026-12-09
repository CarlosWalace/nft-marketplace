import { useQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { nftDetailOptions } from '@/api/nfts'
import type { Nft } from '@/api/types'
import { isSoldOut, lowestEdition } from '../price'

/** Destaque lateral. Parte do dado da home, mas segue o tempo real pelo cache do NFT. */
export function FeaturedCard({ initial, image }: { initial: Nft; image: string }) {
  const { data } = useQuery({ ...nftDetailOptions(initial.id), initialData: initial })
  const nft = data ?? initial
  const soldOut = isSoldOut(nft)
  const edition = lowestEdition(nft)

  return (
    <section aria-labelledby="destaque-titulo" className="rounded-lg bg-panel p-5">
      <h3 id="destaque-titulo" className="text-2xl font-bold leading-tight text-cream">
        NFT EM DESTAQUE
      </h3>
      <p className="mt-1 text-[22px] font-bold leading-tight text-brand-text">OFERTA LIMITADA</p>
      <Link
        to="/nft/$id"
        params={{ id: nft.id }}
        className="mt-5 block rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
      >
        <img
          src={image}
          alt={nft.name}
          width={310}
          height={365}
          loading="lazy"
          className="w-full rounded-lg object-cover"
        />
        <span className="mt-3 block text-base text-cream">{nft.name}</span>
        <span className="mt-1 flex items-baseline gap-2">
          {soldOut ? (
            <span className="text-lg font-bold text-sand">Esgotado</span>
          ) : (
            <>
              <span className="text-lg font-bold text-brand-text">{edition.price} ETH</span>
              {edition.originalPrice && (
                <span className="text-sm text-sand-old line-through">{edition.originalPrice} ETH</span>
              )}
            </>
          )}
        </span>
      </Link>
    </section>
  )
}
