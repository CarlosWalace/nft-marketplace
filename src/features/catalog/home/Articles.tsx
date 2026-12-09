import type { Article } from '@/api/types'

export function Articles({ articles }: { articles: Article[] }) {
  return (
    <section aria-labelledby="diario-titulo">
      <h2 id="diario-titulo" className="text-[28px] font-bold text-cream">
        Diário da Cunhagem
      </h2>
      <p className="mt-1 text-sm text-sand">Guias e histórias para quem coleciona arte digital.</p>
      <ul className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {articles.map((a) => (
          <li key={a.id}>
            <article className="h-full overflow-hidden rounded-lg bg-surface">
              <img
                src={a.image}
                alt=""
                width={268}
                height={195}
                loading="lazy"
                className="h-[195px] w-full object-cover"
              />
              <div className="p-4">
                <p className="text-xs text-sand-dim">
                  {a.date} · {a.readTime}
                </p>
                <h3 className="mt-2 text-base font-bold text-cream">{a.title}</h3>
                <p className="mt-2 text-xs leading-5 text-sand">{a.excerpt}</p>
                <p className="mt-3 text-xs text-brand-text">Ler mais</p>
              </div>
            </article>
          </li>
        ))}
      </ul>
    </section>
  )
}
