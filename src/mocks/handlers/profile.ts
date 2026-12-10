import { http, HttpResponse, type DefaultBodyType, type PathParams } from 'msw'
import type { ApiError } from '@/api/types'
import type { Profile, ProfileUpdate } from '@/api/profile'
import { getDb, hashPassword, saveDb, type StoredUser } from '../db'
import { getSessionUser, toPublicUser, unauthorized } from '../session'

const MAX_AVATAR = 220_000 // caracteres do data URL (~150 KB)

function defaultProfile(user: StoredUser): Profile {
  return {
    displayName: user.name,
    username: user.email.split('@')[0].toLowerCase(),
    email: user.email,
    ensName: '',
    walletNickname: '',
    avatar: user.avatar,
  }
}

/** Perfil do usuário: o salvo, ou um padrão derivado da conta. */
function profileOf(user: StoredUser): Profile {
  const saved = getDb().profiles?.[user.id]
  return saved ? { ...defaultProfile(user), ...saved } : defaultProfile(user)
}

function validation(fields: Record<string, string>, status = 422) {
  const error: ApiError = { code: 'validation', message: 'Dados inválidos.', fields }
  return HttpResponse.json(error, { status })
}

export const profileHandlers = [
  http.get<PathParams, DefaultBodyType, DefaultBodyType>('/api/profile', ({ request }) => {
    const user = getSessionUser(request)
    return user ? HttpResponse.json(profileOf(user)) : unauthorized()
  }),

  http.put<PathParams, Partial<ProfileUpdate>, DefaultBodyType>('/api/profile', async ({ request }) => {
    const user = getSessionUser(request)
    if (!user) return unauthorized()
    const body = await request.json()
    const db = getDb()

    const next: Profile = {
      displayName: body.displayName?.trim() ?? '',
      username: body.username?.trim().toLowerCase() ?? '',
      email: body.email?.trim().toLowerCase() ?? '',
      ensName: body.ensName?.trim().toLowerCase() ?? '',
      walletNickname: body.walletNickname?.trim() ?? '',
      avatar: body.avatar || undefined,
    }

    const fields: Record<string, string> = {}
    if (next.displayName.length < 2) fields.displayName = 'Informe seu nome de exibição.'
    if (!next.username) fields.username = 'Informe um nome de usuário.'
    if (!/^\S+@\S+\.\S+$/.test(next.email)) fields.email = 'E-mail inválido.'
    if (!next.ensName) fields.ensName = 'Informe seu nome ENS.'
    if (!next.walletNickname) fields.walletNickname = 'Informe o apelido da carteira.'
    if (next.avatar && next.avatar.length > MAX_AVATAR) fields.avatar = 'Imagem muito grande.'

    // Unicidade: e-mail e nome de usuário não podem ser de outra conta
    if (!fields.email && db.users.some((u) => u.id !== user.id && u.email === next.email)) {
      fields.email = 'E-mail já cadastrado.'
    }
    if (!fields.username && db.users.some((u) => u.id !== user.id && profileOf(u).username === next.username)) {
      fields.username = 'Nome de usuário já em uso.'
    }

    // Troca de senha (opcional)
    const wantsPassword = !!(body.currentPassword || body.newPassword)
    if (wantsPassword) {
      if (!body.currentPassword) fields.currentPassword = 'Informe a senha atual.'
      else if ((await hashPassword(body.currentPassword)) !== user.passwordHash) {
        fields.currentPassword = 'Senha atual incorreta.'
      }
      if ((body.newPassword ?? '').length < 8) fields.newPassword = 'A nova senha precisa de ao menos 8 caracteres.'
    }
    if (Object.keys(fields).length) return validation(fields)

    db.profiles = { ...db.profiles, [user.id]: next }
    const stored = db.users.find((u) => u.id === user.id) ?? user
    stored.name = next.displayName
    stored.email = next.email
    stored.avatar = next.avatar
    if (wantsPassword) stored.passwordHash = await hashPassword(body.newPassword ?? '')
    saveDb()

    return HttpResponse.json({ profile: next, user: toPublicUser(stored) })
  }),
]
