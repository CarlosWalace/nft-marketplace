import { expect, type Page } from '@playwright/test'

export const ALICE = { email: 'alice@demo.test', password: 'Senha@123', name: 'Alice Demo' }
export const BRUNO = { email: 'bruno@demo.test', password: 'Senha@456', name: 'Bruno Demo' }

type MockApi = {
  setStock: (nftId: string, editionId: string, available: number) => number
  replayStale: (nftId: string) => void
  disconnect: () => void
}

export async function login(page: Page, user = ALICE) {
  await page.goto('/login')
  await page.getByLabel('E-mail').fill(user.email)
  await page.getByLabel('Senha').fill(user.password)
  await page.getByRole('button', { name: 'Entrar', exact: true }).click()
  await expect(page.getByText(`Olá, ${user.name}`)).toBeVisible()
}

/** Espera a conexão em tempo real estar aberta. */
export async function waitLive(page: Page) {
  await expect(page.getByRole('status').filter({ hasText: 'Ao vivo' })).toBeVisible()
}

/** Preenche o perfil do colecionador do pagamento (nome e e-mail já vêm da sessão). */
export async function fillCollector(page: Page) {
  await page.getByLabel('Nome de usuário').fill('alice_demo')
  await page.getByRole('combobox', { name: 'Rede', exact: true }).selectOption('ethereum')
  await page.getByLabel('Nome do perfil').fill('Alice Colecionadora')
  await page.getByLabel('Endereço da carteira').fill(`0x${'a'.repeat(40)}`)
  await page.getByRole('combobox', { name: 'Tipo de carteira', exact: true }).selectOption('metamask')
  await page.getByLabel('Nome ENS').fill('alice-demo')
}

// Importante: o que vai dentro de page.evaluate roda no NAVEGADOR e não enxerga
// variáveis ou funções deste arquivo. Por isso cada callback acessa window.__mock direto.

export function setStock(page: Page, nftId: string, editionId: string, available: number) {
  return page.evaluate(
    (a) => (window as unknown as { __mock: MockApi }).__mock.setStock(a.nftId, a.editionId, a.available),
    { nftId, editionId, available },
  )
}

export function replayStale(page: Page, nftId: string) {
  return page.evaluate(
    (id) => (window as unknown as { __mock: MockApi }).__mock.replayStale(id),
    nftId,
  )
}

export function dropConnection(page: Page) {
  return page.evaluate(() => (window as unknown as { __mock: MockApi }).__mock.disconnect())
}
