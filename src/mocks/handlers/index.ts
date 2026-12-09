import { scenarioHandler } from '../scenarios'
import { realtimeHandlers } from '../realtime'
import { authHandlers } from './auth'
import { nftHandlers } from './nfts'
import { shopHandlers } from './shop'

export const handlers = [
    scenarioHandler,
    ...authHandlers,
    ...nftHandlers,
    ...shopHandlers,
    ...realtimeHandlers,
]