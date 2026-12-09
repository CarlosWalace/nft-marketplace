import { QueryClientProvider } from '@tanstack/react-query'
import { RouterProvider } from '@tanstack/react-router'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/roboto-mono'
import './index.css'
import { queryClient } from './lib/query-client'
import { router } from './router'

/** Mocks ligados por padrão; para desligar: VITE_ENABLE_MOCKS=false */
async function enableMocking() {
  if (import.meta.env.VITE_ENABLE_MOCKS === 'false') return
  const { initDb } = await import('./mocks/db')
  const { initScenario } = await import('./mocks/scenarios')
  const { installDevTools } = await import('./mocks/dev-tools')
  const { worker } = await import('./mocks/browser')
  await initDb()
  initScenario()
  installDevTools()
  await worker.start({ onUnhandledRequest: 'bypass' })
}

enableMocking().then(() => {
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <QueryClientProvider client={queryClient}>
        <RouterProvider router={router} />
      </QueryClientProvider>
    </StrictMode>,
  )
})
