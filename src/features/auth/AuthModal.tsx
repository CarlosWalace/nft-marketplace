import type { ReactNode } from 'react'
import { Link } from '@tanstack/react-router'
import { X } from 'lucide-react'

export const authField =
  'h-10 w-full rounded-sm border border-brand/30 bg-transparent px-4 text-sm text-cream placeholder:text-sand-dim focus:border-brand focus:outline-none aria-[invalid=true]:border-destructive'

function GoogleIcon() {
  return (
    <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24">
      <path fill="#4285F4" d="M23 12.3c0-.8-.1-1.5-.2-2.2H12v4.2h6.2a5.3 5.3 0 0 1-2.3 3.5v2.9h3.7c2.2-2 3.4-4.9 3.4-8.4z" />
      <path fill="#34A853" d="M12 23.5c3.1 0 5.7-1 7.6-2.8l-3.7-2.9c-1 .7-2.3 1.1-3.9 1.1-3 0-5.5-2-6.4-4.7H1.8v3C3.7 21 7.5 23.5 12 23.5z" />
      <path fill="#FBBC05" d="M5.6 14.2a6.9 6.9 0 0 1 0-4.4v-3H1.8a11.5 11.5 0 0 0 0 10.4l3.8-3z" />
      <path fill="#EA4335" d="M12 5.4c1.7 0 3.2.6 4.4 1.7l3.3-3.3A11.4 11.4 0 0 0 12 .5C7.5.5 3.7 3 1.8 6.8l3.8 3c.9-2.7 3.4-4.4 6.4-4.4z" />
    </svg>
  )
}

function FacebookIcon() {
  return (
    <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="#3B5998">
      <path d="M14 8V6.5c0-.7.2-1 1.2-1H17V2h-2.8C11.3 2 10 3.7 10 6v2H8v3.5h2V22h4V11.5h2.7L17 8h-3z" />
    </svg>
  )
}

function Social({ icon, children }: { icon: ReactNode; children: ReactNode }) {
  return (
    <button
      type="button"
      aria-disabled="true"
      title="Indisponível nesta versão"
      onClick={(e) => e.preventDefault()}
      className="flex h-10 w-full cursor-not-allowed items-center justify-center gap-3 rounded-sm border border-brand/20 text-xs font-bold text-sand"
    >
      {icon}
      {children}
    </button>
  )
}

/** Cartão de 500px do Figma (login e cadastro): abas, texto de apoio, formulário e login social. */
export function AuthModal({
  active,
  intro,
  minHeight,
  children,
}: {
  active: 'login' | 'register'
  intro: string
  minHeight: number
  children: ReactNode
}) {
  const on = 'text-xl font-bold text-brand-text'
  const off = 'text-xl font-bold text-cream hover:text-brand-text'
  return (
    <main className="mx-auto w-full max-w-[1248px] px-6 py-10">
      <section
        aria-labelledby="auth-titulo"
        style={{ minHeight }}
        className="relative mx-auto flex w-full max-w-[500px] flex-col rounded-lg bg-surface pb-[10px]"
      >
        <Link
          to="/"
          aria-label="Fechar"
          className="absolute right-4 top-4 text-brand-text hover:text-cream focus-visible:outline-2 focus-visible:outline-cream"
        >
          <X aria-hidden="true" className="size-5" />
        </Link>

        <div className="flex flex-1 flex-col px-[80px] pt-12 max-sm:px-6">
          <div className="flex items-center justify-center">
            {active === 'login' ? (
              <h1 id="auth-titulo" className={`${on} pr-3`}>
                Entrar
              </h1>
            ) : (
              <Link to="/login" className={`${off} pr-3`}>
                Entrar
              </Link>
            )}
            <span aria-hidden="true" className="h-6 w-px bg-brand" />
            {active === 'register' ? (
              <h1 id="auth-titulo" className={`${on} pl-3`}>
                Criar conta
              </h1>
            ) : (
              <Link to="/cadastro" className={`${off} pl-3`}>
                Criar conta
              </Link>
            )}
          </div>

          <p className="mt-10 text-center text-xs leading-5 text-cream">{intro}</p>

          {children}
        </div>

        <div className="mt-8 flex items-center text-xs text-cream">
          <span aria-hidden="true" className="h-px flex-1 bg-brand/30" />
          <span className="px-3">Ou continue com</span>
          <span aria-hidden="true" className="h-px flex-1 bg-brand/30" />
        </div>

        <div className="mt-5 flex flex-col gap-3 px-[80px] pb-10 max-sm:px-6">
          <Social icon={<GoogleIcon />}>Continuar com Google</Social>
          <Social icon={<FacebookIcon />}>Continuar com Facebook</Social>
          <p className="text-center text-xs text-sand-dim">Login social indisponível nesta versão.</p>
        </div>

        <div aria-hidden="true" className="absolute inset-x-0 bottom-0 h-[10px] rounded-b-lg bg-brand" />
      </section>
    </main>
  )
}
