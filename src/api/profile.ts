import { queryOptions } from '@tanstack/react-query'
import { api } from './client'
import type { User } from './types'

export interface Profile {
  displayName: string
  username: string
  email: string
  ensName: string // sem o sufixo ".eth"
  walletNickname: string
  avatar?: string // data URL
}

export interface ProfileUpdate extends Profile {
  /** Só enviados quando o colecionador quer trocar a senha. */
  currentPassword?: string
  newPassword?: string
}

export interface ProfileResult {
  profile: Profile
  user: User
}

export const profileKey = ['profile'] as const

export const profileOptions = queryOptions({
  queryKey: profileKey,
  queryFn: async ({ signal }) => (await api.get<Profile>('/profile', { signal })).data,
})

export async function updateProfile(input: ProfileUpdate): Promise<ProfileResult> {
  const { data } = await api.put<ProfileResult>('/profile', input)
  return data
}
