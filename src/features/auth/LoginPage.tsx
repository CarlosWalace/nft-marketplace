import { useState, type FormEvent } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { getRouteApi, Link, useRouter } from '@tanstack/react-router'
import { Eye, EyeOff } from 'lucide-react'
import { login } from '@/api/auth'
import { ApiRequestError } from '@/api/client'
import { setSessionUser } from '@/lib/session-cache'
import { AuthModal, authField } from './AuthModal'

const route = getRouteApi('/login')

/** Só aceita caminhos internos (evita redirecionar para outro site). */
function safeRedirect(path?: string): string {
  return path && path.startsWith('/') && !path.startsWith('//') ? path : '/'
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
    <AuthModal
      active="login"
      intro="Entre para gerenciar sua carteira, coleção e perfil de criador."
      minHeight={600}
      mobileLink={
        <>
          Novo na Kurio?{' '}
          <Link to="/cadastro" className="hover:text-brand-text">
            Crie uma conta
          </Link>
        </>
      }
    >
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
                className={authField}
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
                  className={`${authField} pr-11`}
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
              className="mt-3 h-11 w-full rounded-sm bg-brand font-bold max-md:h-[60px] max-md:rounded-xl text-ink hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cream disabled:opacity-60"
            >
              {mutation.isPending ? 'Entrando…' : 'Entrar'}
            </button>
          </form>
    </AuthModal>
  )
}
