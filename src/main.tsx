import { QueryClientProvider } from '@tanstack/react-query'
import { queryClient } from './lib/query-client'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'

/** Mocks ligados por padrão; para desligar: VITE_ENABLE_MOCKS=false */
async function enableMocking() {
  if (import.meta.env.VITE_ENABLE_MOCKS === 'false') return
  const { initDb } = await import('./mocks/db')
  const { initScenario } = await import('./mocks/scenarios')
  const { worker } = await import('./mocks/browser')
  await initDb()
  initScenario()
  await worker.start({ onUnhandledRequest: 'bypass' })
}

enableMocking().then(() => {

  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <QueryClientProvider client={queryClient}>
        <App />
      </QueryClientProvider>
    </StrictMode>
  )
})