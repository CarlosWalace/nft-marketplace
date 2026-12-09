import { getDb, resetDb, saveDb } from './db'
import { emitNftUpdated } from './events'
import { dropAllConnections } from './realtime'

declare global {
    interface Window {
        __mock?: {
            setStock: (nftId: string, editionId: string, available: number) => number
            duplicate: (nftId: string) => void
            replayStale: (nftId: string) => void
            disconnect: () => void
            reset: () => Promise<void>
        }
    }
}

function findNft(nftId: string) {
    const nft = getDb().nfts.find((n) => n.id === nftId)
    if (!nft) throw new Error(`NFT ${nftId} não existe`)
    return nft
}

export function installDevTools() {
    window.__mock = {
        /** Muda o estoque de uma edição e transmite o evento ao vivo. Devolve a nova versão. */
        setStock(nftId, editionId, available) {
            const nft = findNft(nftId)
            const edition = nft.editions.find((e) => e.id === editionId)
            if (!edition) throw new Error(`Edição ${editionId} não existe`)
            edition.available = available
            nft.version += 1
            saveDb()
            emitNftUpdated(nft)
            return nft.version
        },
        /** Reenvia o mesmo evento (duplicado): a interface deve ignorar. */
        duplicate(nftId) {
            emitNftUpdated(findNft(nftId))
        },
        /** Envia um evento antigo (versão menor, estoque 99): a interface deve ignorar. */
        replayStale(nftId) {
            const nft = structuredClone(findNft(nftId))
            nft.version -= 1
            nft.editions.forEach((e) => (e.available = 99))
            emitNftUpdated(nft)
        },
        disconnect: dropAllConnections,
        reset: async () => {
            await resetDb()
            location.reload()
        },
    }
}