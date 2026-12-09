import { defineConfig, devices } from '@playwright/test'

export default defineConfig({
    testDir: './e2e',
    fullyParallel: true,
    retries: 1,
    reporter: [['list'], ['html', { open: 'never' }]],
    expect: { timeout: 10_000 },
    use: {
        baseURL: 'http://localhost:4173',
        trace: 'on-first-retry',
    },
    // Testa o build de produção, com os mocks ligados (como será publicado)
    webServer: {
        command: 'npm run build && npm run preview -- --port 4173 --strictPort',
        url: 'http://localhost:4173',
        reuseExistingServer: true,
        timeout: 180_000,
    },
    projects: [
        { name: 'desktop', use: { ...devices['Desktop Chrome'] } },
        { name: 'mobile', use: { ...devices['Pixel 5'] } },
    ],
})