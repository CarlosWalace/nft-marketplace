import { scenarioHandler } from '../scenarios'
import { nftHandlers } from './nfts'

export const handlers = [scenarioHandler, ...nftHandlers]