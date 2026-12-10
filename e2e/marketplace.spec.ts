import { expect, test } from '@playwright/test'
import {
  ALICE,
  BRUNO,
  dropConnection,
  fillCollector,
  login,
  replayStale,
  setStock,
  waitLive,
} from './helpers'

test('catálogo lista 9 NFTs por página e pagina', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByTestId('nft-card')).toHaveCount(9)
  await expect(page.getByText('36 resultados')).toBeVisible()

  await page.getByRole('button', { name: 'Próxima página' }).click()
  await expect(page).toHaveURL(/page=2/)
  await expect(page.getByText('Página 2 de 4')).toBeVisible()
})

test('busca fica na URL e sobrevive ao recarregar', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Buscar', exact: true }).click()
  await page.getByLabel('Buscar NFTs').fill('golden')
  await page.keyboard.press('Enter')
  await expect(page).toHaveURL(/search=golden/)
  await expect(page.getByText('3 resultados')).toBeVisible()

  await page.reload()
  await expect(page.getByText('3 resultados')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Remover busca golden' })).toBeVisible()
})

test('filtros de coleção e seções do catálogo atualizam a lista', async ({ page }) => {
  await page.goto('/')
  // no mobile os filtros ficam atrás do botão "Filtros"
  await expect(page.getByTestId('nft-card').first()).toBeVisible()
  const filtros = page.getByRole('button', { name: 'Filtros' })
  const musica = page.getByRole('button', { name: /^Música/ })
  await expect(async () => {
    if (!(await musica.isVisible()) && (await filtros.isVisible())) await filtros.click()
    await expect(musica).toBeVisible({ timeout: 1000 })
  }).toPass()
  await musica.click()
  await expect(page).toHaveURL(/category=music/)
  await expect(page.getByText('4 resultados')).toBeVisible()

  await page.getByRole('button', { name: 'Em alta' }).click()
  await expect(page).toHaveURL(/tab=trending/)
  await expect(page.getByRole('button', { name: 'Em alta' })).toHaveAttribute('aria-pressed', 'true')
})

test('login com senha errada mostra o erro no campo', async ({ page }) => {
  await page.goto('/login')
  await page.getByLabel('E-mail').fill(ALICE.email)
  await page.getByLabel('Senha').fill('senha-errada')
  await page.getByRole('button', { name: 'Entrar', exact: true }).click()
  await expect(page.getByText('E-mail ou senha inválidos.')).toBeVisible()
})

test('rota privada redireciona ao login e retoma o destino', async ({ page }) => {
  await page.goto('/carrinho')
  await expect(page).toHaveURL(/\/login\?redirect=%2Fcarrinho/)

  await page.getByLabel('E-mail').fill(ALICE.email)
  await page.getByLabel('Senha').fill(ALICE.password)
  await page.getByRole('button', { name: 'Entrar', exact: true }).click()

  await expect(page).toHaveURL(/\/carrinho$/)
  await expect(page.getByRole('heading', { name: 'Carrinho' })).toBeVisible()
})

test('compra completa com cupom e isolamento entre usuários', async ({ page }) => {
  await login(page, ALICE)

  // adiciona ao carrinho
  await page.goto('/nft/nft-2')
  await page.getByRole('button', { name: 'Adicionar ao carrinho' }).click()
  await expect(page.getByRole('status').filter({ hasText: 'Adicionado ao carrinho' })).toBeVisible()
  await page.getByRole('link', { name: 'Ver carrinho' }).click()

  // cupom: 0.40 - 10% + taxa 0.005 = 0.365
  await page.getByLabel('Cupom de desconto').fill('WELCOME10')
  await page.getByRole('button', { name: 'Aplicar' }).click()
  await expect(page.getByText('Cupom WELCOME10 aplicado.')).toBeVisible()
  await expect(page.getByText('0.365 ETH').first()).toBeVisible()

  // checkout e recibo
  await page.getByRole('link', { name: 'Finalizar compra' }).click()
  await fillCollector(page)
  await page.getByRole('button', { name: 'Confirmar compra' }).click()
  await expect(page.getByRole('heading', { name: 'Recibo do pedido' })).toBeVisible()
  await expect(page.getByRole('status').filter({ hasText: 'Confirmado' })).toBeVisible()
  await expect(page.getByText('0.365 ETH').first()).toBeVisible()
  // carrinho zerou: o ícone do cabeçalho volta ao nome simples (sem "N itens")
  await expect(
    page.getByRole('banner').getByRole('link', { name: 'Carrinho', exact: true }),
  ).toBeVisible()

  // isolamento: outro usuário não enxerga o pedido nem o carrinho
  const orderUrl = page.url()
  await page.getByRole('button', { name: 'Sair' }).click()
  await login(page, BRUNO)
  await page.goto(orderUrl)
  await expect(page.getByText('Pedido não encontrado.')).toBeVisible()
  await page.goto('/carrinho')
  await expect(page.getByText('Seu carrinho está vazio.')).toBeVisible()
})

