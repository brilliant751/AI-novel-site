import { getToken } from './auth'

const API = '/api' // Vite 代理到后端

function authHeaders() {
  const t = getToken()
  return t ? { Authorization: `Bearer ${t}` } : {}
}

export type FavoriteBook = {
  id: number
  title: string
  author: string
  coverUrl?: string | null
  intro?: string | null
  category?: string | null
  status?: string | null
  updatedAt?: string
}

export async function listFavorites(clientId: string) {
  const r = await fetch(`${API}/me/favorites`, { headers: { ...authHeaders() } })
  if (!r.ok) throw new Error('get favorites failed')
  const data = await r.json() as { list: FavoriteBook[] }
  return data.list ?? []
}

export async function addFavorite(clientId: string, bookId: number) {
  const r = await fetch(`${API}/me/favorites`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...authHeaders() },
    body: JSON.stringify({ bookId })
  })
  if (!r.ok) throw new Error('add favorite failed')
  return r.json()
}

export async function removeFavorite(clientId: string, bookId: number) {
  const r = await fetch(`${API}/me/favorites/${bookId}`, { method: 'DELETE', headers: { ...authHeaders() } })
  if (!r.ok) throw new Error('remove favorite failed')
  return r.json()
}
