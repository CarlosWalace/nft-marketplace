import type { QueryClient } from '@tanstack/react-query'
import { sessionKey } from '@/api/auth'
import type { User } from '@/api/types'

/**
 * Define o usuário da sessão e remove dados de qualquer usuário anterior.
 * Mantém a consulta de sessão viva para que o Header seja atualizado.
 */
export function setSessionUser(queryClient: QueryClient, user: User | null) {
    queryClient.removeQueries({ predicate: (q) => q.queryKey[0] !== sessionKey[0] })
    queryClient.setQueryData(sessionKey, user)
}