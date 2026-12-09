import { Link } from '@tanstack/react-router'
import { ArrowRight } from 'lucide-react'
import type { Promo } from '@/api/types'

/** Destino de cada banner: um recorte do catálogo (sem rotas novas). */
const TARGETS = [{ tab: 'new' as const }, { category: 'digital-art' }]

export function Promos({ promos }: { promos: Promo[] }) {
  return (
    <section aria-label="Promoções" className="grid gap-[30px] lg:grid-cols-2">
      {promos.map((p, i) => (
        <article
          key={p.id}
          className="flex min-h-[251px] items-center gap-4 overflow-hidden rounded-lg bg-surface pr-6 max-sm:flex-col max-sm:py-6"
        >
          <img
            src={p.image}
            alt=""
            width={286}
            height={250}
            loading="lazy"
            className="h-[251px] w-[286px] shrink-0 object-contain object-left max-sm:h-40"
          />
          <div className="flex flex-1 flex-col items-end text-right">
            <h3 className="text-lg font-bold text-cream">{p.title}</h3>
            <p className="mt-2 text-sm text-sand">{p.text}</p>
            <Link
              to="/"
              search={TARGETS[i % TARGETS.length]}
              className="mt-5 inline-flex h-9 items-center gap-2 rounded-md bg-brand-text px-4 text-[15px] font-bold text-ink hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cream"
            >
              {p.cta}
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          </div>
        </article>
      ))}
    </section>
  )
}
