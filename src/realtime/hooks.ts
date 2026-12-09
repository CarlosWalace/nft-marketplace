import { useEffect, useSyncExternalStore } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { getStatus, startRealtime, subscribeStatus } from './socket'

/** Mantém a conexão em tempo real aberta enquanto o app está montado. */
export function useRealtimeSync() {
    const queryClient = useQueryClient()
    useEffect(() => startRealtime(queryClient), [queryClient])
}

export function useRealtimeStatus() {
    return useSyncExternalStore(subscribeStatus, getStatus)
}