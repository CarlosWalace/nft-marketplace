import { useState, type FormEvent } from 'react'
import { Search, SlidersHorizontal } from 'lucide-react'

/** Barra "Explorar coleções" + botão de filtros (só no mobile, Figma "Mobile / Início"). */
export function MobileSearch({
  initial,
  filtersOpen,
  onSearch,
  onToggleFilters,
}: {
  initial?: string
  filtersOpen: boolean
  onSearch: (term?: string) => void
  onToggleFilters: () => void
}) {
  const [term, setTerm] = useState(initial ?? '')

  function submit(event: FormEvent) {
    event.preventDefault()
    onSearch(term.trim() || undefined)
  }

  return (
    <div className="flex items-center gap-4 pt-4 md:hidden">
      <form role="search" onSubmit={submit} className="relative flex-1">
        <Search aria-hidden="true" className="absolute left-4 top-1/2 size-5 -translate-y-1/2 text-brand-text" />
        <input
          type="search"
          aria-label="Explorar coleções"
          placeholder="Explorar coleções"
          value={term}
          onChange={(e) => setTerm(e.target.value)}
          className="h-12 w-full rounded-2xl bg-surface pl-12 pr-4 text-sm font-bold text-cream placeholder:text-sand focus-visible:outline-2 focus-visible:outline-brand"
        />
      </form>
      <button
        type="button"
        aria-label="Filtros"
        aria-expanded={filtersOpen}
        aria-controls="filtros-catalogo"
        onClick={onToggleFilters}
        className="grid size-12 shrink-0 place-items-center rounded-2xl bg-gradient-to-b from-[#C9843F] to-[#8F5A2A] text-cream focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cream"
      >
        <SlidersHorizontal aria-hidden="true" className="size-5" />
      </button>
    </div>
  )
}