test('pagamento valida o perfil do colecionador', async ({ page }) => {
  await login(page, ALICE)
  await page.goto('/nft/nft-2')
  await page.getByRole('button', { name: 'Adicionar ao carrinho' }).click()
  await expect(page.getByRole('status').filter({ hasText: 'Adicionado ao carrinho' })).toBeVisible()

  await page.goto('/checkout')
  await page.getByRole('button', { name: 'Confirmar compra' }).click()
  await expect(page.getByText('Selecione uma rede.')).toBeVisible()

  await page.getByRole('combobox', { name: 'Rede', exact: true }).selectOption('ethereum')
  await page.getByRole('button', { name: 'Confirmar compra' }).click()
  await expect(page.getByText('Informe o endereço da carteira.')).toBeVisible()
  await expect(page.getByText('Selecione uma rede.')).toHaveCount(0)
})

test('estoque esgotado chega ao vivo e eventos antigos são ignorados', async ({ page }) => {
  await page.goto('/nft/nft-2')
  // espera a ficha carregar ANTES de mexer no estoque (senão ela já nasce com o estoque novo)
  await expect(page.getByRole('button', { name: 'Adicionar ao carrinho' })).toBeVisible()
  await waitLive(page)

  await setStock(page, 'nft-2', '2-standard', 0)
  await expect(page.getByText('Esgotada')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Esgotado' })).toBeDisabled()

  // evento antigo (versão menor, estoque 99) não pode desfazer o estado
  await replayStale(page, 'nft-2')
  await page.waitForTimeout(500)
  await expect(page.getByText('99 disponível(is)')).toHaveCount(0)
  await expect(page.getByText('Esgotada')).toBeVisible()
})

test('interface converge depois de uma queda de conexão', async ({ page }) => {
  await page.goto('/nft/nft-3')
  await expect(page.getByRole('button', { name: 'Adicionar ao carrinho' })).toBeVisible()
  await waitLive(page)

  await dropConnection(page)
  await setStock(page, 'nft-3', '3-standard', 0)

  // se o evento se perdeu na queda, a reconexão ressincroniza com a API
  await expect(page.getByText('Esgotada')).toBeVisible({ timeout: 15_000 })
  await waitLive(page)
})

test('erro da API mostra mensagem e botão de tentar de novo', async ({ page }) => {
  await page.goto('/?scenario=error')
  await expect(page.getByRole('alert')).toContainText('Não foi possível carregar os NFTs', {
    timeout: 20_000,
  })
  await expect(page.getByRole('button', { name: 'Tentar de novo' })).toBeVisible()
})

test('perfil valida, salva e reflete o nome no cabeçalho', async ({ page }) => {
  await login(page, ALICE)
  await page.goto('/perfil')
  await expect(page.getByRole('heading', { name: 'Perfil do colecionador' })).toBeVisible()

  await page.getByRole('button', { name: 'Salvar' }).click()
  await expect(page.getByText('Informe o apelido da carteira.')).toBeVisible()
  await expect(page.getByText('Informe seu nome ENS.')).toBeVisible()

  await page.getByLabel('Nome de exibição').fill('Alice Colecionadora')
  await page.getByLabel('Apelido da carteira').fill('alice-main')
  await page.getByLabel('Nome ENS', { exact: true }).fill('alice')
  await page.getByRole('button', { name: 'Salvar' }).click()
  await expect(page.getByText('Perfil salvo.')).toBeVisible()
  await expect(page.getByText('Olá, Alice Colecionadora')).toBeVisible()

  // erro devolvido pela API: e-mail de outra conta
  await page.getByLabel('E-mail', { exact: true }).fill(BRUNO.email)
  await page.getByRole('button', { name: 'Salvar' }).click()
  await expect(page.getByText('E-mail já cadastrado.')).toBeVisible()
})

test('carteiras: salva a principal e gerencia a secundária', async ({ page }) => {
  await login(page, ALICE)
  await page.goto('/perfil/carteiras')
  await expect(page.getByRole('heading', { name: 'Carteira principal' })).toBeVisible()

  await page.getByRole('button', { name: 'Salvar carteira', exact: true }).click()
  await expect(page.getByText('Selecione uma rede.')).toBeVisible()
  await expect(page.getByText('Informe o endereço da carteira.')).toBeVisible()

  await page.getByLabel('Nome de exibição').fill('Alice')
  await page.getByLabel('Apelido da carteira', { exact: true }).fill('principal')
  await page.getByRole('combobox', { name: 'Rede', exact: true }).selectOption('ethereum')
  await page.getByLabel('Nome do perfil').fill('alice-perfil')
  await page.getByLabel('Endereço da carteira', { exact: true }).fill('0x' + 'a'.repeat(40))
  await page.getByRole('combobox', { name: 'Tipo de carteira', exact: true }).selectOption('metamask')
  await page.getByLabel('Código de indicação').fill('ALICE10')
  await page.getByLabel('Nome ENS', { exact: true }).fill('alice')
  await page.getByRole('button', { name: 'Salvar carteira', exact: true }).click()
  await expect(page.getByText('Carteira salva.')).toBeVisible()

  // secundária igual à principal, depois removida
  await page.getByLabel('Igual à carteira principal').check()
  await page.getByRole('button', { name: 'Adicionar', exact: true }).last().click()
  await expect(page.getByText('Remover carteira secundária')).toBeVisible()
  await page.getByRole('button', { name: 'Remover carteira secundária' }).click()
  await expect(page.getByText('Você ainda não adicionou uma carteira secundária.')).toBeVisible()
})
