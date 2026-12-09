/** Valores em ETH trafegam como string decimal (ex.: "1.25") para não perder precisão. */
export type Eth = string

export interface Edition {
    id: string
    label: string
    price: Eth
    available: number // unidades disponíveis
}

export interface Nft {
    id: string
    name: string
    collection: string
    creator: string
    category: string
    description: string
    image: string
    editions: Edition[]
    version: number // sobe a cada mudança (usado no tempo real)
}

export interface Paginated<T> {
    items: T[]
    page: number
    pageSize: number
    total: number
}

export interface NftQuery {
    search?: string
    category?: string
    minPrice?: Eth
    maxPrice?: Eth
    sort?: 'price_asc' | 'price_desc' | 'name' | 'recent'
    page?: number
}

export interface User {
    id: string
    name: string
    email: string
    avatar?: string
}

export interface CartItem {
    nftId: string
    editionId: string
    quantity: number // inteiro
}

export interface Quote {
    items: Array<CartItem & { unitPrice: Eth; lineTotal: Eth }>
    subtotal: Eth
    discount: Eth
    networkFee: Eth
    total: Eth
    coupon?: string
    version: number // muda quando preço/disponibilidade/cupom mudam
}

export type OrderStatus = 'pending' | 'confirmed' | 'rejected'

export interface Order {
    id: string
    status: OrderStatus
    quote: Quote // snapshot imutável do recibo
    txHash?: string
    version: number
}

export interface Wallet {
    id: string
    label: string
    address: string
    network: string
    primary: boolean
}

/** Formato único de erro da API. */
export type ApiErrorCode =
    | 'validation'
    | 'unauthenticated'
    | 'forbidden'
    | 'not_found'
    | 'conflict'
    | 'transient'

export interface ApiError {
    code: ApiErrorCode
    message: string
    fields?: Record<string, string> // erros por campo (formulários)
}

export interface AuthResult {
    user: User
    token: string
}