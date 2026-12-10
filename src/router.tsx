import type { QueryClient } from '@tanstack/react-query'
import {
  createRootRouteWithContext,
  createRoute,
  createRouter,
  Outlet,
  redirect,
} from '@tanstack/react-router'
import { sessionOptions } from '@/api/auth'
import { setSessionExpiredHandler } from '@/api/client'
import type { NftQuery } from '@/api/types'
import { BottomNav } from '@/components/BottomNav'
import { Footer } from '@/components/Footer'
import { Header } from '@/components/Header'
import { LoginPage } from '@/features/auth/LoginPage'
import { RegisterPage } from '@/features/auth/RegisterPage'
import { CartPage } from '@/features/cart/CartPage'
import { HomePage } from '@/features/catalog/HomePage'
import { NftDetailPage } from '@/features/catalog/NftDetailPage'
import { CheckoutPage } from '@/features/checkout/CheckoutPage'
import { OrderPage } from '@/features/checkout/OrderPage'
import { ProfilePage } from '@/features/profile/ProfilePage'
import { WalletsPage } from '@/features/profile/WalletsPage'
import { queryClient } from '@/lib/query-client'
import { setSessionUser } from '@/lib/session-cache'

const SORTS = ['price_asc', 'price_desc', 'name', 'recent'] as const
const TABS = ['new', 'trending'] as const
/** O parser da URL transforma "123" em número: aceitamos string ou número. */
const str = (v: unknown) =>
  typeof v === 'number' ? String(v) : typeof v === 'string' && v !== '' ? v : undefined

/** Rota que exige sessão: sem login, vai para /login lembrando o destino. */
const requireSession = async ({
  context,
  location,
}: {
  context: { queryClient: QueryClient }
  location: { href: string }
}) => {
  const user = await context.queryClient.ensureQueryData(sessionOptions)
  if (!user) throw redirect({ to: '/login', search: { redirect: location.href } })
}

const rootRoute = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  component: () => (
    <>
      <a
        href="#conteudo"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-brand focus:px-4 focus:py-2 focus:font-bold focus:text-ink"
      >
        Pular para o conteúdo
      </a>
      <Header />
      <div id="conteudo" tabIndex={-1} className="outline-none">
        <Outlet />
      </div>
      <Footer />
      <div aria-hidden="true" className="h-24 md:hidden" />
      <BottomNav />
    </>
  ),
  notFoundComponent: () => <p className="p-8">Página não encontrada.</p>,
})

const homeRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/',
  validateSearch: (s: Record<string, unknown>): NftQuery => {
    const page = Math.floor(Number(s.page))
    return {
      search: str(s.search),
      category: str(s.category),
      network: str(s.network),
      tab: TABS.find((x) => x === s.tab),
      minPrice: str(s.minPrice),
      maxPrice: str(s.maxPrice),
      sort: SORTS.find((x) => x === s.sort),
      page: page > 1 ? page : undefined,
    }
  },
  component: HomePage,
})

const nftRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/nft/$id',
  component: NftDetailPage,
})

const loginRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/login',
  validateSearch: (search: Record<string, unknown>): { redirect?: string; expired?: boolean } => ({
    ...(typeof search.redirect === 'string' ? { redirect: search.redirect } : {}),
    ...(search.expired === true || search.expired === 'true' ? { expired: true } : {}),
  }),
  component: LoginPage,
})

const registerRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/cadastro',
  component: RegisterPage,
})

const cartRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/carrinho',
  beforeLoad: requireSession,
  component: CartPage,
})

const checkoutRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/checkout',
  beforeLoad: requireSession,
  validateSearch: (s: Record<string, unknown>): { coupon?: string } => ({ coupon: str(s.coupon) }),
  component: CheckoutPage,
})

const orderRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/pedido/$id',
  beforeLoad: requireSession,
  component: OrderPage,
})

const profileRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/perfil',
  beforeLoad: requireSession,
  component: ProfilePage,
})

const walletsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/perfil/carteiras',
  beforeLoad: requireSession,
  component: WalletsPage,
})

const routeTree = rootRoute.addChildren([
  homeRoute,
  nftRoute,
  loginRoute,
  registerRoute,
  cartRoute,
  checkoutRoute,
  orderRoute,
  profileRoute,
  walletsRoute,
])

export const router = createRouter({ routeTree, context: { queryClient } })

declare module '@tanstack/react-router' {
  interface Register {
    router: typeof router
  }
}

// Sessão expirada no meio do uso: limpa os dados e volta ao login, lembrando a página atual
setSessionExpiredHandler(() => {
  setSessionUser(queryClient, null)
  router.navigate({
    to: '/login',
    search: { redirect: router.state.location.href, expired: true },
  })
})
