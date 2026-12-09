import { HttpResponse } from 'msw'
import type { ApiError, User } from '@/api/types'
import { getDb, saveDb, type StoredUser } from './db'

const SESSION_TTL = 60 * 60 * 1000 // 1h

/** Nunca devolver o passwordHash para o cliente. */
export function toPublicUser(u: StoredUser): User {
    return { id: u.id, name: u.name, email: u.email, avatar: u.avatar }
}

export function createSession(userId: string): string {
    const token = crypto.randomUUID()
    getDb().sessions[token] = { userId, expiresAt: Date.now() + SESSION_TTL }
    saveDb()
    return token
}

export function readToken(request: Request): string | null {
    const header = request.headers.get('Authorization')
    return header?.startsWith('Bearer ') ? header.slice(7) : null
}

/** Usuário da sessão válida; null se não há token, ele é desconhecido ou expirou. */
export function getSessionUser(request: Request): StoredUser | null {
    const token = readToken(request)
    if (!token) return null
    const db = getDb()
    const session = db.sessions[token]
    if (!session) return null
    if (session.expiresAt < Date.now()) {
        delete db.sessions[token]
        saveDb()
        return null
    }
    return db.users.find((u) => u.id === session.userId) ?? null
}

export function unauthorized() {
    return HttpResponse.json<ApiError>(
        { code: 'unauthenticated', message: 'Sessão inválida ou expirada.' },
        { status: 401 },
    )
}