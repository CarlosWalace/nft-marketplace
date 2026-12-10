import { scenarioHandler } from '../scenarios'
import { realtimeHandlers } from '../realtime'
import { authHandlers } from './auth'
import { homeHandlers } from './home'
import { nftHandlers } from './nfts'
import { profileHandlers } from './profile'
import { shopHandlers } from './shop'
import { walletHandlers } from './wallets'

export const handlers = [
  scenarioHandler,
  ...authHandlers,
  ...profileHandlers,
  ...walletHandlers,
  ...nftHandlers,
  ...homeHandlers,
  ...shopHandlers,
  ...realtimeHandlers,
]
