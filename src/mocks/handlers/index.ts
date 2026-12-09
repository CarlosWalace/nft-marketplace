import { scenarioHandler } from '../scenarios'
import { realtimeHandlers } from '../realtime'
import { authHandlers } from './auth'
import { homeHandlers } from './home'
import { nftHandlers } from './nfts'
import { shopHandlers } from './shop'

export const handlers = [
  scenarioHandler,
  ...authHandlers,
  ...nftHandlers,
  ...homeHandlers,
  ...shopHandlers,
  ...realtimeHandlers,
]
