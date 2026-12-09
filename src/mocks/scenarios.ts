import { delay, http, HttpResponse } from 'msw'
import type { ApiError } from '@/api/types'

export const SCENARIOS = [
    'default', // 150ms, tudo funciona
    'slow', // 2,5s em toda requisição
    'variable', // latência que alterna: respostas chegam fora de ordem
    'error', // todas as requisições falham com 500
    'flaky', // as 3 primeiras requisições falham (503); depois funciona
    'offline', // erro de conexão (sem resposta)
    'timeout', // a requisição nunca responde
] as const
export type ScenarioName = (typeof SCENARIOS)[number]

const KEY = 'nft-mock-scenario'

/** Lê ?scenario=nome da URL (se válido), salva e vale até trocar. Chamar uma vez na inicialização. */
export function initScenario(): void {
    const fromUrl = new URLSearchParams(window.location.search).get('scenario')
    if (fromUrl && SCENARIOS.includes(fromUrl as ScenarioName)) {
        localStorage.setItem(KEY, fromUrl)
    }
}

export function getScenario(): ScenarioName {
    const saved = localStorage.getItem(KEY) ?? import.meta.env.VITE_MOCK_SCENARIO
    return SCENARIOS.includes(saved as ScenarioName) ? (saved as ScenarioName) : 'default'
}

const VARIABLE_DELAYS = [1200, 200, 800, 100] // ciclo fixo = determinístico
let requestCount = 0

function fail(status: number, message: string) {
    return HttpResponse.json<ApiError>({ code: 'transient', message }, { status })
}

/** Middleware: se não devolver nada, a requisição segue para o handler real. */
export const scenarioHandler = http.all('/api/*', async () => {
    const n = requestCount++
    switch (getScenario()) {
        case 'slow':
            await delay(2500)
            return
        case 'variable':
            await delay(VARIABLE_DELAYS[n % VARIABLE_DELAYS.length])
            return
        case 'error':
            await delay(300)
            return fail(500, 'Erro interno do servidor.')
        case 'flaky':
            await delay(300)
            if (n < 3) return fail(503, 'Serviço indisponível.')
            return
        case 'offline':
            return HttpResponse.error()
        case 'timeout':
            await delay('infinite')
            return
        default:
            await delay(150)
    }
})