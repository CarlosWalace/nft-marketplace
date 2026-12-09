import type { QueryClient } from '@tanstack/react-query'
import {
    createRootRouteWithContext,
    createRoute,
    createRouter,
    Link,
    Outlet,
    redirect,
} from '@tanstack/react-router'
import { sessionOptions } from '@/api/auth'
import { HomePage } from '@/features/catalog/HomePage'
import { queryClient } from '@/lib/query-client'
import { LoginPage } from '@/features/auth/LoginPage'

const rootRoute = createRootRouteWithContext<{ queryClient: QueryClient }>()({
    component: () => (
        <>
            <nav className="flex gap-4 border-b p-4">
                <Link to="/">Início</Link>
                <Link to="/login">Login</Link>
                <Link to="/cadastro">Cadastro</Link>
                <Link to="/perfil">Perfil</Link>
            </nav>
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
    // `redirect` guarda a página de onde o usuário veio, para retomar o fluxo depois do login
    validateSearch: (search: Record<string, unknown>): { redirect?: string } =>
        typeof search.redirect === 'string' ? { redirect: search.redirect } : {},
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

// Faz o TypeScript conhecer as rotas (links e parâmetros tipados)
declare module '@tanstack/react-router' {
    interface Register {
        router: typeof router
    }
}
