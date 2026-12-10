import { useState, type FormEvent, type ReactNode } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { getRouteApi, Link, useRouter } from '@tanstack/react-router'
import { Eye, EyeOff, X } from 'lucide-react'
import { login } from '@/api/auth'
import { ApiRequestError } from '@/api/client'
import { setSessionUser } from '@/lib/session-cache'

const route = getRouteApi('/login')

/** Só aceita caminhos internos (evita redirecionar para outro site). */
function safeRedirect(path?: string): string {
  return path && path.startsWith('/') && !path.startsWith('//') ? path : '/'
}

const field =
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

export function LoginPage() {
  const queryClient = useQueryClient()
  const router = useRouter()
  const { redirect, expired } = route.useSearch()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [reveal, setReveal] = useState(false)
  const [clientErrors, setClientErrors] = useState<Record<string, string>>({})
  const [notice, setNotice] = useState('')

  const mutation = useMutation({
    mutationFn: login,
    onSuccess: (user) => {
      setSessionUser(queryClient, user)
      router.history.push(safeRedirect(redirect))
    },
  })

  const apiError = mutation.error instanceof ApiRequestError ? mutation.error : null
  const fieldErrors = { ...clientErrors, ...(apiError?.fields ?? {}) }
  // Erro sem campo associado (ex.: queda de conexão) aparece no topo do formulário
  const generalError = mutation.isError && !apiError?.fields ? mutation.error.message : null

  function handleSubmit(event: FormEvent) {
    event.preventDefault()
    if (mutation.isPending) return

    const errors: Record<string, string> = {}
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) errors.email = 'Informe um e-mail válido.'
    if (!password) errors.password = 'Informe sua senha.'
    setClientErrors(errors)
    if (Object.keys(errors).length) return

    mutation.mutate({ email: email.trim(), password })
  }

  return (
    <main className="mx-auto w-full max-w-[1248px] px-6 py-10">
      <section
        aria-labelledby="login-titulo"
        className="relative mx-auto flex min-h-[600px] w-full max-w-[500px] flex-col bg-surface pb-[10px]"
      >
        <Link
          to="/"
          aria-label="Fechar"
          className="absolute right-4 top-4 text-brand-text hover:text-cream focus-visible:outline-2 focus-visible:outline-cream"
        >
          <X aria-hidden="true" className="size-5" />
        </Link>

        <div className="flex flex-1 flex-col px-[80px] pt-12 max-sm:px-6">
          <div className="flex items-center justify-center text-xl font-bold">
            <h1 id="login-titulo" aria-current="page" className="pr-3 text-xl font-bold text-brand-text">
              Entrar
            </h1>
            <span aria-hidden="true" className="h-6 w-px bg-brand" />
            <Link to="/cadastro" className="pl-3 text-cream hover:text-brand-text">
              Criar conta
            </Link>
          </div>

          <p className="mt-10 text-center text-xs leading-5 text-cream">
            Entre para gerenciar sua carteira, coleção e perfil de criador.
          </p>

          {expired && (
            <p role="status" className="mt-4 text-center text-xs text-brand-text">
              Sua sessão expirou. Entre novamente para continuar.
            </p>
          )}

          <form onSubmit={handleSubmit} noValidate className="mt-8 flex flex-col gap-3">
            {generalError && (
              <p role="alert" className="text-xs text-destructive">
                {generalError}
              </p>
            )}

            <div>
              <label htmlFor="email" className="sr-only">
                E-mail
              </label>
              <input
                id="email"
                type="email"
                autoComplete="email"
                placeholder="contato@email.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                aria-invalid={!!fieldErrors.email}
                aria-describedby={fieldErrors.email ? 'email-error' : undefined}
                className={field}
              />
              {fieldErrors.email && (
                <p id="email-error" role="alert" className="mt-1 text-xs text-destructive">
                  {fieldErrors.email}
                </p>
              )}
            </div>

            <div>
              <label htmlFor="password" className="sr-only">
                Senha
              </label>
              <div className="relative">
                <input
                  id="password"
                  type={reveal ? 'text' : 'password'}
                  autoComplete="current-password"
                  placeholder="Sua senha"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  aria-invalid={!!fieldErrors.password}
                  aria-describedby={fieldErrors.password ? 'password-error' : undefined}
                  className={`${field} pr-11`}
                />
                <button
                  type="button"
                  aria-pressed={reveal}
                  aria-label="Revelar caracteres"
                  onClick={() => setReveal((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-sand-dim hover:text-cream focus-visible:outline-2 focus-visible:outline-cream"
                >
                  {reveal ? <Eye aria-hidden="true" className="size-4" /> : <EyeOff aria-hidden="true" className="size-4" />}
                </button>
              </div>
              {fieldErrors.password && (
                <p id="password-error" role="alert" className="mt-1 text-xs text-destructive">
                  {fieldErrors.password}
                </p>
              )}
            </div>

            <div className="text-right">
              <button
                type="button"
                onClick={() => setNotice('Recuperação de senha indisponível nesta versão. Use as contas demo.')}
                className="text-sm text-brand-text hover:underline"
              >
                Esqueceu a senha?
              </button>
              {notice && (
                <p role="status" className="mt-1 text-xs text-sand">
                  {notice}
                </p>
              )}
            </div>

            <button
              type="submit"
              disabled={mutation.isPending}
              className="mt-3 h-11 w-full rounded-sm bg-brand font-bold text-ink hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cream disabled:opacity-60"
            >
              {mutation.isPending ? 'Entrando…' : 'Entrar'}
            </button>
          </form>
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

        <div aria-hidden="true" className="absolute inset-x-0 bottom-0 h-[10px] bg-brand" />
      </section>
    </main>
  )
}
