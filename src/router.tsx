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
import { Header } from '@/components/Header'
import { LoginPage } from '@/features/auth/LoginPage'
import { HomePage } from '@/features/catalog/HomePage'
import { queryClient } from '@/lib/query-client'
import { setSessionUser } from '@/lib/session-cache'

const rootRoute = createRootRouteWithContext<{ queryClient: QueryClient }>()({
    component: () => (
        <>
            <Header />
            <Outlet />
        </>
    ),
    notFoundComponent: () => <p className="p-8">Página não encontrada.</p>,
})

const homeRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: '/',
    component: HomePage,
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
    component: () => <p className="p-8">Tela de cadastro (próximo passo)</p>,
})

/** Rota privada: sem sessão, vai para o login lembrando o destino. */
const profileRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: '/perfil',
    beforeLoad: async ({ context, location }) => {
        const user = await context.queryClient.ensureQueryData(sessionOptions)
        if (!user) throw redirect({ to: '/login', search: { redirect: location.href } })
    },
    component: () => <p className="p-8">Área privada do colecionador</p>,
})

const routeTree = rootRoute.addChildren([homeRoute, loginRoute, registerRoute, profileRoute])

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