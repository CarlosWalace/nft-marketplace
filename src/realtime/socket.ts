import type { QueryClient } from '@tanstack/react-query'
import type { Socket } from 'socket.io-client'
import { nftKeys } from '@/api/nfts'
import { quoteKey } from '@/api/shop'
import type { Nft, Paginated } from '@/api/types'
import { REALTIME_URL } from './config'

export type RealtimeStatus = 'connecting' | 'connected' | 'reconnecting'

let status: RealtimeStatus = 'connecting'
const listeners = new Set<() => void>()

function setStatus(next: RealtimeStatus) {
    if (next === status) return
    status = next
    listeners.forEach((listener) => listener())
}
export function subscribeStatus(listener: () => void) {
    listeners.add(listener)
    return () => {
        listeners.delete(listener)
    }
}
export const getStatus = () => status

const LIST_KEY = [...nftKeys.all, 'list'] as const

/**
 * Reconcilia um evento com o cache. Descarta eventos duplicados ou fora de ordem
 * (versão menor ou igual à que já temos). Devolve true se aplicou.
 */
export function applyNftUpdate(queryClient: QueryClient, incoming: Nft): boolean {
    const known: number[] = []
    const detail = queryClient.getQueryData<Nft>(nftKeys.detail(incoming.id))
    if (detail) known.push(detail.version)
    for (const [, page] of queryClient.getQueriesData<Paginated<Nft>>({ queryKey: LIST_KEY })) {
        const item = page?.items.find((n) => n.id === incoming.id)
        if (item) known.push(item.version)
    }
    if (known.length === 0) return false // nada na tela usa este NFT
    if (incoming.version <= Math.max(...known)) return false // duplicado ou antigo

    queryClient.setQueryData(nftKeys.detail(incoming.id), incoming)
    queryClient.setQueriesData<Paginated<Nft>>(
        { queryKey: LIST_KEY },
        (old) =>
            old && {
                ...old,
                items: old.items.map((n) => (n.id === incoming.id && incoming.version > n.version ? incoming : n)),
            },
    )
    // Estoque mudou: a cotação pode ter mudado. Não refaz enquanto há uma compra em andamento
    // (a própria compra gera eventos).
    if (queryClient.isMutating() === 0) queryClient.invalidateQueries({ queryKey: quoteKey })
    return true
}

/** Abre a conexão em tempo real. Devolve a função que a encerra. */
export function startRealtime(queryClient: QueryClient): () => void {
    let socket: Socket | null = null
    let cancelled = false
    let connectedBefore = false
    setStatus('connecting')

    // Importado aqui, e não no topo: o cliente captura o WebSocket global ao carregar,
    // então precisa carregar depois de o MSW iniciar.
    import('socket.io-client').then(({ io }) => {
        if (cancelled) return
        socket = io(REALTIME_URL, {
            transports: ['websocket'],
            reconnectionDelay: 500,
            reconnectionDelayMax: 5000,
        })

        socket.on('connect', () => {
            setStatus('connected')
            if (connectedBefore) {
                // Voltou de uma queda: eventos podem ter sido perdidos, então ressincroniza tudo
                queryClient.invalidateQueries({ queryKey: nftKeys.all })
                queryClient.invalidateQueries({ queryKey: quoteKey })
            }
            connectedBefore = true
        })
        socket.on('disconnect', () => setStatus('reconnecting'))
        socket.on('connect_error', () => setStatus(connectedBefore ? 'reconnecting' : 'connecting'))
        socket.on('nft:updated', (nft: Nft) => applyNftUpdate(queryClient, nft))
    })

    return () => {
        cancelled = true
        socket?.close()
    }
}