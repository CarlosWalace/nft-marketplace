/** Valores em ETH trafegam como string decimal (ex.: "1.25") para não perder precisão. */
export type Eth = string

export type NetworkId = 'ethereum' | 'polygon' | 'solana'

export interface Edition {
  id: string
  label: string
  price: Eth
  /** Preço anterior (promoção). Só informativo: a cobrança usa sempre `price`. */
  originalPrice?: Eth
  available: number // unidades disponíveis
}

export interface Nft {
  id: string
  name: string
  collection: string
  creator: string
  category: string
  network: NetworkId
  description: string
  image: string
  editions: Edition[]
  version: number // sobe a cada mudança (usado no tempo real)
  listedAt: number // ordem de listagem (maior = mais recente)
  trending: boolean
}

export interface Paginated<T> {
  items: T[]
  page: number
  pageSize: number
  total: number
}

export type NftTab = 'new' | 'trending'

export interface NftQuery {
  search?: string
  category?: string
  network?: string
  tab?: NftTab
  minPrice?: Eth
  maxPrice?: Eth
  sort?: 'price_asc' | 'price_desc' | 'name' | 'recent'
  page?: number
}

export interface FacetOption {
  id: string
  label: string
  count: number
}

/** Opções de filtro (com contagens) e limites de preço do catálogo. */
export interface Facets {
  categories: FacetOption[]
  networks: FacetOption[]
  price: { min: Eth; max: Eth }
}

export interface HeroSlide {
  id: string
  eyebrow: string
  title: string
  text: string
  cta: string
  image: string
  imageAlt: string
}

export interface Promo {
  id: string
  title: string
  text: string
  cta: string
  image: string
}

export interface Article {
  id: string
  image: string
  date: string
  readTime: string
  title: string
  excerpt: string
}

/** Conteúdo editorial da página inicial. */
export interface HomeContent {
  hero: HeroSlide[]
  featured: Nft
  featuredImage: string
  promos: Promo[]
  articles: Article[]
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
  createdAt?: string // ISO 8601
  wallet?: string // tipo de carteira escolhido no pagamento
  network?: string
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
