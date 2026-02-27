import { authHeaders } from './auth'
import type { BookListItem } from './books'
import type { FavoriteBook } from './favorites'

const API = '/api'

export async function getMe() {
  const r = await fetch(`${API}/users/me`, {
    headers: { ...authHeaders() }
  })
  if (!r.ok) throw new Error('get me failed')
  return r.json() as Promise<{
    id: number
    email: string
    role: 'READER' | 'AUTHOR' | 'ADMIN'
    isActive: boolean
    profile: {
      nickname: string | null
      avatarUrl: string | null
      bio: string | null
      preferredCategoryIds: number[] | null
    } | null
  }>
}

export async function updateProfile(payload: {
  nickname?: string
  avatarUrl?: string
  bio?: string
  preferredCategoryIds?: number[]
}) {
  const r = await fetch(`${API}/users/me/profile`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', ...authHeaders() },
    body: JSON.stringify(payload)
  })
  if (!r.ok) throw new Error('update profile failed')
  return r.json()
}

export async function getMyPublished() {
  const r = await fetch(`${API}/users/me/published`, {
    headers: { ...authHeaders() }
  })
  if (!r.ok) throw new Error('get my published failed')
  const data = await r.json() as { list: BookListItem[] }
  return data.list || []
}

export async function getMyFavorites() {
  const r = await fetch(`${API}/me/favorites`, {
    headers: { ...authHeaders() }
  })
  if (!r.ok) throw new Error('get my favorites failed')
  const data = await r.json() as { list: FavoriteBook[] }
  return data.list || []
}
