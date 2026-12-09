import axios, { AxiosError } from 'axios'
import { clearToken, getToken } from '@/lib/auth-token'
import type { ApiError } from './types'

export const api = axios.create({
    baseURL: '/api',
    timeout: 8000,
})

/** Erro da API já normalizado, pronto para a interface tratar. */
export class ApiRequestError extends Error {
    readonly code: ApiError['code']
    readonly status?: number
    readonly fields?: ApiError['fields']

    constructor(error: ApiError, status?: number) {
        super(error.message)
        this.code = error.code
        this.status = status
        this.fields = error.fields
    }
}

/** A aplicação registra aqui o que fazer quando a sessão expira (ex.: ir para o login). */
let onSessionExpired: (() => void) | null = null
export function setSessionExpiredHandler(handler: (() => void) | null) {
    onSessionExpired = handler
}

// Envia o token em toda requisição.
api.interceptors.request.use((config) => {
    const token = getToken()
    if (token) config.headers.Authorization = `Bearer ${token}`
    return config
})

api.interceptors.response.use(
    (response) => response,
    (error: AxiosError<ApiError>) => {
        const data = error.response?.data
        if (data?.code) {
            // 401 com token guardado = sessão expirada ou inválida
            if (data.code === 'unauthenticated' && getToken()) {
                clearToken()
                // a consulta de sessão do próprio app só limpa o token, sem redirecionar
                if (error.config?.url !== '/auth/session') onSessionExpired?.()
            }
            return Promise.reject(new ApiRequestError(data, error.response?.status))
        }
        // Sem resposta (queda de conexão, timeout) ou corpo inesperado: falha transitória.
        return Promise.reject(
            new ApiRequestError({ code: 'transient', message: 'Falha de conexão. Tente novamente.' }),
        )
    },
)