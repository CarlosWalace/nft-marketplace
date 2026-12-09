import { http, HttpResponse, type DefaultBodyType, type PathParams } from 'msw'
import type { ApiError, AuthResult } from '@/api/types'
import { getDb, hashPassword, saveDb } from '../db'
import { createSession, getSessionUser, readToken, toPublicUser, unauthorized } from '../session'

type RegisterBody = { name?: string; email?: string; password?: string }
type LoginBody = { email?: string; password?: string }

function validation(fields: Record<string, string>) {
    const error: ApiError = { code: 'validation', message: 'Dados inválidos.', fields }
    return HttpResponse.json(error, { status: 422 })
}

export const authHandlers = [
    http.post<PathParams, RegisterBody, DefaultBodyType>('/api/auth/register', async ({ request }) => {
        const body = await request.json()
        const name = body.name?.trim() ?? ''
        const email = body.email?.trim().toLowerCase() ?? ''
        const password = body.password ?? ''

        const fields: Record<string, string> = {}
        if (name.length < 2) fields.name = 'Informe seu nome.'
        if (!/^\S+@\S+\.\S+$/.test(email)) fields.email = 'E-mail inválido.'
        if (password.length < 8) fields.password = 'A senha precisa de ao menos 8 caracteres.'
        if (Object.keys(fields).length) return validation(fields)

        const db = getDb()
        if (db.users.some((u) => u.email === email)) {
            const conflict: ApiError = {
                code: 'conflict',
                message: 'E-mail já cadastrado.',
                fields: { email: 'E-mail já cadastrado.' },
            }
            return HttpResponse.json(conflict, { status: 409 })
        }

        const user = {
            id: `user-${db.users.length + 1}`,
            name,
            email,
            passwordHash: await hashPassword(password),
        }
        db.users.push(user)
        const token = createSession(user.id) // também salva o db
        const result: AuthResult = { user: toPublicUser(user), token }
        return HttpResponse.json(result, { status: 201 })
    }),

    http.post<PathParams, LoginBody, DefaultBodyType>('/api/auth/login', async ({ request }) => {
        const body = await request.json()
        const email = body.email?.trim().toLowerCase() ?? ''
        const user = getDb().users.find((u) => u.email === email)
        const hash = await hashPassword(body.password ?? '')
        if (!user || user.passwordHash !== hash) {
            return validation({ password: 'E-mail ou senha inválidos.' })
        }
        const token = createSession(user.id)
        const result: AuthResult = { user: toPublicUser(user), token }
        return HttpResponse.json(result)
    }),

    http.get<PathParams, DefaultBodyType, DefaultBodyType>('/api/auth/session', ({ request }) => {
        const user = getSessionUser(request)
        return user ? HttpResponse.json(toPublicUser(user)) : unauthorized()
    }),

    http.post<PathParams, DefaultBodyType, DefaultBodyType>('/api/auth/logout', ({ request }) => {
        const token = readToken(request)
        if (token) {
            delete getDb().sessions[token]
            saveDb()
        }
        return new HttpResponse(null, { status: 204 })
    }),
]