// Ajusta src/api/shop.ts (createOrder envia carteira e rede). Pode rodar mais de uma vez.
import { readFileSync, writeFileSync } from 'node:fs'
const p = 'src/api/shop.ts'
let s = readFileSync(p, 'utf8')
if (s.includes('wallet?: string')) {
  console.log('shop.ts já está ajustado.')
} else {
  const a = s.replace('coupon?: string\n  idempotencyKey: string', 'coupon?: string\n  wallet?: string\n  network?: string\n  idempotencyKey: string')
  const b = a.replace('{ coupon: input.coupon }', '{ coupon: input.coupon, wallet: input.wallet, network: input.network }')
  if (a === s || b === a) { console.error('Padrão não encontrado em shop.ts: avise o mentor.'); process.exit(1) }
  writeFileSync(p, b)
  console.log('shop.ts ajustado.')
}
