import { Link } from '@tanstack/react-router'
import type { Nft } from '@/api/types'
import { isSoldOut, lowestEdition } from './price'

/** Faixa de até 5 NFTs com título (usada em "Mais desta coleção" e no carrinho). */
export function NftStrip({ title, items }: { title: string; items: Nft[] }) {
  if (items.length === 0) return null
  const headingId = `faixa-${title.replace(/\W+/g, '-').toLowerCase()}`

  return (
    <section aria-labelledby={headingId} className="mt-24">
      <h2 id={headingId} className="border-b border-brand/40 pb-2 text-lg font-bold text-brand-text">
        {title}
      </h2>
      <ul className="mt-8 grid grid-cols-2 gap-6 sm:grid-cols-3 lg:grid-cols-5">
        {items.slice(0, 5).map((n) => {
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
