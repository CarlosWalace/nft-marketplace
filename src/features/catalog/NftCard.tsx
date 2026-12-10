import { Link } from '@tanstack/react-router'
import type { Nft } from '@/api/types'
import { FavoriteButton } from '@/features/favorites/FavoriteButton'
import { isSoldOut, lowestEdition } from './price'

export function NftCard({ nft }: { nft: Nft }) {
  const soldOut = isSoldOut(nft)
  const edition = lowestEdition(nft)
  return (
    <li data-testid="nft-card" className="relative">
      <Link
        to="/nft/$id"
        params={{ id: nft.id }}
        className="group block rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
      >
        <div className="rounded-lg bg-surface px-[5px] py-6 max-md:rounded-[20px] max-md:p-1">
          <img
            src={nft.image}
            alt={nft.name}
            width={250}
            height={250}
            loading="lazy"
            className={`aspect-square w-full rounded-lg object-cover max-md:rounded-2xl transition-transform group-hover:scale-[1.02] ${soldOut ? 'opacity-50' : ''}`}
          />
        </div>
        <h3 className="mt-3 text-base text-cream max-md:mt-2 max-md:px-2 max-md:text-sm">{nft.name}</h3>
        <p className="mt-1 flex items-baseline gap-2 max-md:px-2">
          {soldOut ? (
            <span className="text-lg font-bold text-sand">Esgotado</span>
          ) : (
            <>
              <span className="text-lg font-bold text-brand-text">{edition.price} ETH</span>
              {edition.originalPrice && (
                <span className="text-sm text-sand-old line-through">
                  <span className="sr-only">Preço anterior </span>
                  {edition.originalPrice} ETH
                </span>
              )}
            </>
          )}
        </p>
      </Link>
      <div className="absolute right-3 top-3">
        <FavoriteButton nftId={nft.id} name={nft.name} />
      </div>
    </li>
  )
}
