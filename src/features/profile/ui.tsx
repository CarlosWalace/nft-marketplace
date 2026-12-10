import type { ReactNode } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { Link, useNavigate } from '@tanstack/react-router'
import { Download, Heart, LogOut, MapPin, ShoppingCart, Tag, TriangleAlert, User as UserIcon } from 'lucide-react'
import { logout } from '@/api/auth'
import { setSessionUser } from '@/lib/session-cache'

export const fieldClass =
  'h-10 w-full rounded-sm border border-brand/30 bg-ink px-3 text-sm text-cream focus:border-brand focus:outline-none aria-[invalid=true]:border-destructive'

const item = 'flex w-full items-center gap-3 px-4 py-3 text-left text-sm text-brand-text'
const active = `${item} border-l-[6px] border-brand bg-surface-2/40`

// Seções fora do escopo desta versão: aparecem como no layout, sem ação.
const DISABLED: Array<[string, typeof UserIcon]> = [
  ['Atividade', ShoppingCart],
  ['Lista de interesse', Heart],
  ['Ofertas', Tag],
  ['Arquivos baixados', Download],
  ['Suporte', TriangleAlert],
]

function Sidebar({ current }: { current: 'perfil' | 'carteiras' }) {
  const queryClient = useQueryClient()
  const navigate = useNavigate()

  async function handleLogout() {
    try {
      await logout()
    } finally {
      setSessionUser(queryClient, null)
      void navigate({ to: '/' })
    }
  }

  return (
    <nav aria-label="Área do colecionador" className="bg-surface pb-1 lg:w-[310px] lg:shrink-0 lg:self-start">
      <p className="px-[10px] pt-3 pb-2 font-bold text-cream">Meu perfil</p>
      <ul>
        <li>
          {current === 'perfil' ? (
            <span aria-current="page" className={active}>
              <UserIcon aria-hidden="true" className="size-4" />
              Dados do perfil
            </span>
          ) : (
            <Link to="/perfil" className={`${item} pl-5 hover:text-cream`}>
              <UserIcon aria-hidden="true" className="size-4" />
              Dados do perfil
            </Link>
          )}
        </li>
        <li>
          {current === 'carteiras' ? (
            <span aria-current="page" className={active}>
              <MapPin aria-hidden="true" className="size-4" />
              Carteiras
            </span>
          ) : (
            <Link to="/perfil/carteiras" className={`${item} pl-5 hover:text-cream`}>
              <MapPin aria-hidden="true" className="size-4" />
              Carteiras
            </Link>
          )}
        </li>
        {DISABLED.map(([label, Icon]) => (
          <li key={label}>
            <button
              type="button"
              aria-disabled="true"
              title="Indisponível nesta versão"
              onClick={(e) => e.preventDefault()}
              className={`${item} cursor-not-allowed pl-5`}
            >
              <Icon aria-hidden="true" className="size-4" />
              {label}
            </button>
          </li>
        ))}
      </ul>
      <button
        type="button"
        onClick={() => void handleLogout()}
        className={`${item} mt-1 w-full border-t border-brand/30 pl-5 font-bold hover:text-cream`}
      >
        <LogOut aria-hidden="true" className="size-4" />
        Sair
      </button>
    </nav>
  )
}

/** Moldura das telas do colecionador: menu lateral + conteúdo. */
export function ProfileLayout({ current, children }: { current: 'perfil' | 'carteiras'; children: ReactNode }) {
  return (
    <div className="mx-auto flex w-full max-w-[1248px] flex-col gap-8 px-6 py-8 lg:flex-row lg:gap-[28px]">
      <Sidebar current={current} />
      {children}
    </div>
  )
}

/** Rótulo + campo + erro. O asterisco fica fora do <label> para não entrar no nome do campo. */
export function Row({
  id,
  label,
  required,
  error,
  children,
}: {
  id: string
  label: string
  required?: boolean
  error?: string
  children: ReactNode
}) {
  return (
    <div>
      <div className="mb-2 flex gap-1 text-sm text-cream">
        <label htmlFor={id}>{label}</label>
        {required && (
          <span aria-hidden="true" className="text-destructive">
            *
          </span>
        )}
      </div>
      {children}
      {error && (
        <p id={`${id}-error`} role="alert" className="mt-1 text-xs text-destructive">
          {error}
        </p>
      )}
    </div>
  )
}
