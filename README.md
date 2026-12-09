# NFT Marketplace

Marketplace de NFTs em React + TypeScript, com API, autenticação, carrinho, checkout e tempo real **simulados na camada de rede** (MSW + Socket.IO).

- **Aplicação publicada:** _(cole aqui a URL da Vercel)_
- **Arquitetura, decisões e limitações:** [ARCHITECTURE.md](./ARCHITECTURE.md)

## Stack

React 19, TypeScript, Vite, TanStack Router, TanStack Query, Axios, Socket.IO client, Tailwind CSS, shadcn/ui, MSW, Playwright.

## Setup

Requisitos: Node 20 ou superior.

```bash
npm install
npm run dev
```

Abra http://localhost:5173. Os mocks sobem junto com a aplicação, sem nenhum serviço externo.

## Comandos

| Comando | O que faz |
|---|---|
| `npm run dev` | Desenvolvimento, com mocks |
| `npm run build` | Build de produção (os mocks continuam ligados) |
| `npm run preview` | Serve o build em http://localhost:4173 |
| `npm run typecheck` | Verificação de tipos |
| `npm run lint` | ESLint |
| `npm run e2e` | Testes Playwright (build + preview + 16 testes) |
| `npx playwright show-report` | Relatório HTML dos testes |

Na primeira execução dos testes: `npx playwright install chromium`.

## Variáveis de ambiente

Veja `.env.example`.

| Variável | Padrão | Função |
|---|---|---|
| `VITE_ENABLE_MOCKS` | `true` | `false` desliga o MSW |
| `VITE_MOCK_SCENARIO` | `default` | Cenário de rede inicial |
| `VITE_REALTIME_URL` | `wss://realtime.nft.test` | Endereço do Socket.IO |

## Credenciais fictícias

| Usuário | E-mail | Senha |
|---|---|---|
| Alice | `alice@demo.test` | `Senha@123` |
| Bruno | `bruno@demo.test` | `Senha@456` |

Cupons: `WELCOME10` (10%) e `NFT20` (20%).

## Cenários de rede

Adicione `?scenario=<nome>` a qualquer URL. A escolha fica salva no navegador até ser trocada.

| Cenário | Comportamento |
|---|---|
| `default` | 150 ms de latência, tudo funciona |
| `slow` | 2,5 s em toda requisição |
| `variable` | Latência alternando (1200, 200, 800, 100 ms): respostas chegam fora de ordem |
| `error` | Toda requisição falha com HTTP 500 |
| `flaky` | As 3 primeiras requisições falham com 503; depois funciona |
| `offline` | Falha de conexão (sem resposta) |
| `timeout` | A requisição nunca responde (o Axios aborta em 8 s) |

**Voltar ao normal:** `?scenario=default`.

### Reproduzir os fluxos de falha

- **Erro com recuperação:** `/?scenario=flaky`, espere o erro e clique em "Tentar de novo".
- **Busca com respostas fora de ordem:** `/?scenario=variable` e digite rápido na busca: o resultado final é sempre o da última busca.
- **Pedido sem cobrança duplicada:** `/?scenario=flaky`, monte um carrinho e confirme. Repetir "Tentar de novo" reutiliza a mesma chave de idempotência.
- **Favorito com reversão:** `/?scenario=error` e clique no coração: o estado volta ao anterior.

## Reset e ferramentas de teste

O estado dos mocks persiste no `localStorage` para sobreviver ao refresh. No console do navegador:

```js
__mock.reset()                                 // volta ao estado inicial conhecido (recarrega a página)
__mock.setStock('nft-2', '2-standard', 0)      // muda estoque e transmite o evento ao vivo
__mock.duplicate('nft-2')                      // reenvia o mesmo evento (a UI deve ignorar)
__mock.replayStale('nft-2')                    // envia um evento antigo (a UI deve ignorar)
__mock.disconnect()                            // derruba a conexão em tempo real
```

## Testes E2E

`npm run e2e` cobre, em desktop e mobile: catálogo e paginação, filtros na URL, login e erro de senha, rota privada com retorno ao destino, compra com cupom até o recibo, isolamento entre usuários, estoque em tempo real, eventos antigos descartados, queda e reconexão, e erro de API com tentativa de novo. Cada teste roda em um navegador novo (estado isolado). O relatório HTML e os traces das falhas ficam em `playwright-report/` e `test-results/`.

## Deploy

Publicado na Vercel (preset Vite). O `vercel.json` reescreve as rotas para o `index.html`, então acesso direto e refresh funcionam.