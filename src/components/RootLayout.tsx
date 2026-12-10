import { Outlet, useRouterState } from '@tanstack/react-router'
import { BottomNav } from './BottomNav'
import { Footer } from './Footer'
import { Header } from './Header'

export function RootLayout() {
  const pathname = useRouterState({ select: (r) => r.location.pathname })
  // No mobile, login e cadastro ocupam a tela inteira (Figma "Mobile / Login")
  const bare = pathname === '/login' || pathname === '/cadastro' ? 'max-md:hidden' : ''
  return (
    <>
      <a
        href="#conteudo"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-brand focus:px-4 focus:py-2 focus:font-bold focus:text-ink"
      >
        Pular para o conteúdo
      </a>
      <div className={bare}>
        <Header />
      </div>
      <div id="conteudo" tabIndex={-1} className="outline-none">
        <Outlet />
      </div>
      <div className={bare}>
        <Footer />
      </div>
      <div aria-hidden="true" className={`h-24 md:hidden ${bare}`} />
      <BottomNav />
    </>
  )
}
