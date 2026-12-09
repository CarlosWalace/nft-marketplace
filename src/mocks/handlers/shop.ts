import { delay, http, HttpResponse, type DefaultBodyType, type PathParams } from 'msw'
import type { ApiError, ApiErrorCode, CartItem, Order, Quote } from '@/api/types'
import { formatEth, parseEth } from '@/lib/eth'
import { getDb, saveDb, type StoredOrder } from '../db'
import { emitNftUpdated } from '../events'
import { getSessionUser, unauthorized } from '../session'

const COUPONS: Record<string, number> = { WELCOME10: 10, NFT20: 20 } // % de desconto
const NETWORK_FEE = '0.005'

function apiError(
    status: number,
    code: ApiErrorCode,
    message: string,
    fields?: Record<string, string>,
) {
    const body: ApiError = { code, message, fields }
    return HttpResponse.json(body, { status })
}

function toOrder(o: StoredOrder): Order {
    return { id: o.id, status: o.status, quote: o.quote, txHash: o.txHash, version: o.version }
}

type QuoteResult = { quote: Quote } | { error: Response }

/** Calcula preços e valida estoque. Toda a regra de negócio da cotação mora aqui. */
function computeQuote(items: CartItem[], couponInput?: string): QuoteResult {
    if (items.length === 0) return { error: apiError(422, 'validation', 'Seu carrinho está vazio.') }

    const db = getDb()
    let subtotal = 0n
    let version = 0
    const lines: Quote['items'] = []

    for (const item of items) {
        const nft = db.nfts.find((n) => n.id === item.nftId)
        const edition = nft?.editions.find((e) => e.id === item.editionId)
        if (!nft || !edition) {
            return { error: apiError(404, 'not_found', 'Um item do carrinho não existe mais.') }
        }
        if (item.quantity > edition.available) {
            return {
                error: apiError(409, 'conflict', `${nft.name} (${edition.label}) não tem estoque suficiente.`),
            }
        }
        const unit = parseEth(edition.price)
        const line = unit * BigInt(item.quantity)
        subtotal += line
        version += nft.version
        lines.push({ ...item, unitPrice: formatEth(unit), lineTotal: formatEth(line) })
    }

    const coupon = couponInput?.trim().toUpperCase() || undefined
    let discount = 0n
    if (coupon) {
        const percent = COUPONS[coupon]
        if (!percent) {
            return { error: apiError(422, 'validation', 'Cupom inválido.', { coupon: 'Cupom inválido.' }) }
        }
        discount = (subtotal * BigInt(percent)) / 100n
    }

    const fee = parseEth(NETWORK_FEE)
    return {
        quote: {
            items: lines,
            subtotal: formatEth(subtotal),
            discount: formatEth(discount),
            networkFee: formatEth(fee),
            total: formatEth(subtotal - discount + fee),
            coupon,
            version,
        },
    }
}

type CartBody = { nftId?: string; editionId?: string; quantity?: number }
type CouponBody = { coupon?: string }

