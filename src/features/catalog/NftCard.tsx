import { Link } from '@tanstack/react-router'
import type { Nft } from '@/api/types'
import { FavoriteButton } from '@/features/favorites/FavoriteButton'
import { isSoldOut, lowestPrice } from './price'

export function NftCard({ nft }: { nft: Nft }) {
    const soldOut = isSoldOut(nft)
    return (
        <li className="relative overflow-hidden rounded-xl border">
            <Link to="/nft/$id" params={{ id: nft.id }} className="block">
                <img
                    src={nft.image}
                    alt={nft.name}
                    loading="lazy"
                    className={`aspect-square w-full object-cover ${soldOut ? 'opacity-50' : ''}`}
                />
                <div className="p-3">
                    <h2 className="font-semibold">{nft.name}</h2>
                    <p className="text-sm opacity-70">{nft.collection}</p>
                    <p className="mt-2 text-sm">
                        {soldOut ? 'Esgotado' : `A partir de ${lowestPrice(nft)} ETH`}
                    </p>
                </div>
            </Link>
            <div className="absolute right-2 top-2">
                <FavoriteButton nftId={nft.id} name={nft.name} />
            </div>
        </li>
    )
}