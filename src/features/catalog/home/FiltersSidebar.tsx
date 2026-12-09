import { useState } from 'react'
import type { Facets, FacetOption } from '@/api/types'
import { brl } from '../price'

const heading = 'mb-3 text-lg font-bold text-cream'

function OptionList({
  label,
  options,
  value,
  onChange,
}: {
  label: string
  options: FacetOption[]
  value?: string
  onChange: (id: string | undefined) => void
}) {
  return (
    <ul aria-label={label} className="space-y-0.5">
      {options.map((o) => {
        const active = value === o.id
        return (
          <li key={o.id}>
            <button
              type="button"
              aria-pressed={active}
              onClick={() => onChange(active ? undefined : o.id)}
              className={`flex h-10 w-full items-center justify-between rounded-md px-2 text-left text-[15px] text-brand-text hover:bg-surface-2/60 focus-visible:outline-2 focus-visible:outline-brand ${active ? 'bg-surface-2 font-bold' : ''}`}
            >
              <span>{o.label}</span>
              <span className="text-sm text-sand-dim">
                <span className="sr-only">, </span>
                {o.count}
              </span>
            </button>
          </li>
        )
      })}
    </ul>
  )
}

/** Dois campos "range" sobrepostos. O pai remonta o componente (key) quando a URL muda. */
function PriceRange({
  bounds,
  initialMin,
  initialMax,
  onApply,
}: {
  bounds: Facets['price']
  initialMin: string
  initialMax: string
  onApply: (min?: string, max?: string) => void
}) {
  const lo = Number(bounds.min)
  const hi = Number(bounds.max)
  const [min, setMin] = useState(Number(initialMin))
  const [max, setMax] = useState(Number(initialMax))
  const pct = (v: number) => (hi === lo ? 0 : ((v - lo) / (hi - lo)) * 100)

  function apply() {
    // valores iguais aos limites não precisam ir para a URL
    onApply(min > lo ? min.toFixed(2) : undefined, max < hi ? max.toFixed(2) : undefined)
  }

  return (
    <div>
      <h3 className={heading}>Faixa de preço</h3>
      <div className="relative mx-1 h-5">
        <div className="absolute inset-x-0 top-1/2 h-1 -translate-y-1/2 rounded bg-surface-2" />
        <div
          className="absolute top-1/2 h-1 -translate-y-1/2 rounded bg-brand-text"
          style={{ left: `${pct(min)}%`, right: `${100 - pct(max)}%` }}
        />
        <input
          type="range"
          className="range-thumb"
          aria-label="Preço mínimo (ETH)"
          min={lo}
          max={hi}
          step={0.01}
          value={min}
          onChange={(e) => setMin(Math.min(Number(e.target.value), max))}
        />
        <input
          type="range"
          className="range-thumb"
          aria-label="Preço máximo (ETH)"
          min={lo}
          max={hi}
          step={0.01}
          value={max}
          onChange={(e) => setMax(Math.max(Number(e.target.value), min))}
        />
      </div>
      <div className="mt-3 flex items-center justify-between gap-2">
        <p className="whitespace-nowrap text-[13px] text-brand-text">
          Preço: {brl(min.toFixed(2))} - {brl(max.toFixed(2))} ETH
        </p>
        <button
          type="button"
          onClick={apply}
          className="h-9 w-[92px] shrink-0 rounded-md bg-brand-text text-[15px] font-bold text-ink hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cream"
        >
          Aplicar
        </button>
      </div>
    </div>
  )
}

export function FiltersSidebar({
  facets,
  category,
  network,
  minPrice,
  maxPrice,
  onCategory,
  onNetwork,
  onPrice,
}: {
  facets?: Facets
  category?: string
  network?: string
  minPrice?: string
  maxPrice?: string
  onCategory: (id: string | undefined) => void
  onNetwork: (id: string | undefined) => void
  onPrice: (min?: string, max?: string) => void
}) {
  if (!facets) {
    return (
      <div aria-busy="true" className="h-[783px] animate-pulse rounded-lg bg-surface" />
    )
  }
  return (
    <div className="space-y-6 rounded-lg bg-surface p-5">
      <div>
        <h3 className={heading}>Coleções</h3>
        <OptionList label="Coleções" options={facets.categories} value={category} onChange={onCategory} />
      </div>
      <PriceRange
        key={`${minPrice}-${maxPrice}-${facets.price.min}-${facets.price.max}`}
        bounds={facets.price}
        initialMin={minPrice ?? facets.price.min}
        initialMax={maxPrice ?? facets.price.max}
        onApply={onPrice}
      />
      <div>
        <h3 className={heading}>Rede</h3>
        <OptionList label="Rede" options={facets.networks} value={network} onChange={onNetwork} />
      </div>
    </div>
  )
}