export const shopHandlers = [
    // ---------- Favoritos ----------
    http.get<PathParams, DefaultBodyType, DefaultBodyType>('/api/favorites', ({ request }) => {
        const user = getSessionUser(request)
        if (!user) return unauthorized()
        return HttpResponse.json(getDb().favorites[user.id] ?? [])
    }),

    http.put<PathParams, DefaultBodyType, DefaultBodyType>(
        '/api/favorites/:nftId',
        ({ request, params }) => {
            const user = getSessionUser(request)
            if (!user) return unauthorized()
            const nftId = String(params.nftId)
            const db = getDb()
            if (!db.nfts.some((n) => n.id === nftId)) return apiError(404, 'not_found', 'NFT não encontrado.')
            const current = db.favorites[user.id] ?? []
            db.favorites[user.id] = current.includes(nftId) ? current : [...current, nftId]
            saveDb()
            return HttpResponse.json(db.favorites[user.id])
        },
    ),

    http.delete<PathParams, DefaultBodyType, DefaultBodyType>(
        '/api/favorites/:nftId',
        ({ request, params }) => {
            const user = getSessionUser(request)
            if (!user) return unauthorized()
            const db = getDb()
            db.favorites[user.id] = (db.favorites[user.id] ?? []).filter((id) => id !== String(params.nftId))
            saveDb()
            return HttpResponse.json(db.favorites[user.id])
        },
    ),

    // ---------- Carrinho ----------
    http.get<PathParams, DefaultBodyType, DefaultBodyType>('/api/cart', ({ request }) => {
        const user = getSessionUser(request)
        if (!user) return unauthorized()
        return HttpResponse.json(getDb().carts[user.id] ?? [])
    }),

    /** Define a quantidade de uma edição (0 remove). */
    http.put<PathParams, CartBody, DefaultBodyType>('/api/cart/items', async ({ request }) => {
        const user = getSessionUser(request)
        if (!user) return unauthorized()
        const { nftId, editionId, quantity } = await request.json()

        if (typeof quantity !== 'number' || !Number.isInteger(quantity) || quantity < 0) {
            return apiError(422, 'validation', 'Quantidade inválida.', {
                quantity: 'A quantidade deve ser um número inteiro.',
            })
        }
        const db = getDb()
        const nft = db.nfts.find((n) => n.id === nftId)
        const edition = nft?.editions.find((e) => e.id === editionId)
        if (!nft || !edition) return apiError(404, 'not_found', 'Edição não encontrada.')
        if (quantity > edition.available) {
            return apiError(409, 'conflict', `Só há ${edition.available} unidade(s) disponível(is).`, {
                quantity: `Máximo: ${edition.available}`,
            })
        }

        const rest = (db.carts[user.id] ?? []).filter(
            (i) => !(i.nftId === nft.id && i.editionId === edition.id),
        )
        db.carts[user.id] = quantity === 0 ? rest : [...rest, { nftId: nft.id, editionId: edition.id, quantity }]
        saveDb()
        return HttpResponse.json(db.carts[user.id])
    }),

    // ---------- Cotação ----------
    http.post<PathParams, CouponBody, DefaultBodyType>('/api/cart/quote', async ({ request }) => {
        const user = getSessionUser(request)
        if (!user) return unauthorized()
        const body = await request.json().catch((): CouponBody => ({}))
        const result = computeQuote(getDb().carts[user.id] ?? [], body.coupon)
        return 'error' in result ? result.error : HttpResponse.json(result.quote)
    }),

    // ---------- Pedidos ----------
    http.get<PathParams, DefaultBodyType, DefaultBodyType>('/api/orders', ({ request }) => {
        const user = getSessionUser(request)
        if (!user) return unauthorized()
        const mine = getDb().orders.filter((o) => o.userId === user.id)
        return HttpResponse.json(mine.map(toOrder))
    }),

    http.get<PathParams, DefaultBodyType, DefaultBodyType>('/api/orders/:id', ({ request, params }) => {
        const user = getSessionUser(request)
        if (!user) return unauthorized()
        const order = getDb().orders.find((o) => o.id === params.id && o.userId === user.id)
        // Pedido de outro usuário responde 404, sem revelar que existe
        return order ? HttpResponse.json(toOrder(order)) : apiError(404, 'not_found', 'Pedido não encontrado.')
    }),

    /** Cria o pedido. Idempotente: a mesma Idempotency-Key nunca cobra duas vezes. */
    http.post<PathParams, CouponBody, DefaultBodyType>('/api/orders', async ({ request }) => {
        const user = getSessionUser(request)
        if (!user) return unauthorized()

        const key = request.headers.get('Idempotency-Key')
        if (!key) return apiError(422, 'validation', 'Chave de idempotência ausente.')

        const body = await request.json().catch((): CouponBody => ({}))
        const db = getDb()
        const cart = db.carts[user.id] ?? []
        const fingerprint = JSON.stringify({
            items: [...cart].sort((a, b) => a.editionId.localeCompare(b.editionId)),
            coupon: body.coupon?.trim().toUpperCase() ?? null,
        })

        // Repetição da mesma chave: devolve o pedido já criado (inclusive se ainda está pendente)
        const existing = db.orders.find((o) => o.userId === user.id && o.idempotencyKey === key)
        if (existing) {
            if (existing.fingerprint !== fingerprint) {
                return apiError(409, 'conflict', 'Esta chave de idempotência já foi usada com outro conteúdo.')
            }
            // Repetição durante o processamento: espera concluir e devolve o mesmo resultado
            for (let i = 0; i < 50 && existing.status === 'pending'; i++) await delay(100)
            return HttpResponse.json(toOrder(existing), { status: 200 })
        }

        const initial = computeQuote(cart, body.coupon)
        if ('error' in initial) return initial.error

        // Registra o pedido como pendente ANTES do atraso: requisições simultâneas com a
        // mesma chave encontram este registro e não criam um segundo pedido.
        const order: StoredOrder = {
            id: `order-${crypto.randomUUID().slice(0, 8)}`,
            status: 'pending',
            quote: initial.quote,
            version: 1,
            userId: user.id,
            idempotencyKey: key,
            fingerprint,
        }
        db.orders.push(order)
        saveDb()

        await delay(900) // simula o processamento do pagamento

        // Reconfere o estoque no momento da confirmação (outra compra pode ter acontecido)
        const final = computeQuote(cart, body.coupon)
        if ('error' in final) {
            order.status = 'rejected'
            order.version += 1
            saveDb()
            return HttpResponse.json(toOrder(order), { status: 200 })
        }

        for (const item of final.quote.items) {
            const nft = db.nfts.find((n) => n.id === item.nftId)!
            nft.editions.find((e) => e.id === item.editionId)!.available -= item.quantity
            nft.version += 1
            emitNftUpdated(nft)
        }
        order.quote = final.quote // recibo = snapshot imutável do que foi cobrado
        order.status = 'confirmed'
        order.txHash = '0x' + (crypto.randomUUID() + crypto.randomUUID()).replaceAll('-', '')
        order.version += 1
        db.carts[user.id] = []
        saveDb()

        return HttpResponse.json(toOrder(order), { status: 201 })
    }),
]