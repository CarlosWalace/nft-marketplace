import { useQuery } from '@tanstack/react-query'
import { Link, useRouterState } from '@tanstack/react-router'
import { Heart, Home, ScanLine, ShoppingCart, User } from 'lucide-react'
import { sessionOptions } from '@/api/auth'
import { cartOptions } from '@/api/shop'

const tab =
  'relative grid size-12 place-items-center rounded-full text-sand-dim focus-visible:outline-2 focus-visible:outline-brand'

/** Barra inferior das telas mobile (Figma "Mobile / Início"). Some a partir de 768px. */
export function BottomNav() {
  const { data: user } = useQuery(sessionOptions)
  const { data: cart = [] } = useQuery({ ...cartOptions, enabled: !!user })
  const count = cart.reduce((total, item) => total + item.quantity, 0)
  const pathname = useRouterState({ select: (r) => r.location.pathname })
  // Detalhe do NFT e carrinho têm layout próprio no Figma, sem a barra inferior
  if (pathname.startsWith('/nft/') || pathname.startsWith('/carrinho') || pathname.startsWith('/checkout') || pathname === '/login' || pathname === '/cadastro') return null

  return (
    <nav
      aria-label="Navegação rápida"
      className="fixed inset-x-0 bottom-0 z-40 md:hidden"
    >
      <div className="relative mx-auto flex h-[72px] max-w-[480px] items-center justify-between rounded-t-[40px] bg-[#1d130f] px-10 shadow-[0_-8px_24px_rgba(0,0,0,0.4)]">
        <Link
          to="/"
          activeOptions={{ exact: true }}
          aria-label="Início"
          className={tab}
          activeProps={{ className: `${tab} !text-brand-text`, 'aria-current': 'page' }}
        >
          <Home className="size-6" aria-hidden="true" />
        </Link>
        {/* Favoritos ainda não tem tela própria: aparece como no layout, sem ação. */}
        <button
          type="button"
          aria-disabled="true"
          aria-label="Favoritos (indisponível)"
          title="Indisponível nesta versão"
          onClick={(e) => e.preventDefault()}
          className={`${tab} cursor-not-allowed`}
        >
          <Heart className="size-6" aria-hidden="true" />
        </button>

        <button
          type="button"
          aria-disabled="true"
          aria-label="Escanear (indisponível)"
          title="Indisponível nesta versão"
          onClick={(e) => e.preventDefault()}
          className="absolute left-1/2 -top-8 grid size-16 -translate-x-1/2 cursor-not-allowed place-items-center rounded-full bg-gradient-to-b from-[#E3A36A] to-[#B8712F] text-ink shadow-[0_0_0_8px_#140D0A]"
        >
          <ScanLine className="size-7" aria-hidden="true" />
        </button>

        <span className="w-16" aria-hidden="true" />

        <Link
          to="/carrinho"
          aria-label={count > 0 ? `Carrinho, ${count} ${count === 1 ? 'item' : 'itens'}` : 'Carrinho'}
          className={tab}
          activeProps={{ className: `${tab} !text-brand-text`, 'aria-current': 'page' }}
        >
          <ShoppingCart className="size-6" aria-hidden="true" />
          {count > 0 && (
            <span aria-hidden="true" className="absolute right-1 top-1 grid size-4 place-items-center rounded-full bg-brand text-[10px] font-bold text-ink">
              {count}
            </span>
          )}
        </Link>
        <Link
          to={user ? '/perfil' : '/login'}
          aria-label={user ? 'Perfil' : 'Entrar na conta'}
          className={tab}
          activeProps={{ className: `${tab} !text-brand-text`, 'aria-current': 'page' }}
        >
          <User className="size-6" aria-hidden="true" />
        </Link>
      </div>
    </nav>
  )
}
