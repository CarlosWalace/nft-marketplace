import { scenarioHandler } from '../scenarios'
import { authHandlers } from './auth'
import { nftHandlers } from './nfts'

export const handlers = [scenarioHandler, ...authHandlers, ...nftHandlers]