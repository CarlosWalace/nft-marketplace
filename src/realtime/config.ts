/** Endereço do servidor de tempo real. Com mocks ligados, o MSW intercepta esta conexão. */
export const REALTIME_URL: string = import.meta.env.VITE_REALTIME_URL ?? 'wss://realtime.nft.test'