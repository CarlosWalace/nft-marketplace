import type { Nft } from '@/api/types'

type Listener = (nft: Nft) => void
const listeners = new Set<Listener>()

export function onNftUpdated(listener: Listener) {
    listeners.add(listener)
    return () => {
        listeners.delete(listener)
    }
}

export function emitNftUpdated(nft: Nft) {
    listeners.forEach((listener) => listener(nft))
}