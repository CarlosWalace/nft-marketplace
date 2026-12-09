import { toSocketIo } from '@mswjs/socket.io-binding'
import { ws } from 'msw'
import { REALTIME_URL } from '@/realtime/config'
import { onNftUpdated } from './events'

const link = ws.link(`${REALTIME_URL}/*`)

interface Client {
    emit: (event: string, ...args: unknown[]) => void
    drop: () => void
}
const clients = new Set<Client>()

export const realtimeHandlers = [
    link.addEventListener('connection', (connection) => {
        const sio = toSocketIo(connection)
        const client: Client = {
            emit: (event, ...args) => sio.client.emit(event, ...args),
            drop: () => connection.client.close(1011, 'queda simulada'),
        }
        clients.add(client)
        connection.client.addEventListener('close', () => clients.delete(client))
    }),
]

// Toda mudança de NFT (compra, estoque) é transmitida a todos os clientes conectados
onNftUpdated((nft) => clients.forEach((c) => c.emit('nft:updated', nft)))

/** Derruba todas as conexões (o cliente deve reconectar sozinho). */
export function dropAllConnections() {
    clients.forEach((c) => c.drop())
}