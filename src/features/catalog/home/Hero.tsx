import { useState } from 'react'
import { ArrowRight } from 'lucide-react'
import type { HeroSlide } from '@/api/types'
import { scrollToCatalog } from '@/lib/scroll'

export function Hero({ slides }: { slides: HeroSlide[] }) {
  const [index, setIndex] = useState(0)
  const slide = slides[index] ?? slides[0]
  if (!slide) return null

  const inset = slides[(index + 1) % slides.length] ?? slide

  return (
    <section aria-roledescription="carrossel" aria-label="Destaques" className="relative pt-8 max-md:pt-4">
      {/* Mobile: cartão do Figma, com texto à esquerda e duas imagens à direita */}
      <div className="relative overflow-hidden rounded-[28px] bg-gradient-to-br from-[#4a2f1d] to-[#241612] px-4 pb-8 pt-4 md:hidden">
        <div aria-hidden="true" className="absolute -left-10 top-0 size-64 rounded-full bg-[#8a5a35]/20" />
        <div className="relative flex items-center gap-3">
          <div className="min-w-0 flex-1 pr-6">
            <p className="text-xs text-cream">{slide.eyebrow}</p>
            <h2 className="mt-3 text-xl font-bold leading-7 text-cream">{slide.title}</h2>
            <p className="mt-3 line-clamp-4 text-xs leading-5 text-sand">{slide.text}</p>
            <button
              type="button"
              onClick={scrollToCatalog}
              className="mt-3 inline-flex items-center gap-2 text-xs font-bold text-brand-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cream"
            >
              {slide.cta}
              <ArrowRight aria-hidden="true" className="size-4" />
            </button>
          </div>
          <div className="relative size-[138px] shrink-0">
            <img src={slide.image} alt="" width={138} height={138} className="size-full rounded-2xl object-cover" />
            <img
              src={inset.image}
              alt=""
              width={56}
              height={56}
              className="absolute -bottom-3 -left-8 size-14 rounded-xl border-4 border-[#241612] object-cover"
            />
          </div>
        </div>
        <div className="relative mt-6 flex justify-center gap-1" role="group" aria-label="Escolher destaque (mobile)">
          {slides.map((s, i) => (
            <button
              key={s.id}
              type="button"
              aria-label={`Destaque ${i + 1} de ${slides.length} (mobile)`}
              aria-current={i === index}
              onClick={() => setIndex(i)}
              className="grid size-6 place-items-center focus-visible:outline-2 focus-visible:outline-cream"
            >
              <span aria-hidden="true" className={`size-2 rounded-full ${i === index ? 'bg-brand-text' : 'bg-brand/50'}`} />
            </button>
          ))}
        </div>
      </div>

      <div className="flex min-h-[450px] items-center justify-between gap-8 max-lg:flex-col-reverse max-lg:items-start max-md:hidden">
        <div className="max-w-[580px] lg:pl-10" aria-live="polite">
          <p className="text-base text-cream">{slide.eyebrow}</p>
          <h1 className="mt-4 text-3xl font-bold leading-tight text-cream lg:text-[44px] lg:leading-[70px]">
            {slide.title}
          </h1>
          <p className="mt-4 text-sm leading-6 text-sand">{slide.text}</p>
          <button
            type="button"
            onClick={scrollToCatalog}
            className="mt-8 h-[39px] w-[139px] rounded-md bg-brand text-base font-bold text-ink hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cream"
          >
            {slide.cta}
          </button>
        </div>
        <div className="flex size-[450px] max-w-full shrink-0 items-center justify-end max-lg:size-auto max-lg:self-center">
          <img
            key={slide.id}
            src={slide.image}
            alt={slide.imageAlt}
            width={450}
            height={450}
            className="max-h-[450px] max-w-full object-contain"
          />
        </div>
      </div>

      <div className="mt-4 flex gap-2 max-md:hidden lg:absolute lg:bottom-12 lg:right-[560px] lg:mt-0" role="group" aria-label="Escolher destaque">
        {slides.map((s, i) => (
          <button
            key={s.id}
            type="button"
            aria-label={`Destaque ${i + 1} de ${slides.length}`}
            aria-current={i === index}
            onClick={() => setIndex(i)}
            className="grid size-6 place-items-center focus-visible:outline-2 focus-visible:outline-brand"
          >
            <span
              aria-hidden="true"
              className={`h-2 rounded-full transition-all ${i === index ? 'w-6 bg-brand-text' : 'w-2 bg-sand-dim'}`}
            />
          </button>
        ))}
      </div>
    </section>
  )
}
