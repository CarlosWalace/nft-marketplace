import { useState, type FormEvent } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Link, useNavigate, useRouterState } from '@tanstack/react-router'
import { LogIn, Search, ShoppingCart, X } from 'lucide-react'
import { logout, sessionOptions } from '@/api/auth'
import { cartOptions } from '@/api/shop'
import { scrollToCatalog } from '@/lib/scroll'
import { setSessionUser } from '@/lib/session-cache'
import { useRealtimeStatus, useRealtimeSync } from '@/realtime/hooks'

const navLink =
  'relative py-2 text-base text-cream/90 hover:text-cream focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand'
const iconButton =
  'relative grid size-10 place-items-center rounded-md text-cream hover:bg-surface focus-visible:outline-2 focus-visible:outline-brand'

/** Bolinha de conexão em tempo real; o texto fica só para leitores de tela. */
function LiveBadge() {
  const status = useRealtimeStatus()
  const label =
    status === 'connected' ? 'Ao vivo' : status === 'connecting' ? 'Conectando…' : 'Reconectando…'
  return (
    <span role="status" title={label} className="flex size-4 items-center justify-center">
      <span
        aria-hidden="true"
        className={`size-2 rounded-full ${status === 'connected' ? 'bg-emerald-400' : 'bg-amber-400'}`}
      />
      <span className="sr-only">{label}</span>
    </span>
  )
}

export function Header() {
  useRealtimeSync()
  const queryClient = useQueryClient()
  const navigate = useNavigate()
  const pathname = useRouterState({ select: (s) => s.location.pathname })
  const onMarket = pathname.startsWith('/nft/')
  const [searchOpen, setSearchOpen] = useState(false)
  const [term, setTerm] = useState('')
  const { data: user } = useQuery(sessionOptions)
  const { data: cart = [] } = useQuery({ ...cartOptions, enabled: !!user })
  const count = cart.reduce((total, item) => total + item.quantity, 0)

  const logoutMutation = useMutation({
    mutationFn: logout,
    // onSettled: sai da conta mesmo que a chamada à API falhe
    onSettled: () => {
      setSessionUser(queryClient, null)
      navigate({ to: '/' })
    },
  })

  function submitSearch(event: FormEvent) {
    event.preventDefault()
    const value = term.trim()
    setSearchOpen(false)
    setTerm('')
    navigate({ to: '/', search: value ? { search: value } : {} }).then(() => scrollToCatalog())
  }

  async function goToMarket() {
    await navigate({ to: '/' })
    scrollToCatalog()
  }

  return (
    <header className="border-b border-surface-2">
      <div className="mx-auto flex h-[68px] w-full max-w-[1248px] items-center justify-between gap-4 px-6 pt-6 pb-0">
        <Link
          to="/"
          className="text-base font-bold tracking-wide text-cream focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand"
        >
          KURIO
        </Link>

        <nav aria-label="Principal" className="hidden items-center gap-10 md:flex">
          <Link
            to="/"
            activeOptions={{ exact: true }}
            className={navLink}
            activeProps={{ className: 'text-brand-text hover:text-brand-text', 'aria-current': 'page' }}
          >
            {({ isActive }) => (
              <>
                Início
                {isActive && (
                  <span aria-hidden="true" className="absolute inset-x-0 -bottom-[1px] h-0.5 bg-brand-text" />
                )}
              </>
            )}
          </Link>
          <button
            type="button"
            onClick={goToMarket}
            aria-current={onMarket ? 'page' : undefined}
            className={`${navLink} ${onMarket ? 'text-brand-text hover:text-brand-text' : ''}`}
          >
            Mercado
            {onMarket && (
              <span aria-hidden="true" className="absolute inset-x-0 -bottom-[1px] h-0.5 bg-brand-text" />
            )}
          </button>
          <button type="button" disabled title="Em breve" className={`${navLink} cursor-not-allowed opacity-60`}>
            Criadores
          </button>
          <button type="button" disabled title="Em breve" className={`${navLink} cursor-not-allowed opacity-60`}>
            Aprenda
          </button>
        </nav>

        <div className="flex items-center gap-1 sm:gap-2">
          <LiveBadge />
          {searchOpen ? (
            <form role="search" onSubmit={submitSearch} className="flex items-center gap-1">
              <input
                autoFocus
                type="search"
                aria-label="Buscar NFTs"
                placeholder="Buscar NFTs"
                value={term}
                onChange={(e) => setTerm(e.target.value)}
                className="h-9 w-32 rounded-md border border-surface-2 bg-surface px-3 text-sm text-cream placeholder:text-sand-dim focus-visible:outline-2 focus-visible:outline-brand sm:w-48"
              />
              <button type="button" aria-label="Fechar busca" onClick={() => setSearchOpen(false)} className={iconButton}>
                <X className="size-5" aria-hidden="true" />
              </button>
            </form>
          ) : (
            <button
              type="button"
              aria-label="Buscar"
              aria-expanded={false}
              onClick={() => setSearchOpen(true)}
              className={iconButton}
            >
              <Search className="size-5" aria-hidden="true" />
            </button>
          )}

          <Link
            to="/carrinho"
            aria-label={count > 0 ? `Carrinho, ${count} ${count === 1 ? 'item' : 'itens'}` : 'Carrinho'}
            className={iconButton}
          >
            <ShoppingCart className="size-5" aria-hidden="true" />
            {count > 0 && (
              <span
                aria-hidden="true"
                className="absolute right-0 top-0 grid size-4 place-items-center rounded-full bg-brand text-[10px] font-bold text-ink"
              >
                {count}
              </span>
            )}
          </Link>

          {user ? (
            <>
              <Link
                to="/perfil"
                className="rounded-md px-2 py-2 text-sm text-brand-text hover:text-cream focus-visible:outline-2 focus-visible:outline-brand"
              >
                <span className="sr-only md:not-sr-only">Olá, {user.name}</span>
                <span aria-hidden="true" className="md:hidden">
                  Perfil
                </span>
              </Link>
              <button
                type="button"
                disabled={logoutMutation.isPending}
                onClick={() => logoutMutation.mutate()}
                className="h-9 rounded-md border border-brand-text px-3 text-sm text-brand-text hover:bg-surface focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:opacity-60"
              >
                Sair
              </button>
            </>
          ) : (
            <Link
              to="/login"
              className="ml-1 inline-flex h-9 items-center gap-2 rounded-md bg-brand px-3 text-sm font-bold text-ink hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cream"
            >
              <LogIn className="size-4" aria-hidden="true" />
              Entrar
            </Link>
          )}
        </div>
      </div>
    </header>
  )
}
