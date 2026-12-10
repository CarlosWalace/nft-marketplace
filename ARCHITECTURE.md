# Arquitetura, decisões e limitações

## Visão geral

SPA em React + TypeScript (Vite). Toda a "API" é simulada na camada de rede com **MSW**: componentes, hooks e o cliente Axios não contêm respostas fictícias nem caminhos alternativos de negócio. Desligando `VITE_ENABLE_MOCKS`, as mesmas chamadas iriam para um backend real.

```
UI (features/*)  →  TanStack Query (src/api/*)  →  Axios (/api)  →  MSW handlers (src/mocks/handlers/*)  →  DB mock em localStorage
UI  ←  socket.io-client  ←  MSW (@mswjs/socket.io-binding)  ←  eventos emitidos pelos handlers
```

- `src/router.tsx`: TanStack Router em código. Rotas privadas usam `beforeLoad` com verificação de sessão; busca, filtros, ordenação e página vivem em `validateSearch` (estado na URL).
- `src/api/*`: contratos tipados (`types.ts`), `queryOptions` e mutations por recurso, sempre via Axios.
- `src/mocks/*`: handlers por recurso, banco, cenários, ferramentas de teste (`window.__mock`).
- `src/lib/eth.ts`: aritmética de ETH.
- `src/lib/session-cache.ts`: troca de usuário/logout.
- `e2e/`: testes Playwright. `scripts/lighthouse.mjs`: auditoria.

## Contratos REST

Base `/api`. Erros seguem `{ code, message, fields? }`: 422 validação (com `fields` por campo), 401 sessão inválida/expirada, 404 inexistente, 409 conflito (e-mail já cadastrado, chave de idempotência reutilizada com conteúdo diferente, disponibilidade), 5xx/503 falha transitória.

| Recurso | Rotas |
|---|---|
| Sessão e conta | cadastro, login, sessão atual, logout (handler `auth`) |
| Catálogo | `GET /home`, `GET /nfts` (busca, filtros, ordenação, paginação), `GET /nfts/:id`, `GET /facets` |
| Favoritos | `GET /favorites`, `PUT /favorites/:nftId`, `DELETE /favorites/:nftId` |
| Carrinho | `GET /cart`, `PUT /cart/items` |
| Cotação | `POST /cart/quote` (cupom, disponibilidade, descontos, taxa de rede, total) |
| Pedidos | `POST /orders` (cabeçalho `Idempotency-Key`), `GET /orders/:id` |
| Perfil | `GET /profile`, `PUT /profile` (dados, avatar, troca de senha com senha atual) |
| Carteiras | `GET /wallets`, `PUT /wallets/primary`, `POST /wallets/secondary`, `DELETE /wallets/secondary` |

Valores em ETH trafegam como **strings decimais** com até 18 casas e são somados/multiplicados com `bigint` (sem `number`/ponto flutuante). Quantidades são inteiras. A cotação da API é a referência do pedido.

## Sessão

- Sessão por token guardado pelo mock; a consulta da sessão é recuperada após refresh.
- Rotas privadas (checkout, perfil, carteiras, favoritos, pedidos) redirecionam para `/login?redirect=<destino>`; após o login o usuário volta ao destino.
- Resposta 401 durante a navegação ou o checkout leva a `/login?redirect=<url atual>&expired=true`, com aviso de sessão expirada; o contexto é retomado após novo login.
- Logout e troca de usuário usam `setSessionUser`, que remove do cache todas as consultas que não são da sessão. Dados privados de um usuário não aparecem para o seguinte (coberto por teste E2E de isolamento).
- Senhas são tratadas apenas pelo mock, nunca em claro no repositório; as credenciais do README são fictícias.

## Carrinho

- Mantido no servidor simulado, por usuário; sobrevive a refresh. O visitante mantém os itens ao autenticar.
- Alterações de quantidade respeitam a disponibilidade por NFT e edição.
- O resumo vem sempre de `POST /cart/quote` (subtotal, desconto, taxa de rede, total), com `staleTime: 0` e `retry: false`.
- Após pedido confirmado, só os itens e quantidades comprados saem do carrinho; em falha, os itens são preservados.

## Pedidos e idempotência

- `POST /orders` exige `Idempotency-Key`. A mesma chave com o mesmo conteúdo devolve o mesmo pedido; com conteúdo diferente, 409.
- O checkout mantém a chave em falhas de conexão/timeout (reenvio seguro) e gera nova chave após erro definitivo.
- O pedido nasce `pending` e muda para `confirmed` ou `refused` na simulação; ambos são terminais. A tela de pedido faz polling (1 s) enquanto está `pending`, o que permite recuperar o estado após refresh ou reconexão sem criar outra compra.
- O recibo exibe o snapshot gravado no pedido (itens, valores, data, tipo de carteira e rede). Mudanças posteriores no catálogo não o alteram. Só se exibe confirmação para pedido efetivamente confirmado. Hash de transação e link do Etherscan são simulados (o botão está desabilitado).
- O endereço da carteira nunca é gravado no pedido, só tipo e rede.

