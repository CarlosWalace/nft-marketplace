import { useState, type FormEvent } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { getRouteApi, Link, useRouter } from '@tanstack/react-router'
import { login } from '@/api/auth'
import { ApiRequestError } from '@/api/client'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { setSessionUser } from '@/lib/session-cache'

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
    const [clientErrors, setClientErrors] = useState<Record<string, string>>({})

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
        <main className="mx-auto max-w-sm p-8">
            <h1 className="mb-6 text-2xl font-bold">Entrar</h1>

            {expired && (
                <p role="status" className="mb-4 text-sm text-amber-700">
                    Sua sessão expirou. Entre novamente para continuar.
                </p>
            )}

            <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
                {generalError && (
                    <p role="alert" className="text-sm text-red-600">
                        {generalError}
                    </p>
                )}

                <div className="flex flex-col gap-1.5">
                    <Label htmlFor="email">E-mail</Label>
                    <Input
                        id="email"
                        type="email"
                        autoComplete="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        aria-invalid={!!fieldErrors.email}
                        aria-describedby={fieldErrors.email ? 'email-error' : undefined}
                    />
                    {fieldErrors.email && (
                        <p id="email-error" role="alert" className="text-sm text-red-600">
                            {fieldErrors.email}
                        </p>
                    )}
                </div>

                <div className="flex flex-col gap-1.5">
                    <Label htmlFor="password">Senha</Label>
                    <Input
                        id="password"
                        type="password"
                        autoComplete="current-password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        aria-invalid={!!fieldErrors.password}
                        aria-describedby={fieldErrors.password ? 'password-error' : undefined}
                    />
                    {fieldErrors.password && (
                        <p id="password-error" role="alert" className="text-sm text-red-600">
                            {fieldErrors.password}
                        </p>
                    )}
                </div>

                <Button type="submit" disabled={mutation.isPending}>
                    {mutation.isPending ? 'Entrando…' : 'Entrar'}
                </Button>
            </form>

            <p className="mt-4 text-sm">
                Não tem conta?{' '}
                <Link to="/cadastro" className="underline">
                    Cadastre-se
                </Link>
            </p>
        </main>
    )
}