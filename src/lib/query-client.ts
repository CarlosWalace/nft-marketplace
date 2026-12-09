import { QueryClient } from '@tanstack/react-query'
import { ApiRequestError } from '@/api/client'

export const queryClient = new QueryClient({
    defaultOptions: {
        queries: {
            staleTime: 30_000, // dados considerados frescos por 30s
            // Só repete em falha transitória (até 2 vezes); 4xx não adianta repetir.
            retry: (failureCount, error) =>
                error instanceof ApiRequestError && error.code === 'transient' && failureCount < 2,
        },
    },
})