## Estratégia de cache (TanStack Query)

- Chaves por recurso e por parâmetro (`['nfts', filtros...]`, `['quote', cupom]`, `['orders', id]`, `['favorites']`, `['cart']`), o que isola o cache por consulta.
- Todas as queries recebem `signal` do Axios: consultas obsoletas são canceladas, e respostas fora de ordem (cenário `variable`) não sobrescrevem a mais recente.
- Cotação: `staleTime: 0`, sem retry automático (falha vira feedback para o usuário). Pedido: polling apenas enquanto `pending`.
- Mutations atualizam o cache com `setQueryData` a partir da resposta (favoritos e carrinho) e invalidam o que depende delas.
- **Atualização otimista com rollback:** favoritos. Em falha (`?scenario=error`), o estado volta ao anterior.
- Estados de carregamento, vazio, erro (com "Tentar de novo") e atualização em segundo plano são tratados nas telas.

## Tempo real e reconciliação com REST

- Cliente: `socket.io-client`. Servidor simulado: MSW com `@mswjs/socket.io-binding` (`ws.link`), emitindo eventos a partir das mesmas mudanças de estado que alimentam as respostas REST. Nada atualiza a UI por setters diretos.
- Eventos de NFT (preço/disponibilidade) e de pedido carregam identidade, recurso afetado e **versão**. O cliente descarta duplicatas e versões antigas (não regride estado, não reaplica efeitos). Cobertos pelo teste "estoque esgotado chega ao vivo e eventos antigos são ignorados".
- Em reconexão, os recursos ativos são reconciliados refazendo as consultas REST ("interface converge depois de uma queda de conexão").
- Ao sair ou trocar de usuário, as subscriptions da sessão anterior são encerradas e o cache privado é limpo.
- Cenário de carrinho: NFT no carrinho muda de preço/estoque → a UI avisa, o resumo é atualizado → o checkout exige nova confirmação com a cotação nova.
- **Limitações do transporte simulado:** o servidor Socket.IO existe só no navegador (MSW); não há rooms/autenticação reais de socket, e a conexão depende do Service Worker ativo. `__mock.disconnect()` simula a queda.

## Mocking

- Banco em `localStorage` (`nft-mock-db-v2`): NFTs, usuários, sessões, favoritos, carrinhos, carteiras, perfis e pedidos, consistentes entre si e entre REST e eventos. `__mock.reset()` restaura o estado conhecido.
- Cenários configuráveis e reproduzíveis por `?scenario=` ou `VITE_MOCK_SCENARIO`: ver README.
- Mocks ativos também no build de demonstração (Vercel).

## UX, acessibilidade e desvios do Figma

- Mobile: classes responsivas do Tailwind sobre o mesmo DOM; menu inferior (`BottomNav`) nas telas de descoberta e conta; cabeçalho oculto em login/cadastro mobile.
- Formulários com `label` associado, erros ligados ao campo, foco visível e navegação por teclado; status do recibo e mutações com `role="status"`.
- Ações fora do escopo (login social, itens de menu do perfil sem tela, Etherscan) aparecem desabilitadas com explicação, sem simular sucesso.
- Desvios do Figma: avaliação por estrelas no detalhe mobile omitida (não há dado de avaliação na API); imagens usadas em 1x a partir das exportações; Perfil, Carteiras e Confirmação não têm frame mobile dedicado.
- Estado de pré-preenchimento do checkout com carteiras salvas implementado no mobile; no desktop o formulário é preenchido manualmente.

## Testes

Playwright, projetos `desktop` e `mobile`, contra `vite build` + `vite preview`; 12 testes por projeto (ver README). Cada teste parte de navegador novo. **Limitação:** não há regressão visual com baselines versionadas nem testes dedicados de avatar/troca de senha e de skeleton em carregamento lento.

## Lighthouse

Medido no ambiente de desenvolvimento (uma execução por página e perfil, build de produção, cenário `default`):

| Página / perfil | Perf | A11y | Best Pract. | SEO |
|---|---:|---:|---:|---:|
| Início mobile | 90 | 100 | 96 | 83 |
| Detalhe mobile | 84 | 100 | 96 | 83 |
| Início desktop | 82 | 95 | 96 | 83 |
| Detalhe desktop | 95 | 100 | 96 | 83 |

`npm run lighthouse` repete a medição três vezes e reporta a mediana, com LCP, CLS e TBT, em `lighthouse-report/`. Causas das notas abaixo da meta: JavaScript não usado (bundle inclui MSW e Socket.IO simulado porque os mocks fazem parte da entrega), LCP das imagens do catálogo, e SEO limitado por ausência de conteúdo indexável adicional em uma SPA com dados simulados. Foram corrigidos meta description, `robots.txt`, favicon e ordem de títulos.

## Limitações conhecidas

- Integração real de blockchain, carteiras e pagamento está fora do escopo (tudo simulado).
- Tempo real depende do MSW no navegador.
- Itens citados em "Testes" e "UX" acima.
