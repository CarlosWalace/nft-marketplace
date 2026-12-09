import axios, { AxiosError } from 'axios'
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

/** Transforma qualquer falha do Axios em ApiRequestError. */
api.interceptors.response.use(
    (response) => response,
    (error: AxiosError<ApiError>) => {
        if (error.response?.data?.code) {
            return Promise.reject(new ApiRequestError(error.response.data, error.response.status))
        }
        // Sem resposta (queda de conexão, timeout) ou corpo inesperado: falha transitória.
        return Promise.reject(
            new ApiRequestError({ code: 'transient', message: 'Falha de conexão. Tente novamente.' }),
        )
    },
)