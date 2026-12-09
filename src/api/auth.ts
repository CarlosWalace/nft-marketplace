import { queryOptions } from '@tanstack/react-query'
import { clearToken, setToken } from '@/lib/auth-token'
import { api, ApiRequestError } from './client'
import type { AuthResult, User } from './types'

export const sessionKey = ['session'] as const

/** Devolve o usuário logado, ou null se não há sessão válida. */
export const sessionOptions = queryOptions({
    queryKey: sessionKey,
    queryFn: async ({ signal }): Promise<User | null> => {
        try {
            const { data } = await api.get<User>('/auth/session', { signal })
            return data
        } catch (error) {
            if (error instanceof ApiRequestError && error.code === 'unauthenticated') return null
            throw error
        }
    },
    staleTime: 5 * 60_000,
})

export async function login(input: { email: string; password: string }): Promise<User> {
    const { data } = await api.post<AuthResult>('/auth/login', input)
    setToken(data.token)
    return data.user
}

export async function register(input: {
    name: string
    email: string
    password: string
}): Promise<User> {
    const { data } = await api.post<AuthResult>('/auth/register', input)
    setToken(data.token)
    return data.user
}

export async function logout(): Promise<void> {
    try {
        await api.post('/auth/logout')
    } finally {
        clearToken() // mesmo que a chamada falhe, o dispositivo esquece o token
    }
}